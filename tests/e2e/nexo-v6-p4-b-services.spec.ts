import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-V6-P4-B — Servicios como galería cinematográfica (Cinematic Service Gallery).
 * Seis capítulos que salen de src/lib/content.ts (9 servicios, 9 enlaces). En escritorio
 * (≥1024 px, con movimiento) la sección queda fijada y el desplazamiento pasa de un capítulo a
 * otro; un índice de botones permite saltar. En móvil, con movimiento reducido o sin JavaScript,
 * los capítulos se apilan y todo el contenido está visible.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const CHAPTERS = [
  { id: "web", label: "Desarrollo web", slugs: ["sitios-corporativos", "landing-pages"] },
  { id: "software", label: "Software empresarial", slugs: ["sistemas-web"] },
  { id: "apps", label: "Aplicaciones móviles", slugs: ["aplicaciones-moviles"] },
  { id: "automatizacion", label: "Automatización", slugs: ["automatizacion"] },
  { id: "ia", label: "Inteligencia artificial", slugs: ["inteligencia-artificial"] },
  { id: "complementos", label: "Complementos", slugs: ["integraciones", "auditoria-qa", "seo"] },
] as const;

const reduced = (testInfo: TestInfo) => testInfo.project.use.reducedMotion === "reduce";
const pinLayout = (page: Page, testInfo: TestInfo) => page.viewportSize()!.width >= 1024 && !reduced(testInfo);

