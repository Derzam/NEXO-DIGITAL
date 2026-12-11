import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * NEXO-V6-P2 — la composición editorial "Beyond the Click" como Home pública (/).
 * Cubre SEO indexable, anclajes históricos y nuevos, reseñas con el formulario real,
 * FAQ nativa, navegación editorial (escritorio y menú móvil), navegación cliente con
 * Atrás, movimiento reducido y sin JavaScript. El recorrido del ratón, el Laboratorio y
 * los 7 tamaños se cubren en nexo-v6-prototype.spec.ts sobre la misma composición.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const HOME_TITLE = "Páginas web y software a medida en Ecuador | Nexo Digital Studio";
const SECTION_ANCHORS = ["servicios", "laboratorio", "portafolio", "metodologia", "resenas", "preguntas", "conversemos"];
const BLOCK_ANCHORS = ["material", "soluciones", "proceso", "contacto"];

const viewportWidth = (testInfo: TestInfo) => testInfo.project.use.viewport?.width ?? 1280;
const reduced = (testInfo: TestInfo) => testInfo.project.use.reducedMotion === "reduce";

async function openHome(page: Page, hash = "") {
  await page.route("**/_vercel/insights/script.js", (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: "" }),
  );
  await page.route("https://wa.me/**", (route) => route.fulfill({ status: 200, contentType: "text/plain", body: "WhatsApp" }));
  await page.goto(`/${hash}`);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

