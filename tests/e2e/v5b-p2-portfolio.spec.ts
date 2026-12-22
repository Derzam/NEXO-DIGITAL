import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-V5B-P2: catálogo ampliado a nueve referencias, variantes de presentación,
 * filtros por categoría, anclajes, CTA verificados, privacidad de recursos y
 * recorrido Home → Portafolio → Home.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const CATALOG = [
  { id: "orventi", name: "ORVENTI", presentation: "desktop-system", filter: "sistemas", image: "orventi.webp" },
  { id: "llevaki", name: "LlevaKí App Delivery", presentation: "mobile-app", filter: "apps", image: "llevaki-delivery.webp" },
  { id: "llevaki-rider", name: "LlevaKí Rider", presentation: "mobile-app", filter: "apps", image: "llevaki-rider.webp" },
  { id: "llevaki-negocios", name: "LlevaKí Negocios", presentation: "mobile-app", filter: "apps", image: "llevaki-negocios.webp" },
  { id: "llevaki-web", name: "LlevaKí Sitio web", presentation: "website", filter: "sitios-web", image: "llevaki-web.webp" },
  { id: "mouly-inventarios", name: "Mouly Inventarios", presentation: "mobile-app", filter: "apps", image: "mouly-inventarios.webp" },
  { id: "centro-psicologico-dharma", name: "Centro Psicológico Dharma", presentation: "website", filter: "sitios-web", image: "centro-psicologico-dharma.webp" },
  { id: "sweets-by-kate", name: "Sweets by Kate", presentation: "website", filter: "sitios-web", image: "sweets-by-kate.webp" },
  { id: "estudio-conceptual", name: "Estudio conceptual", presentation: "concept", filter: "conceptos", image: null },
] as const;