async function openHome(page: Page) {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

const gallery = (page: Page) => page.locator("[data-sg-root]");
const chapter = (page: Page, id: string) => page.locator(`#servicio-${id}`);
const rail = (page: Page) => page.getByRole("group", { name: "Capítulos de servicios" });
const activeId = (page: Page) =>
  page.locator("[data-sg-chapter][data-state='active']").getAttribute("id");

/** Espera a que terminen las transiciones finitas de la sección (sin animaciones infinitas). */
async function settle(page: Page) {
  await expect
    .poll(() => page.locator("#servicios").evaluate((el) => el.getAnimations({ subtree: true }).length), {
      timeout: 15_000,
    })
    .toBe(0);
}

test.describe("NEXO-V6-P4-B · Galería cinematográfica de servicios", () => {
  test("seis capítulos desde content.ts, nueve enlaces únicos y textos visibles", async ({ page }) => {
    await openHome(page);
    const section = page.locator("#servicios");
    await expect(section.locator("[data-sg-chapter]")).toHaveCount(6);
    await expect(section.getByRole("link")).toHaveCount(9);
    for (const { id, label, slugs } of CHAPTERS) {
      await expect(chapter(page, id).getByRole("heading", { level: 3 })).toHaveText(label);
      for (const slug of slugs) {
        await expect(chapter(page, id).locator(`a[href="/servicios/${slug}"]`)).toHaveCount(1);
      }
    }
    await expect(section.getByRole("heading", { level: 2 })).toHaveText("Lo que imaginas, lo construimos.");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("escritorio: sección fijada, el desplazamiento recorre los capítulos en orden", async ({ page }, testInfo) => {
    await openHome(page);
    if (!pinLayout(page, testInfo)) {
      await expect(gallery(page)).toHaveAttribute("data-mode", "stack");
      await expect(rail(page)).toHaveCount(0);
      for (const { id } of CHAPTERS) {
        await chapter(page, id).scrollIntoViewIfNeeded();
        await expect(chapter(page, id)).toBeVisible();
        expect(Number(await chapter(page, id).evaluate((el) => getComputedStyle(el).opacity))).toBe(1);
      }
      return;
    }
    await expect(gallery(page)).toHaveAttribute("data-mode", "pin");
    const track = await gallery(page).locator("> div").first().boundingBox();
    const seen: string[] = [];
    for (let i = 0; i < CHAPTERS.length; i += 1) {
      // Posición de cada capítulo: el recorrido fijado se reparte en (n-1) pasos iguales.
      await page.evaluate(
        ({ i, n }) => {
          const root = document.querySelector<HTMLElement>("[data-sg-root]")!;
          const trackEl = root.querySelector<HTMLElement>(":scope > div")!;
          const stage = trackEl.firstElementChild as HTMLElement;
          const nav = parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) || 0;
          const top = trackEl.getBoundingClientRect().top + window.scrollY - nav;
          const step = (trackEl.offsetHeight - stage.offsetHeight) / (n - 1);
          window.scrollTo({ top: top + step * i, behavior: "instant" });
        },
        { i, n: CHAPTERS.length },
      );
      await expect.poll(() => activeId(page)).toBe(`servicio-${CHAPTERS[i].id}`);
      seen.push((await activeId(page))!);
      await settle(page);
      // Solo el capítulo activo está visible y recibe el puntero; dentro de la vista.
      const box = (await chapter(page, CHAPTERS[i].id).boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
      for (const other of CHAPTERS.filter((_, j) => j !== i)) {
        const style = await chapter(page, other.id).evaluate((el) => [getComputedStyle(el).opacity, getComputedStyle(el).pointerEvents]);
        expect(style).toEqual(["0", "none"]);
      }
      await expect(rail(page).getByRole("button").nth(i)).toHaveAttribute("aria-current", "step");
    }
    expect(seen).toEqual(CHAPTERS.map(({ id }) => `servicio-${id}`));
    expect(track!.height).toBeGreaterThan(page.viewportSize()!.height * 2);
  });

  test("escritorio: el contenido respeta el carril y deja libre el margen del ratón viajero", async ({ page }) => {
    test.skip(page.viewportSize()!.width < 1024, "Solo escritorio");
    await openHome(page);
    const width = page.viewportSize()!.width;
    await chapter(page, "web").scrollIntoViewIfNeeded();
    const stage = (await gallery(page).locator("[data-v6-lane]").boundingBox())!;
    // El ratón ocupa el 22 % derecho a partir de 1024 px (--gutter): la escena no lo invade.
    expect(stage.x + stage.width).toBeLessThanOrEqual(width * 0.78 + 1);
  });

  test("índice de capítulos: botones con nombre accesible, salto y estado actual", async ({ page }, testInfo) => {
    await openHome(page);
    if (!pinLayout(page, testInfo)) {
      await expect(rail(page)).toHaveCount(0);
      return;
    }
    const buttons = rail(page).getByRole("button");
    await expect(buttons).toHaveCount(6);
    await expect(buttons.nth(4)).toHaveAccessibleName(/^Ir al capítulo 05 IA ?: Inteligencia artificial$/);
    await chapter(page, "web").scrollIntoViewIfNeeded();
    await buttons.nth(4).click();
    await expect.poll(() => activeId(page)).toBe("servicio-ia");
    await expect(buttons.nth(4)).toHaveAttribute("aria-current", "step");
    await buttons.nth(1).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => activeId(page)).toBe("servicio-software");
    for (const button of await buttons.all()) {
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("teclado: el foco en un enlace trae su capítulo al escenario y Enter navega", async ({ page }, testInfo) => {
    await openHome(page);
    const link = chapter(page, "complementos").locator('a[href="/servicios/auditoria-qa"]');
    await chapter(page, "web").locator("a").first().focus();
    await link.focus();
    if (pinLayout(page, testInfo)) {
      await expect.poll(() => activeId(page)).toBe("servicio-complementos");
      await settle(page);
    }
    await expect(link).toBeInViewport();
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/servicios/auditoria-qa", { timeout: 15_000 });
  });

  test("sin CLS al cargar y el modo se decide antes del primer pintado", async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await openHome(page);
    // El script de arranque fija el modo en el HTML antes de la hidratación.
    const html = await (await page.request.get("/")).text();
    expect(html).toContain("data-sg-root");
    await expect(gallery(page)).toHaveAttribute("data-mode", pinLayout(page, testInfo) ? "pin" : "stack");
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.01);
  });

  test("R1: escenas con capturas autorizadas, avisos honestos y sin animaciones infinitas", async ({ page }) => {
    await openHome(page);
    const sources: Record<string, string[]> = {
      web: ["centro-psicologico-dharma", "sweets-by-kate"],
      software: ["orventi", "mouly-inventarios"],
      apps: ["llevaki-delivery", "llevaki-rider", "llevaki-negocios"],
    };
    for (const [id, files] of Object.entries(sources)) {
      const srcs = await chapter(page, id).locator("img").evaluateAll((imgs) => imgs.map((img) => decodeURIComponent((img as HTMLImageElement).src)));
      for (const file of files) expect(srcs.some((src) => src.includes(`/images/projects/${file}.webp`))).toBe(true);
    }
    // Decorative scenes are hidden from assistive technology; their images carry no alt text.
    for (const { id } of CHAPTERS) {
      await expect(chapter(page, id).locator("[aria-hidden='true'] img:not([alt=''])")).toHaveCount(0);
    }
    await expect(chapter(page, "software")).toContainText("Demo · datos de prueba");
    await expect(chapter(page, "automatizacion")).toContainText("Ejemplo ilustrativo");
    await expect(chapter(page, "ia")).toContainText("Conversación ilustrativa");
    for (const step of ["Evento", "Procesamiento", "Validación", "Acción"]) {
      await expect(chapter(page, "automatizacion")).toContainText(step);
    }
    for (const part of ["Intercambio de datos", "Validación y pruebas", "Estructura y optimización"]) {
      await expect(chapter(page, "complementos")).toContainText(part);
    }
    const infinite = await page.locator("#servicios").evaluate((el) =>
      el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations === Infinity).length,
    );
    expect(infinite).toBe(0);
  });

  test("R1: el movimiento de cada escena está ligado al desplazamiento y es reversible", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido las escenas quedan en reposo.");
    await openHome(page);
    const read = () =>
      chapter(page, "automatizacion").evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--sg-flow")));
    const scrollToChapter = (position: number) =>
      page.evaluate((pos) => {
        const target = document.querySelector<HTMLElement>("#servicio-automatizacion")!;
        const root = document.querySelector<HTMLElement>("[data-sg-root]")!;
        if (root.dataset.mode === "pin") {
          const trackEl = root.querySelector<HTMLElement>(":scope > div")!;
          const stage = trackEl.firstElementChild as HTMLElement;
          const nav = parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) || 0;
          const top = trackEl.getBoundingClientRect().top + window.scrollY - nav;
          const step = (trackEl.offsetHeight - stage.offsetHeight) / 5;
          window.scrollTo({ top: top + step * (3 + pos), behavior: "instant" });
        } else {
          const box = target.getBoundingClientRect();
          window.scrollTo({ top: window.scrollY + box.top - window.innerHeight * (0.9 - pos), behavior: "instant" });
        }
      }, position);
    // The gallery writes on the frame after the scroll event: wait for it, then for a stable value.
    const frames = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const settledRead = async () => {
      await frames();
      let last = Number.NaN;
      await expect
        .poll(async () => {
          const value = await read();
          const same = value === last;
          last = value;
          return same;
        }, { intervals: [150] })
        .toBe(true);
      return last;
    };
    await scrollToChapter(-0.4);
    const early = await settledRead();
    expect(early).toBeLessThan(0.4);
    await scrollToChapter(0.4);
    await expect.poll(read).toBeGreaterThan(early + 0.3);
    await scrollToChapter(-0.4);
    await expect.poll(async () => Math.abs((await read()) - early)).toBeLessThanOrEqual(0.02);
  });

  test("accesibilidad WCAG 2.1 AA de la galería", async ({ page }) => {
    await openHome(page);
    await page.locator("#servicios").scrollIntoViewIfNeeded();
    await settle(page);
    const results = await new AxeBuilder({ page }).include("#servicios").withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
});

test.describe("NEXO-V6-P4-B sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("capítulos apilados, visibles y con los nueve enlaces", async ({ page }) => {
    await page.goto("/");
    await expect(gallery(page)).toHaveAttribute("data-mode", "stack");
    await expect(page.locator("#servicios").getByRole("link")).toHaveCount(9);
    for (const { id } of CHAPTERS) {
      expect(await chapter(page, id).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
    await expect(rail(page)).toHaveCount(0);
  });
});
