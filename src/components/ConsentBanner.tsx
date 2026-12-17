import { useState } from 'react';
import { getConsent, setConsent, trackEvent } from '../lib/tracking';

export default function ConsentBanner() {
  const [visible, setVisible] = useState(() => getConsent() === null);
  if (!visible) return null;

  const choose = (value: 'granted' | 'denied') => {
    setConsent(value);
    setVisible(false);
    if (value === 'granted') void trackEvent('page_view', { path: window.location.pathname });
  };

  return (
    <div role="dialog" aria-label="Analytics consent" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-charcoal/95 p-4 backdrop-blur md:inset-x-auto md:bottom-6 md:right-6 md:max-w-sm md:border">
      <p className="text-sm text-bone/90">
        We'd like to count anonymous visits and shopping steps to improve the store. We store a random ID in your browser — no IP address, no personal data.
      </p>
      <div className="mt-4 flex gap-3">
        <button onClick={() => choose('granted')} className="flex-1 bg-bone px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-ink hover:bg-sand">Allow</button>
        <button onClick={() => choose('denied')} className="flex-1 border border-bone/30 px-4 py-2 text-[11px] uppercase tracking-[0.2em] hover:border-bone">Decline</button>
      </div>
    </div>
  );
}
