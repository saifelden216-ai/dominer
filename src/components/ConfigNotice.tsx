import { isSupabaseConfigured } from '../lib/supabase';

export default function ConfigNotice() {
  if (isSupabaseConfigured) return null;
  return (
    <div role="alert" className="relative z-50 bg-sand px-4 py-2 text-center text-xs text-ink">
      Supabase is not configured. Copy <code>.env.example</code> to <code>.env</code> and add your project URL and anon key, then restart <code>npm run dev</code>.
    </div>
  );
}
