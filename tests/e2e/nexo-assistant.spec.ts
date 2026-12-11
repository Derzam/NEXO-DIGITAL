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

/**
 * Presses the robot where a person would: on its visible part. Docked (half off the right edge),
 * only its left half is on screen.
 */
async function pressRobot(page: Page) {
  const button = trigger(page);
  const box = (await button.boundingBox())!;
  await button.click({ position: { x: box.width * 0.25, y: box.height * 0.55 } });
}

const SELECTOR_INTERACTIVE =
  "a[href], button, input:not([type='hidden']), select, textarea, summary, [role='button'], [role='link'], [role='tab'], [tabindex]:not([tabindex='-1'])";

/** The robot has finished moving to its place (checked after the page settles, then eased in). */
async function settled(page: Page) {
  await page.waitForTimeout(400);
  await page.waitForFunction(() =>
    document
      .querySelector("[data-nexo-assistant]")!
      .getAnimations({ subtree: true })
      // Only its own moves (transitions); the scene's endless idle loops don't count.
      .filter((a) => a instanceof CSSTransition)
      .every((a) => a.playState !== "running"),
  );
}

/** Interactive elements of the page under the robot (sampled on a 5×6 grid of its box). */
async function collisions(page: Page) {
  await settled(page);
  return page.evaluate((selector) => {
    const root = document.querySelector("[data-nexo-assistant]")!;
    // Only the part of the robot on screen (docked, half of it is off the right edge).
    const raw = root.querySelector("button[aria-haspopup]")!.getBoundingClientRect();
    const box = { left: raw.left, top: raw.top, right: Math.min(raw.right, innerWidth), bottom: Math.min(raw.bottom, innerHeight) };
    const width = box.right - box.left;
    const height = box.bottom - box.top;
    const found = new Set<Element>();
    for (let i = 0; i < 5; i += 1) {
      for (let j = 0; j < 6; j += 1) {
        const x = box.left + (width * (i + 0.5)) / 5;
        const y = box.top + (height * (j + 0.5)) / 6;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        for (const element of document.elementsFromPoint(x, y)) {
          if (root.contains(element)) continue;
          const hit = element.closest(selector);
          if (hit && !root.contains(hit)) found.add(hit);
        }
      }
    }
    // Buttons, CTAs, fields and small links: any overlap is a collision. Only a large block pressable
    // as a whole (a link, button or summary at least 60×160 px: a card, a carousel slide, a list or FAQ row) may be
    // grazed at its edge, under 5% of its area (12% for a full-width row), with its centre still pressable.
    const hits: string[] = [];
    for (const element of found) {
      const rect = element.getBoundingClientRect();
      const w = Math.max(0, Math.min(rect.right, box.right) - Math.max(rect.left, box.left));
      const h = Math.max(0, Math.min(rect.bottom, box.bottom) - Math.max(rect.top, box.top));
      const share = (w * h) / (rect.width * rect.height || 1);
      const cx = Math.min(innerWidth - 1, Math.max(0, rect.left + rect.width / 2));
      const cy = Math.min(innerHeight - 1, Math.max(0, rect.top + rect.height / 2));
      const centre = document.elementFromPoint(cx, cy);
      const centreFree = !centre || !root.contains(centre);
      const pressable = ["A", "BUTTON", "SUMMARY"].includes(element.tagName) || element.getAttribute("role") === "button";
      const block = pressable && rect.height >= 60 && rect.width >= 160;
      const limit = !block ? 0 : rect.width >= innerWidth * 0.7 ? 0.12 : 0.05;
      if (share > limit || !centreFree)
        hits.push(`${(element.getAttribute("aria-label") ?? element.textContent ?? element.tagName).trim().slice(0, 40)} (${Math.round(share * 100)}%)`);
    }
    return hits;
  }, SELECTOR_INTERACTIVE);
}