test.describe("NEXO-V6-P2 · Home editorial", () => {
  test("SEO: indexable, metadatos comerciales, un H1 y sin rastro del prototipo", async ({ page }) => {
    await openHome(page);
    await expect(page).toHaveTitle(HOME_TITLE);
    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toBe("index, follow");
    expect(new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!).pathname).toBe("/");
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toMatch(/páginas web, sistemas empresariales/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", HOME_TITLE);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /nexo-threshold\.webp$/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    await expect(page.locator('meta[name="google-site-verification"]')).toHaveCount(2);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.map((text) => JSON.parse(text)["@type"])).toContain("Organization");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    // No prototype wording in anything a search engine or a share card reads.
    const head = await page.evaluate(() =>
      Array.from(document.head.querySelectorAll("title, meta")).map((node) => node.textContent + " " + (node.getAttribute("content") ?? "")).join(" "),
    );
    expect(head.toLowerCase()).not.toContain("prototipo");
    expect(head.toLowerCase()).not.toContain("noindex");
    await expect(page.locator("[data-v6-root]")).not.toContainText("Prototipo");
  });

  test("anclajes: históricos y nuevos, únicos, visibles y sin IDs duplicados", async ({ page }) => {
    await openHome(page);
    const duplicates = await page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll("[id]"), (node) => node.id);
      return ids.filter((id, index) => ids.indexOf(id) !== index);
    });
    expect(duplicates).toEqual([]);
    for (const id of SECTION_ANCHORS) await expect(page.locator(`section#${id}`)).toHaveCount(1);
    for (const id of [...SECTION_ANCHORS, ...BLOCK_ANCHORS]) await expect(page.locator(`#${id}`)).toBeVisible();
    // Every in-page link of the Home resolves to an element of the page.
    const fragments = await page.locator("a[href^='#'], a[href^='/#']").evaluateAll((links) =>
      Array.from(new Set(links.map((link) => link.getAttribute("href")!.split("#")[1]))),
    );
    expect(fragments.length).toBeGreaterThanOrEqual(5);
    for (const id of fragments) await expect(page.locator(`#${id}`), `#${id}`).toHaveCount(1);
  });

  for (const id of ["resenas", "preguntas", "portafolio", "metodologia"]) {
    test(`/#${id} abre con la sección en la parte superior`, async ({ page }) => {
      await openHome(page, `#${id}`);
      // Hydration swaps the Lab's no-JS layout for the interactive one above these targets:
      // the target must still end at the top of the viewport.
      await expect
        .poll(() => page.locator(`#${id}`).evaluate((node) => Math.round(node.getBoundingClientRect().top)), { timeout: 5_000 })
        .toBeLessThanOrEqual(140);
      // A few pixels of late settling (fonts, Lab drawing) are tolerated; the heading must be on screen.
      expect(await page.locator(`#${id}`).evaluate((node) => node.getBoundingClientRect().top)).toBeGreaterThanOrEqual(-16);
      await expect(page.locator(`#${id} h2`).first()).toBeInViewport();
      if (id === "resenas") {
        await expect(page.locator("#resenas form")).toHaveCount(1);
        await expect(page.locator("#resenas").getByRole("heading", { name: "Comparte tu opinión" })).toBeInViewport();
      }
    });
  }

  test("reseñas: el formulario real, deshabilitado con aviso cuando el servicio no está configurado", async ({ page }) => {
    await openHome(page);
    const section = page.locator("#resenas");
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByRole("heading", { level: 2, name: "Tu experiencia también cuenta." })).toBeVisible();
    await expect(section.getByRole("heading", { name: "Comparte tu opinión" })).toBeVisible();
    // Disabled state (no REVIEWS_SUBMISSION_ENABLED / Turnstile key in CI): nothing can be sent.
    await expect(section.getByText(/preparando el envío directo/)).toBeVisible();
    await expect(section.getByRole("link", { name: /compartir tu experiencia por WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
    await expect(section.getByRole("group", { name: "Enviar reseña para revisión" })).toHaveAttribute("disabled", "");
    for (const field of await section.locator("fieldset input:not([name='website']), fieldset textarea").all()) await expect(field).toBeDisabled();
    await expect(section.getByRole("button", { name: "Enviar reseña para revisión" })).toBeDisabled();
    await expect(section.locator(".cf-turnstile")).toHaveCount(0);
    // Same validation contract as before, read from the DOM (no data is entered or sent).
    await expect(section.getByLabel(/Tu nombre/)).toHaveAttribute("required", "");
    await expect(section.getByLabel(/Tu nombre/)).toHaveAttribute("minlength", "2");
    await expect(section.getByLabel(/Cuéntanos tu experiencia/)).toHaveAttribute("minlength", "20");
    await expect(section.getByLabel(/Cuéntanos tu experiencia/)).toHaveAttribute("maxlength", "700");
    const dataConsent = section.getByRole("checkbox", { name: /almacenamiento y tratamiento/ });
    const publicationConsent = section.getByRole("checkbox", { name: /Autorizo que Nexo publique/ });
    await expect(dataConsent).toHaveAttribute("required", "");
    await expect(publicationConsent).not.toHaveAttribute("required", "");
    await expect(section.getByRole("radio")).toHaveCount(5);
    // Honeypot stays out of the accessibility tree and the tab order.
    const honeypot = section.locator("input[name='website']");
    await expect(honeypot).toHaveCount(1);
    await expect(honeypot).toHaveAttribute("tabindex", "-1");
    // Only moderated, consented reviews: none in CI, and no invented ones.
    await expect(section.getByText("Las reseñas aprobadas aparecerán aquí.")).toBeVisible();
    await expect(section.locator("figure")).toHaveCount(0);
    const axe = await new AxeBuilder({ page }).include("#resenas").withTags(WCAG).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  test("FAQ: cinco preguntas nativas, teclado y foco visible", async ({ page }) => {
    await openHome(page);
    const faq = page.locator("#preguntas details");
    await expect(faq).toHaveCount(5);
    const price = faq.filter({ hasText: "¿Cómo se define el precio?" });
    await price.locator("summary").click();
    await expect(price).toHaveAttribute("open", "");
    await expect(
      page.getByText("Depende del alcance, las funciones, las integraciones y los materiales disponibles."),
    ).toBeVisible();
    // Keyboard focus (so :focus-visible applies): from the previous question, Tab forward.
    await faq.nth(1).locator("summary").focus();
    await page.keyboard.press("Tab");
    await expect(price.locator("summary")).toBeFocused();
    const outline = await price.locator("summary").evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(outline).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(price).not.toHaveAttribute("open", "");
    await page.keyboard.press("Space");
    await expect(price).toHaveAttribute("open", "");
  });

  test("navegación editorial: secciones, páginas del sitio y pie con todos los destinos", async ({ page }, testInfo) => {
    await openHome(page);
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);
    await expect(page.locator("footer[data-proposal]")).toHaveCount(0);
    const footer = page.getByRole("navigation", { name: "Pie de página" });
    for (const [href, name] of [
      ["/#servicios", "Servicios"],
      ["/soluciones", "Soluciones"],
      ["/nosotros", "Nosotros"],
      ["/portafolio", "Portafolio"],
      ["/#resenas", "Reseñas"],
      ["/blog", "Blog"],
      ["/contacto", "Contacto"],
    ]) {
      await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    if (viewportWidth(testInfo) < 1100) { // P2-R1: the editorial nav shows its links from 1100px
      const summary = page.getByText("Menú", { exact: true });
      await summary.click();
      const menu = page.getByRole("navigation", { name: "Secciones de la página, menú" });
      await expect(menu).toBeVisible();
      for (const name of ["Soluciones", "Nosotros", "Blog"]) await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
      // All entries reachable inside the viewport (the panel scrolls when it is taller).
      const quote = menu.getByRole("link", { name: /Cotizar proyecto/ });
      await quote.scrollIntoViewIfNeeded();
      await expect(quote).toBeInViewport();
      // Section links stay in-page. NEXO-SERVICES-CONSOLIDATION-01: «Servicios» is listed once,
      // as a section of this page (the /servicios catalogue was retired).
      await expect(menu.getByRole("link", { name: "Servicios", exact: true })).toHaveCount(1);
      await menu.getByRole("link", { name: "Servicios", exact: true }).click();
      await expect(page).toHaveURL(/#servicios$/);
      await expect(menu).toBeHidden();
      await expect(page.locator("#servicios")).toBeInViewport();
      // POSTMERGE-01: «Portafolio» is listed once and opens the full V5B page.
      await summary.click();
      const portfolioLinks = menu.getByRole("link", { name: "Portafolio", exact: true });
      await expect(portfolioLinks).toHaveCount(1);
      await expect(portfolioLinks).toHaveAttribute("href", "/portafolio");
      await portfolioLinks.click();
    } else {
      const nav = page.getByRole("navigation", { name: "Secciones de la página", exact: true });
      await nav.getByRole("link", { name: "Servicios" }).click();
      await expect(page).toHaveURL(/#servicios$/);
      await expect(page.locator("#servicios")).toBeInViewport();
      // POSTMERGE-01: «Portafolio» opens the full V5B page, not the Home's preview section.
      const portfolio = nav.getByRole("link", { name: "Portafolio", exact: true });
      await expect(portfolio).toHaveAttribute("href", "/portafolio");
      await portfolio.click();
    }
    // The approved V5B page, with the interior header and footer, and no Home layer left behind.
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("header[data-proposal]")).toHaveCount(1);
    await expect(page.locator("footer[data-proposal]")).toHaveCount(1);
    await expect(page.locator("[data-v6-root], [data-v6-product]")).toHaveCount(0);
    // Back returns to the Home, intact.
    await page.goBack();
    await expect(page).toHaveURL(/\/(#servicios)?$/);
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    await expect(page.locator("header[data-proposal]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    // The preview section stays on the Home, with its own link to the full page.
    await expect(page.locator("section#portafolio")).toHaveCount(1);
    await expect(page.locator("section#portafolio").getByRole("link", { name: "Ver el portafolio completo →" })).toHaveAttribute("href", "/portafolio");
    // No navigation entry points at the preview anchor any more.
    await expect(page.locator('[data-v6-root] header a[href="#portafolio"]')).toHaveCount(0);
  });

  // NEXO-SERVICES-CONSOLIDATION-01: /servicios redirects to /#servicios, so the interior page of
  // this walk is /soluciones (same interior header and footer).
  test("navegación cliente / → /soluciones → /portafolio y Atrás, sin cabeceras duplicadas ni menú abierto", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    // WebKit logs a Link prefetch (?_rsc=) that a navigation cancels as "due to access control
    // checks". Only that cancellation is ignored: a failed RSC navigation would break the URL,
    // header and H1 assertions below.
    page.on("console", (message) => {
      const text = message.text();
      if (message.type() === "error" && !(text.includes("?_rsc=") && text.includes("access control checks"))) errors.push(text);
    });
    await openHome(page);
    if (viewportWidth(testInfo) < 1100) { // P2-R1: the editorial nav shows its links from 1100px
      await page.getByText("Menú", { exact: true }).click();
      await page.getByRole("navigation", { name: "Secciones de la página, menú" }).getByRole("link", { name: "Soluciones", exact: true }).click();
    } else {
      await page.getByRole("navigation", { name: "Pie de página" }).getByRole("link", { name: "Soluciones", exact: true }).click();
    }
    await expect(page).toHaveURL(/\/soluciones$/);
    await expect(page.locator("header[data-proposal]")).toHaveCount(1);
    await expect(page.locator("footer[data-proposal]")).toHaveCount(1);
    await expect(page.locator("[data-v6-root], [data-v6-product]")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);

    // Client navigation (App Router) from the interior footer.
    await page.locator('footer[data-proposal] a[href="/portafolio"]').click();
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.locator("header[data-proposal]")).toHaveCount(1);
    await page.goBack();
    await expect(page).toHaveURL(/\/soluciones$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("[data-v6-root]")).toHaveCount(1);
    await expect(page.locator("header[data-proposal], footer[data-proposal]")).toHaveCount(0);
    await expect(page.locator("details[open]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Todo comienza con un clic.");
    await expect(page.locator("[data-v6-product]")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("ratón premium: un único recurso sin modificar y en el HTML del servidor", async ({ page, request }) => {
    const response = await request.get("/");
    const html = await response.text();
    expect(html.match(/<img[^>]*data-v6-product/g)?.length).toBe(1);
    await openHome(page);
    const product = page.locator("[data-v6-product]");
    await expect(product).toHaveAttribute("src", "/images/v6/nexo-v6-mouse-premium.webp");
    await expect(product).toHaveAttribute("width", "1000");
    await expect(product).toHaveAttribute("height", "576");
    expect(await product.evaluate((img) => getComputedStyle(img).filter)).toBe("none");
  });

  test("movimiento reducido: sin ratón, sin animación del logotipo y todo el contenido visible", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await openHome(page);
    await expect(page.locator("[data-v6-product]")).toBeHidden();
    await expect(page.locator("[data-v6-r='pending']")).toHaveCount(0);
    const letters = await page.locator("[data-v6-wordmark='hero'] span").evaluateAll((all) => all.map((node) => getComputedStyle(node).animationName));
    expect(letters.every((name) => name === "none")).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
    await page.locator("#resenas").scrollIntoViewIfNeeded();
    await expect(page.locator("#resenas form")).toBeVisible();
    await context.close();
  });

  test("sin JavaScript: Home legible, reseñas, FAQ y menú nativos", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("[data-v6-product]")).toBeHidden();
    await expect(page.locator("#servicios a[href^='/servicios/']")).toHaveCount(9);
    await expect(page.locator("#resenas").getByRole("heading", { name: "Comparte tu opinión" })).toBeVisible();
    await expect(page.locator("#resenas").getByRole("button", { name: "Enviar reseña para revisión" })).toBeVisible();
    const faq = page.locator("#preguntas details").filter({ hasText: "¿Por dónde empezamos?" });
    await faq.locator("summary").click();
    await expect(faq.getByText("Con una conversación sobre tu negocio", { exact: false })).toBeVisible();
    await page.getByText("Menú", { exact: true }).click();
    await expect(page.getByRole("navigation", { name: "Secciones de la página, menú" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await context.close();
  });

  test("accesibilidad WCAG 2.1 AA de la Home completa (axe) con todo revelado", async ({ page }, testInfo) => {
    test.skip(reduced(testInfo) && viewportWidth(testInfo) < 390, "375 ya ejecuta axe en la suite general.");
    await openHome(page);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 400) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior }), y);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    await expect(page.locator("[data-v6-r='pending']")).toHaveCount(0);
    await page.waitForTimeout(1000);
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
});
