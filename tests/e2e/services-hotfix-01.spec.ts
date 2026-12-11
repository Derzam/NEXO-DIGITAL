import { expect, test } from "@playwright/test";

/**
 * NDS-SERVICES-HOTFIX-01 — regression for the Codex P2 finding on PR #35.
 * NEXO-SERVICES-CONSOLIDATION-01 removed the combined `.interior-service-list, .interior-scope-grid`
 * rule of the ≤560px breakpoint, and the nine /servicios/[slug] pages lost their single-column
 * «¿Qué podemos incluir?» / «Tu proyecto incluye» layout on phones. Up to 560px the scope grid
 * must be one column (blocks stacked, full width, no overflow); on desktop it keeps two columns.
 */

const SLUGS = ["landing-pages", "sitios-corporativos", "sistemas-web", "aplicaciones-moviles", "inteligencia-artificial", "automatizacion", "auditoria-qa", "seo", "integraciones"];
const WIDTHS = [375, 390, 430, 560, 1440];

test.describe("NDS-SERVICES-HOTFIX-01 · columnas del alcance en las páginas de servicio", () => {
  // The test sets each width itself; one run is enough.
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Recorre los cinco anchos en una sola ejecución.");
  });

  for (const width of WIDTHS) {
    test(`${width}px: «¿Qué podemos incluir?» y «Tu proyecto incluye» en ${width <= 560 ? "una columna" : "dos columnas"} en los nueve servicios`, async ({ browser }) => {
      const phone = width <= 560;
      const context = await browser.newContext({
        viewport: { width, height: phone ? 844 : 900 },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      await page.route("**/_vercel/insights/script.js", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
      for (const slug of SLUGS) {
        const response = await page.goto(`/servicios/${slug}`, { waitUntil: "domcontentloaded" });
        expect(response?.status(), slug).toBe(200);
        const grid = page.locator(".interior-scope-grid");
        await expect(grid, slug).toHaveCount(1);
        await expect(grid.getByRole("heading", { level: 2, name: "¿Qué podemos incluir?" })).toBeVisible();
        await expect(grid.getByRole("heading", { level: 2, name: "Tu proyecto incluye" })).toBeVisible();
        const layout = await grid.evaluate((element) => {
          const style = getComputedStyle(element);
          const box = element.getBoundingClientRect();
          const content = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          const [first, second] = Array.from(element.children).map((child) => child.getBoundingClientRect());
          return {
            tracks: style.gridTemplateColumns.split(" ").filter(Boolean).length,
            content,
            first: { top: first.top, bottom: first.bottom, left: first.left, width: first.width },
            second: { top: second.top, left: second.left, width: second.width },
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        const where = `${slug} @ ${width}px`;
        expect(layout.overflow, `${where}: sin desbordamiento horizontal`).toBeLessThanOrEqual(0);
        if (phone) {
          expect(layout.tracks, `${where}: una sola pista`).toBe(1);
          // Stacked: «Tu proyecto incluye» starts below the first block, aligned, both at full width.
          expect(layout.second.top, where).toBeGreaterThanOrEqual(layout.first.bottom);
          expect(Math.abs(layout.second.left - layout.first.left), where).toBeLessThanOrEqual(1);
          expect(layout.first.width, where).toBeGreaterThanOrEqual(layout.content - 1);
          expect(layout.second.width, where).toBeGreaterThanOrEqual(layout.content - 1);
        } else {
          expect(layout.tracks, `${where}: dos pistas`).toBe(2);
          // Side by side: the second block starts to the right of the first.
          expect(layout.second.left, where).toBeGreaterThan(layout.first.left + layout.first.width);
        }
      }
      await context.close();
    });
  }
});