// A first interaction that every engine supports: mobile WebKit has no mouse.wheel, so scroll the page
// (the assistant listens for scroll as well as wheel) and let the event reach its listeners.
async function nudge(page: Page, dy: number) {
  await page.evaluate((delta) => window.scrollBy(0, delta), dy);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

function waText(href: string | null) {
  const url = new URL(href ?? "");
  expect(url.origin + url.pathname).toBe("https://wa.me/593984447960");
  return url.searchParams.get("text");
}

test.describe("NEXO-ASSISTANT-V1", () => {
  for (const path of ["/", "/servicios/sistemas-web", "/portafolio", "/contacto"]) {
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
      // At rest it sits within 24 px of the corner; when it steps aside (R1) it rises by --a-lift
      // or docks half off the right edge, and never leaves the right side.
      await settled(page);
      const state = await assistant(page).evaluate((node) => ({
        lift: parseFloat(getComputedStyle(node).getPropertyValue("--a-lift")) || 0,
        docked: (node as HTMLElement).dataset.docked === "true",
      }));
      if (state.docked) {
        expect(box.x).toBeLessThan(width);
        expect(box.x + box.width).toBeGreaterThan(width);
      } else {
        expect(width - (box.x + box.width)).toBeLessThanOrEqual(24);
      }
      expect(height - (box.y + box.height) - state.lift).toBeLessThanOrEqual(24);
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
    await nudge(page, 40);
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
    await pressRobot(page);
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
    await pressRobot(page);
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

    await pressRobot(page);
    await expect(dialog).toBeFocused();
    await dialog.getByRole("button", { name: "Cerrar el asistente" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");

    await pressRobot(page);
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();

    await pressRobot(page);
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
    await pressRobot(page);
    await page.waitForTimeout(400);
    results = await new AxeBuilder({ page }).include("[data-nexo-assistant]").withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  });

  test("sin desbordamiento horizontal con el panel abierto", async ({ page }) => {
    await open(page);
    await pressRobot(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("no aparece en el panel de administración", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator("[data-nexo-assistant]")).toHaveCount(0);
  });
});

/** Pixels of a screenshot of the robot, read in the page (no image library needed). */
async function robotPixels(page: Page) {
  const shot = await trigger(page).screenshot();
  return page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return { width: image.width, height: image.height, data: Array.from(ctx.getImageData(0, 0, image.width, image.height).data) };
  }, shot.toString("base64"));
}

function region(pixels: Awaited<ReturnType<typeof robotPixels>>, x0: number, x1: number, y0: number, y1: number) {
  const out: Array<[number, number, number]> = [];
  for (let y = Math.round(y0 * pixels.height); y < y1 * pixels.height; y += 1) {
    for (let x = Math.round(x0 * pixels.width); x < x1 * pixels.width; x += 1) {
      const i = (y * pixels.width + x) * 4;
      out.push([pixels.data[i], pixels.data[i + 1], pixels.data[i + 2]]);
    }
  }
  return out;
}

const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function readyScene(page: Page) {
  const webgl = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl")));
  test.skip(!webgl, "Sin WebGL se queda el póster (otra prueba lo cubre).");
  await trigger(page).focus();
  await expect(assistant(page)).toHaveAttribute("data-scene", "ready", { timeout: 20_000 });
  await page.waitForTimeout(800);
}

test.describe("NEXO-ASSISTANT-V1-R1 · acabado, colisiones y respaldo", () => {
  test("sin colisiones: ningún elemento interactivo queda bajo el robot al recorrer las páginas", async ({ page }) => {
    test.setTimeout(120_000);
    const viewport = page.viewportSize()!;
    for (const path of ["/", "/servicios/sistemas-web", "/portafolio", "/contacto"]) {
      await open(page, path);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += Math.round(viewport.height * 0.6)) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior }), y);
        // The robot re-checks after the scroll settles and moves with a 0.35 s transition; content may
        // also be revealing. It must be clear of every control within 2 s of the scroll stopping.
        await expect.poll(() => collisions(page), { message: `${path} @ ${y}px`, timeout: 2000 }).toEqual([]);
      }
    }
  });

  test("los CTA del hero quedan completamente pulsables (centro y esquinas)", async ({ page }) => {
    await open(page);
    await settled(page);
    for (const name of [/^Cotizar proyecto/, /^Explorar servicios/]) {
      const cta = page.locator("[data-v6-hero]").getByRole("link", { name }).first();
      await expect(cta).toBeVisible();
      const box = (await cta.boundingBox())!;
      const points = [
        [0.5, 0.5],
        [0.04, 0.2],
        [0.96, 0.2],
        [0.04, 0.8],
        [0.96, 0.8],
      ];
      for (const [px, py] of points) {
        const ok = await cta.evaluate(
          (node, [x, y]) => {
            const hit = document.elementFromPoint(x, y);
            return Boolean(hit && (hit === node || node.contains(hit)));
          },
          [box.x + box.width * px, box.y + box.height * py],
        );
        expect(ok, `${String(name)} en (${px}, ${py})`).toBe(true);
      }
    }
  });

  test("en reposo, el robot apartado sigue a la vista y accesible", async ({ page }) => {
    await open(page);
    await settled(page);
    const box = (await trigger(page).boundingBox())!;
    const width = page.viewportSize()!.width;
    // At least half of it stays on screen, and keyboard focus brings it fully into view.
    expect(Math.min(box.x + box.width, width) - box.x).toBeGreaterThanOrEqual(box.width * 0.45);
    await page.keyboard.press("Tab");
    await trigger(page).focus();
    await settled(page);
    const focused = (await trigger(page).boundingBox())!;
    expect(focused.x + focused.width).toBeLessThanOrEqual(width);
  });

  test("visor negro navy en reposo y logotipo oficial al activarse", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido no hay escena 3D.");
    const logo: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/images/nexo-wordmark.webp")) logo.push(request.url());
    });
    await open(page, "/servicios/sistemas-web");
    await readyScene(page);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(600);
    await settled(page);
    const resting = await assistant(page).evaluate((node) => !(node as HTMLElement).dataset.compact);
    test.skip(!resting, "Aquí el robot está apartado (compacto o acoplado); la apariencia se mide en reposo.");

    // Closed: the glass between the eyes is deep navy, not grey.
    const closed = region(await robotPixels(page), 0.36, 0.5, 0.2, 0.27);
    const luminance = median(closed.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b));
    expect(luminance).toBeLessThan(40);
    expect(median(closed.map(([r, , b]) => b - r))).toBeGreaterThanOrEqual(0);

    // Active: the visor lifts and the official logo (cyan → violet → magenta mark) lights the screen.
    await pressRobot(page);
    await expect(page.getByRole("dialog", { name: "Hola, soy Nexo." })).toBeVisible();
    await page.waitForTimeout(4200);
    expect(logo.length).toBeGreaterThan(0);
    const open3d = region(await robotPixels(page), 0.1, 0.9, 0.2, 0.7);
    const cyan = open3d.filter(([r, g, b]) => g > 150 && b > 180 && r < 120).length;
    const magenta = open3d.filter(([r, g, b]) => r > 140 && b > 160 && g < 110).length;
    expect(cyan).toBeGreaterThan(8);
    expect(magenta).toBeGreaterThan(4);
    // No orange anywhere on the robot.
    const orange = open3d.filter(([r, g, b]) => r > 200 && g > 90 && g < 170 && b < 80).length;
    expect(orange).toBe(0);
  });

  test("el panel responde al instante aunque la escena se esté creando", async ({ page }) => {
    await open(page, "/servicios/sistemas-web");
    const started = Date.now();
    await pressRobot(page);
    await expect(page.getByRole("dialog", { name: "Hola, soy Nexo." })).toBeVisible();
    expect(Date.now() - started).toBeLessThan(1500);
  });

  test("panel en el móvil: opaco, dentro de la pantalla y sin ocuparla entera", async ({ page }) => {
    await open(page, "/");
    await pressRobot(page);
    const dialog = page.getByRole("dialog", { name: "Hola, soy Nexo." });
    await expect(dialog).toBeVisible();
    const viewport = page.viewportSize()!;
    const box = (await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.height).toBeLessThan(viewport.height * 0.9);
    const background = await dialog.evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(background).toMatch(/^rgb\(/);
    // The official WhatsApp glyph on the main CTA.
    await expect(dialog.locator("[data-assistant-option='general'] [data-whatsapp-glyph]")).toHaveCount(1);
  });

  test("sin WebGL: póster estático y panel funcional", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error: narrowed for the test
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
      };
    });
    await open(page);
    await page.mouse.move(100, 100);
    await nudge(page, 30);
    await page.waitForTimeout(2600);
    await expect(assistant(page)).toHaveAttribute("data-scene", "poster");
    await expect(assistant(page).locator("canvas")).toHaveCount(0);
    await pressRobot(page);
    await expect(page.getByRole("dialog", { name: "Hola, soy Nexo." })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Hola, soy Nexo." })).toHaveCount(0);
  });

  test("Home: sin desplazamientos de diseño causados por el asistente", async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __shifts: number }).__shifts = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; sources?: Array<{ node?: Node }> }>) {
          if (entry.sources?.some((source) => source.node instanceof Element && source.node.closest("[data-nexo-assistant]")))
            (window as unknown as { __shifts: number }).__shifts += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await open(page);
    await page.mouse.move(300, 300);
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => (window as unknown as { __shifts: number }).__shifts)).toBe(0);
  });

  test("navegar de la Home al portafolio conserva un solo asistente, cerrado", async ({ page }) => {
    await open(page);
    const nav = page.getByRole("link", { name: "Portafolio" }).first();
    if (!(await nav.isVisible())) await page.getByRole("button", { name: /Menú/ }).click();
    await page.getByRole("link", { name: "Portafolio" }).first().click();
    await expect(page).toHaveURL(/\/portafolio/);
    await expect(assistant(page)).toHaveCount(1);
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
    // The portfolio hero reveals its index after the client navigation; the robot steps aside once it lands.
    await expect.poll(() => collisions(page), { timeout: 8000 }).toEqual([]);
  });
});

test.describe("NEXO-ASSISTANT-V1 con movimiento reducido", () => {
  test.use({ reducedMotion: "reduce" });

  test("se queda el póster: three.js no se descarga aunque haya interacción", async ({ page }) => {
    await open(page);
    await page.mouse.move(300, 300);
    await nudge(page, 60);
    await page.waitForTimeout(1500);
    await expect(assistant(page)).toHaveAttribute("data-scene", "poster");
    await expect(assistant(page).locator("canvas")).toHaveCount(0);
    await pressRobot(page);
    await expect(page.getByRole("dialog", { name: "Hola, soy Nexo." })).toBeVisible();
  });
});
