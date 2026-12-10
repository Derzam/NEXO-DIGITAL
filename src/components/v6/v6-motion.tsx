"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import styles from "./v6.module.css";

/** Natural size of /images/v6/nexo-v6-mouse-premium.webp (horizontal cut-out). */
const IMG_SRC = "/images/v6/nexo-v6-mouse-premium.webp";
const IMG_W = 1000;
const IMG_H = 576;
const ASPECT = IMG_H / IMG_W;
const DESKTOP = "(min-width: 1024px)";
const REDUCE = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
/** No product without JavaScript (server snapshot) or with reduced motion. */
const motionAllowed = () => !window.matchMedia(REDUCE).matches;

type Key = { s: number; x: number; y: number; w: number; r: number; o: number };
type Plan = { keys: Key[]; base: number; anchor: number | null; heroH: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (deg: number) => (Math.abs(deg) * Math.PI) / 180;
/** Width and height of the rotated box, per unit of image width. */
const boxW = (deg: number) => Math.cos(rad(deg)) + ASPECT * Math.sin(rad(deg));
const boxH = (deg: number) => ASPECT * Math.cos(rad(deg)) + Math.sin(rad(deg));

function docRect(el: Element | null) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top + window.scrollY, left: r.left, right: r.right, width: r.width, height: r.height, bottom: r.bottom + window.scrollY };
}

/**
 * Builds the K0–K4 stops from the live layout, in viewport coordinates bound
 * to scroll position. Desktop travels from the hero stage into the right gutter
 * left free by every content lane, then fades out before the material section.
 * Below 1024px the product stays anchored to its reserved hero stage and only
 * drifts, rotates and fades: it never crosses text or controls.
 */
function plan(root: HTMLElement): Plan | null {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const stage = docRect(root.querySelector("[data-v6-stage]"));
  const hero = docRect(root.querySelector("[data-v6-hero]"));
  const lab = docRect(root.querySelector("[data-v6-section='lab']"));
  const material = docRect(root.querySelector("[data-v6-section='material']"));
  if (!stage || !hero || !lab || !material || stage.height < 40) return null;

  if (window.matchMedia(DESKTOP).matches) {
    const lanes = Array.from(root.querySelectorAll("[data-v6-lane]"));
    const laneRight = Math.max(...lanes.map((el) => el.getBoundingClientRect().right));
    const gutterW = vw - laneRight - 16;
    const gx = laneRight + 8 + gutterW / 2;
    // Framing for the horizontal cut-out: sizes come from the rotated box, so the
    // product fits its stage and the right gutter at every stop.
    const w0 = Math.min((stage.width * 0.92) / boxW(14), (stage.height * 0.8) / boxH(14), 600);
    const wg = Math.min((gutterW - 16) / boxW(18), 280);
    if (wg < 80) return null;
    const s1 = hero.height * 0.55;
    const s2 = Math.max(s1 + 1, hero.height + 0.15 * vh);
    const s3 = Math.max(s2 + 1, lab.top - 0.2 * vh);
    const s4 = Math.max(s3 + 1, material.top - 0.95 * vh);
    const keys: Key[] = [
      { s: 0, x: stage.left + stage.width / 2, y: stage.top + stage.height / 2, w: w0, r: -14, o: 1 },
      { s: s1, x: gx, y: vh * 0.4, w: wg, r: 6, o: 1 },
      { s: s2, x: gx, y: vh * 0.52, w: wg, r: -5, o: 1 },
      { s: s3, x: gx, y: vh * 0.44, w: wg * 0.92, r: 9, o: 1 },
      { s: s4, x: gx, y: vh * 0.3, w: wg * 0.8, r: 18, o: 0 },
    ];
    return { keys, base: Math.max(...keys.map((k) => k.w)), anchor: null, heroH: hero.height };
  }

  // Short path: positions are relative to the stage, which scrolls with the page.
  const w = Math.min((stage.height * 0.9) / boxH(12), (stage.width * 0.62) / boxW(12), 320);
  const cx = stage.left + stage.width - (w * boxW(12)) / 2 - 30;
  const cy = stage.top + stage.height / 2;
  const fadeEnd = Math.max(1, stage.top - 58 - 8);
  const fadeStart = Math.max(0, fadeEnd - stage.height * 0.9);
  const keys: Key[] = [
    { s: 0, x: cx, y: cy, w, r: -12, o: 1 },
    { s: fadeStart, x: cx + 14, y: cy, w: w * 0.94, r: -2, o: 1 },
    { s: fadeEnd, x: cx + 22, y: cy, w: w * 0.86, r: 6, o: 0 },
  ];
  return { keys, base: w, anchor: 0, heroH: hero.height };
}

