import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import ConsentBanner from './components/ConsentBanner';
import ConfigNotice from './components/ConfigNotice';
import Home from './pages/Home';
import Checkout from './pages/Checkout';
import AdminOrders from './admin/AdminOrders';
import { trackEvent } from './lib/tracking';

function NotFound() {
  return (
    <section className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="font-display text-6xl">404</p>
        <p className="mt-3 text-ash">This page does not exist.</p>
        <a href="/" className="mt-8 inline-block border border-bone/30 px-6 py-3 text-xs uppercase tracking-[0.25em] hover:bg-bone hover:text-ink">Back home</a>
      </div>
    </section>
  );
}

function Shell() {
  const { pathname } = useLocation();
  useEffect(() => { void trackEvent('page_view', { path: pathname }); }, [pathname]);
  return (
    <>
      <ConfigNotice />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/admin" element={<AdminOrders />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <ConsentBanner />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}