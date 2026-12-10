import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, isDesktop } from "./helpers";

const PAGES = ["/", "/shop", "/gift-box", "/checkout", "/login"];

for (const path of PAGES) {
  test(`no horizontal scroll and no server error on ${path}`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status() ?? 200).toBeLessThan(500);
    await expectNoHorizontalScroll(page);
  });
}

test("primary navigation fits the device", async ({ page }, info) => {
  await page.goto("/");
  const bottom = page.locator("body > nav[aria-label='Primary']");
  if (isDesktop(info)) {
    await expect(page.locator("header nav[aria-label='Primary']")).toBeVisible();
    await expect(page.locator("body > nav[aria-label='Primary']")).toBeHidden();
    return;
  }
  await expect(bottom).toBeVisible();
  const items = bottom.locator("a, button");
  await expect(items).toHaveCount(5);
  for (const box of await Promise.all((await items.all()).map((i) => i.boundingBox()))) {
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
});

test("top bar search goes to the shop", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search sweets" }).fill("laddu");
  await page.getByRole("searchbox", { name: "Search sweets" }).press("Enter");
  await expect(page).toHaveURL(/\/shop\?q=laddu/);
});

test("skip link is the first tab stop", async ({ page }, info) => {
  test.skip(!isDesktop(info), "keyboard check on desktop");
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});
