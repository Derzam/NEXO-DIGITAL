import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-V6-P4-A — «Proyectos destacados» con carpetas de cristal (Glass Folder Cards).
 * Cuatro carpetas, nueve referencias del portafolio, una sola abierta a la vez; cierre con el
 * mismo control, Escape o pulsación fuera. Bajo 1024 px la carpeta abierta despliega una
 * bandeja táctil con las capturas completas. Sin JavaScript, las carpetas se ven abiertas.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const FOLDERS = [
  { id: "carpeta-web", label: "Desarrollo web", meta: "3 proyectos", projects: ["centro-psicologico-dharma", "sweets-by-kate", "llevaki-web"] },
  { id: "carpeta-apps", label: "Aplicaciones móviles", meta: "4 proyectos", projects: ["llevaki", "llevaki-rider", "llevaki-negocios", "mouly-inventarios"] },
  { id: "carpeta-sistemas", label: "Sistemas empresariales", meta: "1 proyecto", projects: ["orventi"] },
  { id: "carpeta-concepto", label: "Estudio conceptual", meta: "1 referencia", projects: ["estudio-conceptual"] },
] as const;

const IMAGES: Record<string, string | null> = {
  "centro-psicologico-dharma": "centro-psicologico-dharma.webp",
  "sweets-by-kate": "sweets-by-kate.webp",
  "llevaki-web": "llevaki-web.webp",
  llevaki: "llevaki-delivery.webp",
  "llevaki-rider": "llevaki-rider.webp",
  "llevaki-negocios": "llevaki-negocios.webp",
  "mouly-inventarios": "mouly-inventarios.webp",
  orventi: "orventi.webp",
  "estudio-conceptual": null,
};

const reduced = (testInfo: TestInfo) => testInfo.project.use.reducedMotion === "reduce";
const touchLayout = (page: Page) => page.viewportSize()!.width < 1024;

async function openHome(page: Page) {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.goto("/");
  await page.waitForLoadState("networkidle");
}

const folder = (page: Page, id: string) => page.locator(`[data-pf-folder='${id}']`);
const control = (page: Page, id: string) => folder(page, id).locator("button[aria-expanded]");

/** Lleva las carpetas a la vista y espera a que terminen su entrada (una sola vez). */
async function showFolders(page: Page) {
  const grid = page.getByRole("list", { name: "Carpetas de proyectos destacados" });
  await grid.scrollIntoViewIfNeeded();
  for (const { id } of FOLDERS) {
    await folder(page, id).scrollIntoViewIfNeeded();
    await expect(folder(page, id).locator("[data-gf-root]")).not.toHaveAttribute("data-gf-appear", "pending");
  }
  await settle(page, "#material");
}

// Espera a que no quede ninguna animación finita en curso. La condición es estricta (0), pero el
// margen es de 15 s: la escena 3D del asistente (PR #32) se monta tras ~1,8 s de calma con una tarea
// larga de compilación de shaders (~1 s en local; 3 s o más con la CPU del CI saturada y WebGL por
// software) y, si coincide con la espera, bloquea el hilo y la sonda no llega a evaluarse en 5 s.
async function settle(page: Page, selector: string) {
  await expect
    .poll(() =>
      page.locator(selector).evaluate((node) =>
        node.getAnimations({ subtree: true }).filter((a) => Number.isFinite(Number(a.effect?.getComputedTiming().endTime))).filter((a) => a.playState === "running").length,
      ),
      { timeout: 15_000 },
    )
    .toBe(0);
}

