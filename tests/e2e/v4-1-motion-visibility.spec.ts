import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs/promises";
import path from "node:path";

const evidenceRoot = path.join(
  process.cwd(),
  "docs/evidence/v4-1-motion-enhancement/runtime",
);

async function saveEvidence(
  testInfo: { project: { name: string } },
  name: string,
  page: import("@playwright/test").Page,
  fullPage = false,
) {
  const directory = path.join(evidenceRoot, testInfo.project.name);
  await fs.mkdir(directory, { recursive: true });
  await page.screenshot({
    path: path.join(directory, name),
    fullPage,
    animations: "allow",
  });
}

// NEXO-V6-P2: the Home is now the editorial composition, whose sections opt out of the
// MotionEnhancer (data-motion="off") and use their own entrance and reveals. The
// enhancer's cases (reveal transition, stagger, hover lift, reduced motion) therefore run
// on interior routes that use it. NEXO-SERVICES-CONSOLIDATION-01 retired the /servicios
// catalogue (308 → /#servicios): reveals run on /nosotros, the stagger and the card hover
// on a service page's related services; the Home hero case measures the
// editorial wordmark entrance (v6Rise) instead of the retired .motion-hero-title.
// See docs/NEXO-V6-P2-HOME-INTEGRATION.md §8.

test("hero shows observable initial, middle, and final motion frames", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "La evidencia principal del hero se captura en escritorio.");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const hero = page.locator("#inicio");
  const letter = page.locator("[data-v6-wordmark='hero'] span").first();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const setFrame = async (progress: number) => {
    return letter.evaluate((element, value) => {
      const animation = element
        .getAnimations()
        .find(
          (candidate) =>
            candidate instanceof CSSAnimation &&
            candidate.animationName.includes("v6Rise"),
        ) as CSSAnimation | undefined;
      if (!animation) throw new Error("No se encontró la animación v6Rise");
      const timing = animation.effect?.getTiming();
      if (typeof timing?.duration !== "number") throw new Error("Duración de hero inválida");
      animation.pause();
      animation.currentTime = (timing.delay as number) + timing.duration * value;
      const translate = getComputedStyle(element).translate;
      return { translate, y: translate === "none" ? 0 : parseFloat(translate.split(" ")[1] ?? "0") };
    }, progress);
  };

  const initial = await setFrame(0);
  await saveEvidence(testInfo, "hero-initial.png", page);
  const middle = await setFrame(0.5);
  await saveEvidence(testInfo, "hero-middle.png", page);
  const final = await setFrame(1);
  await saveEvidence(testInfo, "hero-final.png", page);

  expect(Math.abs(initial.y)).toBeGreaterThanOrEqual(30);
  expect(Math.abs(middle.y - initial.y)).toBeGreaterThan(8);
  expect(Math.abs(middle.y)).toBeLessThan(Math.abs(initial.y));
  expect(Math.abs(final.y)).toBeLessThan(0.1);
  await expect(hero.getByRole("link", { name: "Explorar servicios" })).toBeEnabled();
  await expect(hero.getByRole("link", { name: /Cotizar proyecto/ })).toBeEnabled();
  await hero.getByRole("link", { name: "Explorar servicios" }).click();
  await expect(page).toHaveURL(/\/#servicios$/);
});

