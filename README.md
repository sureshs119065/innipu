# Mother Select

Online sweet shop: Next.js 15, React 19, Supabase, Razorpay, Shiprocket.

## Setup

Needs Node 22.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Without Supabase keys the site shows demo data; orders and login need the keys.

For a real database, create a Supabase project, run `supabase/migrations/0001` to `0004` in order, then `supabase/seed.sql` (optional demo products).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (pricing, coupons, delivery) |
| `npm run test:install` | Install the Playwright browser, once |
| `npm run test:e2e` | Browser and accessibility tests |

## Layout

- `src/app` pages and API routes
- `src/lib/checkout` pricing, coupons, delivery, orders
- `supabase` migrations and seed
- `tests/unit`, `tests/e2e`

## CI

`.github/workflows/ci.yml` runs typecheck, unit tests and Playwright on every pull request, using demo data (no secrets needed).

To block bad merges: GitHub > Settings > Branches > protect `main`, require a pull request and the `test` check.

## Accessibility

`tests/e2e/a11y.spec.ts` fails on serious or critical axe violations. Three rules with existing violations are switched off in its `KNOWN` list: `color-contrast`, `definition-list`, `label-content-name-mismatch`. Remove each one after fixing the UI.

## Real phone UPI test

Do this before each release that touches checkout. Use a preview deployment with a separate Supabase project and Razorpay test keys.

- [ ] Open the preview URL on an Android phone (Chrome) and, if possible, an iPhone (Safari)
- [ ] Add a product, go to checkout, fill the address, choose UPI
- [ ] Success: pay with test UPI ID `success@razorpay`; the order shows confirmed
- [ ] Failure: use `failure@razorpay`; the order is not confirmed and you can retry
- [ ] Close the payment window midway; stock is released after about 15 minutes or at the next cron run
- [ ] Razorpay dashboard shows the webhook delivered with status 200

UPI apps (GPay, PhonePe) only work with live keys. After go-live, place one small real order, then refund it.

## Deploy

See [DEPLOY.md](DEPLOY.md).
