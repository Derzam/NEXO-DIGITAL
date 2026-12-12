import { defineConfig, devices } from "@playwright/test";

/**
 * NDS-V5B-R1: validación del portafolio en Firefox y WebKit.
 * NEXO-V6-P1: añade el prototipo aislado /v6 sin retirar la cobertura anterior.
 * NEXO-V6-P2: añade la Home editorial (/), que comparte composición con /v6.
 * NEXO-V5B-P2: añade el catálogo ampliado (ocho referencias, filtros y variantes).
 * NEXO-V6-P3: añade el refinamiento comercial de la Home.
 * NEXO-ASSISTANT-V1: añade el asistente 3D (WebGL y su respaldo) en Firefox y WebKit.
 * NEXO-V6-P4-A: añade las carpetas de proyectos de la Home (Glass Folder Cards).
 * Se ejecuta solo en el flujo "Portfolio cross-browser" (filtrado por rutas);
 * no forma parte de "Website QA", que sigue en Chromium.
 * Retirar este archivo y .github/workflows/portfolio-cross-browser.yml no afecta al resto de la suite.
 */
export default defineConfig({
  testDir: "./tests",
  testMatch: ["e2e/v5b-portfolio.spec.ts", "e2e/v5b-p2-portfolio.spec.ts", "e2e/nexo-v6-prototype.spec.ts", "e2e/nexo-v6-home.spec.ts", "e2e/nexo-v6-p3-commercial.spec.ts", "e2e/nexo-assistant.spec.ts", "e2e/nexo-v6-p4-folders.spec.ts", "e2e/nexo-v6-p4-b-services.spec.ts", "e2e/services-consolidation.spec.ts", "e2e/nexo-digital-city.spec.ts", "cross-browser/*.spec.ts"],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report-browsers" }]],
  outputDir: "test-results-browsers",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "firefox-desktop", use: { browserName: "firefox", viewport: { width: 1440, height: 900 } } },
    { name: "firefox-mobile", use: { browserName: "firefox", viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "webkit-desktop", use: { browserName: "webkit", viewport: { width: 1440, height: 900 } } },
    { name: "webkit-mobile", use: { ...devices["iPhone 13"], browserName: "webkit" } },
    { name: "webkit-tablet", use: { ...devices["iPad (gen 7) landscape"], browserName: "webkit" } },
  ],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
