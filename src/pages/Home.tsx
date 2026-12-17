import { motion } from 'framer-motion';
import Section from '../components/Section';
import ProductCard from '../components/ProductCard';
import Newsletter from '../components/Newsletter';
import { EmptyState, ErrorState, Skeleton } from '../components/States';
import { useAsync } from '../hooks/useAsync';
import type { AsyncState } from '../hooks/useAsync';
import { fetchBestSellers, fetchCollections, fetchNewArrivals, fetchOffers } from '../lib/api';
import { isSupabaseConfigured } from '../lib/supabase';
import type { ProductCardData } from '../types/db';

const heroVideo = import.meta.env.VITE_HERO_VIDEO_URL;

function Hero() {
  return (
    <section className="grain relative h-[100svh] min-h-[560px] overflow-hidden">
      {heroVideo ? (
        <video className="absolute inset-0 h-full w-full object-cover opacity-60" src={heroVideo} autoPlay muted loop playsInline aria-hidden="true" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,#2a2825_0%,#0a0a0a_60%)]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/60" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 text-center">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 1.2 }} className="text-[11px] uppercase tracking-[0.5em] text-sand">
          Luxury Streetwear
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, letterSpacing: '0.1em' }}
          animate={{ opacity: 1, letterSpacing: '0.38em' }}
          transition={{ duration: 1.8, ease: 'easeOut' }}
          className="mt-6 font-display text-5xl font-medium sm:text-7xl md:text-9xl"
        >
          DOMINER
        </motion.h1>
        <motion.a
          href="#new"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.8 }}
          className="mt-12 border border-bone/40 px-10 py-4 text-[11px] uppercase tracking-[0.35em] transition-colors hover:bg-bone hover:text-ink"
        >
          Shop Now
        </motion.a>
      </div>
    </section>
  );
}

function ProductRow({ state, emptyTitle, emptyText }: { state: AsyncState<ProductCardData[]>; emptyTitle: string; emptyText?: string }) {
  if (state.loading) return <Skeleton />;
  if (state.error) return <ErrorState message={state.error} />;
  if (!state.data || state.data.length === 0) return <EmptyState title={emptyTitle} text={emptyText} />;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
      {state.data.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

export default function Home() {
  const collections = useAsync(fetchCollections, []);
  const newest = useAsync(() => fetchNewArrivals(8), []);
  const offers = useAsync(() => fetchOffers(8), []);
  const best = useAsync(() => fetchBestSellers(8), []);

  const showBest = best.loading || (best.data?.length ?? 0) > 0;
  const showOffers = offers.loading || (offers.data?.length ?? 0) > 0;

  return (
    <>
      <Hero />

      <Section id="collections" eyebrow="Collections" title="Choose your uniform">
        {collections.loading ? (
          <Skeleton count={4} />
        ) : collections.error ? (
          <ErrorState message={collections.error} />
        ) : !collections.data || collections.data.length === 0 ? (
          <EmptyState title="Collections are on the way" text={isSupabaseConfigured ? undefined : 'Connect Supabase to load collections.'} />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {collections.data.map((c) => (
              <div key={c.id} className="group relative aspect-[3/4] overflow-hidden bg-graphite">
                {c.cover_url && <img src={c.cover_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/90 to-transparent" />
                <div className="absolute bottom-0 p-5">
                  <h3 className="font-display text-2xl md:text-3xl">{c.name}</h3>
                  {c.description && <p className="mt-1 text-xs text-ash">{c.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section id="new" eyebrow="Just dropped" title="New arrivals">
        <ProductRow state={newest} emptyTitle="New pieces are on the way" text="Add products from the admin dashboard (Stage 4) or directly in Supabase." />
      </Section>

      {showBest && (
        <Section id="best" eyebrow="Most wanted" title="Best sellers">
          <ProductRow state={best} emptyTitle="No sales yet" />
        </Section>
      )}

      {showOffers && (
        <Section id="offers" eyebrow="Limited time" title="Special offers">
          <ProductRow state={offers} emptyTitle="No offers right now" />
        </Section>
      )}

      <Section id="story" eyebrow="The brand" title="Built for the night">
        <p className="max-w-2xl text-lg leading-relaxed text-bone/80">
          DOMINER is luxury streetwear with a dark, quiet confidence — heavy fabrics, precise cuts and a palette of black, charcoal and sand.
          Every piece is designed to be worn after dark and remembered by morning.
        </p>
      </Section>

      <Section eyebrow="Newsletter" title="Enter the inner circle">
        <p className="mb-6 max-w-md text-sm text-ash">New drops and private offers, straight to your inbox.</p>
        <Newsletter />
      </Section>
    </>
  );
}
