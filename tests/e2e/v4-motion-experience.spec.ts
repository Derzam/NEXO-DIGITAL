import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const publicRoutes = [
  "/",
  "/servicios/sitios-corporativos",
  "/portafolio",
  "/nosotros",
  "/blog",
  "/contacto",
];

// NEXO-V6-P2: the Home is the editorial composition. Its sections opt out of the
// MotionEnhancer (data-motion="off") and use their own reveal, so the enhancer's
// pending → visible checks run on an interior route that still uses it.
test("hero, navigation and CTAs remain visible and usable", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("#inicio");
  await expect(hero.getByRole("heading", { level: 1, name: "Todo comienza con un clic." })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Explorar servicios" })).toBeVisible();
  await expect(hero.getByRole("link", { name: /Cotizar proyecto/ })).toBeVisible();
  await hero.getByRole("link", { name: "Explorar servicios" }).click();
  // NEXO-SERVICES-CONSOLIDATION-01: the Home's cinematic gallery is the Services page.
  await expect(page).toHaveURL(/\/#servicios$/);
  await expect(page.locator("#servicios")).toBeInViewport();
  await page.goto("/");
  if ((page.viewportSize()?.width ?? 1440) < 1100) {
    await page.getByText("Menú", { exact: true }).click();
    await page.getByRole("navigation", { name: "Secciones de la página, menú" }).getByRole("link", { name: "Servicios" }).first().click();
  } else {
    await page.getByRole("navigation", { name: "Secciones de la página", exact: true }).getByRole("link", { name: "Servicios" }).click();
  }
  await expect(page).toHaveURL(/#servicios$/);
});

test("below-the-fold reveal completes and a keyboard focus reveals its section", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile-375", "Este viewport ejecuta toda la suite con reduced motion.");
  await page.goto("/nosotros");
  const scrollSection = page.locator('main section[aria-labelledby="principios-entrega-title"]');
  await expect(scrollSection).toHaveAttribute("data-motion", "pending");
  await scrollSection.scrollIntoViewIfNeeded();
  await expect(scrollSection).toHaveAttribute("data-motion", "visible");

  await page.goto("/nosotros");
  const keyboardSection = page.locator("main section[data-motion]").last();
  await expect(keyboardSection).toHaveAttribute("data-motion", "pending");
  const focusable = keyboardSection.getByRole("link").first();
  await focusable.focus();
  await expect(keyboardSection).toHaveAttribute("data-motion", "visible");
  await expect(focusable).toBeFocused();
});

test("reduced motion disables motion and keeps all page content visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("main section[data-motion='pending']")).toHaveCount(0);
  await expect(page.locator("[data-v6-r='pending']")).toHaveCount(0);
  const heroTitle = page.getByRole("heading", { level: 1 });
  await expect(heroTitle).toBeVisible();
  const letters = await page.locator("[data-v6-wordmark='hero'] span").evaluateAll((all) => all.map((element) => getComputedStyle(element).animationName));
  expect(letters.length).toBe(4);
  expect(letters.every((name) => name === "none")).toBe(true);
  expect(await page.locator("html").evaluate((element) => getComputedStyle(element).scrollBehavior)).toBe("auto");
});

test("public routes have no horizontal overflow and no automated accessibility violations on home", async ({ page }) => {
  for (const route of publicRoutes) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      viewportWidth: window.innerWidth,
    }));
    expect(dimensions.documentWidth, `horizontal overflow at ${route}`).toBeLessThanOrEqual(dimensions.viewportWidth);
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("server-rendered content and CTA remain available when JavaScript is disabled", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Todo comienza con un clic." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explorar servicios" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lo que imaginas, lo construimos." })).toBeVisible();
  await context.close();
});
