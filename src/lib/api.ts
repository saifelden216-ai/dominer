import { supabase } from './supabase';
import type { Collection, ProductCardData } from '../types/db';

const CARD = 'id,slug,name,base_price,discount_price,product_media(url,kind,sort_order)';

function tidy(rows: ProductCardData[]): ProductCardData[] {
  return rows.map((r) => ({
    ...r,
    product_media: [...(r.product_media ?? [])].sort((a, b) => a.sort_order - b.sort_order),
  }));
}

export async function fetchCollections(): Promise<Collection[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('id,slug,name,description,cover_url,sort_order')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw new Error(error.message);
  return (data ?? []) as Collection[];
}

export async function fetchNewArrivals(limit: number): Promise<ProductCardData[]> {
  const { data, error } = await supabase
    .from('products').select(CARD).eq('is_active', true)
    .order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return tidy((data ?? []) as unknown as ProductCardData[]);
}

export async function fetchOffers(limit: number): Promise<ProductCardData[]> {
  const { data, error } = await supabase
    .from('products').select(CARD).eq('is_active', true)
    .not('discount_price', 'is', null)
    .order('created_at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return tidy((data ?? []) as unknown as ProductCardData[]).filter(
    (p) => p.discount_price !== null && p.discount_price < p.base_price,
  );
}

/** Best sellers come from PAID orders only. Returns [] until real sales exist. */
export async function fetchBestSellers(limit: number): Promise<ProductCardData[]> {
  const { data: ranked, error } = await supabase.rpc('best_sellers', { p_limit: limit });
  if (error) throw new Error(error.message);
  const rows = (ranked ?? []) as { product_id: string; units: number }[];
  if (rows.length === 0) return [];
  const { data, error: e2 } = await supabase
    .from('products').select(CARD).eq('is_active', true).in('id', rows.map((r) => r.product_id));
  if (e2) throw new Error(e2.message);
  const byId = new Map(tidy((data ?? []) as unknown as ProductCardData[]).map((p) => [p.id, p]));
  return rows.map((r) => byId.get(r.product_id)).filter((p): p is ProductCardData => Boolean(p));
}
