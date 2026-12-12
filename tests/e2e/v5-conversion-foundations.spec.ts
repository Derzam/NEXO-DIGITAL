import { expect, test } from "@playwright/test";

test("la galería conserva el descubrimiento de sitios, sistemas y automatización", async ({ page, request }) => {
  await page.goto("/#servicios");
  const gallery = page.locator("#servicios");
  await expect(gallery).toBeInViewport();
  for (const slug of ["sitios-corporativos", "sistemas-web", "automatizacion"]) {
    const path = `/servicios/${slug}`;
    await expect(gallery.locator(`a[href="${path}"]`)).toHaveCount(1);
    expect((await request.get(path, { maxRedirects: 0 })).status()).toBe(200);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("V5 portfolio distinguishes references from verified client outcomes", async ({ page }) => {
  await page.goto("/portafolio");
  await expect(page.getByRole("heading", { name: "Qué observar en una solución digital." })).toBeVisible();
  await expect(page.getByText("Las capturas muestran interfaces reales y no acreditan métricas ni resultados comerciales.", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "ORVENTI" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "LlevaKí App Delivery" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Estudio conceptual" })).toBeVisible();
});

test("V5 pending blog offers useful service links without publishing fictional posts", async ({ page }) => {
  await page.goto("/blog");
  const links = page.getByRole("navigation", { name: "Guías de servicios" });
  await expect(links.getByRole("link")).toHaveCount(3);
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("V5 quotation context is available without modifying the contact form", async ({ page }) => {
  await page.goto("/contacto");
  await expect(page.getByRole("heading", { name: "Para conversar con mayor claridad" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Preparar solicitud por WhatsApp" })).toBeVisible();
});