test("scroll reveal records before, during, and after one real transition", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/nosotros", { waitUntil: "networkidle" });
  const section = page.locator('main section[aria-labelledby="principios-entrega-title"]');
  await expect(section).toHaveAttribute("data-motion", "pending");
  // Sample the pending frame after the initial transform has settled.
  await expect.poll(() => section.evaluate((element) => element.getAnimations().some(
    (animation) => animation instanceof CSSTransition && animation.transitionProperty === "transform" && animation.playState === "running",
  ))).toBe(false);
  await section.evaluate((element) => element.setAttribute("data-motion-test-target", ""));
  const before = await section.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      transform: style.transform,
      y: style.transform === "none" ? 0 : new DOMMatrixReadOnly(style.transform).m42,
      opacity: style.opacity,
    };
  });
  expect(before.y).toBeGreaterThanOrEqual(30);
  await saveEvidence(testInfo, "reveal-before.png", page, true);

  await page.evaluate(() => {
    const target = document.querySelector<HTMLElement>("[data-motion-test-target]");
    if (!target) throw new Error("No se encontró la sección de prueba");
    target.dataset.motionTestRuns = "0";
    target.addEventListener("transitionrun", (event) => {
      if (event.target === target && event.propertyName === "transform") {
        target.dataset.motionTestRuns = String(Number(target.dataset.motionTestRuns) + 1);
      }
    });
  });
  await page.evaluate(() => {
    const target = document.querySelector<HTMLElement>("[data-motion-test-target]");
    if (!target) throw new Error("No se encontró la sección de prueba");
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4);
  });
  await expect(section).toHaveAttribute("data-motion", "visible");
  await expect(section).toHaveAttribute("data-motion-test-runs", "1");

  const transition = await section.evaluate((element) => {
    const animation = element
      .getAnimations()
      .find(
        (candidate) =>
          candidate instanceof CSSTransition &&
          candidate.transitionProperty === "transform",
      ) as CSSTransition | undefined;
    if (!animation) throw new Error("No se creó una transición CSS real para el reveal");
    const duration = Number(animation.effect?.getTiming().duration ?? 0);
    animation.pause();
    animation.currentTime = duration / 2;
    const transform = getComputedStyle(element).transform;
    return {
      duration,
      playState: animation.playState,
      transform,
      y: transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42,
    };
  });
  expect(transition.duration).toBeGreaterThanOrEqual(650);
  expect(transition.duration).toBeLessThanOrEqual(700);
  expect(Math.abs(transition.y)).toBeGreaterThan(2);
  expect(Math.abs(transition.y)).toBeLessThan(before.y);
  await saveEvidence(testInfo, "reveal-middle.png", page);

  const finishTransition = await section.evaluate((element) => {
    const animation = element
      .getAnimations()
      .find(
        (candidate) =>
          candidate instanceof CSSTransition &&
          candidate.transitionProperty === "transform",
      ) as CSSTransition | undefined;
    if (!animation) throw new Error("La transición de reveal se perdió antes del fotograma final");
    animation.currentTime = Number(animation.effect?.getTiming().duration ?? 0) + 1;
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
  });
  expect(Math.abs(finishTransition)).toBeLessThan(0.1);
  await saveEvidence(testInfo, "reveal-final.png", page);

  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
  });
  await section.scrollIntoViewIfNeeded();
  expect(await section.getAttribute("data-motion-test-runs")).toBe("1");

  if (testInfo.project.name === "desktop-1440") {
    // Stagger of motion items: a service page's related services sit below the fold of a
    // 400 px-tall window, where the enhancer staggers their tiles.
    await page.setViewportSize({ width: 1440, height: 400 });
    await page.goto("/servicios/sitios-corporativos", { waitUntil: "networkidle" });
    const catalog = page.locator("main section[data-motion]:has(.interior-service-tile)");
    await expect(catalog).toHaveAttribute("data-motion", "pending");
    await page.evaluate(() => {
      const target = document.querySelector<HTMLElement>("main section[data-motion]:has(.interior-service-tile)");
      if (!target) throw new Error("No se encontraron los servicios relacionados");
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4);
    });
    await expect(catalog).toHaveAttribute("data-motion", "visible");
    const card = catalog.locator(".interior-service-tile").nth(1);
    const stagger = await card.evaluate((element) => {
      const animation = element
        .getAnimations()
        .find(
          (candidate) =>
            candidate instanceof CSSTransition &&
            candidate.transitionProperty === "translate",
        ) as CSSTransition | undefined;
      return animation
        ? {
            duration: Number(animation.effect?.getTiming().duration ?? 0),
            delay: Number(animation.effect?.getTiming().delay ?? 0),
            translate: getComputedStyle(element).translate,
          }
        : null;
    });
    expect(stagger).not.toBeNull();
    expect(stagger?.duration).toBeGreaterThanOrEqual(500);
    expect(stagger?.duration).toBeLessThanOrEqual(650);
    expect(stagger?.translate).not.toBe("none");
  }
});

test("public service card gains depth on hover and returns at rest", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "El hover se mide solo con puntero fino de escritorio.");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/servicios/sitios-corporativos", { waitUntil: "networkidle" });
  const card = page.locator(".service-card").first();
  await card.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const before = await card.evaluate((element) => {
    const style = getComputedStyle(element);
    return { y: style.transform === "none" ? 0 : new DOMMatrixReadOnly(style.transform).m42 };
  });
  expect(Math.abs(before.y)).toBeLessThan(0.1);
  await saveEvidence(testInfo, "card-rest.png", page);
  await card.hover();
  await page.waitForFunction(() => {
    const element = document.querySelector(".service-card");
    if (!element) return false;
    const transform = getComputedStyle(element).transform;
    return (transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42) <= -5.5;
  });
  const hovered = await card.evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
  });
  expect(hovered).toBeLessThanOrEqual(-5.5);
  await saveEvidence(testInfo, "card-hover.png", page);

  await page.mouse.move(0, 0);
  await page.waitForFunction(() => {
    const element = document.querySelector(".service-card");
    if (!element) return false;
    const transform = getComputedStyle(element).transform;
    return Math.abs(transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42) < 0.1;
  });
  const restored = await card.evaluate((element) => {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
  });
  expect(Math.abs(restored)).toBeLessThan(0.1);
});

