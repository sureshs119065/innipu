import { expect, type Page, type TestInfo } from "@playwright/test";

export const isDesktop = (info: TestInfo) => info.project.name === "desktop";

export async function expectNoHorizontalScroll(page: Page) {
  const { scroll, width } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: window.innerWidth,
  }));
  expect(scroll, "page must not scroll sideways").toBeLessThanOrEqual(width + 1);
}

/** First product link on /shop, or null when the catalog is empty (no Supabase / no seed). */
export async function firstProductHref(page: Page): Promise<string | null> {
  await page.goto("/shop");
  const link = page.locator('[data-testid="product-grid"] a[href^="/shop/"]').first();
  if ((await link.count()) === 0) return null;
  return link.getAttribute("href");
}

export async function addFirstProductToCart(page: Page): Promise<boolean> {
  const href = await firstProductHref(page);
  if (!href) return false;
  await page.goto(href);
  const add = page.getByRole("button", { name: "Add to Cart" });
  if (!(await add.isEnabled())) return false;
  await add.click();
  await expect(page.getByRole("dialog", { name: "Your cart" })).toBeVisible();
  return true;
}
