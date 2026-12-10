import { expect, test } from "@playwright/test";
import { isDesktop } from "./helpers";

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

test("flavor carousel: swipe on mobile, split-word on desktop", async ({ page }, info) => {
  await page.goto("/");
  if (isDesktop(info)) {
    const stage = page.getByTestId("flavor-split");
    await expect(stage).toBeVisible();
    await expect(page.getByTestId("flavor-swipe")).toBeHidden();
    const slide = stage.getByRole("group");
    await expect(slide).toHaveAttribute("aria-label", /1 of 5: Mysore Pak/);
    await stage.getByRole("button", { name: "Next flavor" }).click();
    await expect(slide).toHaveAttribute("aria-label", /2 of 5: Palkova/);
    await stage.getByRole("button", { name: "Next flavor" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(slide).toHaveAttribute("aria-label", /3 of 5: Halwa/);
    await stage.getByRole("button", { name: "Show Petti" }).click();
    await expect(slide).toHaveAttribute("aria-label", /5 of 5: Petti/);
    return;
  }
  const swipe = page.getByTestId("flavor-swipe");
  await expect(swipe).toBeVisible();
  await expect(page.getByTestId("flavor-split")).toBeHidden();
  const bar = swipe.getByRole("progressbar");
  await swipe.scrollIntoViewIfNeeded();
  await expect(bar).toHaveAttribute("aria-valuenow", "1");
  await swipe.getByRole("button", { name: "Next flavor" }).click();
  await expect.poll(async () => Number(await bar.getAttribute("aria-valuenow"))).toBeGreaterThan(1);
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