const counter = (page: Page) => page.locator("#proyectos [aria-live='polite']");
const visibleSlides = (page: Page) => page.locator("#proyectos article:not([hidden])");
const noHorizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe("NEXO-V5B-P2 catálogo ampliado", () => {
  test("nueve referencias: 4 apps, 3 sitios web, 1 sistema y 1 concepto, con su captura correcta", async ({ page }) => {
    await page.goto("/portafolio");
    const slides = page.locator("#proyectos article");
    await expect(slides).toHaveCount(9);
    const count = (presentation: string) => page.locator(`#proyectos article[data-presentation='${presentation}']`).count();
    expect(await count("mobile-app")).toBe(4);
    expect(await count("website")).toBe(3);
    expect(await count("desktop-system")).toBe(1);
    expect(await count("concept")).toBe(1);
    // Ocho referencias tecnológicas con captura y una exploración conceptual sin ella.
    expect(await page.locator("#proyectos article:has(img)").count()).toBe(8);

    for (const project of CATALOG) {
      const slide = page.locator(`#proyecto-${project.id}`);
      await expect(slide).toHaveAttribute("data-presentation", project.presentation);
      await expect(slide.getByRole("heading", { level: 3 })).toHaveText(project.name);
      if (project.image) {
        const image = slide.locator("img");
        await expect(image).toHaveAttribute("src", new RegExp(project.image.replace(".", "\\.")));
        await expect(image).not.toHaveAttribute("fetchpriority", "high");
        expect((await image.getAttribute("alt"))!.length).toBeGreaterThan(20);
      } else {
        await expect(slide.locator("img")).toHaveCount(0);
      }
    }
    await expect(page.locator("#proyecto-estudio-conceptual")).toContainText("no es un cliente ni un producto entregado");
    expect(await noHorizontalOverflow(page)).toBe(true);
  });

  test("filtros por categoría: contador, indicadores, teclado y restablecimiento", async ({ page }) => {
    await page.goto("/portafolio");
    const filters = page.getByRole("group", { name: "Filtrar referencias por categoría" });
    await expect(filters).toBeVisible();
    await expect(filters.getByRole("button")).toHaveCount(5);
    const all = filters.getByRole("button", { name: /^Todos/ });
    await expect(all).toHaveAttribute("aria-pressed", "true");

    const cases = [
      ["Aplicaciones móviles", 4, "LlevaKí App Delivery"],
      ["Sitios web", 3, "LlevaKí Sitio web"],
      ["Sistemas empresariales", 1, "ORVENTI"],
      ["Conceptos", 1, "Estudio conceptual"],
    ] as const;
    for (const [label, total, first] of cases) {
      const button = filters.getByRole("button", { name: new RegExp(`^${label}`) });
      await button.focus();
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(visibleSlides(page)).toHaveCount(total);
      await expect(counter(page).locator("strong")).toHaveText("01");
      await expect(counter(page)).toContainText(`de ${String(total).padStart(2, "0")}`);
      await expect(counter(page)).toContainText(first);
      await expect(page.locator("#proyectos [aria-current='true']")).toHaveCount(1);
      await expect(page.getByRole("button", { name: /^0\d / })).toHaveCount(total);
    }

    // Tras navegar dentro de un filtro, cambiar de categoría vuelve a la primera posición.
    await filters.getByRole("button", { name: /^Aplicaciones móviles/ }).click();
    await page.getByRole("button", { name: "Referencia siguiente" }).click();
    await expect(counter(page)).toContainText("LlevaKí Rider");
    await all.click();
    await expect(visibleSlides(page)).toHaveCount(9);
    await expect(counter(page)).toContainText("de 09");
    await expect(counter(page)).toContainText("ORVENTI");
  });

  test("un anclaje a una referencia filtrada restablece «Todos» y la muestra", async ({ page }) => {
    await page.goto("/portafolio");
    const filters = page.getByRole("group", { name: "Filtrar referencias por categoría" });
    await filters.getByRole("button", { name: /^Sitios web/ }).click();
    await expect(visibleSlides(page)).toHaveCount(3);
    await page.locator("[data-pf-hero]").getByRole("link", { name: /Mouly Inventarios/ }).click();
    await expect(page).toHaveURL(/#proyecto-mouly-inventarios$/);
    await expect(filters.getByRole("button", { name: /^Todos/ })).toHaveAttribute("aria-pressed", "true");
    await expect(visibleSlides(page)).toHaveCount(9);
    await expect(counter(page)).toContainText("Mouly Inventarios");
    await expect(page.getByRole("heading", { name: "Mouly Inventarios", exact: true })).toBeInViewport();
  });

  test("cada referencia es accesible desde el índice y por anclaje directo", async ({ page }) => {
    for (const project of CATALOG) {
      // Carga completa por anclaje: sin salir antes, goto solo cambia el hash, y Next
      // restaura la URL inicial si el cambio ocurre antes de hidratar.
      await page.goto("about:blank");
      await page.goto(`/portafolio#proyecto-${project.id}`);
      await expect(page.getByRole("heading", { name: project.name, exact: true })).toBeInViewport();
      await expect(counter(page)).toContainText(project.name);
    }
    await page.goto("/portafolio");
    const links = page.getByRole("navigation", { name: "Índice del portafolio" }).getByRole("link");
    await expect(links).toHaveCount(9);
    for (const [index, project] of CATALOG.entries()) await expect(links.nth(index)).toHaveAttribute("href", `#proyecto-${project.id}`);
  });

  test("CTA comerciales y enlaces públicos verificados", async ({ page }) => {
    await page.goto("/portafolio");
    const whatsapp = /^https:\/\/wa\.me\/593984447960\?text=/;
    for (const [id, label] of [
      ["llevaki", "Solicitar una aplicación similar"],
      ["llevaki-rider", "Solicitar una solución logística similar"],
      ["llevaki-negocios", "Solicitar una aplicación para mi negocio"],
      ["mouly-inventarios", "Solicitar un sistema de inventario similar"],
      ["sweets-by-kate", "Solicitar un sitio web similar"],
    ] as const) {
      await expect(page.locator(`#proyecto-${id}`).getByRole("link", { name: label })).toHaveAttribute("href", whatsapp);
    }
    const dharma = page.locator("#proyecto-centro-psicologico-dharma");
    const site = dharma.getByRole("link", { name: /^Visitar sitio web/ });
    await expect(site).toHaveAttribute("href", "https://centropsicologicodharma.com");
    await expect(site).toHaveAttribute("target", "_blank");
    await expect(site).toHaveAttribute("rel", "noopener noreferrer");
    await expect(dharma.getByRole("link", { name: /Solicitar un sitio web similar/ })).toHaveAttribute("href", whatsapp);
    const llevakiWeb = page.locator("#proyecto-llevaki-web");
    await expect(llevakiWeb.getByRole("link", { name: /^Visitar sitio web/ })).toHaveAttribute("href", "https://llevaki.com");
    await expect(llevakiWeb.getByRole("link", { name: /Solicitar un sitio web similar/ })).toHaveAttribute("href", whatsapp);
    const sweetsSite = page.locator("#proyecto-sweets-by-kate").getByRole("link", { name: /^Visitar sitio web/ });
    await expect(sweetsSite).toHaveAttribute("href", "https://sweetsbykatenj.com");
    await expect(sweetsSite).toHaveAttribute("target", "_blank");
    await expect(sweetsSite).toHaveAttribute("rel", "noopener noreferrer");
    // Sin previsualizaciones ni dominios de prueba.
    expect(await page.locator("#proyectos a[href*='netlify'], #proyectos a[href*='vercel.app'], #proyectos a[href*='deploy-preview']").count()).toBe(0);
  });

  test("las aplicaciones móviles se abren en 3D sin deformar la captura", async ({ page }) => {
    await page.goto("/portafolio#proyecto-llevaki-negocios");
    const slide = page.locator("#proyecto-llevaki-negocios");
    // La captura es diferida: se espera a que termine de cargar antes de medirla.
    await expect.poll(() => slide.locator("img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    const ratio = await slide.locator("img").evaluate((image: HTMLImageElement) => {
      const box = image.getBoundingClientRect();
      return { box: box.width / box.height, natural: image.naturalWidth / image.naturalHeight };
    });
    // object-fit: cover dentro de un marco con la proporción de la captura: diferencia mínima.
    expect(Math.abs(ratio.box - ratio.natural)).toBeLessThan(0.03);
    await slide.getByRole("button", { name: "Abrir la vista 3D de LlevaKí Negocios" }).click();
    await expect(slide.getByRole("button", { name: "Cerrar la vista 3D de LlevaKí Negocios" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(slide.getByRole("button", { name: "Abrir la vista 3D de LlevaKí Negocios" })).toHaveAttribute("aria-pressed", "false");
  });

  test("Home → Portafolio → Home: «Proyectos destacados» resume y enlaza referencias", async ({ page }) => {
    await page.goto("/");
    const material = page.locator("section#portafolio");
    // NEXO-V6-P4-A: las nueve referencias, en carpetas; Mouly está en «Aplicaciones móviles».
    await expect(material.locator("[data-v6-project]")).toHaveCount(9);
    const folder = material.locator("[data-pf-folder='carpeta-apps']");
    await folder.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await folder.locator("button[aria-expanded]").click();
    await page.waitForTimeout(900);
    // En táctil (< 1024 px) se pulsa en la bandeja; en escritorio, la hoja del abanico.
    const row = page.viewportSize()!.width < 1024
      ? folder.locator("[data-pf-card='mouly-inventarios']")
      : folder.locator("[data-v6-project='mouly-inventarios']");
    await row.scrollIntoViewIfNeeded();
    // En el abanico, las hojas de atrás se pulsan por su franja superior (la del nombre); la hoja
    // está girada, así que se apunta al centro de esa franja.
    const box = (await row.boundingBox())!;
    await row.click(page.viewportSize()!.width < 1024 ? undefined : { position: { x: box.width / 2, y: 28 } });
    await expect(page).toHaveURL(/\/portafolio#proyecto-mouly-inventarios$/);
    await expect(page.getByRole("heading", { name: "Mouly Inventarios", exact: true })).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("section#portafolio")).toBeAttached();
  });

  test("accesibilidad WCAG AA con un filtro activo y una vista 3D abierta", async ({ page }) => {
    await page.goto("/portafolio");
    await page.getByRole("group", { name: "Filtrar referencias por categoría" }).getByRole("button", { name: /^Aplicaciones móviles/ }).click();
    await page.getByRole("button", { name: "Abrir la vista 3D de LlevaKí App Delivery" }).click();
    await page.waitForTimeout(1200);
    const results = await new AxeBuilder({ page }).include("#proyectos").withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("NEXO-V5B-P2 sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("las nueve referencias quedan disponibles y los filtros no se muestran", async ({ page }) => {
    await page.goto("/portafolio");
    await expect(page.locator("#proyectos article")).toHaveCount(9);
    await expect(page.locator("#proyectos article[hidden]")).toHaveCount(0);
    await expect(page.locator("[data-pf-filters]")).toBeHidden();
    await expect(page.locator("#proyecto-sweets-by-kate").getByRole("heading", { name: "Sweets by Kate" })).toBeAttached();
  });
});

test.describe("NEXO-V5B-P2 privacidad de recursos públicos", () => {
  test("solo se publican las capturas tratadas, sin metadatos", async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Comprobación de archivos, una sola vez.");
    const dir = join(process.cwd(), "public/images/projects");
    const files = readdirSync(dir).sort();
    expect(files).toEqual([
      "centro-psicologico-dharma.webp",
      "llevaki-delivery.webp",
      "llevaki-negocios.webp",
      "llevaki-rider.webp",
      "llevaki-web.webp",
      "llevaki.webp",
      "mouly-inventarios.webp",
      "orventi.webp",
      "sweets-by-kate.webp",
    ]);
    for (const file of files) {
      const bytes = readFileSync(join(dir, file));
      expect(bytes.subarray(0, 4).toString("latin1"), file).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString("latin1"), file).toBe("WEBP");
      // Sin bloques EXIF ni XMP (ubicación, dispositivo, autoría).
      expect(bytes.includes(Buffer.from("EXIF")), `${file} sin EXIF`).toBe(false);
      expect(bytes.includes(Buffer.from("XMP ")), `${file} sin XMP`).toBe(false);
    }
    // Ningún original (PNG de captura) entra en public/.
    const walk = (path: string): string[] =>
      readdirSync(path, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(path, entry.name)) : [join(path, entry.name)]));
    expect(walk(join(process.cwd(), "public")).filter((file) => /image\.png$|[0-9a-f]{8}-image/i.test(file))).toEqual([]);
  });
});
