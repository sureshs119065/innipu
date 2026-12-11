# Mother Select: Vercel deployment

## 1. Supabase (production project)
1. Create a project in the Mumbai region (ap-south-1).
2. SQL editor: run `supabase/migrations/0001` → `0005` in order. Run `supabase/seed.sql` only if you want the 20 demo products.
3. Storage: create a public bucket named `product-images` (admin image uploads go there).
4. Auth → Providers → Email: enable. Auth → Email templates → Magic Link: include `{{ .Token }}` so the 6-digit code is sent.
5. Auth → URL configuration: Site URL `https://YOUR_DOMAIN`. Redirect URLs: `https://YOUR_DOMAIN/auth/callback` and `https://*-YOUR_TEAM.vercel.app/auth/callback`.
6. Auth → SMTP: add a real sender (Resend, SES, Zoho). The built-in sender is rate-limited.
7. Log in once on the site, then make yourself admin:
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');`

## 2. Razorpay
1. Switch to Live mode and generate keys.
2. Webhooks → add `https://YOUR_DOMAIN/api/webhooks/razorpay` with events `payment.captured`, `payment.failed`, `order.paid`. Copy the webhook secret.

## 3. Shiprocket
1. Add the pickup address. Its name must match `SHIPROCKET_PICKUP_LOCATION`.
2. Create a dedicated API user (Settings → API) and use those credentials.
3. Live status updates: in Shiprocket go to Settings → API → Webhooks (menu names can vary), turn it on, set the URL to `https://YOUR_DOMAIN/api/webhooks/courier` and set a token (random, 32+ characters). Put the same token in `SHIPROCKET_WEBHOOK_TOKEN`. Do not put the word "shiprocket" in the URL: Shiprocket rejects it. With this, the order page updates on its own and the customer gets "shipped" and "delivered" emails.

## 4. Vercel
1. Push the repo to GitHub. In Vercel: New Project → import → Framework: Next.js. Build `npm run build`, Node 20+.
2. Settings → Environment Variables (Production and Preview). Mark every non-`NEXT_PUBLIC_` value as Sensitive:
   `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `RESEND_API_KEY`, `MAIL_FROM` (verified sender, e.g. `Mother Select <orders@yourdomain.com>`), `ADMIN_NOTIFY_EMAIL` (comma separated; gets a mail for every new order),
   `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`,
   `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_WEBHOOK_TOKEN`, `SHIPROCKET_PICKUP_PINCODE`, `SHIPROCKET_PICKUP_LOCATION`,
   `NEXT_PUBLIC_FSSAI_NUMBER`, `NEXT_PUBLIC_WHATSAPP_NUMBER` (shop number with country code, digits only, e.g. 919876543210), `CRON_SECRET` (a random 32+ character string).
   For Preview, use Razorpay **test** keys and a separate Supabase project.
3. Deploy. `vercel.json` pins the functions to Mumbai (`bom1`) and runs the stock-release cron once a day (the Vercel Hobby limit). Expired holds are also released every time a new order is placed, so stock is not stuck. On Vercel Pro you can change the schedule in `vercel.json` to `0 * * * *`.
4. Settings → Domains: add the domain and set `NEXT_PUBLIC_SITE_URL` to it. Redeploy.
5. Settings → Deployment Protection: keep Preview protected.

## 5. Before go-live
- `npm run typecheck`
- `npm run test:install && npm run test:e2e` (builds and tests at 360 px, 390 px and 1440 px).
  To test a deployed URL: `E2E_BASE_URL=https://preview-url npm run test:e2e`.
- Lighthouse (Chrome DevTools, mobile + desktop) on `/`, `/shop` and one product page. Targets: mobile 85+, desktop 90+, LCP < 2.5 s.
- Email check: place a test order with your own email. You should get a confirmation with a tracking link, and the admin address should get a "New order" mail. Without `RESEND_API_KEY` no mail is sent (orders still work).
- Shipping check: in Shiprocket make the test shipment move (or use Mark shipped / Mark delivered in admin). The customer email should get a "shipped" and a "delivered" mail, once each.
- `/track`: look up that order with its number and phone.
- Place one live UPI order for ₹1 with a 100% coupon off a test product, then cancel and refund it from Admin → Orders.
- Check that `/robots.txt` and `/sitemap.xml` use your domain. Submit the sitemap in Google Search Console.
- Remove the demo products, or hide them in Admin → Products.

## 6. Security checklist
- Never commit `.env.local`. `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SHIPROCKET_WEBHOOK_TOKEN` and `CRON_SECRET` must exist only in Vercel (Sensitive).
- Only the admin account should have `role = 'admin'` in `public.profiles`. Check with `select email, role from public.profiles join auth.users using (id) where role = 'admin';`.
- Google Analytics: pages are sent without the `?t=` order token. Also add `t` under GA4 Admin → Data streams → Redact data → URL query parameter keys.
- Run `npm audit --omit=dev` before each release.

## 7. If the site misbehaves on one computer
- Open the site with `?lite=1` at the end of the address (for example `https://YOUR_DOMAIN/?lite=1`). That turns the 3D parts off on that computer. If the site then works, the problem was the graphics. Use `?lite=0` to turn 3D back on.
- Ask that person to press F12, open the Console tab, reload, and send a screenshot of any red errors.
- Check the browser is up to date, and that "Use graphics acceleration when available" is on (Chrome: Settings > System).
- Check the browser is not blocking site data or cookies, and that an ad blocker is not blocking the site.

## 8. Rollback
Vercel → Deployments → pick the last good build → Promote to Production. Database migrations only add things, so older builds still run.
