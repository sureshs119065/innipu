import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { addFirstProductToCart } from "./helpers";

// Violations that already existed when these checks were added. Remove a rule here once the UI is fixed.
const KNOWN = ["color-contrast", "definition-list", "label-content-name-mismatch"];

async function expectNoSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).disableRules(KNOWN).analyze();
  const serious = violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({ id: v.id, help: v.help, targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")) }));
  expect(serious).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const path of ["/", "/shop", "/gift-box", "/checkout", "/login"]) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expectNoSeriousViolations(page);
  });
}

test("axe: checkout with an item in the cart", async ({ page }) => {
  test.skip(!(await addFirstProductToCart(page)), "nothing to add");
  await page.goto("/checkout");
  await expect(page.getByText("UPI", { exact: true }).first()).toBeVisible();
  await expectNoSeriousViolations(page);
});
