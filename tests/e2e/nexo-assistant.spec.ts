import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-ASSISTANT-V1 — asistente visual fijo con panel de WhatsApp.
 * El robot 3D (three.js) no forma parte de la carga inicial: el póster se ve desde el
 * principio y la escena se descarga con la primera interacción. Sin WebGL o con
 * movimiento reducido se queda el póster. El panel es un diálogo no modal.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const OPTIONS = [
  ["sitio-web", "Sitio web", "Hola, vi la página de Nexo Digital Studio y quiero cotizar un sitio web para mi negocio."],
  ["software", "Sistema web / software", "Hola, vi la página de Nexo Digital Studio y quiero cotizar un sistema web o software a medida."],
  ["app-movil", "Aplicación móvil", "Hola, vi la página de Nexo Digital Studio y quiero cotizar una aplicación móvil."],
  ["automatizacion-ia", "Automatización con IA", "Hola, vi la página de Nexo Digital Studio y quiero cotizar una automatización o solución con IA."],
  ["personalizado", "Consultoría / proyecto personalizado", "Hola, vi la página de Nexo Digital Studio y quiero hablar sobre un proyecto personalizado."],
] as const;

const reduced = (testInfo: TestInfo) => testInfo.project.use.reducedMotion === "reduce";

async function open(page: Page, path = "/") {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

const assistant = (page: Page) => page.locator("[data-nexo-assistant]");
const trigger = (page: Page) => assistant(page).getByRole("button", { name: /Nexo/ }).first();

function waText(href: string | null) {
  const url = new URL(href ?? "");
  expect(url.origin + url.pathname).toBe("https://wa.me/593984447960");
  return url.searchParams.get("text");
}

test.describe("NEXO-ASSISTANT-V1", () => {
  for (const path of ["/", "/servicios", "/portafolio", "/contacto"]) {
    test(`presente y fijo abajo a la derecha en ${path}`, async ({ page }) => {
      await open(page, path);
      await expect(assistant(page)).toHaveCount(1);
      const button = trigger(page);
      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute("aria-expanded", "false");
      await expect(button).toHaveAttribute("aria-haspopup", "dialog");
      const box = (await button.boundingBox())!;
      // Edges of the fixed-position area: interior pages reserve a scrollbar gutter on both
      // edges (scrollbar-gutter: stable both-edges), which also insets fixed elements.
      const [width, height] = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;pointer-events:none";
        document.body.append(probe);
        const rect = probe.getBoundingClientRect();
        probe.remove();
        return [rect.right, rect.bottom];
      });
      expect(width - (box.x + box.width)).toBeLessThanOrEqual(24);
      expect(height - (box.y + box.height)).toBeLessThanOrEqual(24);
      expect(await assistant(page).evaluate((node) => getComputedStyle(node).position)).toBe("fixed");
      // It lives outside <main> and outside the hero.
      expect(await assistant(page).evaluate((node) => Boolean(node.closest("main, [data-v6-hero]")))).toBe(false);
    });
  }

  test("carga inicial sin three.js: póster visible y escena diferida", async ({ page }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await open(page);
    await expect(assistant(page)).toHaveAttribute("data-scene", "poster");
    await expect(assistant(page).locator("canvas")).toHaveCount(0);
    const poster = assistant(page).locator("[data-nexo-assistant-poster]");
    await expect(poster).toBeVisible();
    await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(320);
    await expect(poster).toHaveAttribute("alt", "");
    // No WebGL context exists before the first interaction (three.js creates one when it runs).
    expect(await page.evaluate(() => document.querySelectorAll("canvas").length)).toBe(0);
    expect(scripts.length).toBeGreaterThan(0);
  });

  test("la escena 3D llega con la primera interacción, o se queda el póster", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await open(page);
    await page.mouse.move(200, 200);
    await page.mouse.wheel(0, 40);
    const webgl = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
    });
    if (reduced(testInfo) || !webgl) {
      await page.waitForTimeout(1500);
      await expect(assistant(page)).toHaveAttribute("data-scene", "poster");
      await expect(assistant(page).locator("canvas")).toHaveCount(0);
    } else {
      // While the page is still busy (just scrolled) the scene is not built yet: it waits for calm.
      await page.waitForTimeout(600);
      await expect(assistant(page)).toHaveAttribute("data-scene", "poster");
      await expect(assistant(page)).toHaveAttribute("data-scene", "ready", { timeout: 20_000 });
      await expect(assistant(page).locator("canvas")).toHaveCount(1);
      // The poster fades out only once the scene has drawn.
      await expect
        .poll(() => assistant(page).locator("[data-nexo-assistant-poster]").evaluate((img) => getComputedStyle(img).opacity))
        .toBe("0");
    }
    await expect(assistant(page).locator("[data-nexo-assistant-poster]")).toBeAttached();
    expect(errors).toEqual([]);
  });

  test("intención hacia el asistente (foco) monta la escena sin esperar", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido no hay escena 3D.");
    await open(page);
    const webgl = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl")));
    test.skip(!webgl, "Sin WebGL se queda el póster.");
    await trigger(page).focus();
    await expect(assistant(page)).not.toHaveAttribute("data-scene", "poster", { timeout: 1000 });
    await expect(assistant(page)).toHaveAttribute("data-scene", "ready", { timeout: 20_000 });
  });

  test("panel: título, cinco opciones y mensajes de WhatsApp predefinidos", async ({ page }) => {
    await open(page);
    await trigger(page).click();
    const dialog = page.getByRole("dialog", { name: "Hola, soy Nexo." });
    await expect(dialog).toBeVisible();
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true");
    await expect(trigger(page)).toHaveAttribute("aria-controls", "nexo-assistant-panel");
    await expect(assistant(page)).toHaveAttribute("data-state", "open");
    await expect(dialog).toContainText("¿Qué tipo de proyecto quieres cotizar?");
    const links = dialog.locator("[data-assistant-option]");
    await expect(links).toHaveCount(OPTIONS.length + 1);
    for (const [id, label, message] of OPTIONS) {
      const link = dialog.locator(`[data-assistant-option='${id}']`);
      await expect(link).toContainText(label);
      expect(waText(await link.getAttribute("href"))).toBe(message);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    const general = dialog.getByRole("link", { name: /Hablar por WhatsApp/ });
    await expect(general).toBeVisible();
    expect(waText(await general.getAttribute("href"))).toContain("Nexo Digital Studio");
    // The panel stays inside the viewport.
    const box = (await dialog.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  });

  test("una opción abre WhatsApp en una pestaña nueva con su mensaje", async ({ page, context }) => {
    await context.route("https://wa.me/**", (route) => route.fulfill({ status: 200, contentType: "text/plain", body: "WhatsApp" }));
    await open(page);
    await trigger(page).click();
    const [popup] = await Promise.all([
      context.waitForEvent("page"),
      page.locator("[data-assistant-option='app-movil']").click(),
    ]);
    expect(waText(popup.url())).toBe(OPTIONS[2][2]);
    await popup.close();
  });

  test("se cierra con el botón, con Escape y al pulsar fuera", async ({ page }) => {
    await open(page);
    const dialog = page.getByRole("dialog", { name: "Hola, soy Nexo." });

    await trigger(page).click();
    await expect(dialog).toBeFocused();
    await dialog.getByRole("button", { name: "Cerrar el asistente" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");

    await trigger(page).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();

    await trigger(page).click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(10, Math.round(page.viewportSize()!.height / 2));
    await expect(dialog).toHaveCount(0);
  });

  test("teclado: Enter abre, el foco entra en el panel y Tab recorre las opciones", async ({ page }) => {
    await open(page);
    await trigger(page).focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Hola, soy Nexo." });
    await expect(dialog).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Cerrar el asistente" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.locator("[data-assistant-option='sitio-web']")).toBeFocused();
    const outline = await dialog
      .locator("[data-assistant-option='sitio-web']")
      .evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(outline).not.toBe("none");
  });

  test("accesibilidad WCAG AA con el panel cerrado y abierto", async ({ page }) => {
    await open(page);
    let results = await new AxeBuilder({ page }).include("[data-nexo-assistant]").withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
    await trigger(page).click();
    await page.waitForTimeout(400);
    results = await new AxeBuilder({ page }).include("[data-nexo-assistant]").withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  });

  test("sin desbordamiento horizontal con el panel abierto", async ({ page }) => {
    await open(page);
    await trigger(page).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("no aparece en el panel de administración", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator("[data-nexo-assistant]")).toHaveCount(0);
  });
});

test.describe("NEXO-ASSISTANT-V1 con movimiento reducido", () => {
  test.use({ reducedMotion: "reduce" });

  test("se queda el póster: three.js no se descarga aunque haya interacción", async ({ page }) => {
    await open(page);
    await page.mouse.move(300, 300);
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(1500);
    await expect(assistant(page)).toHaveAttribute("data-scene", "poster");
    await expect(assistant(page).locator("canvas")).toHaveCount(0);
    await trigger(page).click();
    await expect(page.getByRole("dialog", { name: "Hola, soy Nexo." })).toBeVisible();
  });
});
