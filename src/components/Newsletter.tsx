import { useState } from 'react';
import type { FormEvent } from 'react';
import { z } from 'zod';
import { supabase } from '../lib/supabase';

const emailSchema = z.string().trim().email().max(254);
type Status = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok' } | { kind: 'error'; msg: string };

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { setStatus({ kind: 'error', msg: 'Enter a valid email address.' }); return; }
    setStatus({ kind: 'busy' });
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: parsed.data.toLowerCase() });
    if (error && error.code !== '23505') { setStatus({ kind: 'error', msg: 'Could not subscribe right now. Please try again.' }); return; }
    setEmail('');
    setStatus({ kind: 'ok' }); // duplicate emails (23505) also show success
  };

  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-3 sm:flex-row" noValidate>
      <label htmlFor="nl-email" className="sr-only">Email address</label>
      <input
        id="nl-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address" autoComplete="email"
        className="flex-1 border border-white/20 bg-transparent px-4 py-3 text-sm placeholder:text-ash focus:border-sand focus:outline-none"
      />
      <button disabled={status.kind === 'busy'} className="bg-bone px-6 py-3 text-[11px] uppercase tracking-[0.25em] text-ink hover:bg-sand disabled:opacity-50">
        {status.kind === 'busy' ? 'Joining…' : 'Join'}
      </button>
      <p role="status" className="basis-full text-xs sm:order-last">
        {status.kind === 'ok' && <span className="text-sand">You're on the list.</span>}
        {status.kind === 'error' && <span className="text-red-300">{status.msg}</span>}
      </p>
    </form>
  );
}
