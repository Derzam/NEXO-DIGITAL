import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// NEXO-V6-P2: previously the Home had product previews ([data-ui]) and a solutions tablist.
// The editorial Home keeps the same discovery paths as rows: a service preview row opens its
// service page, the sector rows open /soluciones, and the honest-portfolio wording stays.

test("service and solution rows support pointer, keyboard and route discovery", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('#servicios a[href="/servicios/sitios-corporativos"]').click();
  await expect(page).toHaveURL("/servicios/sitios-corporativos");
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
