export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-charcoal">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 md:flex-row md:items-end md:justify-between md:px-8">
        <div>
          <p className="font-display text-3xl tracking-[0.4em]">DOMINER</p>
          <p className="mt-3 max-w-xs text-sm text-ash">Luxury streetwear. Made to be worn after dark.</p>
        </div>
        <nav className="flex gap-8 text-[11px] uppercase tracking-[0.25em] text-ash" aria-label="Footer">
          <a href="/#collections" className="hover:text-sand">Collections</a>
          <a href="/#new" className="hover:text-sand">New</a>
          <a href="/#story" className="hover:text-sand">Story</a>
        </nav>
      </div>
      <p className="border-t border-white/5 py-5 text-center text-[11px] tracking-widest text-ash">
        © {new Date().getFullYear()} DOMINER. All rights reserved.
      </p>
    </footer>
  );
}
