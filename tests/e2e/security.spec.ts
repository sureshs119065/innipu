import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test("account and admin require login", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});

test("login page offers the email code form or a setup notice", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await expect(page.getByLabel("Email").or(page.getByText(/not configured/))).toBeVisible();
});

test("checkout APIs reject bad input", async ({ request }) => {
  const quote = await request.post("/api/checkout/quote", { data: { lines: [] } });
  expect([400, 429]).toContain(quote.status());
  const place = await request.post("/api/checkout/place", { data: { lines: [{ kind: "item", variantId: "x", qty: 1 }] } });
  expect([400, 429]).toContain(place.status());
  const verify = await request.post("/api/checkout/verify", { data: { token: "nope" } });
  expect([400, 429]).toContain(verify.status());
});

test("webhook rejects unsigned calls", async ({ request }) => {
  const res = await request.post("/api/webhooks/razorpay", { data: { event: "payment.captured" } });
  expect(res.status()).toBeGreaterThanOrEqual(400);
});

test("cron endpoint needs the secret", async ({ request }) => {
  const res = await request.get("/api/cron/release");
  expect(res.status()).toBeGreaterThanOrEqual(400);
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});
