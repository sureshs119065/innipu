import { expect, test } from "@playwright/test";
import { addFirstProductToCart, firstProductHref, isDesktop } from "./helpers";

test("product grid: 2 columns on phones, 5 on desktop", async ({ page }, info) => {
  await page.goto("/shop");
  const grid = page.getByTestId("product-grid");
  test.skip((await grid.count()) === 0, "catalog empty: run migrations and seed");
  const cols = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
  expect(cols).toBe(isDesktop(info) ? 5 : 2);
});

test("filters open in a bottom sheet", async ({ page }) => {
  await page.goto("/shop");
  await page.getByRole("button", { name: /Filters/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
});

test("product page: sticky Add to Cart opens the cart", async ({ page }) => {
  const href = await firstProductHref(page);
  test.skip(!href, "catalog empty");
  await page.goto(href!);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const add = page.getByRole("button", { name: /Add to Cart|Sold out/ });
  const box = await add.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.join("")).toMatch(/"@type":\s*"Product"/);
  test.skip(!(await add.isEnabled()), "sold out");
  await add.click();
  await expect(page.getByRole("dialog", { name: "Your cart" })).toBeVisible();
});

test("cart persists to checkout", async ({ page }) => {
  test.skip(!(await addFirstProductToCart(page)), "nothing to add");
  await page.getByRole("dialog", { name: "Your cart" }).getByRole("link", { name: "Checkout" }).click();
  await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
  await expect(page.getByText("UPI", { exact: true }).first()).toBeVisible();
});

test("SEO files respond", async ({ request }) => {
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await request.get("/sitemap.xml")).status()).toBe(200);
});
