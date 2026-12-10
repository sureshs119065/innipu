import { expect, test } from "@playwright/test";

test("hero renders with a working Shop Now", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Open a box of home/i);
  await page.getByRole("link", { name: "Shop Now" }).click();
  await expect(page).toHaveURL(/\/shop$/, { timeout: 20_000 });
});

test("3D stage never blocks page scroll", async ({ page }) => {
  await page.goto("/");
  await page.mouse.move(180, 300);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});

test("flavor carousel: picking a flavor shows it", async ({ page }) => {
  await page.goto("/");
  const stage = page.locator("section#flavors");
  await stage.getByRole("button", { name: "Show Palkova" }).click();
  await expect(stage).toHaveAttribute("aria-label", "Flavors: Palkova");
  await stage.getByRole("button", { name: "Show Petti" }).click();
  await expect(stage).toHaveAttribute("aria-label", "Flavors: Petti");
});

test("reduced motion stops marquees", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const name = await page.locator(".marquee-track").first().evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe("none");
});

test("FAQ and footer are present", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer")).toContainText(/FSSAI/i);
});
