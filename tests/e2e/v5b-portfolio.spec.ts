import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const noHorizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe("NDS-V5B portafolio editorial", () => {
  test("hero editorial: nombre accesible, CTA y ausencia de maquetas en el hero", async ({ page }, testInfo) => {
    await page.goto("/portafolio");
    const hero = page.locator("[data-pf-hero]");
    const title = hero.getByRole("heading", { level: 1 });
    await expect(title).toHaveAccessibleName("Portafolio de Nexo Digital Studio");
    await expect(title).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(hero.getByText("Ideas que se transforman en experiencias digitales.")).toBeVisible();
    await expect(hero.getByText("Diseñamos y desarrollamos sitios web, plataformas y soluciones de software", { exact: false })).toBeVisible();
    // Solo el hero queda libre de maquetas. El carrusel conserva sus referencias visuales.
    await expect(hero.locator("figure, img")).toHaveCount(0);
    await expect(hero.getByRole("navigation", { name: "Índice del portafolio" }).getByRole("link")).toHaveCount(9);

    const explore = hero.getByRole("link", { name: "Explorar proyectos" });
    const contact = hero.getByRole("link", { name: "Cuéntanos tu idea" });
    await expect(explore).toHaveAttribute("href", "#proyectos");
    await expect(contact).toHaveAttribute("href", "/contacto");
    const width = testInfo.project.use.viewport!.width;
    for (const cta of [explore, contact, title]) {
      const box = (await cta.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    }

    await explore.click();
    await expect(page).toHaveURL(/#proyectos$/);
    await expect(page.getByRole("heading", { name: "Tecnología en contexto." })).toBeInViewport();
    await page.goto("/portafolio");
    await page.locator("[data-pf-hero]").getByRole("link", { name: "Cuéntanos tu idea" }).click();
    await expect(page).toHaveURL("/contacto");
  });

  test("el índice del hero lleva a cada referencia", async ({ page }) => {
    await page.goto("/portafolio");
    const index = page.getByRole("navigation", { name: "Índice del portafolio" });
    await expect(index.getByRole("link")).toHaveCount(9);
    // El anclaje histórico #proyecto-llevaki se conserva para LlevaKí App Delivery.
    await index.getByRole("link", { name: /LlevaKí App Delivery/ }).click();
    await expect(page).toHaveURL(/#proyecto-llevaki$/);
    await expect(page.getByRole("heading", { name: "LlevaKí App Delivery", exact: true })).toBeInViewport();
  });

  test("carrusel 3D utilizable con teclado y sin perder la información", async ({ page }) => {
    await page.goto("/portafolio");
    const carousel = page.getByRole("region", { name: "Referencias del portafolio" });
    const slides = carousel.locator("article");
    await expect(slides).toHaveCount(9);
    for (const name of ["ORVENTI", "LlevaKí App Delivery", "LlevaKí Rider", "LlevaKí Negocios", "LlevaKí Sitio web", "Mouly Inventarios", "Centro Psicológico Dharma", "Sweets by Kate", "Estudio conceptual"])
      await expect(carousel.getByRole("heading", { name, exact: true })).toBeAttached();

    const counter = page.locator("#proyectos [aria-live='polite']");
    await expect(counter).toContainText("01");
    const previous = page.getByRole("button", { name: "Referencia anterior" });
    const next = page.getByRole("button", { name: "Referencia siguiente" });
    await expect(previous).toBeDisabled();

    await expect(counter).toContainText("09");
    await page.getByRole("button", { name: "02 LlevaKí App Delivery" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "02 LlevaKí App Delivery" })).toHaveAttribute("aria-current", "true");
    await expect(counter).toContainText("LlevaKí App Delivery");
    await page.keyboard.press("ArrowRight");
    await expect(counter).toContainText("LlevaKí Rider");
    await page.keyboard.press("ArrowLeft");
    await expect(counter).toContainText("LlevaKí App Delivery");
    await page.getByRole("button", { name: "08 Sweets by Kate" }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowRight");
    await expect(counter).toContainText("Estudio conceptual");
    await expect(next).toBeDisabled();

    const toggle = page.getByRole("button", { name: "Abrir la vista 3D de ORVENTI" });
    await toggle.focus();
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Enter");
    const close = page.getByRole("button", { name: "Cerrar la vista 3D de ORVENTI" });
    await expect(close).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Abrir la vista 3D de ORVENTI" })).toHaveAttribute("aria-pressed", "false");

    const orventi = page.locator("#proyecto-orventi");
    await expect(orventi.getByText("Captura del entorno Demo, con datos de prueba.")).toBeAttached();
    await expect(orventi.getByRole("link", { name: "Solicitar un sistema similar" })).toHaveAttribute("href", /^https:\/\/wa\.me\/593984447960\?text=/);
    await expect(page.locator("#proyecto-llevaki").getByText("se reemplazaron por marcadores neutros", { exact: false })).toBeAttached();
  });

  test("el carrusel responde al tacto con desplazamiento nativo", async ({ page }, testInfo) => {
    test.skip(!testInfo.project.use.hasTouch, "Solo en proyectos táctiles.");
    await page.goto("/portafolio");
    const track = page.getByRole("region", { name: "Referencias del portafolio" });
    await track.scrollIntoViewIfNeeded();
    await track.evaluate((element) => element.scrollTo({ left: element.clientWidth, behavior: "instant" }));
    await expect(page.locator("#proyectos [aria-live='polite']")).toContainText("LlevaKí App Delivery");
    await page.getByRole("button", { name: "Abrir la vista 3D de LlevaKí App Delivery" }).tap();
    await expect(page.getByRole("button", { name: "Cerrar la vista 3D de LlevaKí App Delivery" })).toHaveAttribute("aria-pressed", "true");
  });

  test("soluciones, metodología y CTA comercial conservan sus recorridos", async ({ page }) => {
    await page.goto("/portafolio");
    const solutions = page.getByRole("region", { name: "Del reto a la solución adecuada." });
    await expect(solutions.getByRole("listitem")).toHaveCount(4);
    for (const [name, href] of [
      ["Explorar sitios web", "/servicios/sitios-corporativos"],
      ["Explorar sistemas web", "/servicios/sistemas-web"],
      ["Explorar aplicaciones móviles", "/servicios/aplicaciones-moviles"],
      ["Explorar automatización", "/servicios/automatizacion"],
    ]) await expect(solutions.getByRole("link", { name })).toHaveAttribute("href", href);

    const method = page.getByRole("region", { name: "Un proceso claro, de la idea a la entrega." });
    for (const verb of ["Analizamos", "Diseñamos", "Desarrollamos", "Validamos"]) await expect(method.getByRole("heading", { name: verb, exact: true })).toBeVisible();
    await expect(page.getByText("Esta sección permanece en preparación hasta contar con material real y autorización de publicación.")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Lo que sigue/ })).toBeVisible();
    expect(await noHorizontalOverflow(page)).toBe(true);
  });

  test("accesibilidad WCAG AA sin infracciones en la página completa", async ({ page }) => {
    await page.goto("/portafolio");
    await page.waitForTimeout(2600);
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  });

  test("sin desbordamiento horizontal en los anchos de revisión", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Recorre todos los anchos desde un único proyecto.");
    for (const width of [375, 390, 430, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await page.goto("/portafolio");
      expect(await noHorizontalOverflow(page), `overflow a ${width}px`).toBe(true);
      const box = (await page.locator("[data-pf-hero]").getByRole("link", { name: "Explorar proyectos" }).boundingBox())!;
      expect(box.x + box.width, `CTA dentro del viewport a ${width}px`).toBeLessThanOrEqual(width);
    }
  });

  test("la intro se omite con movimiento reducido y no se repite en la sesión", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Comportamiento de escritorio.");
    await page.goto("/portafolio");
    const curtain = page.locator("[data-pf-curtain]");
    expect(await curtain.evaluate((element) => getComputedStyle(element).pointerEvents)).toBe("none");
    await expect(curtain).toBeHidden({ timeout: 4000 });
    await page.reload();
    expect(await curtain.evaluate((element) => getComputedStyle(element).display)).toBe("none");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    expect(await curtain.evaluate((element) => getComputedStyle(element).display)).toBe("none");
    const running = await page.locator("[data-pf-hero]").evaluate((element) => element.getAnimations({ subtree: true }).length);
    expect(running).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("conserva noindex del portafolio", async ({ page }) => {
    await page.goto("/portafolio");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
  });
});
