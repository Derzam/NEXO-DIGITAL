import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// NEXO-V6-P2: the Home is now the editorial composition. Each test keeps the intent of
// the previous-design case (asset quality, 390 hero, service discovery, FAQ by keyboard,
// honest portfolio) and asserts it on the new markup. See docs/NEXO-V6-P2-HOME-INTEGRATION.md §8.

test("hero product asset keeps its full resolution (single premium image)", async ({ page }) => {
  // Previously: the cinematic hero image kept 1600 px for portrait crops.
  await page.goto("/");
  const product = page.locator("[data-v6-product]");
  await expect(product).toHaveAttribute("src", "/images/v6/nexo-v6-mouse-premium.webp");
  const natural = await page.evaluate(async () => {
    const image = new Image();
    image.src = "/images/v6/nexo-v6-mouse-premium.webp";
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  });
  expect(natural).toEqual({ width: 1000, height: 576 });
});

test("390px hero keeps both actions and its closing line within the first viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390");
  await page.goto("/");
  const hero = page.locator("#inicio");
  await expect(hero.getByRole("link", { name: "Explorar servicios" })).toBeVisible();
  await expect(hero.getByRole("link", { name: /Cotizar proyecto/ })).toBeVisible();
  const layout = await hero.evaluate((section) => {
    const actions = section.querySelector("[data-v6-avoid='cta']")!;
    return {
      actionsBottom: actions.getBoundingClientRect().bottom,
      viewportHeight: window.innerHeight,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    };
  });
  expect(layout.actionsBottom).toBeLessThanOrEqual(layout.viewportHeight);
  expect(layout.documentWidth).toBe(layout.viewportWidth);
});

test("service rows link every service page and pass keyboard and axe checks", async ({ page }) => {
  // Previously: service family tabs. The editorial Home lists the same nine services as rows.
  await page.goto("/");
  const services = page.locator("#servicios");
  const links = services.getByRole("link");
  await expect(links).toHaveCount(9);
  for (const slug of ["landing-pages", "sitios-corporativos", "sistemas-web", "aplicaciones-moviles", "inteligencia-artificial", "automatizacion", "auditoria-qa", "seo", "integraciones"]) {
    await expect(services.locator(`a[href="/servicios/${slug}"]`)).toHaveCount(1);
  }
  const automation = services.locator('a[href="/servicios/automatizacion"]');
  await automation.focus();
  await expect(automation).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/servicios/automatizacion");
  await page.goto("/");
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test("FAQ exposes answers and collapses with keyboard", async ({ page }) => {
  // Previously a button with aria-expanded; now a native <details>/<summary> disclosure.
  await page.goto("/");
  const item = page.locator("#preguntas details").filter({ hasText: "¿Cómo se define el precio?" });
  const question = item.locator("summary");
  await question.click();
  await expect(item).toHaveAttribute("open", "");
  await expect(
    page.getByText(
      "Depende del alcance, las funciones, las integraciones y los materiales disponibles. La cotización se prepara después de revisar esos requisitos.",
    ),
  ).toBeVisible();
  // The editorial reveal fades text in (opacity); axe reads blended colours mid-fade, so the
  // audit runs once no reveal in the section is running. A heading left above the viewport
  // can stay pending (opacity 0), which axe treats as not visible.
  await page.waitForFunction(() => document.querySelector("#preguntas")!.getAnimations({ subtree: true }).length === 0);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  const focusableCount = await page.locator('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])').count();
  for (let index = 0; index < focusableCount; index++) {
    if (await question.evaluate(element => element === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(question).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(item).not.toHaveAttribute("open", "");
});

test("portfolio area remains honest and links to the existing route", async ({
  page,
}) => {
  await page.goto("/");
  const portfolio = page.locator("#portafolio");
  await expect(portfolio.getByText("Explora algunos de los proyectos desarrollados por Nexo Digital Studio.", { exact: false })).toBeVisible();
  await expect(page.locator("[data-v6-project='orventi']")).toContainText("entorno Demo");
  await expect(page.locator("[data-v6-project='estudio-conceptual']")).toContainText("no es un cliente ni un producto entregado");
  await portfolio
    .getByRole("link", { name: "Ver el portafolio completo →", exact: true })
    .click();
  await expect(page).toHaveURL("/portafolio");
  await expect(
    page.getByRole("heading", { level: 1, name: "Portafolio de Nexo Digital Studio" }),
  ).toBeVisible();
});
