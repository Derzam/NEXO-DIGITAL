import { expect, test, type Page } from "@playwright/test";
// Diagnóstico temporal: el bucle real de "sin colisiones" en "/", volcando la vista del esquive al fallar.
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




async function dump(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector("[data-nexo-assistant]") as HTMLElement;
    const btn = root.querySelector("button[aria-haspopup]") as HTMLElement;
    const b = btn.getBoundingClientRect();
    const restR = root.offsetLeft + root.offsetWidth, restB = root.offsetTop + root.offsetHeight;
    const strip = { left: restR - btn.offsetWidth - 6, right: restR + 6, top: 74, bottom: restB + 6 };
    const out: unknown[] = [];
    for (const e of document.querySelectorAll("button[aria-label*='carpeta'], a[data-pf-card], a[href]")) {
      if (root.contains(e)) continue;
      const r = e.getBoundingClientRect();
      if (!r.width || r.right <= strip.left || r.left >= strip.right || r.bottom <= strip.top || r.top >= strip.bottom) continue;
      const x = (Math.max(r.left, strip.left, 0) + Math.min(r.right, strip.right, innerWidth)) / 2;
      const y = (Math.max(r.top, strip.top, 0) + Math.min(r.bottom, strip.bottom, innerHeight)) / 2;
      const on = document.elementsFromPoint(x, y).find((h) => !root.contains(h));
      out.push({ e: (e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 25), r: [r.left, r.top, r.right, r.bottom].map(Math.round),
        pt: [Math.round(x), Math.round(y)], onTop: !!on && (on === e || e.contains(on) || on.contains(e)), on: on ? String(on.className || on.tagName).slice(0, 40) : null });
    }
    return { robot: [b.left, b.top, b.right, b.bottom].map(Math.round), rest: [restR, restB], lift: root.style.getPropertyValue("--a-lift"),
      compact: root.dataset.compact, docked: root.dataset.docked, tf: getComputedStyle(root).transform,
      anims: root.getAnimations({ subtree: true }).map((a) => [a.playState, Math.round(Number(a.currentTime)), Math.round(Number(a.startTime))]), out };
  });
}

test("diag colisiones /", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.route("**/_vercel/insights/script.js", (r) => r.fulfill({ status: 200, contentType: "application/javascript", body: "" }));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const vh = page.viewportSize()!.height;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += Math.round(vh * 0.6)) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior }), y);
    try {
      await expect.poll(() => collisions(page), { timeout: 2000 }).toEqual([]);
    } catch {
      console.log(`DIAGFAIL ${info.project.name} ${info.repeatEachIndex} @${y} ${JSON.stringify(await collisions(page).catch(() => "timeout"))} ${JSON.stringify(await dump(page))}`);
      await page.waitForTimeout(1500);
      console.log(`DIAGLATER ${info.project.name} ${info.repeatEachIndex} @${y} ${JSON.stringify(await dump(page))}`);
    }
  }
});
