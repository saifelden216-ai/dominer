import { formatPrice } from '../lib/format';
import type { ProductCardData } from '../types/db';

// Stage 2 wraps this card in a <Link to={`/product/${slug}`}> once the product page exists.
export default function ProductCard({ product }: { product: ProductCardData }) {
  const image = product.product_media.find((m) => m.kind === 'image');
  const onSale = product.discount_price !== null && product.discount_price < product.base_price;
  return (
    <article className="group">
      <div className="relative aspect-[3/4] overflow-hidden bg-graphite">
        {image ? (
          <img src={image.url} alt={product.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center font-display text-4xl text-ash/40">D</div>
        )}
        {onSale && <span className="absolute left-3 top-3 bg-bone px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-ink">Sale</span>}
      </div>
      <h3 className="mt-3 text-sm uppercase tracking-[0.12em]">{product.name}</h3>
      <p className="mt-1 text-sm text-ash">
        {onSale ? (
          <>
            <span className="text-bone">{formatPrice(product.discount_price as number)}</span>{' '}
            <span className="line-through">{formatPrice(product.base_price)}</span>
          </>
        ) : (
          formatPrice(product.base_price)
        )}
      </p>
    </article>
  );
}
