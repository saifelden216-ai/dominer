import { supabase } from './supabase';
import type { CartItem } from './cart';

export const WALLET_NAME = 'أورانج كاش';
export const WALLET_NUMBER = '01211676901';
export const SHIPPING_FEE = 50;
export interface CheckoutForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  notes: string;
  walletRef: string;
  discountCode?: string;
}

export interface CreatedOrder {
  id: string;
  total: number;
  discountTotal: number;
}

export async function createOrder(
  form: CheckoutForm,
  items: CartItem[],
  subtotal: number,
): Promise<CreatedOrder> {
  const id = crypto.randomUUID();
  const total = subtotal + SHIPPING_FEE;

  const { error: orderError } = await supabase.from('orders').insert({
    id,
    email: form.email.trim(),
    full_name: form.fullName.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
    city: form.city.trim(),
    governorate: form.governorate.trim(),
    notes: form.notes.trim() || null,
    subtotal,
    discount_code: form.discountCode?.trim().toUpperCase() || null,
    discount_total: 0,
    shipping_fee: SHIPPING_FEE,
    total,
    payment_method: 'wallet',
    wallet_transaction_ref: form.walletRef.trim() || null,
  });
  if (orderError) throw orderError;

  const rows = items.map((i) => ({
    order_id: id,
    product_id: i.productId,
    product_name: i.name,
    size: i.size ?? null,
    unit_price: i.price,
    quantity: i.quantity,
  }));

  const { error: itemsError } = await supabase.from('order_items').insert(rows);
  if (itemsError) throw itemsError;

  const { data, error: totalError } = await supabase.rpc('get_order_total', {
    p_order_id: id,
  });
  const row = Array.isArray(data) ? data[0] : data;
  if (totalError || !row) {
    return { id, total, discountTotal: 0 };
  }
  return {
    id,
    total: Number(row.total),
    discountTotal: Number(row.discount_total),
  };
}