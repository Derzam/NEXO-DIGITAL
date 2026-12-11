import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-V6-P3 — refinamiento comercial de la Home (/).
 * Sin la franja de datos del hero, «Medidas de esta página» sustituida por
 * «Nuestros estándares de desarrollo», «Material» renombrada «Proyectos destacados»
 * y textos sin jerga de pruebas ni de implementación. El hero, el ratón (K0–K4),
 * el Laboratorio y el resto de secciones se cubren en nexo-v6-home y nexo-v6-prototype.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const STANDARDS = [
  ["Alto rendimiento", "Experiencias optimizadas para una navegación rápida."],
  ["Seguridad", "Buenas prácticas de protección de sistemas e información."],
  ["Diseño adaptable", "Interfaces pensadas para distintos dispositivos."],
  ["Escalabilidad", "Soluciones preparadas para evolucionar."],
  ["Accesibilidad", "Experiencias digitales claras e inclusivas."],
  ["Ingeniería de software", "Arquitectura sólida y código mantenible."],
] as const;
/** Wording of internal documentation or of the test setup that must not reach clients. */
const INTERNAL = [
  "Medidas de esta página",
  "pruebas automáticas",
  "Next.js",
  "Chromium",
  "WebKit",
  "RLS",
  "Este sitio",
  "sin envío automático",
  "Datos del estudio",
  "Referencias reales",
  "Comprobables en el repositorio",
  "Familias tipográficas",
];

const reduced = (testInfo: TestInfo) => testInfo.project.use.reducedMotion === "reduce";

async function openHome(page: Page) {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

/** Scrolls a section into view and waits for the `data-v6-r` reveals to settle. */
async function settle(page: Page, selector: string) {
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => undefined))));
}

