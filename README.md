# DOMINER — luxury streetwear store

React + TypeScript + Tailwind + Supabase. **This is Stage 1 of a staged build** (see "Roadmap").

## What works in Stage 1
- Database: full schema, row-level security, server-side order creation, consent-based analytics tables and funnel functions (`database/`)
- Storefront home page: cinematic hero (optional video), collections, new arrivals, best sellers (appear only after real paid orders), special offers, brand story, newsletter signup, footer, analytics consent banner
- Loading, empty and error states; responsive layout

## Not built yet (Stages 2–5)
Shop/filters, collection pages, product page, cart, checkout, Paymob, customer accounts, admin dashboard, analytics UI, Arabic/RTL. Nothing in the UI pretends otherwise.

## 1. Install tools
1. Install Node.js 20 or newer (LTS) from https://nodejs.org and check with `node -v`.
2. Install Visual Studio Code from https://code.visualstudio.com.

## 2. Open and install
```
cd DOMINER
code .          # or: File > Open Folder in VS Code
npm install
```

## 3. Set up Supabase
1. Create a free project at https://supabase.com.
2. SQL Editor: run `database/001_schema.sql`, then `002_analytics.sql`, then `003_seed.sql` (each once, on a fresh project).
3. Project Settings > API: copy the Project URL and the `anon` public key.
4. `cp .env.example .env` (Windows: copy the file manually) and fill in the two values.

## 4. Run
```
npm run dev
```
Open http://localhost:5173.

## 5. Create your admin user
Authentication > Users > Add user (email + password). Then in the SQL Editor:
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOU@EXAMPLE.COM');
```
Roles: `customer` (default), `staff` (manage catalog/orders), `admin` (everything, incl. roles). Signed-in users cannot change their own role.

## 6. Build and deploy
```
npm run build      # type-checks, then outputs dist/
npm run preview
```
Deploy `dist/` to Netlify, Vercel or Cloudflare Pages. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment settings, and add a rewrite of all paths to `/index.html` (single-page app).

## Analytics honesty notes
- Events are recorded only after a visitor clicks Allow. The ID is random, stored in their browser; no IP or fingerprint is saved.
- Funnel counts therefore cover consenting visitors only; orders and revenue come from the orders table and are complete.
- The `purchase` event is created by a database trigger only when an order's payment becomes `paid`. Browsers cannot insert it.
- Anonymous visitors are never identified; an ID is linked to a user only if they are signed in when an event fires.

## Payments (Stage 3)
Paymob keys will live only in Supabase Edge Function secrets. Without them, checkout will run in a clearly labelled test mode that never marks an order as paid by itself.

## Roadmap
2. Shop, filters, collection pages, product page, auth, privacy page, Arabic/RTL
3. Cart, discount codes, checkout, order confirmation, Paymob
4. Admin: products, collections, media upload, orders, customers
5. Analytics dashboard with charts, final polish, deployment guide
