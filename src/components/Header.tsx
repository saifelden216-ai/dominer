import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart';

const LINKS: ReadonlyArray<readonly [string, string]> = [
  ['Collections', '/#collections'],
  ['New', '/#new'],
  ['Offers', '/#offers'],
  ['Story', '/#story'],
];

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const { count } = useCart();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${solid || open ? 'border-b border-white/5 bg-ink/85 backdrop-blur' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <a href="/" className="font-display text-xl tracking-[0.4em]" aria-label="DOMINER home">DOMINER</a>
        <nav className="hidden gap-10 md:flex" aria-label="Primary">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="text-[11px] uppercase tracking-[0.28em] text-bone/80 transition-colors hover:text-sand">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-6">
          <Link
            to="/checkout"
            onClick={() => setOpen(false)}
            aria-label={`Cart, ${count} items`}
            className="text-[11px] uppercase tracking-[0.28em] text-bone/80 transition-colors hover:text-sand"
          >
            Cart ({count})
          </Link>
          <button
            className="md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="block h-px w-6 bg-bone" />
            <span className="mt-2 block h-px w-6 bg-bone" />
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-6 px-5 pb-8 pt-2 md:hidden" aria-label="Mobile">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className="text-sm uppercase tracking-[0.28em]">{label}</a>
          ))}
        </nav>
      )}
    </header>
  );
}