test.describe("NEXO-V6-P3 · Home comercial", () => {
  test("el hero ya no tiene la franja de datos y termina en sus CTA", async ({ page }) => {
    await openHome(page);
    const hero = page.locator("#inicio");
    await expect(hero.locator("ul")).toHaveCount(0);
    await expect(page.locator("[data-v6-avoid='strip']")).toHaveCount(0);
    for (const text of ["01 · Base", "02 · Hacemos", "03 · Este sitio", "04 · Cotización"]) {
      await expect(hero).not.toContainText(text);
    }
    // Protegidos: H1, CTA y escena del ratón siguen en su sitio.
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    await expect(hero.getByRole("link", { name: /Cotizar proyecto/ })).toBeVisible();
    await expect(hero.getByRole("link", { name: "Explorar servicios" })).toBeVisible();
    await expect(hero.locator("[data-v6-stage]")).toHaveCount(1);
  });

  test("transición natural: Servicios empieza poco después de las CTA, sin franja vacía", async ({ page }) => {
    await openHome(page);
    const gap = await page.evaluate(() => {
      const ctas = document.querySelector("#inicio [data-v6-avoid='cta']")!.getBoundingClientRect();
      const services = document.querySelector("#servicios")!.getBoundingClientRect();
      return Math.round(services.top - ctas.bottom);
    });
    expect(gap).toBeGreaterThanOrEqual(24);
    expect(gap).toBeLessThanOrEqual(160);
  });

  test("el ratón vuelve exactamente a K0 al regresar al inicio", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido no hay producto viajero.");
    await openHome(page);
    const product = page.locator("[data-v6-product]");
    await expect(product).toBeVisible();
    const box = async () => product.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return [rect.x, rect.y, rect.width].map(Math.round);
    });
    const k0 = await box();
    // K0 sits on its stage in the hero.
    const stage = await page.locator("[data-v6-stage]").boundingBox();
    expect(stage).not.toBeNull();
    expect(Math.abs(k0[0] + k0[2] / 2 - (stage!.x + stage!.width / 2))).toBeLessThan(24);
    for (const y of [300, 900, 1800, 600, 0]) {
      await page.evaluate((value) => window.scrollTo(0, value), y);
      await page.waitForTimeout(350);
    }
    // The product eases towards its target; Firefox settles a few frames later than Chromium.
    await expect
      .poll(async () => {
        const back = await box();
        return Math.max(...back.map((value, index) => Math.abs(value - k0[index])));
      }, { timeout: 5_000 })
      .toBeLessThanOrEqual(2);
  });

  test("«Nuestros estándares de desarrollo» sustituye a las medidas técnicas", async ({ page }) => {
    await openHome(page);
    const section = page.locator("section#estandares");
    await expect(section).toHaveCount(1);
    await expect(section.getByText(/Nuestros estándares de desarrollo$/)).toBeVisible();
    await expect(section.getByRole("heading", { level: 2 })).toHaveAccessibleName(
      "Diseñamos para destacar. Desarrollamos para durar.",
    );
    await expect(section).toContainText("Cada proyecto combina diseño, ingeniería y atención a los detalles.");
    const items = section.locator("[data-v6-standard]");
    await expect(items).toHaveCount(6);
    for (const [index, [title, text]] of STANDARDS.entries()) {
      await expect(items.nth(index).getByRole("heading", { level: 3 })).toHaveText(title);
      await expect(items.nth(index)).toContainText(text);
    }
    // Sin certificaciones ni cifras: los principios no prometen sellos ni resultados.
    await expect(section).not.toContainText(/certifica|ISO|WCAG|\d+ ?%/i);
    await expect(page.locator("dl")).toHaveCount(0);
    // Sigue justo después del proceso de trabajo.
    const order = await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-v6-root] > section"), (node) => node.id),
    );
    expect(order.indexOf("estandares")).toBe(order.indexOf("metodologia") + 1);
  });

  test("«Proyectos destacados» con mensaje comercial y enlaces al portafolio", async ({ page }) => {
    await openHome(page);
    const section = page.locator("section#portafolio");
    await expect(section.getByText(/^04\s*Proyectos destacados$/)).toBeVisible();
    await expect(section.getByRole("heading", { level: 2 })).toHaveAccessibleName(
      "Transformamos ideas en soluciones digitales.",
    );
    await expect(section).toContainText("Explora algunos de los proyectos desarrollados por Nexo Digital Studio.");
    // NEXO-V6-P4-A: las filas pasan a ser las hojas de las cuatro carpetas (las nueve referencias).
    const rows = section.locator("[data-v6-project]");
    await expect(rows).toHaveCount(9);
    for (const id of ["orventi", "llevaki", "llevaki-rider", "llevaki-negocios", "llevaki-web", "mouly-inventarios", "centro-psicologico-dharma", "sweets-by-kate", "estudio-conceptual"]) {
      await expect(section.locator(`[data-v6-project='${id}']`)).toHaveAttribute("href", `/portafolio#proyecto-${id}`);
    }
    // Las aclaraciones honestas de cada referencia se mantienen.
    await expect(section.locator("[data-v6-project='orventi']")).toContainText("entorno Demo");
    await expect(section.locator("[data-v6-project='estudio-conceptual']")).toContainText("no es un cliente ni un producto entregado");
    await expect(section.getByRole("link", { name: "Ver el portafolio completo →", exact: true })).toHaveAttribute("href", "/portafolio");
  });

  test("auditoría de textos: sin jerga interna, conservando la información para el cliente", async ({ page }) => {
    await openHome(page);
    const text = await page.locator("[data-v6-root]").innerText();
    for (const phrase of INTERNAL) expect(text, phrase).not.toContain(phrase);
    // Información relevante que se conserva: revisión de WhatsApp, moderación y consentimiento.
    await expect(page.locator("#contacto")).toContainText("para que lo revises y decidas enviarlo");
    await expect(page.locator("#resenas")).toContainText("Solo se publican reseñas con consentimiento");
    await expect(page.locator("#laboratorio")).toContainText("no a un cliente");
  });

  test("accesibilidad WCAG AA de las secciones nuevas y renombradas", async ({ page }) => {
    await openHome(page);
    for (const selector of ["#inicio", "#portafolio", "#estandares"]) {
      await settle(page, selector);
      const results = await new AxeBuilder({ page }).include(selector).withTags(WCAG).analyze();
      expect(results.violations, selector).toEqual([]);
    }
  });
});

test.describe("NEXO-V6-P3 sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("los estándares y los proyectos destacados están en el HTML del servidor", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("section#estandares [data-v6-standard]")).toHaveCount(6);
    await expect(page.locator("section#portafolio [data-v6-project]")).toHaveCount(9);
    await expect(page.locator("[data-v6-avoid='strip']")).toHaveCount(0);
  });
});
