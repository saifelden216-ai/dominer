import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface Item {
  id: string;
  product_name: string;
  size: string | null;
  unit_price: number;
  quantity: number;
}

interface Order {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  governorate: string | null;
  notes: string | null;
  total: number;
  status: string;
  payment_status: string;
  wallet_transaction_ref: string | null;
  order_items: Item[];
}

const money = (n: number) => `${Number(n).toLocaleString('en-US')} EGP`;

export default function AdminOrders() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (err) setError('تعذّر تحميل الطلبات (تأكد من صلاحيات الأدمن).');
    else setOrders((data ?? []) as Order[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (session) void load();
  }, [session, load]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) setLoginError('الإيميل أو الباسورد غلط.');
  }

  async function confirmPayment(id: string) {
    const { error: err } = await supabase
      .from('orders')
      .update({ payment_status: 'paid', status: 'confirmed' })
      .eq('id', id);
    if (err) setError('تعذّر تأكيد الدفع.');
    else void load();
  }

  if (!ready) return null;

  const box = 'w-full border border-bone/30 bg-transparent px-3 py-2';

  if (!session) {
    return (
      <section className="mx-auto max-w-sm px-5 pb-16 pt-28">
        <h1 className="font-display text-2xl">Admin</h1>
        <form onSubmit={login} className="mt-6 space-y-3">
          <input required type="email" dir="ltr" className={box} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input required type="password" dir="ltr" className={box} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {loginError && <p role="alert" className="text-red-500">{loginError}</p>}
          <button type="submit" className="w-full bg-bone px-4 py-3 font-semibold text-ink">Sign in</button>
        </form>
      </section>
    );
  }

  return (
    <section dir="rtl" className="mx-auto max-w-5xl px-5 pb-16 pt-28">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">الطلبات ({orders.length})</h1>
        <div className="flex gap-3">
          <button onClick={() => void load()} className="border border-bone/30 px-4 py-2">تحديث</button>
          <button onClick={() => void supabase.auth.signOut()} className="border border-bone/30 px-4 py-2">خروج</button>
        </div>
      </div>

      {loading && <p className="mt-6 opacity-70">جاري التحميل...</p>}
      {error && <p role="alert" className="mt-6 text-red-500">{error}</p>}

      <div className="mt-6 space-y-5">
        {orders.map((o) => (
          <article key={o.id} className="border border-bone/20 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">
                {o.full_name} · <span dir="ltr">{o.phone}</span>
              </p>
              <p className="text-sm opacity-70">
                #{o.id.slice(0, 8)} · {new Date(o.created_at).toLocaleString('ar-EG')}
              </p>
            </div>
            <p className="mt-2 text-sm opacity-80">
              {[o.address, o.city, o.governorate].filter(Boolean).join('، ')}
            </p>
            {o.notes && <p className="mt-1 text-sm opacity-80">ملاحظات: {o.notes}</p>}

            <ul className="mt-4 space-y-1">
              {o.order_items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>{i.product_name}{i.size ? ` (${i.size})` : ''} × {i.quantity}</span>
                  <span>{money(i.unit_price * i.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-bone/20 pt-4">
              <div className="text-sm">
                <p>الإجمالي: <b>{money(o.total)}</b></p>
                <p>رقم العملية: <span dir="ltr">{o.wallet_transaction_ref ?? '—'}</span></p>
                <p>الدفع: {o.payment_status} · الحالة: {o.status}</p>
              </div>
              {o.payment_status !== 'paid' && (
                <button onClick={() => void confirmPayment(o.id)} className="bg-bone px-4 py-2 font-semibold text-ink">
                  تأكيد الدفع
                </button>
              )}
            </div>
          </article>
        ))}
        {!loading && orders.length === 0 && !error && <p className="opacity-70">مفيش طلبات لسه.</p>}
      </div>
    </section>
  );
}