// Desktop navbar active-item indicator (read-only, hermetic). The indicator is
// one measured element that slides between nav items (it replaced a
// `layoutId` shared-layout animation so LazyMotion can ship `domAnimation`
// instead of `domMax`). jsdom has no layout, so alignment is only testable in
// a real browser.
//
// Runs under prefers-reduced-motion: the replay harness pins Date.now()
// (setFixedTime), which freezes motion's transform tweens mid-flight, so a
// slide can't settle here. Reduced motion snaps positional keys instantly,
// which is also the accessibility guarantee this spec locks in.
import type { Locator, Page } from "@playwright/test";
import { test, expect } from "../fixtures";

test.use({ reducedMotion: "reduce" });

const indicator = (page: Page) => page.getByTestId("active-nav-indicator");
const navItem = (page: Page, name: string) =>
  page.getByRole("navigation").getByRole("button", { name, exact: true });

async function expectAlignedWith(page: Page, item: Locator) {
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([indicator(page).boundingBox(), item.boundingBox()]);
      if (!a || !b) return Number.POSITIVE_INFINITY;
      return Math.max(
        Math.abs(a.x - b.x),
        Math.abs(a.y - b.y),
        Math.abs(a.width - b.width),
        Math.abs(a.height - b.height),
      );
    })
    .toBeLessThan(1);
}

test.describe("Navbar active indicator", () => {
  test("sits under the active item and follows navigation", async ({ makerPage }) => {
    await makerPage.goto("/dashboard");
    await expect(indicator(makerPage)).toBeVisible({ timeout: 15_000 });
    await expectAlignedWith(makerPage, navItem(makerPage, "Marketplace"));

    await navItem(makerPage, "Transparency").click();
    await expect(makerPage).toHaveURL(/\/dashboard\/transparency$/);
    await expectAlignedWith(makerPage, navItem(makerPage, "Transparency"));

    await navItem(makerPage, "My Activity").click();
    await expect(makerPage).toHaveURL(/\/dashboard\/my-activity$/);
    await expectAlignedWith(makerPage, navItem(makerPage, "My Activity"));
  });
});
