import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useCart } from '../lib/cart';
import {
  createOrder,
  SHIPPING_FEE,
  WALLET_NAME,
  WALLET_NUMBER,
} from '../lib/orders';
import type { CheckoutForm, CreatedOrder } from '../lib/orders';

const EMPTY: CheckoutForm = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  governorate: '',
  notes: '',
  walletRef: '',
  discountCode: '',
};

const money = (n: number) => `${n.toLocaleString('en-US')} EGP`;

export default function Checkout() {
  const { items, subtotal, clear } = useCart();
  const [form, setForm] = useState<CheckoutForm>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<CreatedOrder | null>(null);

  const set =
    (key: keyof CheckoutForm) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy || items.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const order = await createOrder(form, items, subtotal);
      clear();
      setDone(order);
    } catch (err) {
      console.error(err);
      setError('تعذّر إرسال الطلب. راجع البيانات وجرّب تاني.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main dir="rtl" className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-2xl font-bold">تم استلام طلبك</h1>
        <p className="mt-2 opacity-70">
          رقم الطلب: <span className="font-mono">{done.id.slice(0, 8)}</span>
        </p>

        <div className="mt-8 rounded border border-current/20 p-5">
          <h2 className="font-semibold">خطوة الدفع</h2>
          <ol className="mt-3 list-decimal space-y-2 pr-5">
            <li>
              حوّل مبلغ <b>{money(done.total)}</b> على محفظة {WALLET_NAME}:
            </li>
            <li>
              <span dir="ltr" className="select-all font-mono text-xl">
                {WALLET_NUMBER}
              </span>
            </li>
            <li>
              ابعت لقطة شاشة التحويل ورقم الطلب لنا، وهنأكد الدفع ونبدأ التجهيز.
            </li>
          </ol>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main dir="rtl" className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-2xl font-bold">السلة فاضية</h1>
        <p className="mt-2 opacity-70">أضف منتج للسلة الأول وبعدين كمّل الطلب.</p>
      </main>
    );
  }

  const input =
    'w-full rounded border border-current/30 bg-transparent px-3 py-2';

  return (
    <main dir="rtl" className="mx-auto grid max-w-4xl gap-10 px-4 py-12 md:grid-cols-2">
      <form onSubmit={onSubmit} className="space-y-4">
        <h1 className="text-2xl font-bold">إتمام الطلب</h1>

        <input required className={input} placeholder="الاسم بالكامل" value={form.fullName} onChange={set('fullName')} />
        <input required type="email" dir="ltr" className={input} placeholder="الإيميل" value={form.email} onChange={set('email')} />
        <input required type="tel" dir="ltr" className={input} placeholder="رقم الموبايل" value={form.phone} onChange={set('phone')} />
        <input required className={input} placeholder="العنوان بالتفصيل" value={form.address} onChange={set('address')} />
        <div className="grid grid-cols-2 gap-3">
          <input required className={input} placeholder="المدينة" value={form.city} onChange={set('city')} />
          <input required className={input} placeholder="المحافظة" value={form.governorate} onChange={set('governorate')} />
        </div>
        <textarea className={input} rows={2} placeholder="ملاحظات (اختياري)" value={form.notes} onChange={set('notes')} />
        <input dir="ltr" className={input} placeholder="كود الخصم (اختياري)" value={form.discountCode} onChange={set('discountCode')} />

        <div className="rounded border border-current/20 p-4">
          <p className="font-semibold">الدفع عن طريق {WALLET_NAME}</p>
          <p className="mt-1 text-sm opacity-70">
            هتشوف رقم المحفظة بعد تأكيد الطلب. لو حوّلت بالفعل اكتب رقم العملية:
          </p>
          <input dir="ltr" className={`${input} mt-3`} placeholder="رقم عملية التحويل (اختياري)" value={form.walletRef} onChange={set('walletRef')} />
        </div>

        {error && <p role="alert" className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-black px-4 py-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'جاري الإرسال...' : 'تأكيد الطلب'}
        </button>
      </form>

      <aside className="h-fit rounded border border-current/20 p-5">
        <h2 className="font-semibold">ملخص الطلب</h2>
        <ul className="mt-4 space-y-3">
          {items.map((i) => (
            <li key={`${i.productId}-${i.size ?? ''}`} className="flex justify-between gap-3">
              <span>
                {i.name}
                {i.size ? ` (${i.size})` : ''} × {i.quantity}
              </span>
              <span>{money(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-1 border-t border-current/20 pt-4">
          <p className="flex justify-between"><span>المجموع</span><span>{money(subtotal)}</span></p>
          <p className="flex justify-between"><span>الشحن</span><span>{SHIPPING_FEE ? money(SHIPPING_FEE) : 'يُحدد لاحقًا'}</span></p>
          <p className="flex justify-between text-lg font-bold"><span>الإجمالي</span><span>{money(subtotal + SHIPPING_FEE)}</span></p>
        </div>
      </aside>
    </main>
  );
}