"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * NEXO-ASSISTANT-V1-R1 · Esquiva de colisiones.
 *
 * El robot vive fijo abajo a la derecha. Cuando un elemento interactivo de la página (un CTA,
 * un campo, un control del carrusel, un enlace) queda debajo de él, el robot se aparta:
 *
 * 1. Sube lo justo para quedar por encima del elemento (posición alternativa temporal).
 * 2. Si subir no basta, pasa a tamaño compacto y vuelve a intentarlo.
 * 3. Si aun así no hay hueco, se acopla al borde derecho asomando la mitad: sigue visible y
 *    pulsable, y no tapa nada.
 *
 * Nunca toca el layout de la página. Cada comprobación lee una sola vez la franja donde puede
 * estar el robot (los rectángulos de los elementos interactivos, con una prueba de impacto cada
 * uno, y las líneas de texto) y después prueba posiciones con aritmética. Se hace como mucho cada
 * 120 ms mientras hay scroll y una vez más cuando se detiene, para no afectar a la fluidez.
 */

export type Dodge = {
  /** Pixels the robot rises from its resting place. */
  lift: number;
  compact: boolean;
  /** Docked half off the right edge: there was no free place. */
  docked: boolean;
};

const REST: Dodge = { lift: 0, compact: false, docked: false };

const INTERACTIVE =
  "a[href], button, input:not([type='hidden']), select, textarea, summary, [role='button'], [role='link'], [role='tab'], [role='slider'], [role='checkbox'], [role='radio'], [contenteditable='true'], [tabindex]:not([tabindex='-1'])";

// Clearance around the robot box, so a CTA is never flush against it.
const MARGIN = 6;
// Top of the safe area: below the fixed navigation bar.
const NAV_CLEARANCE = 80;
const THROTTLE_MS = 120;

type Box = { left: number; top: number; right: number; bottom: number };

// Reading text and imagery (the hero's travelling product included): covering them is allowed
// only when there is no better place.
const TEXT =
  "p, h1, h2, h3, h4, h5, h6, li, blockquote, figcaption, dd, dt, td, th, img, picture, video, [data-v6-product], [data-v6-hero] svg";

type Rect = Box & { graze: number };

// Buttons, CTAs, fields and small links must stay completely clear (graze 0). Only a large block
// that is pressable as a whole (a card, a carousel slide, a list or FAQ row: a link, button or summary
// at least 60 px tall and 160 px wide) may be grazed at its edge, by at most this share of its area, so
// its content and most of its surface stay pressable: 5%, or 12% for a full-width row (≥ 70% of the
// screen) at its empty right end. Form fields never.
const GRAZE_BLOCK = 0.05;
const GRAZE_ROW = 0.12;

function grazeOf(element: Element, rect: DOMRect) {
  const pressable = ["A", "BUTTON", "SUMMARY"].includes(element.tagName) || element.getAttribute("role") === "button";
  if (!pressable || rect.height < 60 || rect.width < 160) return 0;
  return rect.width >= window.innerWidth * 0.7 ? GRAZE_ROW : GRAZE_BLOCK;
}

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

const intersects = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/**
 * The page inside the strip where the robot can stand, read once per check (a few dozen rect reads
 * and one hit test per interactive element), so trying many places costs only arithmetic:
 * - `hard`: interactive elements actually on top at that spot (a closed menu or an element under
 *   an overlay is not), never to be covered beyond the graze share;
 * - `soft`: lines of reading text and images, covered only as a last resort.
 */
function readStrip(strip: Box, self: Element) {
  const hard: Rect[] = [];
  const soft: Box[] = [];
  for (const element of document.querySelectorAll(INTERACTIVE)) {
    if (self.contains(element)) continue;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height || !intersects(rect, strip)) continue;
    // Hit test at the middle of the part inside the strip and on screen.
    const x = (Math.max(rect.left, strip.left, 0) + Math.min(rect.right, strip.right, window.innerWidth)) / 2;
    const y = (Math.max(rect.top, strip.top, 0) + Math.min(rect.bottom, strip.bottom, window.innerHeight)) / 2;
    const onTop = document
      .elementsFromPoint(x, y)
      .find((hit) => !self.contains(hit));
    if (!onTop || !(element === onTop || element.contains(onTop) || onTop.contains(element))) continue;
    hard.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, graze: grazeOf(element, rect) });
  }
  const range = document.createRange();
  for (const element of document.querySelectorAll(TEXT)) {
    if (self.contains(element)) continue;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height || !intersects(rect, strip)) continue;
    if (/^(IMG|PICTURE|VIDEO|svg)$/i.test(element.tagName) || element.hasAttribute("data-v6-product")) {
      soft.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
      continue;
    }
    // Text: its line boxes, not its (often full-width) block.
    range.selectNodeContents(element);
    for (const line of range.getClientRects()) {
      if (line.width && line.height && intersects(line, strip))
        soft.push({ left: line.left, top: line.top, right: line.right, bottom: line.bottom });
    }
  }
  range.detach();
  return { hard, soft };
}

