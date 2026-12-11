import { test, type Page } from "@playwright/test";

// Diagnóstico temporal (no se fusiona): mide en WebKit qué bloquea el hilo cuando el robot roza una carpeta.
const VARIANTS = {
  base: "",
  noGL: "noGL",
} as const;

async function instrument(page: Page, variant: keyof typeof VARIANTS) {
  await page.route("**/_vercel/insights/script.js", (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  if (variant === "noGL")
    await page.addInitScript(() => {
      const proto = HTMLCanvasElement.prototype as unknown as { getContext: (...a: unknown[]) => unknown };
      const orig = proto.getContext;
      proto.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
        return /webgl/.test(String(a[0])) ? null : orig.apply(this, a);
      };
    });
  await page.addInitScript(() => {
    const w = window as unknown as { __gaps: number[][]; __moves: number[][] };
    w.__gaps = [];
    w.__moves = [];
    let last = 0;
    const tick = (t: number) => {
      if (last && t - last > 120) w.__gaps.push([Math.round(last), Math.round(t - last)]);
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const watch = () => {
      const root = document.querySelector("[data-nexo-assistant]") as HTMLElement | null;
      if (!root) return setTimeout(watch, 100);
      new MutationObserver(() =>
        w.__moves.push([Math.round(performance.now()), parseFloat(root.style.getPropertyValue("--a-lift")) || 0, root.dataset.compact ? 1 : 0, root.dataset.docked ? 1 : 0]),
      ).observe(root, { attributes: true, attributeFilter: ["style", "data-compact", "data-docked", "data-scene"] });
    };
    watch();
  });
  const css = VARIANTS[variant];
  if (css && variant !== "noGL") await page.addInitScript((c) => {
    const add = () => { const s = document.createElement("style"); s.textContent = c; document.head.append(s); };
    if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
  }, css);
}

for (const variant of Object.keys(VARIANTS) as Array<keyof typeof VARIANTS>) {
  test(`diag ${variant}`, async ({ page }, info) => {
    test.setTimeout(150_000);
    await instrument(page, variant);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const vh = page.viewportSize()!.height;
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const rows: unknown[] = [];
    for (let y = 0; y < height; y += Math.round(vh * 0.6)) {
      const start = Date.now();
      const t = await page.evaluate((top) => { window.scrollTo({ top, behavior: "instant" as ScrollBehavior }); return Math.round(performance.now()); }, y);
      await page.waitForTimeout(400);
      const probe = Date.now();
      const s = await page.evaluate(() => {
        const w = window as unknown as { __gaps: number[][]; __moves: number[][] };
        const root = document.querySelector("[data-nexo-assistant]") as HTMLElement;
        const b = root.querySelector("button[aria-haspopup]")!.getBoundingClientRect();
        const folders = [...document.querySelectorAll("button[aria-label*='carpeta']")].map((e) => {
          const r = e.getBoundingClientRect();
          const ov = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top));
          return ov ? Math.round((ov / (r.width * r.height)) * 100) : 0;
        }).filter(Boolean);
        return { now: Math.round(performance.now()), top: Math.round(b.top), scene: root.dataset.scene, folders, gaps: w.__gaps.splice(0), moves: w.__moves.splice(0) };
      });
      const evalMs = Date.now() - probe;
      const late: unknown[] = [];
      for (const at of [800, 1200, 1700, 2500]) {
        await page.waitForTimeout(Math.max(0, at - (Date.now() - start)));
        late.push(await page.evaluate(() => {
          const root = document.querySelector("[data-nexo-assistant]") as HTMLElement;
          const b = root.querySelector("button[aria-haspopup]")!.getBoundingClientRect();
          const anims = root.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition).map((a) => ({
            p: a.playState, ct: Math.round(Number(a.currentTime)), st: Math.round(Number(a.startTime)), prop: (a as CSSTransition).transitionProperty,
          }));
          return { now: Math.round(performance.now()), top: Math.round(b.top), lift: root.style.getPropertyValue("--a-lift"), c: root.dataset.compact, tf: getComputedStyle(root).transform.slice(-14), anims };
        }));
      }
      rows.push({ y, t, evalMs, stepMs: Date.now() - start, ...s, late });
    }
    console.log(`DIAG ${info.project.name} ${variant} ${info.repeatEachIndex} ${JSON.stringify(rows)}`);
  });
}
