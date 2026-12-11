import { expect, test } from "@playwright/test";

// NEXO-SERVICES-CONSOLIDATION-01: the guide stays on /soluciones; the /servicios catalogue was retired.
for (const route of ["/soluciones"]) {
  test(`V5 guide connects goals to service detail pages: ${route}`, async ({ page }) => {
    await page.goto(route);
    const guide = page.getByRole("region", { name: "No necesitas elegir una tecnología. Empieza por tu objetivo." });
    await expect(guide).toBeVisible();
    await expect(guide.locator(".nds-decision-card")).toHaveCount(3);
    await expect(guide.getByRole("link", { name: "Explorar sitios web" })).toHaveAttribute("href", "/servicios/sitios-corporativos");
    await expect(guide.getByRole("link", { name: "Explorar sistemas" })).toHaveAttribute("href", "/servicios/sistemas-web");
    await expect(guide.getByRole("link", { name: "Explorar automatización" })).toHaveAttribute("href", "/servicios/automatizacion");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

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
