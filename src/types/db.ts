export interface ProductMedia { url: string; kind: 'image' | 'video'; sort_order: number }

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  base_price: number;
  discount_price: number | null;
  product_media: ProductMedia[];
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  sort_order: number;
}
