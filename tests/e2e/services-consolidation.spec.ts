import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-SERVICES-CONSOLIDATION-01 — the Home's cinematic gallery (#servicios) is the only general
 * Services presentation. The old /servicios catalogue answers with a permanent 308 to /#servicios;
 * the nine /servicios/[slug] pages stay. Every general «Servicios» link points at /#servicios.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const SLUGS = ["landing-pages", "sitios-corporativos", "sistemas-web", "aplicaciones-moviles", "inteligencia-artificial", "automatizacion", "auditoria-qa", "seo", "integraciones"];
const desktop = (testInfo: TestInfo) => (testInfo.project.use.viewport?.width ?? 1440) >= 1100;

async function quiet(page: Page) {
  await page.route("**/_vercel/insights/script.js", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
}

/** The gallery is on screen and stays there once the page has hydrated and settled. */
async function landedOnServices(page: Page) {
  await expect(page).toHaveURL(/\/#servicios$/);
  await expect(page.locator("#servicios")).toBeInViewport();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(600);
  await expect(page.locator("#servicios")).toBeInViewport();
  await expect(page.locator("#servicios a[href^='/servicios/']")).toHaveCount(9);
}

test.describe("NEXO-SERVICES-CONSOLIDATION-01", () => {
  test("/servicios responde 308 hacia /#servicios; /servicios/[slug] no se redirige", async ({ request }) => {
    const root = await request.get("/servicios", { maxRedirects: 0 });
    expect(root.status()).toBe(308);
    expect(new URL(root.headers()["location"], "http://x").pathname + new URL(root.headers()["location"], "http://x").hash).toBe("/#servicios");
    // Trailing slash: Next normalises it first, then the same 308. No loop, ends on the Home.
    const slash = await request.get("/servicios/", { maxRedirects: 0 });
    expect([308, 301]).toContain(slash.status());
    const followed = await request.get("/servicios/", { maxRedirects: 3 });
    expect(followed.status()).toBe(200);
    for (const slug of SLUGS) {
      const response = await request.get(`/servicios/${slug}`, { maxRedirects: 0 });
      expect(response.status(), slug).toBe(200);
    }
    expect((await request.get("/servicios/no-existe", { maxRedirects: 0 })).status()).toBe(404);
  });

  test("acceso directo a /servicios: llega a la galería y el ancla se mantiene tras la hidratación", async ({ page }) => {
    await quiet(page);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto("/servicios");
    expect(response?.status()).toBe(200);
    expect(response?.request().redirectedFrom()?.url()).toMatch(/\/servicios$/);
    await landedOnServices(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    expect(errors).toEqual([]);
  });

  test("tras llegar por la redirección, los anclajes de la Home, Atrás y Adelante siguen funcionando", async ({ page }, testInfo) => {
    await quiet(page);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/servicios");
    await landedOnServices(page);
    const section = async (name: string) => {
      if (desktop(testInfo)) {
        await page.getByRole("navigation", { name: "Secciones de la página", exact: true }).getByRole("link", { name, exact: true }).click();
      } else {
        await page.getByText("Menú", { exact: true }).click();
        await page.getByRole("navigation", { name: "Secciones de la página, menú" }).getByRole("link", { name, exact: true }).click();
        await expect(page.locator("details[open]")).toHaveCount(0);
      }
    };
    // Next.js keeps the landing hash in its canonical URL: an anchor link must not append a second one.
    await section("Laboratorio");
    await expect(page).toHaveURL(/\/#laboratorio$/);
    await expect(page.locator("#laboratorio")).toBeInViewport();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
    await section("Servicios");
    await landedOnServices(page);
    // The current anchor again: the page returns to it.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
    await page.locator("#inicio").getByRole("link", { name: "Explorar servicios" }).click();
    await landedOnServices(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/#laboratorio$/);
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    await page.goForward();
    await expect(page).toHaveURL(/\/#servicios$/);
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    // A real page from here, and back to the Home.
    await section("Portafolio");
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.locator("header[data-proposal]")).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/\/#servicios$/);
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Home → Servicios desde la navegación y desde «Explorar servicios»", async ({ page }, testInfo) => {
    await quiet(page);
    await page.goto("/", { waitUntil: "networkidle" });
    if (desktop(testInfo)) {
      await page.getByRole("navigation", { name: "Secciones de la página", exact: true }).getByRole("link", { name: "Servicios", exact: true }).click();
    } else {
      await page.getByText("Menú", { exact: true }).click();
      const menu = page.getByRole("navigation", { name: "Secciones de la página, menú" });
      // Listed once: the section of this page (no second «Servicios» under «Páginas»).
      await expect(menu.getByRole("link", { name: "Servicios", exact: true })).toHaveCount(1);
      await menu.getByRole("link", { name: "Servicios", exact: true }).click();
      await expect(page.locator("details[open]")).toHaveCount(0);
    }
    await landedOnServices(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }));
    await page.locator("#inicio").getByRole("link", { name: "Explorar servicios" }).click();
    await landedOnServices(page);
  });

  test("Home → Portafolio → Servicios, con Atrás y Adelante", async ({ page }, testInfo) => {
    await quiet(page);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/", { waitUntil: "networkidle" });
    if (desktop(testInfo)) {
      await page.getByRole("navigation", { name: "Secciones de la página", exact: true }).getByRole("link", { name: "Portafolio", exact: true }).click();
    } else {
      await page.getByText("Menú", { exact: true }).click();
      await page.getByRole("navigation", { name: "Secciones de la página, menú" }).getByRole("link", { name: "Portafolio", exact: true }).click();
    }
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.locator("header[data-proposal]")).toHaveCount(1);
    await page.waitForLoadState("networkidle");
    if (desktop(testInfo)) {
      await page.getByRole("navigation", { name: "Navegación principal", exact: true }).getByRole("link", { name: "Servicios", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Abrir menú" }).click();
      await page.getByRole("navigation", { name: "Navegación móvil", exact: true }).getByRole("link", { name: "Servicios", exact: true }).click();
    }
    await landedOnServices(page);
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);

    await page.goBack();
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.locator("header[data-proposal]")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/\/#servicios$/);
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    await expect(page.locator("#servicios")).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test("páginas de servicio: migas, «Todos los servicios» y estado activo de la cabecera", async ({ page }, testInfo) => {
    await quiet(page);
    await page.goto("/servicios/seo");
    const crumbs = page.getByRole("navigation", { name: "Ruta de navegación" });
    await expect(crumbs.getByRole("link", { name: "Servicios", exact: true })).toHaveAttribute("href", "/#servicios");
    await expect(page.getByRole("link", { name: "Todos los servicios", exact: true })).toHaveAttribute("href", "/#servicios");
    if (desktop(testInfo)) {
      const nav = page.getByRole("navigation", { name: "Navegación principal", exact: true });
      await expect(nav.getByRole("link", { name: "Servicios", exact: true })).toHaveAttribute("aria-current", "location");
      await page.goto("/soluciones");
      await expect(nav.getByRole("link", { name: "Servicios", exact: true })).not.toHaveAttribute("aria-current", /.+/);
      await expect(nav.getByRole("link", { name: "Soluciones", exact: true })).toHaveAttribute("aria-current", "page");
    }
    await page.goto("/servicios/seo");
    await crumbs.getByRole("link", { name: "Servicios", exact: true }).click();
    await landedOnServices(page);
  });

  test("ningún enlace del sitio apunta al antiguo /servicios", async ({ page }) => {
    await quiet(page);
    for (const path of ["/", "/soluciones", "/portafolio", "/nosotros", "/blog", "/contacto", "/servicios/sistemas-web"]) {
      await page.goto(path);
      const stale = await page.locator("a[href]").evaluateAll((links) =>
        links.map((link) => link.getAttribute("href")!).filter((href) => /^\/servicios\/?(#.*)?$/.test(href)),
      );
      expect(stale, path).toEqual([]);
    }
  });

  test("la galería tras la redirección cumple WCAG AA", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440" && testInfo.project.name !== "mobile-390", "Axe en un escritorio y un móvil.");
    await quiet(page);
    await page.goto("/servicios");
    await landedOnServices(page);
    await page.waitForFunction(() =>
      document.getAnimations().every((animation) => animation.playState !== "running" || !Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))),
    );
    const result = await new AxeBuilder({ page }).include("#servicios").withTags(WCAG).analyze();
    expect(result.violations).toEqual([]);
  });
});
