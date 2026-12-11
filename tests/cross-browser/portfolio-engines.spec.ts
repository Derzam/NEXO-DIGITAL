import { expect, test, type Page } from "@playwright/test";

/**
 * NDS-V5B-R1: comprobaciones específicas de motor (Chromium, Firefox, WebKit).
 * Tipografía, máscaras y filtros SVG, hojas adoptadas, intro, carrusel, teclado,
 * movimiento reducido, errores de consola y desbordamiento.
 */

// El script de Vercel Analytics solo existe en el despliegue; en local responde 404.
const IGNORED = [/_vercel\/insights/, /Failed to load resource: the server responded with a status of 404/];

function collectErrors(page: Page) {
  const errors: string[] = [];
  // Diagnóstico en el registro de CI: peticiones fallidas con la URL de la página en ese momento.
  page.on("requestfailed", (request) => console.log(`[requestfailed] ${request.url()} (${request.failure()?.errorText}) en ${page.url()}`));
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (!IGNORED.some((pattern) => pattern.test(text))) errors.push(`console: ${text}`);
  });
  return errors;
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test.describe("NDS-V5B-R1 portafolio por motor", () => {
  test("carga sin errores, con tipografía, filtro SVG y capturas", async ({ page }, testInfo) => {
    const errors = collectErrors(page);
    await page.goto("/portafolio");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("h1")).toHaveCount(1);
    const hero = page.locator("[data-pf-hero]");

    const family = await hero.locator("h1").evaluate((element) => getComputedStyle(element).fontFamily);
    expect(family.toLowerCase()).toContain("manrope");
    expect(await page.evaluate(() => document.fonts.status)).toBe("loaded");

    expect(await page.locator("#pf-ink-outline").count()).toBe(1);
    for (const image of await hero.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    }

    await page.waitForTimeout(1600);
    await testInfo.attach("hero", { body: await page.screenshot(), contentType: "image/png" });
    await page.locator("#proyectos").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await testInfo.attach("proyectos", { body: await page.screenshot(), contentType: "image/png" });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });

  test("la intro dura menos de un segundo y medio, no bloquea y no se repite", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/portafolio");
    const curtain = page.locator("[data-pf-curtain]");
    expect(await curtain.evaluate((element) => getComputedStyle(element).pointerEvents)).toBe("none");
    // Navegación y foco disponibles durante la intro.
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
    await expect(curtain).toBeHidden({ timeout: 1500 });

    await page.reload();
    expect(await curtain.evaluate((element) => getComputedStyle(element).display)).toBe("none");
    expect(await page.evaluate(() => document.adoptedStyleSheets.length)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test("navegación del cliente: la intro no se repite al volver y no deja errores", async ({ page }) => {
    const errors = collectErrors(page);
    // networkidle: las precargas de enlaces terminan antes de navegar (una precarga cancelada no es un fallo de la página).
    await page.goto("/portafolio", { waitUntil: "networkidle" });
    await expect(page.locator("[data-pf-curtain]")).toBeHidden({ timeout: 1500 });
    // NEXO-SERVICES-CONSOLIDATION-01: «Servicios» opens the Home's cinematic gallery.
    await page.locator('footer a[href="/#servicios"]').first().click();
    await expect(page).toHaveURL(/\/#servicios$/, { timeout: 15_000 });
    await expect(page.locator("#servicios")).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.locator("[data-pf-curtain]").evaluate((element) => getComputedStyle(element).display)).toBe("none");
    expect(errors).toEqual([]);
  });

  test("movimiento reducido: sin cortina ni animaciones en el hero", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/portafolio");
    expect(await page.locator("[data-pf-curtain]").evaluate((element) => getComputedStyle(element).display)).toBe("none");
    expect(await page.locator("[data-pf-hero]").evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("carrusel: cambios rápidos, foco, Escape y apertura sin recorte", async ({ page }) => {
    await page.goto("/portafolio");
    await page.locator("#proyectos").scrollIntoViewIfNeeded();
    const counter = page.locator("#proyectos [aria-live='polite']");
    const dots = ["01 ORVENTI", "02 LlevaKí App Delivery", "07 Centro Psicológico Dharma", "09 Estudio conceptual"];
    for (let i = 0; i < 7; i += 1) await page.getByRole("button", { name: dots[i % dots.length] }).click();
    await page.getByRole("button", { name: dots[1] }).click();
    await expect(counter).toContainText("LlevaKí");
    await expect(page.getByRole("button", { name: dots[1] })).toBeFocused();
    // Tras los cambios rápidos, la pista queda alineada con la referencia activa.
    const offset = () =>
      page.locator("#proyecto-llevaki").evaluate((slide) => Math.abs(slide.getBoundingClientRect().left - slide.parentElement!.getBoundingClientRect().left));
    await expect.poll(offset).toBeLessThanOrEqual(4);

    await page.keyboard.press("ArrowRight");
    await expect(counter).toContainText("LlevaKí Rider");
    await page.keyboard.press("ArrowLeft");
    await expect(counter).toContainText("LlevaKí App Delivery");

    const open = page.getByRole("button", { name: "Abrir la vista 3D de LlevaKí App Delivery" });
    await open.click();
    const close = page.getByRole("button", { name: "Cerrar la vista 3D de LlevaKí App Delivery" });
    await expect(close).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(1100);
    const bounds = await page.locator("#proyecto-llevaki [data-open]").evaluate((stage) => {
      const frame = stage.getBoundingClientRect();
      const parts = [...stage.querySelectorAll("span")].map((element) => element.getBoundingClientRect()).filter((rect) => rect.width > 0);
      return { left: Math.min(...parts.map((rect) => rect.left)) - frame.left, right: frame.right - Math.max(...parts.map((rect) => rect.right)) };
    });
    expect(bounds.left).toBeGreaterThanOrEqual(-2);
    expect(bounds.right).toBeGreaterThanOrEqual(-2);
    await close.press("Escape");
    await expect(open).toHaveAttribute("aria-pressed", "false");
    await expect(open).toBeFocused();
  });

  test("sin desbordamiento horizontal en los anchos de revisión", async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.endsWith("desktop"), "Recorre todos los anchos desde el proyecto de escritorio.");
    for (const [width, height] of [[375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/portafolio");
      expect(await overflow(page), `overflow a ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test("regresión rápida: Home, Servicios y Contacto cargan sin errores", async ({ page }) => {
    const errors = collectErrors(page);
    for (const path of ["/", "/servicios/sistemas-web", "/contacto"]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      expect(await overflow(page), `overflow en ${path}`).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
});
