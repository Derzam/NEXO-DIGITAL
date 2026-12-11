import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-V6-P1 — prototipo aislado en /v6 (Beyond the Click).
 * Cubre aislamiento, estructura, Laboratorio, mouse viajero (recorrido, reversibilidad,
 * zonas de exclusión), movimiento reducido, sin JavaScript, teclado, a11y, responsive
 * e integridad de la Home y de las demás rutas.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const SIZES = [
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const;

type Box = { x: number; y: number; width: number; height: number };

const reduced = (testInfo: TestInfo) => testInfo.project.use.reducedMotion === "reduce";
const viewportWidth = (testInfo: TestInfo) => testInfo.project.use.viewport?.width ?? 1280;
const isWidestProject = (testInfo: TestInfo) => viewportWidth(testInfo) === 1440;

async function openV6(page: Page) {
  await page.route("https://wa.me/**", (route) => route.fulfill({ status: 200, contentType: "text/plain", body: "WhatsApp" }));
  await page.goto("/v6");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior }), y);
  // Two frames: scroll event → rAF render.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function product(page: Page) {
  return page.evaluate(() => {
    const node = document.querySelector<HTMLElement>("[data-v6-product]");
    if (!node) return null;
    const style = getComputedStyle(node);
    const r = node.getBoundingClientRect();
    return {
      box: { x: r.x, y: r.y, width: r.width, height: r.height },
      cx: r.x + r.width / 2,
      cy: r.y + r.height / 2,
      opacity: Number(style.opacity),
      visible: style.visibility === "visible" && Number(style.opacity) > 0.02,
      transform: node.style.transform,
      key: node.dataset.v6Key ?? "",
    };
  });
}

