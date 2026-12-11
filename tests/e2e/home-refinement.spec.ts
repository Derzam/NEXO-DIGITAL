import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// NEXO-V6-P2: previously the Home had product previews ([data-ui]) and a solutions tablist.
// The editorial Home keeps the same discovery paths as rows: a service preview row opens its
// service page, the sector rows open /soluciones, and the honest-portfolio wording stays.

test("service and solution rows support pointer, keyboard and route discovery", async ({
  page,
}) => {
  // Click once the page is hydrated and the row's scroll reveal has settled: the reveal
  // translates the row when it enters the viewport, so a click fired during Playwright's own
  // auto-scroll gets its pointerdown on the link and its pointerup beside it (no navigation).
  // The client navigation renders a dynamic route, so it gets a page-load budget under CI load.
  await page.goto("/", { waitUntil: "networkidle" });
  const serviceLink = page.locator('#servicios a[href="/servicios/sitios-corporativos"]');
  await serviceLink.scrollIntoViewIfNeeded();
  // NEXO-V6-P4-B: services are chapters of the cinematic gallery (each chapter lists its links).
  const serviceRow = page.locator("#servicios [data-sg-chapter]", {
    has: page.locator('a[href="/servicios/sitios-corporativos"]'),
  });
  await expect(serviceRow).not.toHaveAttribute("data-v6-r", "pending");
  await expect
    .poll(() => serviceRow.evaluate((row) => row.getAnimations({ subtree: true }).length))
    .toBe(0);
  await serviceLink.click();
  await expect(page).toHaveURL("/servicios/sitios-corporativos", { timeout: 15_000 });
  await page.goto("/");
  await expect(
    page.locator("[data-v6-project='estudio-conceptual']"),
  ).toContainText("no es un cliente ni un producto entregado");
  const solutions = page.locator("#soluciones");
  const rows = solutions.getByRole("listitem");
  expect(await rows.count()).toBeGreaterThanOrEqual(4);
  for (const link of await solutions.getByRole("link").all()) {
    await expect(link).toHaveAttribute("href", "/soluciones");
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(24);
  }
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  const first = solutions.getByRole("link").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/soluciones");
});