test("reduced motion removes decorative animation and dynamically reveals pending content", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/nosotros", { waitUntil: "networkidle" });
  const section = page.locator('main section[aria-labelledby="principios-entrega-title"]');
  await expect(section).toHaveAttribute("data-motion", "pending");
  await section.evaluate((element) => element.setAttribute("data-motion-test-target", ""));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("main section[data-motion='pending']")).toHaveCount(0);
  const reduced = await page.evaluate(() => {
    const target = document.querySelector("[data-motion-test-target]");
    return {
      pending: document.querySelectorAll("main section[data-motion='pending']").length,
      sectionTransform: target ? getComputedStyle(target).transform : null,
      sectionOpacity: target ? getComputedStyle(target).opacity : null,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    };
  });
  expect(reduced.pending).toBe(0);
  expect(reduced.sectionTransform).toBe("none");
  expect(reduced.sectionOpacity).toBe("1");
  expect(reduced.scrollBehavior).toBe("auto");
  await saveEvidence(testInfo, "reduced-motion.png", page);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("main section[data-motion='pending']")).toHaveCount(0);
  await expect(section).toHaveAttribute("data-motion", "visible");

  // Home: the editorial entrance and reveals stand down under reduced motion as well.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Explorar servicios" })).toBeVisible();
  const home = await page.evaluate(() => ({
    letters: Array.from(document.querySelectorAll("[data-v6-wordmark='hero'] span"), (node) => getComputedStyle(node).animationName),
    pending: document.querySelectorAll("[data-v6-r='pending']").length,
    product: getComputedStyle(document.querySelector("[data-v6-product]")!).display,
  }));
  expect(home.letters).toEqual(["none", "none", "none", "none"]);
  expect(home.pending).toBe(0);
  expect(home.product).toBe("none");
});

test("public content and links remain available without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    reducedMotion: "no-preference",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  for (const route of ["/", "/nosotros"]) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main")).toBeVisible();
    const visibility = await page.evaluate(() => {
      const sections = Array.from(document.querySelectorAll("main section"));
      return {
        hidden: sections.filter((section) => {
          const style = getComputedStyle(section);
          return style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0;
        }).length,
        // data-motion="off" is the editorial Home's server-rendered opt-out marker, not a motion state.
        motionAttributes: document.querySelectorAll("main [data-motion]:not([data-motion='off'])").length,
        links: Array.from(document.querySelectorAll("main a")).filter((link) =>
          getComputedStyle(link).visibility !== "hidden",
        ).length,
      };
    });
    expect(visibility.hidden, `hidden sections without JavaScript at ${route}`).toBe(0);
    expect(visibility.motionAttributes).toBe(0);
    expect(visibility.links).toBeGreaterThan(0);
  }
  await context.close();
});

test("Next.js Link navigation initializes one public observer and admin receives no enhancer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "networkidle" });
  // «Explorar servicios» now stays on the Home (/#servicios). The client navigation to an
  // enhanced route starts, like the old hero link did, from the top of the Home (the enhancer
  // only prepares sections below the fold at mount): the nav «Portafolio» link on desktop, the
  // menu's «Nosotros» page link below the menu breakpoint.
  const target = (test.info().project.use.viewport?.width ?? 1440) >= 1100 ? "portafolio" : "nosotros";
  if (target === "portafolio") {
    await page.getByRole("navigation", { name: "Secciones de la página", exact: true }).getByRole("link", { name: "Portafolio", exact: true }).click();
  } else {
    await page.getByText("Menú", { exact: true }).click();
    await page.getByRole("navigation", { name: "Secciones de la página, menú", exact: true }).getByRole("link", { name: "Nosotros", exact: true }).click();
  }
  await expect(page).toHaveURL(new RegExp(`/${target}$`));
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("main section[data-motion='pending'], main section[data-motion='visible']").first()).toHaveCount(1);
  const servicePending = await page.locator("main section[data-motion='pending']").count();
  const serviceVisible = await page.locator("main section[data-motion='visible']").count();
  expect(servicePending + serviceVisible).toBeGreaterThan(0);
  await page.locator("main section[data-motion='pending']").first().scrollIntoViewIfNeeded();
  await expect(page.locator("main section[data-motion='visible']").first()).toBeVisible();

  await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Acceso Administrativo" })).toBeVisible();
  await expect(page.locator("[data-motion], .motion-hero-title")).toHaveCount(0);
});

test("desktop home retains automated WCAG 2.1 AA checks under reduced motion", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop-1440", "axe se ejecuta una vez en escritorio con movimiento reducido.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("record a short real-motion browser demonstration", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "El video de evidencia se graba una vez en escritorio.");
  const videoDirectory = path.join(evidenceRoot, "video");
  await fs.mkdir(videoDirectory, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
    recordVideo: { dir: videoDirectory, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const wordmark = page.locator("[data-v6-wordmark='hero']");
  await expect(wordmark).toBeVisible();
  await wordmark.evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined)));
  });
  await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" as ScrollBehavior }));
  await page.waitForTimeout(400);
  await page.goto("/servicios/sitios-corporativos", { waitUntil: "networkidle" });
  const card = page.locator(".service-card").first();
  await card.hover();
  await page.waitForFunction(() => {
    const element = document.querySelector(".service-card");
    if (!element) return false;
    const transform = getComputedStyle(element).transform;
    return (transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42) <= -5.5;
  });
  const video = page.video();
  await context.close();
  if (video) {
    const source = await video.path();
    const destination = path.join(videoDirectory, "motion-demo.webm");
    await fs.rename(source, destination);
    expect((await fs.stat(destination)).size).toBeGreaterThan(10_000);
  } else {
    throw new Error("Playwright no generó el video de movimiento real");
  }
});