/** Rectangles the product must never cover: nav, H1, CTAs, headings and the whole Lab (P3 removed the hero strip). */
async function avoidZones(page: Page) {
  return page.evaluate(() => {
    const selectors = [
      "[data-v6-avoid]",
      "[data-v6-root] h2",
      "[data-v6-root] .button, [data-v6-root] a[class*='button']",
      "#v6-lab-panel",
      "[role='group'][aria-label='Variantes del laboratorio']",
    ];
    const seen = new Set<Element>();
    const zones: { name: string; box: { x: number; y: number; width: number; height: number } }[] = [];
    for (const selector of selectors) {
      for (const el of Array.from(document.querySelectorAll(selector))) {
        if (seen.has(el)) continue;
        seen.add(el);
        // Skip content that is not rendered (e.g. the closed mobile menu inside <details>).
        if (!(el as HTMLElement).checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const name = (el.getAttribute("data-v6-avoid") || el.tagName.toLowerCase()) + ":" + (el.textContent || "").trim().slice(0, 24);
        zones.push({ name, box: { x: r.x, y: r.y, width: r.width, height: r.height } });
      }
    }
    return zones;
  });
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

const noHorizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe("NEXO-V6-P1 · prototipo /v6", () => {
  test("aislamiento: noindex/nofollow, fuera del sitemap, sin enlaces públicos y con nav propia", async ({ page, request }) => {
    await openV6(page);
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");
    expect(robots).toContain("nofollow");
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    // P2-R1 · dirección A: the second line of the H1 («con un clic.») is the blue emphasis.
    await expect(page.locator("h1 em")).toHaveText("con un clic.");
    // The global header/footer are replaced by the route's own editorial nav and footer strip.
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);
    await expect(page.locator("footer[data-proposal]")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Pie de página" })).toHaveCount(1);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#070c17");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).not.toContain("/v6");
    await page.goto("/");
    await expect(page.locator('a[href^="/v6"]')).toHaveCount(0);
  });

  test("estructura: secciones, anclajes, CTAs y enlaces internos reales", async ({ page, request }) => {
    await openV6(page);
    // P2: /v6 and the Home share one composition. Sections carry the Home's historical
    // anchors; the prototype's own anchors (#material, #proceso, #contacto) stay on the
    // first block of their section, so both sets resolve once and to a visible target.
    for (const id of ["inicio", "servicios", "laboratorio", "portafolio", "metodologia", "resenas", "preguntas", "conversemos"]) {
      await expect(page.locator(`section#${id}`)).toHaveCount(1);
    }
    for (const id of ["material", "soluciones", "proceso", "contacto"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    const hero = page.locator("#inicio");
    await expect(hero.getByRole("link", { name: "Explorar servicios" })).toHaveAttribute("href", "/#servicios");
    await expect(hero.getByRole("link", { name: /Cotizar proyecto/ })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
    await expect(page.locator("#contacto").getByRole("link", { name: "Preparar mi solicitud" })).toHaveAttribute("href", "/contacto");
    await expect(page.locator("#servicios").getByRole("link")).toHaveCount(9);
    // NEXO-V6-P4-A: las nueve referencias del portafolio, agrupadas en cuatro carpetas.
    await expect(page.locator("[data-v6-project]")).toHaveCount(9);
    for (const id of ["orventi", "llevaki", "llevaki-rider", "llevaki-negocios", "llevaki-web", "mouly-inventarios", "centro-psicologico-dharma", "sweets-by-kate", "estudio-conceptual"]) {
      await expect(page.locator(`[data-v6-project='${id}']`)).toHaveAttribute("href", `/portafolio#proyecto-${id}`);
    }
    await expect(page.locator("[data-pf-folder='carpeta-apps'] [data-v6-project]")).toHaveCount(4);
    await expect(page.locator("[data-v6-project='estudio-conceptual']")).toContainText("no es un cliente ni un producto entregado");

    const hrefs = await page.locator("[data-v6-root] a[href^='/']").evaluateAll((links) =>
      Array.from(new Set(links.map((link) => (link.getAttribute("href") || "").split("#")[0] || "/"))),
    );
    expect(hrefs.length).toBeGreaterThan(12);
    for (const href of hrefs) {
      const response = await request.get(href);
      expect(response.status(), href).toBeLessThan(400);
    }
    // Every section opts out of the global MotionEnhancer.
    const sections = await page.locator("[data-v6-root] section").evaluateAll((all) => all.map((s) => s.getAttribute("data-motion")));
    expect(sections.every((value) => value === "off")).toBe(true);
  });

  test("Laboratorio: trazo, nombre y tres datos sincronizados; teclado y aria", async ({ page }, testInfo) => {
    await openV6(page);
    const group = page.getByRole("group", { name: "Variantes del laboratorio" });
    await group.scrollIntoViewIfNeeded();
    const buttons = group.getByRole("button");
    await expect(buttons).toHaveCount(3);
    await expect(page.locator("[data-v6-lab-name]")).toHaveAttribute("aria-live", "polite");

    const variants = [
      { name: "Web", id: "web", stroke: "1.25", fact: "7 anchos de pantalla" },
      { name: "Software", id: "software", stroke: "1.75", fact: "exige inicio de sesión" },
      { name: "Automatización", id: "automatizacion", stroke: "2.5", fact: "tú decides enviarlo" },
    ];
    // Keyboard first: focus + Enter / Space on native buttons.
    for (const [index, variant] of variants.entries()) {
      const button = group.getByRole("button", { name: variant.name });
      await button.focus();
      await page.keyboard.press(index % 2 ? "Space" : "Enter");
      await expect(button).toHaveAttribute("aria-pressed", "true");
      for (const other of variants.filter((v) => v !== variant)) {
        await expect(group.getByRole("button", { name: other.name })).toHaveAttribute("aria-pressed", "false");
      }
      const path = page.locator("#v6-lab-panel path");
      await expect(path).toHaveCount(1);
      await expect(path).toHaveAttribute("data-v6-lab-path", variant.id);
      await expect(path).toHaveAttribute("stroke-width", variant.stroke);
      await expect(page.locator("[data-v6-lab-name]")).toHaveAttribute("data-v6-lab-name", variant.id);
      await expect(page.locator("[data-v6-lab-name] strong")).toHaveText(variant.name);
      const facts = page.locator(`[data-v6-lab-facts='${variant.id}'] li`);
      await expect(facts).toHaveCount(3);
      await expect(page.locator("[data-v6-lab-facts]")).toContainText(variant.fact);
      const length = await path.evaluate((node) => (node as SVGPathElement).getTotalLength());
      expect(length).toBeGreaterThan(400);
    }
    // Focus is visible (outline drawn in the accent ink).
    const outline = await group.getByRole("button", { name: "Automatización" }).evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");

    // Rapid switching leaves at most one running drawing on the single path.
    await group.getByRole("button", { name: "Web" }).click();
    await group.getByRole("button", { name: "Software" }).click();
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => (a as CSSAnimation).effect && ((a.effect as KeyframeEffect).target as Element | null)?.closest?.("#v6-lab-panel")).length,
    );
    expect(running).toBeLessThanOrEqual(1);
    if (reduced(testInfo)) {
      expect(running).toBe(0);
      const offset = await page.locator("#v6-lab-panel path").evaluate((node) => getComputedStyle(node).strokeDashoffset);
      expect(["0", "0px", "none"]).toContain(offset);
    } else {
      await expect(page.locator("#v6-lab-panel path")).toHaveAttribute("data-drawn", "true");
      // The draw lasts ~2s and ends fully drawn.
      await page.waitForTimeout(2300);
      const offset = await page.locator("#v6-lab-panel path").evaluate((node) => parseFloat(getComputedStyle(node).strokeDashoffset));
      expect(Math.abs(offset)).toBeLessThan(1);
    }
  });

  test("Laboratorio: el trazo se dibuja al entrar en pantalla, no antes", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido el trazo aparece completo (lo cubre la prueba anterior).");
    await openV6(page);
    const path = page.locator("#v6-lab-panel path");
    // Out of view: armed (dash offset = full length, nothing drawn yet).
    await expect(page.locator("[role='group'][aria-label='Variantes del laboratorio']")).toBeAttached();
    await expect.poll(() => path.evaluate((node) => node.style.strokeDasharray)).not.toBe("");
    const armed = await path.evaluate((node) => ({
      length: Math.ceil((node as SVGPathElement).getTotalLength()),
      offset: parseFloat(getComputedStyle(node).strokeDashoffset),
      drawn: (node as SVGPathElement).dataset.drawn ?? "",
    }));
    expect(armed.drawn).toBe("");
    expect(armed.offset).toBeGreaterThanOrEqual(armed.length - 1);
    // Into view: the drawing starts, is visibly in progress, then ends fully drawn.
    await page.locator("#v6-lab-panel").scrollIntoViewIfNeeded();
    await expect(path).toHaveAttribute("data-drawn", "true");
    await page.waitForTimeout(500);
    const mid = await path.evaluate((node) => parseFloat(getComputedStyle(node).strokeDashoffset));
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(armed.length);
    await page.waitForTimeout(2000);
    const end = await path.evaluate((node) => parseFloat(getComputedStyle(node).strokeDashoffset));
    expect(Math.abs(end)).toBeLessThan(1);
  });

  test("mouse viajero: >100 px en los primeros 700 px, K0–K4 y recorrido reversible", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido no hay mouse (otra prueba lo verifica).");
    await openV6(page);
    await expect(page.locator("[data-v6-product]")).toHaveCount(1);
    await expect.poll(async () => (await product(page))?.visible).toBe(true);
    const start = (await product(page))!;
    expect(start.key).toBe("0");
    const desktop = viewportWidth(testInfo) >= 1024;

    let maxShift = 0;
    for (let y = 0; y <= 700; y += 50) {
      await scrollTo(page, y);
      const now = (await product(page))!;
      if (!now.visible) continue;
      maxShift = Math.max(maxShift, Math.hypot(now.cx - start.cx, now.cy - start.cy));
    }
    if (desktop) expect(maxShift).toBeGreaterThan(100);
    else expect(maxShift).toBeGreaterThan(20);

    // P2-R1 QA: below 1024px the fade happens within ~70 px of scroll, so it must be
    // gradual (no step a finger can see) and monotonic, and never under the nav.
    if (!desktop) {
      let previous = 1;
      for (let y = 0; y <= 480 && previous > 0; y += 4) {
        await scrollTo(page, y);
        const now = (await product(page))!;
        expect(now.opacity, `opacity@${y}`).toBeLessThanOrEqual(previous + 1e-6);
        expect(previous - now.opacity, `opacity step@${y}`).toBeLessThanOrEqual(0.1);
        if (now.visible) expect(now.box.y, `top@${y}`).toBeGreaterThanOrEqual(64);
        previous = now.opacity;
      }
      expect(previous).toBe(0);
      await scrollTo(page, 0);
    }

    // Fades before the material section and is hidden at the end.
    const materialTop = await page.locator("[data-v6-section='material']").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await scrollTo(page, materialTop);
    expect((await product(page))!.visible).toBe(false);
    await scrollTo(page, 1e6);
    const end = (await product(page))!;
    expect(end.visible).toBe(false);
    expect(end.key).toBe(desktop ? "4" : "2");

    // Back to the top: exactly the starting state.
    await scrollTo(page, 0);
    const back = (await product(page))!;
    expect(back.transform).toBe(start.transform);
    expect(back.opacity).toBe(start.opacity);
    expect(back.visible).toBe(true);

    // Reversible at an intermediate point too.
    await scrollTo(page, 420);
    const mid = (await product(page))!;
    await scrollTo(page, 1600);
    await scrollTo(page, 420);
    expect((await product(page))!.transform).toBe(mid.transform);

    // Recomputes on layout change.
    if (desktop) {
      await scrollTo(page, 0);
      const before = (await product(page))!.transform;
      await page.setViewportSize({ width: 1180, height: 820 });
      await expect.poll(async () => (await product(page))!.transform).not.toBe(before);
      await expect.poll(() => noHorizontalOverflow(page)).toBe(true);
    }
  });

  test("responsive en 7 tamaños: legibilidad, sin desbordes y zonas de exclusión del mouse", async ({ page }, testInfo) => {
    test.skip(!isWidestProject(testInfo) || reduced(testInfo), "Recorre los 7 tamaños una sola vez por motor.");
    test.setTimeout(240_000);
    await openV6(page);
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.reload();
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      await scrollTo(page, 0);
      expect(await noHorizontalOverflow(page), `${width}x${height} overflow`).toBe(true);

      // Hero legibility: H1 and both CTAs inside the first viewport, readable size, touch-friendly.
      const h1 = (await page.locator("h1").boundingBox())!;
      expect(h1.x).toBeGreaterThanOrEqual(0);
      expect(h1.x + h1.width).toBeLessThanOrEqual(width);
      expect(h1.y + h1.height).toBeLessThanOrEqual(height);
      const h1Size = await page.locator("h1").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(h1Size).toBeGreaterThanOrEqual(36);
      // P2-R1 QA: both CTAs fit entirely inside the first viewport, vertically too
      // (375×667 used to cut «Cotizar proyecto» at the bottom edge).
      for (const cta of await page.locator("#inicio [data-v6-avoid='cta'] a").all()) {
        const box = (await cta.boundingBox())!;
        const name = (await cta.textContent())?.trim().slice(0, 24);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y, `${width}x${height} ${name} top`).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, `${width}x${height} ${name} bottom`).toBeLessThanOrEqual(height);
      }
      // Wordmark (P2-R1 · dirección A): monumental NEXO at the top of the hero, starting at
      // the left margin, behind the product, with its cyan outline twin layered above the
      // product and clipped to the corner where the product rests. Measured once the
      // letters' entrance (v6Rise) has finished. Wider than the viewport on phones, it is
      // cropped by the hero frame and never widens the document.
      await page.locator("[data-v6-wordmark='hero']").evaluate((el) =>
        Promise.all(
          el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined)),
        ),
      );
      const crop = await page.evaluate(() => {
        const frame = document.querySelector("[data-v6-hero]")!;
        const hero = frame.getBoundingClientRect();
        const word = document.querySelector("[data-v6-wordmark='hero']")!;
        const letters = Array.from(word.querySelectorAll(":scope > span")).map((s) => s.getBoundingClientRect());
        const outline = word.querySelector<HTMLElement>("[data-v6-outline]")!;
        const product = document.querySelector<HTMLElement>("[data-v6-product]")!;
        const h1 = document.querySelector("h1")!.getBoundingClientRect();
        return {
          heroTop: hero.top,
          heroRight: hero.right,
          top: Math.min(...letters.map((r) => r.top)),
          bottom: Math.max(...letters.map((r) => r.bottom)),
          first: letters[0].left,
          last: letters[3].right,
          h1Top: h1.top,
          clip: getComputedStyle(frame).overflowX,
          outlineZ: Number(getComputedStyle(outline).zIndex),
          outlineClip: getComputedStyle(outline).clipPath,
          productZ: Number(getComputedStyle(product).zIndex),
          w: document.documentElement.clientWidth,
        };
      });
      expect(crop.first).toBeLessThan(crop.w * 0.06);
      expect(crop.last).toBeGreaterThan(crop.w * 0.6);
      expect(crop.top).toBeGreaterThanOrEqual(crop.heroTop);
      expect(crop.bottom).toBeLessThan(crop.h1Top);
      expect(["clip", "hidden"]).toContain(crop.clip);
      expect(crop.outlineZ).toBeGreaterThan(crop.productZ);
      expect(crop.outlineClip).toContain("inset");

      // Mouse: sample the whole path; whenever it is visible it covers no protected zone.
      const materialTop = await page.locator("[data-v6-section='material']").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      let visibleSamples = 0;
      for (let y = 0; y <= materialTop; y += 50) {
        await scrollTo(page, y);
        const now = await product(page);
        if (!now?.visible) continue;
        visibleSamples++;
        expect(now.box.x, `${width}x${height}@${y} left`).toBeGreaterThanOrEqual(-1);
        expect(now.box.x + now.box.width, `${width}x${height}@${y} right`).toBeLessThanOrEqual(width + 1);
        for (const zone of await avoidZones(page)) {
          expect(overlaps(now.box, zone.box), `${width}x${height}@${y}: mouse sobre ${zone.name}`).toBe(false);
        }
      }
      expect(visibleSamples, `${width}x${height} visible samples`).toBeGreaterThan(0);
      await scrollTo(page, 1e6);
      expect(await noHorizontalOverflow(page)).toBe(true);
    }
  });

  test("R2: ratón servido en el HTML, K0 antes de hidratar idéntico al del controlador y sin parpadeo", async ({ browser }, testInfo) => {
    test.skip(reduced(testInfo), "Con movimiento reducido no hay ratón.");
    const viewport = testInfo.project.use.viewport ?? { width: 1440, height: 900 };
    const options = { viewport, isMobile: testInfo.project.use.isMobile, hasTouch: testInfo.project.use.hasTouch };

    // Server HTML: exactly one product <img>, no client render needed.
    const context = await browser.newContext(options);
    const html = await (await context.request.get("/v6")).text();
    expect(html.match(/data-v6-product=""/g)?.length).toBe(1);

    // Without hydration (JS chunks blocked) the inline boot script alone places it at K0.
    const pre = await context.newPage();
    await pre.route("**/_next/static/chunks/**", (route) => route.abort());
    await pre.goto("/v6", { waitUntil: "load" });
    await pre.evaluate(() => document.fonts.ready);
    await expect(pre.locator("[data-v6-product]")).toBeVisible();
    expect(await pre.evaluate(() => document.querySelector<HTMLElement>("[data-v6-root]")!.dataset.v6Js)).toBeUndefined();
    const before = (await pre.locator("[data-v6-product]").boundingBox())!;
    await pre.close();

    // Normal load: every frame from first paint keeps one visible product with no jump.
    const page = await context.newPage();
    const productRequests: string[] = [];
    page.on("request", (request) => request.url().includes("mouse-premium") && productRequests.push(request.url()));
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number[][] };
      w.__frames = [];
      const tick = () => {
        const img = document.querySelector<HTMLImageElement>("[data-v6-product]");
        if (img) {
          const r = img.getBoundingClientRect();
          const s = getComputedStyle(img);
          const shown = s.visibility === "visible" && Number(s.opacity) > 0.5 && img.complete && img.naturalWidth > 0;
          w.__frames.push([shown ? 1 : 0, r.x, r.y, r.width, document.querySelectorAll("img[data-v6-product]").length]);
        }
        if (performance.now() < 4000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await openV6(page);
    await page.waitForTimeout(1500);
    await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __v6K0?: { done: boolean } }).__v6K0?.done))).toBe(true);
    expect(await page.evaluate(() => document.adoptedStyleSheets.length)).toBe(0);
    const after = (await page.locator("[data-v6-product]").boundingBox())!;
    for (const key of ["x", "y", "width", "height"] as const) expect(Math.abs(after[key] - before[key]), key).toBeLessThanOrEqual(1);

    const frames = await page.evaluate(() => (window as unknown as { __frames: number[][] }).__frames);
    const first = frames.findIndex((f) => f[0] === 1);
    expect(first).toBeGreaterThanOrEqual(0);
    for (let i = first + 1; i < frames.length; i++) {
      expect(frames[i][0], `frame ${i} hidden after first paint`).toBe(1);
      for (const k of [1, 2, 3]) expect(Math.abs(frames[i][k] - frames[i - 1][k]), `frame ${i} jump`).toBeLessThanOrEqual(1);
    }
    expect(Math.max(...frames.map((f) => f[4]))).toBe(1);
    expect(productRequests.length).toBe(1);
    await context.close();
  });

  test("movimiento reducido: sin mouse, Lab dibujado y sin revelados pendientes", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const productRequests: string[] = [];
    page.on("request", (request) => request.url().includes("mouse-premium") && productRequests.push(request.url()));
    await openV6(page);
    // R2: the single <img> is in the server HTML, but never shown and never fetched.
    const product = page.locator("[data-v6-product]");
    await expect(product).toHaveCount(1);
    await expect(product).toBeHidden();
    expect(await product.evaluate((img) => getComputedStyle(img).display)).toBe("none");
    expect(await product.evaluate((img) => (img as HTMLImageElement).currentSrc)).toMatch(/^data:image\/gif/);
    expect(productRequests).toEqual([]);
    await expect(page.locator("[data-v6-r='pending']")).toHaveCount(0);
    await page.locator("#laboratorio").scrollIntoViewIfNeeded();
    await page.locator("#laboratorio").getByRole("button", { name: "Software", exact: true }).click();
    const path = page.locator("#v6-lab-panel path");
    await expect(path).toHaveAttribute("data-v6-lab-path", "software");
    expect(await path.evaluate((node) => (node as SVGPathElement).style.strokeDasharray)).toBe("");
    const spread = await page.locator("[data-v6-wordmark='hero']").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--v6-spread"));
    expect(spread).toBe("");
    await context.close();
  });

  test("sin JavaScript: contenido esencial, Lab legible y sin mouse", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/v6");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // R2: the product <img> is in the server HTML; without JavaScript it is never displayed.
    await expect(page.locator("[data-v6-product]")).toHaveCount(1);
    await expect(page.locator("[data-v6-product]")).toBeHidden();
    expect(await page.locator("[data-v6-product]").evaluate((img) => getComputedStyle(img).display)).toBe("none");
    await expect(page.locator("[data-v6-stage]")).toBeHidden();
    await expect(page.getByRole("group", { name: "Variantes del laboratorio" })).toBeHidden();
    await expect(page.locator("#v6-lab-panel path")).toHaveAttribute("data-v6-lab-path", "web");
    for (const name of ["Web", "Software", "Automatización"]) {
      await expect(page.locator("#v6-lab-panel h3", { hasText: name })).toBeVisible();
    }
    await expect(page.locator("#v6-lab-panel li")).toHaveCount(9);
    await expect(page.locator("#servicios a[href^='/servicios/']")).toHaveCount(9);
    // Native disclosure: FAQ and mobile menu work without scripts.
    const faq = page.locator("details").filter({ hasText: "¿Por dónde empezamos?" });
    await faq.locator("summary").click();
    await expect(faq.getByText("Con una conversación sobre tu negocio", { exact: false })).toBeVisible();
    await page.getByText("Menú", { exact: true }).click();
    await expect(page.getByRole("navigation", { name: "Secciones del prototipo, menú" })).toBeVisible();
    expect(await noHorizontalOverflow(page)).toBe(true);
    await context.close();
  });

  test("teclado: menú móvil, foco visible y CTA alcanzables", async ({ page }, testInfo) => {
    await openV6(page);
    if (viewportWidth(testInfo) < 1100) { // P2-R1: the editorial nav shows its links from 1100px
      const summary = page.getByText("Menú", { exact: true });
      await summary.focus();
      await page.keyboard.press("Enter");
      const menu = page.getByRole("navigation", { name: "Secciones del prototipo, menú" });
      await expect(menu).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(summary).toBeFocused();
      await summary.click();
      await menu.getByRole("link", { name: "Laboratorio" }).click();
      await expect(menu).toBeHidden();
      await expect(page).toHaveURL(/#laboratorio$/);
    } else {
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return { label: el.getAttribute("aria-label") ?? "", outline: getComputedStyle(el).outlineStyle, color: getComputedStyle(el).outlineColor };
      });
      // P2-R1: the brand is the official logo image; the link carries its name.
      expect(focused.label).toContain("Nexo");
      expect(focused.outline).not.toBe("none");
      const servicios = page.getByRole("navigation", { name: "Secciones del prototipo" }).getByRole("link", { name: "Servicios" });
      await servicios.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#servicios$/);
    }
    const quote = page.locator("#contacto").getByRole("link", { name: /Cotizar proyecto/ });
    await quote.focus();
    await expect(quote).toBeFocused();
    await expect(quote).toHaveAttribute("target", "_blank");
    await expect(quote).toHaveAttribute("rel", /noopener/);
  });

  test("accesibilidad WCAG 2.1 AA (axe) con todas las secciones reveladas", async ({ page }) => {
    await openV6(page);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 400) await scrollTo(page, y);
    await expect(page.locator("[data-v6-r='pending']")).toHaveCount(0);
    await page.waitForTimeout(1000);
    const results = await new AxeBuilder({ page }).include("[data-v6-root]").withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    for (const name of ["Software", "Automatización"]) {
      // Scoped to the Lab: since P4-B the services chapter rail also has a "02 Software" button.
      await page.locator("#laboratorio").getByRole("button", { name, exact: true }).click();
      await page.waitForTimeout(500); // let the 0.2s colour transition of the pressed button settle
      const lab = await new AxeBuilder({ page }).include("#laboratorio").withTags(WCAG).analyze();
      expect(lab.violations).toEqual([]);
    }
  });

  test("integridad: portafolio, servicios y admin conservan su cabecera y pie; la Home es editorial", async ({ page }) => {
    // P2: the Home now renders the same editorial composition (indexable) instead of the
    // previous dark hero; interiors keep the global header and footer.
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);
    await expect(page.locator("footer[data-proposal]")).toHaveCount(0);
    // NEXO-SERVICES-CONSOLIDATION-01: /servicios redirects to /#servicios; a service page stands in.
    for (const path of ["/portafolio", "/servicios/sistemas-web"]) {
      await page.goto(path);
      await expect(page.locator("header[data-proposal]")).toBeVisible();
      await expect(page.locator("footer[data-proposal]")).toHaveCount(1);
      await expect(page.locator("[data-v6-root]")).toHaveCount(0);
      const ground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(ground).not.toBe("rgb(239, 233, 221)");
    }
    await page.goto("/admin/login");
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);
    await expect(page.locator("footer[data-proposal]")).toHaveCount(0);
  });

  test("navegación cliente: al salir de /v6 vuelven la cabecera, el pie y el fondo del sitio", async ({ page }) => {
    await openV6(page);
    // «Explorar servicios» now opens the Home's gallery (/#servicios); the interior page is reached
    // from the footer (NEXO-SERVICES-CONSOLIDATION-01).
    await page.getByRole("navigation", { name: "Pie de página" }).getByRole("link", { name: "Soluciones", exact: true }).click();
    await expect(page).toHaveURL(/\/soluciones$/);
    await expect(page.locator("header[data-proposal]")).toBeVisible();
    await expect(page.locator("footer[data-proposal]")).toHaveCount(1);
    await expect(page.locator("[data-v6-product]")).toHaveCount(0);
    const ground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(ground).not.toBe("rgb(239, 233, 221)");
  });
});
