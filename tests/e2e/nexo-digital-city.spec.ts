import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { industries } from "../../src/lib/content";

const districts = ["comercio", "movilidad", "logistica", "profesionales", "empresas", "emprendimiento"];
const widths = [320, 375, 390, 430, 768, 960, 961, 1024, 1280, 1440, 1536, 1920, 2560];
const wcagAA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("la ciudad conserva sus sectores, enlaces, accesibilidad y controles nativos", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#soluciones");
  const city = page.locator("#soluciones");
  await expect(city.getByRole("heading", { name: "Nexo Digital City" })).toBeVisible();
  await expect(city.locator("[data-city-ready]")).toHaveCount(6);
  const radios = city.getByRole("radio");
  await expect(radios.nth(2)).toBeChecked();

  for (const fromBuilding of [true, false]) {
    for (const [index, id] of districts.entries()) {
      const control = city.locator(`label[for="${id}"]${fromBuilding ? ":has(img)" : ":not(:has(img))"}`);
      if (testInfo.project.use.hasTouch) await control.tap();
      else await control.click();
      await expect(radios.nth(index)).toBeChecked();
      await expect(city.locator("h4:visible")).toHaveText(industries[index].title);
      await expect(city.getByText(industries[index].text, { exact: true })).toBeVisible();
      await expect(city.getByRole("link")).toHaveAttribute("href", "/soluciones");
      await expect(city.locator(`[data-city-route="${id}"] svg`)).toHaveCSS("stroke-width", "7px");
    }
  }

  await radios.last().focus();
  await page.keyboard.press("ArrowRight");
  await expect(radios.first()).toBeChecked();
  await expect(radios.first()).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(radios.last()).toBeChecked();
  await expect(radios.last()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(radios.first()).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(city.getByRole("link")).toBeFocused();
  expect(await city.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
  expect((await new AxeBuilder({ page }).include("#soluciones").withTags(wcagAA).analyze()).violations).toEqual([]);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/soluciones$/);
});

test("la conexión espera sus imágenes y el último sector gana al cambiar rápido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Reproduce a rejected decode on a lazy image before its resource is available.
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      if (this.getAttribute("src")?.startsWith("/digital-city/") && !this.naturalWidth) {
        return Promise.reject(new DOMException("Image is not available yet", "EncodingError"));
      }
      return decode.call(this);
    };
  });
  await page.route("**/digital-city/logistica.webp", (route) => route.abort());
  await page.goto("/#soluciones");
  const city = page.locator("#soluciones");
  await expect(city.getByRole("heading", { name: "Nexo Digital City" })).toBeInViewport();
  await expect(city.locator("[data-city-ready]")).toHaveCount(5);
  await expect(city.locator('[data-city-route="logistica"] svg')).toHaveCSS("visibility", "hidden");
  for (const id of ["comercio", "movilidad", "empresas", "profesionales"]) {
    await city.locator(`label[for="${id}"]:not(:has(img))`).dispatchEvent("click");
  }
  await expect(city.locator("input:checked")).toHaveAttribute("id", "profesionales");
  await expect(city.locator("h4:visible")).toHaveText("Profesionales");
  for (const id of districts) {
    const route = city.locator(`[data-city-route="${id}"]`);
    await expect(route.locator("svg")).toHaveCSS("stroke-width", id === "profesionales" ? "7px" : /^(1\.5|3)px$/);
    await expect(route.locator("img")).toHaveCSS("filter", id === "profesionales" ? /drop-shadow/ : /^brightness\(0\.82\)/);
  }
});

test("la selección sin JavaScript cabe de 320 a 2560 px", async ({ browser }, testInfo) => {
  test.slow();
  const { hasTouch, isMobile, viewport } = testInfo.project.use;
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: "reduce", hasTouch, isMobile, viewport });
  try {
    await page.goto(new URL("/#soluciones", test.info().project.use.baseURL).href);
    const city = page.locator("#soluciones");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const [index, id] of districts.entries()) {
        const control = city.locator(`label[for="${id}"]:not(:has(img))`);
        await control.evaluate((label) => label.scrollIntoView({ block: "center", behavior: "instant" }));
        const cell = (label: HTMLElement) => [label.offsetLeft, label.offsetTop, label.offsetWidth, label.offsetHeight];
        const before = await control.evaluate(cell);
        if (hasTouch) await control.tap();
        else await control.click();
        await expect(city.locator(`input#${id}`)).toBeChecked();
        if (width <= 960) expect(await control.evaluate(cell)).toEqual(before);
        await expect(city.locator("h4:visible")).toHaveText(industries[index].title);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
    }
    await expect(city.locator('[data-city-route="emprendimiento"] svg')).toHaveCSS("stroke-width", "7px");
    const firstRadio = city.getByRole("radio").first();
    await firstRadio.focus();
    await page.keyboard.press("Space");
    await expect(firstRadio).toBeChecked();
    await expect(city.locator("h4:visible")).toHaveText(industries[0].title);
  } finally {
    await page.close();
  }
});
