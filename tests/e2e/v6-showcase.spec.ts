import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("project references, images and portfolio work", async ({ page }) => {
  // NEXO-SERVICES-CONSOLIDATION-01: the /servicios catalogue (and its #proyectos-referencia
  // block) was retired; the references live in the portfolio, and its link to services opens
  // the Home's cinematic gallery.
  await page.goto("/portafolio");
  await expect(page.getByRole("heading", { name: "Tecnología en contexto." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ORVENTI", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "LlevaKí App Delivery", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Estudio conceptual", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Casos de estudio reales." })).toBeVisible();
  const references = page.locator('[aria-labelledby="portfolio-reference-title"]');
  for (const image of await references.locator("img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  expect((await new AxeBuilder({ page }).include('[aria-labelledby="portfolio-reference-title"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.getByRole("link", { name: "Ver referencias en servicios" }).first().click();
  await expect(page).toHaveURL(/\/#servicios$/);
  await expect(page.locator("#servicios")).toBeInViewport();
});
