import { expect, test, type Locator, type Page } from "@playwright/test";

// NEXO-V6-P2: the Home now uses the editorial nav (native <details> menu) and the
// interior routes keep the global header with its sheet menu. The previous single test
// is split so both menus stay covered at 375 × 667: the Home hero and its menu on "/",
// the global sheet menu on an interior route (/nosotros), with the same geometry checks.

async function withinViewport(element: Locator, minSize = 0) {
  await expect(element).toBeVisible();
  const box = await element.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(375);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(667);
  expect(box!.width).toBeGreaterThanOrEqual(minSize);
  expect(box!.height).toBeGreaterThanOrEqual(minSize);
  return box!;
}

async function quiet(page: Page) {
  await page.route("**/_vercel/insights/script.js", route => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
}

test("375 × 667: Home hero and editorial menu remain usable", async ({ page }, testInfo) => {
  await quiet(page);
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const hero = page.locator("#inicio");
  const title = hero.getByRole("heading", { level: 1 });
  const primary = hero.getByRole("link", { name: /Cotizar proyecto/ });
  const secondary = hero.getByRole("link", { name: "Explorar servicios", exact: true });
  const menu = page.getByText("Menú", { exact: true });
  const header = await page.locator("header").first().boundingBox();
  expect(header).not.toBeNull();

  const titleBox = await withinViewport(title);
  const primaryBox = await withinViewport(primary, 44);
  const secondaryBox = await withinViewport(secondary, 44);
  await withinViewport(menu, 44);
  expect(titleBox.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  expect(titleBox.y + titleBox.height).toBeLessThanOrEqual(Math.min(primaryBox.y, secondaryBox.y));
  for (const link of [primary, secondary]) {
    expect(await link.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return hit !== null && element.contains(hit);
    })).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.screenshot({ path: testInfo.outputPath("hero-375.png"), animations: "disabled" });

  await menu.tap();
  const panel = page.getByRole("navigation", { name: "Secciones de la página, menú" });
  await expect(panel).toBeVisible();
  const links = panel.getByRole("link");
  // POSTMERGE-01: every destination, each once («Portafolio» is the /portafolio page, listed
  // under «Páginas»; it no longer doubles as an in-page anchor).
  const names = (await links.allTextContents()).map((text) => text.replace(/\s*\(abre WhatsApp.*\)$/, "").trim());
  // NEXO-SERVICES-CONSOLIDATION-01: «Servicios» is a section of this page only (the /servicios
  // catalogue was retired), so it is listed once, under «En esta página».
  expect(names).toEqual([
    "Servicios", "Laboratorio", "Proceso", "Contacto",
    "Soluciones", "Portafolio", "Nosotros", "Blog", "Contacto",
    "Cotizar proyecto",
  ]);
  await expect(panel.getByRole("link", { name: "Portafolio", exact: true })).toHaveAttribute("href", "/portafolio");
  const count = await links.count();
  // The panel scrolls when it is taller than the viewport: order and size are read in one
  // pass, then every entry is scrolled into view and must fit inside the viewport.
  const boxes = await links.evaluateAll(all => all.map(link => { const r = link.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
  for (let i = 0; i < count; i++) {
    await links.nth(i).scrollIntoViewIfNeeded();
    await withinViewport(links.nth(i), 44);
  }
  await page.screenshot({ path: testInfo.outputPath("home-menu-375.png"), animations: "disabled" });
  await menu.tap();
  await expect(panel).toBeHidden();
  await menu.tap();
  await expect(panel.getByRole("link", { name: "Servicios", exact: true })).toHaveAttribute("href", "#servicios");
  await panel.getByRole("link", { name: "Servicios", exact: true }).tap();
  await expect(page).toHaveURL(/\/#servicios$/);
  await expect(panel).toBeHidden();
  await expect(page.locator("#servicios")).toBeInViewport();
});

test("375 × 667: interior header and sheet menu remain usable", async ({ page }, testInfo) => {
  await quiet(page);
  await page.goto("/nosotros");
  await page.evaluate(() => document.fonts.ready);
  const menu = page.getByRole("button", { name: "Abrir menú" });
  const headerContact = page.getByRole("link", { name: "Escribir por WhatsApp" });
  await withinViewport(menu, 44);
  await withinViewport(headerContact, 44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);

  await menu.tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await withinViewport(dialog.getByRole("button", { name: "Cerrar menú" }), 44);
  const links = dialog.getByRole("navigation", { name: "Navegación móvil" }).getByRole("link");
  await expect(links).toHaveCount(7);
  let previousBottom = 0;
  for (let i = 0; i < 7; i++) {
    const box = await withinViewport(links.nth(i), 44);
    expect(box.y).toBeGreaterThanOrEqual(previousBottom);
    previousBottom = box.y + box.height;
  }
  const quote = await withinViewport(dialog.getByRole("link", { name: "Cotizar proyecto" }), 44);
  expect(quote.y).toBeGreaterThanOrEqual(previousBottom);
  expect(quote.y + quote.height).toBeLessThanOrEqual(667 - 16);
  await page.screenshot({ path: testInfo.outputPath("menu-375.png"), animations: "disabled" });
  await dialog.getByRole("button", { name: "Cerrar menú" }).tap();
  await expect(dialog).toBeHidden();
  await menu.tap();
  await expect(dialog).toBeVisible();
  await links.filter({ hasText: "Servicios" }).tap();
  await expect(page).toHaveURL(/\/#servicios$/);
  await expect(dialog).toBeHidden();
  await expect(page.locator("#servicios")).toBeInViewport();
});