test.describe("NEXO-V6-P4-A · carpetas de proyectos", () => {
  test("cuatro carpetas, nueve referencias, contadores y capturas reales", async ({ page }) => {
    await openHome(page);
    const section = page.locator("section#portafolio");
    // El titular, la introducción y el CTA se conservan.
    await expect(section.getByRole("heading", { level: 2 })).toHaveAccessibleName("Transformamos ideas en soluciones digitales.");
    await expect(section).toContainText("Explora algunos de los proyectos desarrollados por Nexo Digital Studio.");
    await expect(section.getByRole("link", { name: "Ver el portafolio completo →", exact: true })).toHaveAttribute("href", "/portafolio");

    await expect(page.locator("[data-pf-folder]")).toHaveCount(4);
    await expect(section.locator("[data-v6-project]")).toHaveCount(9);
    for (const entry of FOLDERS) {
      await expect(control(page, entry.id)).toHaveAccessibleName(`Abrir la carpeta ${entry.label}, ${entry.meta}`);
      await expect(folder(page, entry.id).locator("[data-gf-root]")).toContainText(entry.meta, { ignoreCase: true });
      const sheets = folder(page, entry.id).locator("[data-v6-project]");
      await expect(sheets).toHaveCount(entry.projects.length);
      for (const id of entry.projects) {
        const sheet = folder(page, entry.id).locator(`[data-v6-project='${id}']`);
        await expect(sheet).toHaveAttribute("href", `/portafolio#proyecto-${id}`);
        const file = IMAGES[id];
        if (file) {
          const src = await sheet.locator("img").getAttribute("src");
          expect(decodeURIComponent(src ?? ""), id).toContain(`/images/projects/${file}`);
        } else {
          await expect(sheet.locator("img")).toHaveCount(0);
        }
      }
    }
    // Real, Demo y concepto se distinguen.
    await expect(section.locator("[data-v6-project='orventi']")).toContainText("entorno Demo");
    await expect(section.locator("[data-v6-project='orventi']")).toContainText("Entorno demo");
    await expect(section.locator("[data-v6-project='estudio-conceptual']")).toContainText("no es un cliente ni un producto entregado");
    await expect(section.locator("[data-v6-project='sweets-by-kate']")).toContainText("Proyecto real");
    // Sin contenido de demostración del componente original ni funciones de administrador de archivos.
    await expect(section).not.toContainText(/My Files|Archives|items|Untitled|Rename|Share|Trash|Papelera|Renombrar|Compartir/);
  });

  test("abrir, una sola carpeta abierta, cerrar con el control, fuera y Escape", async ({ page }) => {
    await openHome(page);
    await showFolders(page);
    const web = control(page, "carpeta-web");
    const apps = control(page, "carpeta-apps");
    await expect(web).toHaveAttribute("aria-expanded", "false");
    const controls = (await web.getAttribute("aria-controls"))!.split(" ");
    expect(controls).toContain("carpeta-web-archivos");
    for (const id of controls) await expect(page.locator(`#${id}`)).toHaveCount(1);

    await web.click();
    await expect(web).toHaveAttribute("aria-expanded", "true");
    await expect(web).toHaveAccessibleName("Cerrar la carpeta Desarrollo web, 3 proyectos");
    await expect(folder(page, "carpeta-web")).toHaveAttribute("data-open", "true");

    // Abrir otra cierra la primera.
    await apps.scrollIntoViewIfNeeded();
    await apps.click();
    await expect(apps).toHaveAttribute("aria-expanded", "true");
    await expect(web).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("[data-pf-folder][data-open]")).toHaveCount(1);

    // El mismo control la cierra.
    await apps.click();
    await expect(apps).toHaveAttribute("aria-expanded", "false");

    // Pulsar fuera la cierra.
    await apps.click();
    await expect(apps).toHaveAttribute("aria-expanded", "true");
    await page.locator("section#portafolio h2").click();
    await expect(apps).toHaveAttribute("aria-expanded", "false");

    // Escape la cierra y devuelve el foco al control.
    await apps.click();
    await expect(apps).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(apps).toHaveAttribute("aria-expanded", "false");
    await expect(apps).toBeFocused();
  });

  test("teclado: Enter y Space abren, Tab entra en los proyectos, cerrados no reciben foco", async ({ page }, testInfo) => {
    test.skip(testInfo.project.use.isMobile === true && !reduced(testInfo), "Teclado en escritorio y tablet.");
    await openHome(page);
    await showFolders(page);
    const web = control(page, "carpeta-web");
    const files = page.locator("#carpeta-web-archivos");
    await expect(files).toHaveAttribute("inert", "");
    await web.focus();
    await page.keyboard.press("Enter");
    await expect(web).toHaveAttribute("aria-expanded", "true");
    await expect(files).not.toHaveAttribute("inert", "");
    await page.keyboard.press("Tab");
    await expect(files.locator("[data-v6-project='centro-psicologico-dharma']")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(files.locator("[data-v6-project='sweets-by-kate']")).toBeFocused();
    // Escape desde un proyecto: cierra y el foco vuelve al control.
    await page.keyboard.press("Escape");
    await expect(web).toBeFocused();
    await expect(files).toHaveAttribute("inert", "");
    await page.keyboard.press(" ");
    await expect(web).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press(" ");
    await expect(web).toHaveAttribute("aria-expanded", "false");
    // Con la carpeta cerrada, Tab salta a la siguiente carpeta, no a sus proyectos.
    await page.keyboard.press("Tab");
    await expect(control(page, "carpeta-apps")).toBeFocused();
  });

  test("los proyectos abiertos se pueden pulsar y llevan a su ficha", async ({ page }) => {
    await openHome(page);
    await showFolders(page);
    await control(page, "carpeta-sistemas").scrollIntoViewIfNeeded();
    await control(page, "carpeta-sistemas").click();
    await settle(page, "#material");
    const target = touchLayout(page)
      ? folder(page, "carpeta-sistemas").locator("[data-pf-card='orventi']")
      : folder(page, "carpeta-sistemas").locator("[data-v6-project='orventi']");
    await target.scrollIntoViewIfNeeded();
    await target.click();
    await expect(page).toHaveURL(/\/portafolio#proyecto-orventi$/, { timeout: 15_000 });
    await expect(page.locator("#proyecto-orventi")).toHaveCount(1);
  });

  test("cada proyecto del abanico es seleccionable sin solapamientos que lo bloqueen", async ({ page }) => {
    test.skip(touchLayout(page), "En táctil los proyectos se pulsan en la bandeja (otra prueba).");
    await openHome(page);
    await showFolders(page);
    for (const entry of FOLDERS) {
      await control(page, entry.id).click();
      await settle(page, "#material");
      for (const id of entry.projects) {
        const sheet = folder(page, entry.id).locator(`[data-v6-project='${id}']`);
        // Punto visible de la hoja: su franja superior, donde va el nombre. En 2×2 el abanico
        // puede quedar bajo la barra fija según el desplazamiento: se centra antes de comprobarlo.
        const free = await sheet.evaluate(async (node) => {
          node.scrollIntoView({ block: "center", behavior: "instant" });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const rect = node.getBoundingClientRect();
          for (const fx of [0.2, 0.5, 0.8]) {
            const hit = document.elementFromPoint(rect.left + rect.width * fx, rect.top + 12);
            if (hit && node.contains(hit)) return true;
          }
          return false;
        });
        expect(free, `${entry.id} → ${id}`).toBe(true);
      }
      await page.keyboard.press("Escape");
    }
  });

  test("táctil: la bandeja muestra las capturas completas y se oculta al cerrar", async ({ page }) => {
    test.skip(!touchLayout(page), "La bandeja solo existe por debajo de 1024 px.");
    await openHome(page);
    await showFolders(page);
    for (const entry of FOLDERS) {
      const tray = page.locator(`#${entry.id}-bandeja`);
      await expect(tray).toBeHidden();
      await control(page, entry.id).scrollIntoViewIfNeeded();
      await control(page, entry.id).click();
      await expect(tray).toBeVisible();
      const cards = tray.locator("[data-pf-card]");
      await expect(cards).toHaveCount(entry.projects.length);
      for (const id of entry.projects) {
        const card = tray.locator(`[data-pf-card='${id}']`);
        await expect(card).toHaveAttribute("href", `/portafolio#proyecto-${id}`);
        const box = (await card.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        const img = card.locator("img");
        if (IMAGES[id]) {
          // Las capturas cargan en diferido: se lleva la tarjeta a la vista dentro del carrusel
          // y se espera a que la imagen esté decodificada antes de medirla.
          await card.scrollIntoViewIfNeeded();
          await expect.poll(() => img.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
          // Proporción de la captura conservada (sin estirar).
          const ratio = await img.evaluate((node: HTMLImageElement) => {
            const rect = node.getBoundingClientRect();
            return { box: rect.width / rect.height, natural: node.naturalWidth / node.naturalHeight, fit: getComputedStyle(node).objectFit };
          });
          if (ratio.fit !== "cover") expect(Math.abs(ratio.box - ratio.natural)).toBeLessThan(0.05);
        }
      }
      await control(page, entry.id).scrollIntoViewIfNeeded();
      await control(page, entry.id).click();
      await expect(tray).toBeHidden();
    }
    // Las apps respetan su formato vertical dentro del marco de smartphone.
    await control(page, "carpeta-apps").click();
    const phone = page.locator("#carpeta-apps-bandeja [data-pf-card='llevaki'] img");
    await expect(phone).toBeVisible();
    const shape = await phone.evaluate((node) => node.getBoundingClientRect().height / node.getBoundingClientRect().width);
    expect(shape).toBeGreaterThan(1.7);
  });

  test("sin desbordamiento horizontal ni invasión de otras secciones con una carpeta abierta", async ({ page }) => {
    await openHome(page);
    await showFolders(page);
    for (const entry of FOLDERS) {
      await control(page, entry.id).scrollIntoViewIfNeeded();
      await control(page, entry.id).click();
      await settle(page, "#material");
      const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      expect(sizes.scroll, entry.id).toBeLessThanOrEqual(sizes.client);
      // Las hojas abiertas no suben sobre el titular ni bajan sobre «Soluciones por sector».
      const overlap = await page.evaluate((id) => {
        const sheets = Array.from(document.querySelectorAll(`[data-pf-folder='${id}'] [data-v6-project]`)).map((n) => n.getBoundingClientRect());
        const top = Math.min(...sheets.map((r) => r.top));
        const bottom = Math.max(...sheets.map((r) => r.bottom));
        const cta = document.querySelector("#material a[href='/portafolio']")!.getBoundingClientRect();
        const next = document.querySelector("#soluciones")!.getBoundingClientRect();
        return { aboveCta: top < cta.bottom, intoNext: bottom > next.top };
      }, entry.id);
      expect(overlap, entry.id).toEqual({ aboveCta: false, intoNext: false });
      await page.keyboard.press("Escape");
    }
  });

  test("entrada al hacer scroll: se ensamblan una sola vez, o aparecen ya montadas con movimiento reducido", async ({ page }, testInfo) => {
    await openHome(page);
    const root = folder(page, "carpeta-web").locator("[data-gf-root]");
    if (reduced(testInfo)) {
      await expect(root).not.toHaveAttribute("data-gf-appear", /.+/);
      return;
    }
    await expect(root).toHaveAttribute("data-gf-appear", "pending");
    await root.scrollIntoViewIfNeeded();
    await expect(root).toHaveAttribute("data-gf-appear", "done");
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await root.scrollIntoViewIfNeeded();
    await expect(root).toHaveAttribute("data-gf-appear", "done");
  });

  test("accesibilidad WCAG AA con las carpetas cerradas y abiertas", async ({ page }) => {
    await openHome(page);
    await showFolders(page);
    let results = await new AxeBuilder({ page }).include("section#portafolio").withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
    for (const entry of FOLDERS) {
      await control(page, entry.id).scrollIntoViewIfNeeded();
      await control(page, entry.id).click();
      await settle(page, "#material");
      results = await new AxeBuilder({ page }).include("section#portafolio").withTags(WCAG).analyze();
      expect(results.violations, entry.id).toEqual([]);
    }
  });

  test("NEXO Assistant: no cubre controles, proyectos abiertos ni el CTA del portafolio", async ({ page }) => {
    await openHome(page);
    await showFolders(page);
    const robot = page.locator("[data-nexo-assistant] button[aria-haspopup]");
    for (const entry of FOLDERS) {
      await control(page, entry.id).scrollIntoViewIfNeeded();
      await control(page, entry.id).click();
      await settle(page, "#material");
      // El robot reacciona al cambio (aria-expanded) y se aparta; se le da el mismo margen que en su suite.
      await page.waitForTimeout(700);
      await settle(page, "[data-nexo-assistant]");
      const hits = await page.evaluate((id) => {
        const box = document.querySelector("[data-nexo-assistant] button[aria-haspopup]")!.getBoundingClientRect();
        const targets = [
          ...document.querySelectorAll(`[data-pf-folder='${id}'] [data-v6-project], [data-pf-folder='${id}'] [data-pf-card], [data-pf-folder='${id}'] button[aria-expanded], #material a[href='/portafolio']`),
        ];
        const out: string[] = [];
        for (const node of targets) {
          const r = node.getBoundingClientRect();
          if (r.width === 0 || getComputedStyle(node).visibility === "hidden") continue;
          // Solo cuenta lo que está en pantalla y se puede pulsar en ese punto.
          const cx = r.left + r.width / 2;
          const cy = r.top + Math.min(r.height / 2, 14);
          if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue;
          const inside = cx > box.left && cx < box.right && cy > box.top && cy < box.bottom;
          if (inside) out.push(node.getAttribute("data-v6-project") ?? node.getAttribute("data-pf-card") ?? node.textContent ?? "");
        }
        return out;
      }, entry.id);
      expect(hits, entry.id).toEqual([]);
      await expect(robot).toBeVisible();
      await page.keyboard.press("Escape");
    }
  });

  test("las carpetas no retrasan la escena 3D del asistente", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido el asistente usa el póster.");
    await openHome(page);
    const webgl = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl")));
    test.skip(!webgl, "Sin WebGL se queda el póster.");
    await showFolders(page);
    await control(page, "carpeta-apps").click();
    // Tras la entrada y la apertura, la escena se monta igual que en el resto de la Home.
    await expect(page.locator("[data-nexo-assistant]")).toHaveAttribute("data-scene", "ready", { timeout: 20_000 });
  });
});

test.describe("NEXO-V6-P4-A sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("las carpetas se ven abiertas y los nueve proyectos quedan enlazados", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-pf-folder]")).toHaveCount(4);
    const sheets = page.locator("section#portafolio [data-v6-project]");
    await expect(sheets).toHaveCount(9);
    for (const sheet of await sheets.all()) {
      await expect(sheet).toHaveAttribute("href", /^\/portafolio#proyecto-/);
      await expect(sheet).toBeVisible();
    }
    // Ningún contenido queda oculto a la espera de una animación de entrada.
    await expect(page.locator("[data-gf-appear]")).toHaveCount(0);
  });
});