type Strip = ReturnType<typeof readStrip>;

/**
 * What a box would cover: the interactive elements it blocks (with the area it blocks, to pick the
 * least bad place when none is free) and the share of it over text.
 */
function evaluate(box: Box, strip: Strip) {
  let blocked = 0;
  const blocking = strip.hard.filter((rect) => {
    const area = (rect.right - rect.left) * (rect.bottom - rect.top);
    const covered = overlap(rect, box);
    const blocks = covered > 0 && covered / area > rect.graze;
    // Measured as the share of each element hidden: covering most of a small arrow button is far
    // worse than grazing the edge of a large card.
    if (blocks) blocked += covered / area;
    return blocks;
  });
  const area = (box.right - box.left) * (box.bottom - box.top) || 1;
  const covered = strip.soft.reduce((sum, rect) => sum + overlap(rect, box), 0);
  return { blocking, blocked, soft: Math.min(1, covered / area) };
}

/**
 * @param trigger  The robot button (its resting box is measured from it).
 * @param enabled  Off while the panel is open: the robot keeps its place.
 * Sizes come from the root's `--a-size` and `--a-compact-scale` custom properties.
 */
export function useCollisionDodge(
  trigger: RefObject<HTMLElement | null>,
  root: RefObject<HTMLElement | null>,
  enabled: boolean,
): Dodge {
  const [dodge, setDodge] = useState<Dodge>(REST);
  // The place survives the panel opening and closing (the effect restarts, the robot stays put).
  const placed = useRef<Dodge>(REST);

  useEffect(() => {
    if (!enabled) return;
    let last = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let current = placed.current;

    // `deep`: once the page has settled, also look higher up for a place over no text at all.
    const measure = (deep: boolean) => {
      frame = 0;
      last = performance.now();
      const button = trigger.current;
      const self = root.current;
      if (!button || !self) return;

      // The resting box, from layout offsets: they ignore transforms, so a robot that is lifted,
      // docked or still easing into place never skews the measurement.
      const restBottom = self.offsetTop + self.offsetHeight;
      const restRight = self.offsetLeft + self.offsetWidth;
      const style = getComputedStyle(self);
      const full = parseFloat(style.getPropertyValue("--a-size")) || button.offsetWidth;
      const small = full * (parseFloat(style.getPropertyValue("--a-compact-scale")) || 0.7);
      const sizes = [
        { compact: false, docked: false, w: full, h: (full * 5) / 4 },
        { compact: true, docked: false, w: small, h: (small * 5) / 4 },
        // Docked: compact, half off the right edge, so only its left half covers the page.
        { compact: true, docked: true, w: small / 2, h: (small * 5) / 4 },
      ];

      const priceOf = (place: { compact: boolean; docked: boolean }) => (place.docked ? 0.18 : place.compact ? 0.08 : 0);
      const boxOf = (w: number, h: number, lift: number) => ({
        left: restRight - w - MARGIN,
        right: restRight + MARGIN,
        top: restBottom - lift - h - MARGIN,
        bottom: restBottom - lift + MARGIN,
      });

      const topLimit = NAV_CLEARANCE;
      // Never more than 45% of the screen: a robot that wanders far loses its place.
      const maxLift = Math.max(0, window.innerHeight * 0.45);
      const fullArea = (full * full * 5) / 4;

      // The strip it can stand in: its column, from below the navigation down to its resting place.
      const strip = readStrip(
        { left: restRight - full - MARGIN, right: restRight + MARGIN, top: topLimit - MARGIN, bottom: restBottom + MARGIN },
        self,
      );

      // Where it is now: still clear? A quick pass keeps a clear place (no flip-flopping between
      // the quick and the thorough answer); a thorough pass moves only for a clearly better place.
      const here = sizes.find((size) => size.compact === current.compact && size.docked === current.docked) ?? sizes[0];
      const hereScan = evaluate(boxOf(here.w, here.h, current.lift), strip);
      const hereClear = !hereScan.blocking.length;
      const hereCost = (hereScan.soft * here.w * here.h) / fullArea + priceOf(here) + current.lift / 1200;
      if (hereClear && (!deep || hereCost < 0.001)) return;

      // Free places (no interactive element under them). The cost is the text area covered, plus
      // a fixed price for shrinking and a higher one for docking, so the robot stays as present as
      // the page allows.
      const free: Array<{ dodge: Dodge; cost: number }> = [];
      // No free place at all: the place that hides the least of the elements under it.
      let leastBad: { dodge: Dodge; blocked: number } | null = null;
      for (const size of sizes) {
        let lift = 0;
        const attempts = deep ? 40 : 6;
        for (let attempt = 0; attempt < attempts; attempt += 1) {
          const box = boxOf(size.w, size.h, lift);
          if (box.top + MARGIN < topLimit || lift > maxLift) break;
          const { blocking, blocked, soft } = evaluate(box, strip);
          if (blocking.length && (!leastBad || blocked < leastBad.blocked))
            leastBad = { dodge: { lift: Math.round(lift), compact: size.compact, docked: size.docked }, blocked };
          if (!blocking.length) {
            free.push({
              dodge: { lift: Math.round(lift), compact: size.compact, docked: size.docked },
              cost: (soft * size.w * size.h) / fullArea + priceOf(size) + lift / 1200,
            });
            // Over text: on a deep pass, keep climbing for a clear spot.
            if (!deep || soft === 0) break;
            lift += 12;
            continue;
          }
          // Rise above the highest obstacle that overlaps the box.
          const top = Math.min(...blocking.map((hit) => hit.top));
          lift = Math.max(lift + 8, restBottom - top + MARGIN * 2);
        }
        // The full size over nothing at all: no need to look further.
        if (free.some((place) => place.cost < 0.001)) break;
      }

      // With no free place at all, dock at rest: the least page covered.
      const best = free.sort((a, b) => a.cost - b.cost)[0];
      if (hereClear && (!best || best.cost > hereCost - 0.04)) return;
      const next = best?.dodge ?? leastBad?.dodge ?? { lift: 0, compact: true, docked: true };
      if (next.lift !== current.lift || next.compact !== current.compact || next.docked !== current.docked) {
        current = next;
        placed.current = next;
        setDodge(next);
      }
    };

    const schedule = () => {
      if (pending) clearTimeout(pending);
      // A thorough check once the page settles (end of scroll, end of a menu's transition).
      pending = setTimeout(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => measure(true));
      }, 180);
      if (frame || performance.now() - last < THROTTLE_MS) return;
      frame = requestAnimationFrame(() => measure(false));
    };

    // Menus, accordions and dialogs that open or close change what sits under the robot.
    const own = (target: EventTarget | Node | null) => target instanceof Node && Boolean(root.current?.contains(target));
    const observer = new MutationObserver((records) => {
      if (records.some((record) => !own(record.target))) schedule();
    });
    const onMotionEnd = (event: Event) => {
      if (!own(event.target)) schedule();
    };
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "open", "hidden", "aria-expanded", "data-state"],
    });
    window.addEventListener("scroll", schedule, { passive: true });
    // Sections that reveal or slide in (and late images) move what sits under the robot.
    document.addEventListener("transitionend", onMotionEnd, { capture: true, passive: true });
    document.addEventListener("animationend", onMotionEnd, { capture: true, passive: true });
    window.addEventListener("load", schedule);
    const later = [600, 1500, 3000].map((ms) => setTimeout(schedule, ms));
    window.addEventListener("resize", schedule, { passive: true });
    document.fonts?.ready.then(schedule).catch(() => {});
    schedule();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      document.removeEventListener("transitionend", onMotionEnd, { capture: true });
      document.removeEventListener("animationend", onMotionEnd, { capture: true });
      window.removeEventListener("load", schedule);
      later.forEach(clearTimeout);
      window.removeEventListener("resize", schedule);
      if (pending) clearTimeout(pending);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled, trigger, root]);

  return dodge;
}