export function V6Motion() {
  const enabled = useSyncExternalStore(subscribeMotion, motionAllowed, () => false);
  const img = useRef<HTMLImageElement>(null);

  // Route-level enhancements that do not depend on the product image.
  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-v6-root]");
    if (!root) return;
    const reduce = window.matchMedia(REDUCE).matches;
    root.dataset.v6Js = reduce ? "static" : "motion";

    // Mobile menu: close on navigation and with Escape.
    const menu = root.querySelector<HTMLDetailsElement>("[data-v6-menu]");
    const onClick = (event: MouseEvent) => {
      if (menu?.open && (event.target as Element).closest("a")) menu.open = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menu?.open) {
        menu.open = false;
        menu.querySelector("summary")?.focus();
      }
    };
    menu?.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);

    // Entry reveals fire once, only below the fold and only with motion allowed.
    let observer: IntersectionObserver | undefined;
    if (!reduce && "IntersectionObserver" in window) {
      const pending = Array.from(root.querySelectorAll<HTMLElement>("[data-v6-r]")).filter(
        (el) => el.getBoundingClientRect().top > window.innerHeight,
      );
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            (entry.target as HTMLElement).dataset.v6R = "done";
            observer?.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
      for (const el of pending) {
        el.dataset.v6R = "pending";
        observer.observe(el);
      }
    }
    return () => {
      menu?.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      observer?.disconnect();
      root.querySelectorAll<HTMLElement>("[data-v6-r]").forEach((el) => (el.dataset.v6R = ""));
    };
  }, []);

  // Scroll-bound product and wordmark: one rAF per scroll, fully reversible.
  useEffect(() => {
    if (!enabled) return;
    const root = document.querySelector<HTMLElement>("[data-v6-root]");
    const node = img.current;
    const wordmark = root?.querySelector<HTMLElement>("[data-v6-wordmark='hero']");
    if (!root || !node) return;
    let current: Plan | null = null;
    let frame = 0;

    const render = () => {
      frame = 0;
      const y = window.scrollY;
      if (wordmark && current) wordmark.style.setProperty("--v6-spread", clamp(y / current.heroH).toFixed(4));
      if (!current) {
        node.style.visibility = "hidden";
        return;
      }
      const { keys, base, anchor } = current;
      let i = 0;
      while (i < keys.length - 2 && y > keys[i + 1].s) i++;
      const a = keys[i];
      const b = keys[i + 1];
      const t = ease(clamp((y - a.s) / (b.s - a.s)));
      const w = mix(a.w, b.w, t);
      const x = mix(a.x, b.x, t);
      const r = mix(a.r, b.r, t);
      let cy = mix(a.y, b.y, t) - (anchor === null ? (i === 0 ? y * (1 - t) : 0) : y);
      if (anchor === null) {
        // Desktop: the rotated box never rises under the 58px nav.
        const half = (w * boxH(r)) / 2;
        cy = Math.max(cy, 58 + 14 + half);
      }
      const o = mix(a.o, b.o, t);
      const s = w / base;
      node.style.transform = `translate3d(${(x - base / 2).toFixed(1)}px, ${(cy - (base * ASPECT) / 2).toFixed(1)}px, 0) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      node.style.opacity = o.toFixed(3);
      node.style.visibility = o <= 0.01 ? "hidden" : "visible";
      node.dataset.v6Key = String(i + Math.round(t));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const measure = () => {
      current = plan(root);
      if (current) {
        node.style.width = `${current.base.toFixed(1)}px`;
        node.style.height = `${(current.base * ASPECT).toFixed(1)}px`;
      }
      schedule();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    // The stage and lanes can move without the root changing size (font swap, wrapping).
    root.querySelectorAll("[data-v6-stage], [data-v6-hero], [data-v6-lane]").forEach((el) => resize.observe(el));
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", schedule, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", schedule);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed decorative cut-out, sized by the controller
    <img
      ref={img}
      className={styles.product}
      src={IMG_SRC}
      width={IMG_W}
      height={IMG_H}
      alt=""
      aria-hidden="true"
      decoding="async"
      fetchPriority="high"
      data-v6-product=""
    />
  );
}
