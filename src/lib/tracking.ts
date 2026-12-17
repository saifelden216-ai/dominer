import { isSupabaseConfigured, supabase } from './supabase';

export type EventType = 'page_view' | 'product_view' | 'add_to_cart' | 'begin_checkout';
type Consent = 'granted' | 'denied' | null;

const CONSENT_KEY = 'dominer_analytics_consent';
const ANON_KEY = 'dominer_anon_id';

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
}

export function getConsent(): Consent {
  const v = read(CONSENT_KEY);
  return v === 'granted' || v === 'denied' ? v : null;
}

export function setConsent(value: 'granted' | 'denied'): void {
  write(CONSENT_KEY, value);
  if (value === 'denied') {
    try { localStorage.removeItem(ANON_KEY); } catch { /* ignore */ }
  }
}

/** Random id stored only in this browser. Created only after consent. No IP, no fingerprinting. */
export function getAnonId(): string | null {
  if (getConsent() !== 'granted') return null;
  let id = read(ANON_KEY);
  if (!id) {
    id = crypto.randomUUID();
    write(ANON_KEY, id);
  }
  return id;
}

export async function trackEvent(
  type: EventType,
  data: { productId?: string; path?: string } = {},
): Promise<void> {
  const anonId = getAnonId();
  if (!anonId || !isSupabaseConfigured) return; // no consent -> nothing is recorded
  try {
    const { data: session } = await supabase.auth.getSession();
    await supabase.from('analytics_events').insert({
      event_type: type,
      anon_id: anonId,
      user_id: session.session?.user.id ?? null,
      product_id: data.productId ?? null,
      path: data.path ?? null,
    });
  } catch {
    /* analytics must never break the shop */
  }
}
