"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./service-gallery.module.css";
import { Scene, type GalleryScene } from "./service-scenes";

export type { GalleryScene };

export type GalleryChapter = {
  id: string;
  n: string;
  label: string;
  tag: string;
  short: string;
  bullets: readonly string[];
  scene: GalleryScene;
  /** Halo behind the scene, one per chapter. */
  glow: string;
  links: readonly { slug: string; title: string }[];
};

const PIN = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

/** The stage sticks under the fixed nav, so chapter 1 is on stage once the track reaches it. */
const navHeight = (el: Element) => parseFloat(getComputedStyle(el).getPropertyValue("--nav-h")) || 64;

/**
 * Decides the layout before first paint, from an inline script placed right after the gallery's
 * opening tag: wide screens with motion get the pinned stage, everything else (phones, reduced
 * motion, no JavaScript) keeps the stacked chapters the server rendered. Deciding it here, not
 * after hydration, keeps the section from changing height while it may already be on screen.
 */
export const galleryBootScript = `(function(){var s=document.currentScript,g=s&&s.parentElement;if(g&&window.matchMedia&&matchMedia(${JSON.stringify(PIN)}).matches)g.setAttribute("data-mode","pin")})();`;

/**
 * NEXO-V6-P4-B · Cinematic Service Gallery. Six chapters, one per service family, every service
 * linked from src/lib/content.ts. On wide screens the stage stays pinned under the nav while the
 * section scrolls past (about four screens) and each chapter takes over in depth; the chapter rail
 * jumps straight to any of them. Elsewhere the chapters are stacked and simply revealed.
 */
export function ServiceGallery({ chapters }: { chapters: readonly GalleryChapter[] }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const geometry = useRef({ top: 0, step: 1 });

  useEffect(() => {
    const node = root.current;
    const rail = track.current;
    if (!node || !rail) return;
    const media = window.matchMedia(PIN);
    let frame = 0;
    let current = -1;

    // The track is the stage's height plus one step per further chapter (see the CSS module).
    const measure = () => {
      const stage = rail.firstElementChild as HTMLElement | null;
      const step = Math.max(1, (rail.offsetHeight - (stage?.offsetHeight ?? 0)) / Math.max(1, chapters.length - 1));
      geometry.current = { top: rail.getBoundingClientRect().top + window.scrollY - navHeight(node), step };
    };
    const items = () => Array.from(node.querySelectorAll<HTMLElement>("[data-sg-chapter]"));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    /**
     * Writes the scroll-linked scene inputs on one chapter (see service-scenes.tsx). Values are
     * rounded and only written when they change, so a chapter far from view costs nothing per frame:
     * every write restyles the chapter's scene, which is costly on software-rendered engines.
     */
    const written = new WeakMap<HTMLElement, string>();
    const paint = (item: HTMLElement, local: number, flow: number) => {
      const l = Math.min(1, Math.max(-1, local));
      const f = Math.min(1, Math.max(0, flow));
      const key = `${l.toFixed(2)}|${f.toFixed(2)}`;
      if (written.get(item) === key) return;
      written.set(item, key);
      item.style.setProperty("--sg-local", l.toFixed(2));
      item.style.setProperty("--sg-near", (1 - Math.abs(l)).toFixed(2));
      item.style.setProperty("--sg-flow", f.toFixed(2));
    };
    const update = () => {
      frame = 0;
      if (still.matches) return;
      const list = items();
      if (!media.matches) {
        // Stacked chapters: each scene plays as its card crosses the viewport. All boxes are read
        // before any write, so the loop never forces a layout per chapter.
        const vh = window.innerHeight;
        const boxes = list.map((item) => item.getBoundingClientRect());
        list.forEach((item, index) => {
          const box = boxes[index];
          if (box.bottom < -vh || box.top > vh * 2) return;
          paint(item, (vh / 2 - (box.top + box.height / 2)) / vh, (vh - box.top) / (vh * 0.75));
        });
        return;
      }
      const { top, step } = geometry.current;
      const progress = (window.scrollY - top) / step;
      const next = Math.min(chapters.length - 1, Math.max(0, Math.round(progress)));
      // Pinned stage: a chapter's position against the stage, 0 when it is centred.
      list.forEach((item, index) => paint(item, progress - index, progress - index + 0.5));
      if (next !== current) {
        current = next;
        setActive(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const apply = () => {
      const pin = media.matches;
      node.dataset.mode = pin ? "pin" : "stack";
      setPinned(pin);
      if (still.matches) {
        // Reduced motion: drop the inputs so every scene shows its complete, resting state.
        for (const item of items()) {
          written.delete(item);
          for (const name of ["--sg-local", "--sg-near", "--sg-flow"]) item.style.removeProperty(name);
        }
      }
      if (pin) measure();
      update();
    };
    const resize = new ResizeObserver(() => {
      if (media.matches) measure();
      onScroll();
    });
    resize.observe(document.documentElement);
    resize.observe(rail);
    media.addEventListener("change", apply);
    still.addEventListener("change", apply);
    window.addEventListener("scroll", onScroll, { passive: true });
    apply();
    return () => {
      media.removeEventListener("change", apply);
      still.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      resize.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [chapters.length]);

  /** Scrolls the page to the point where chapter `index` is on stage. */
  const goTo = (index: number, smooth: boolean) => {
    const { top, step } = geometry.current;
    window.scrollTo({ top: Math.round(top + index * step), behavior: smooth ? "smooth" : "instant" });
  };

  /**
   * Keyboard focus landed in a chapter that is not on stage: bring it on stage. The browser may
   * still apply its own scroll-into-view for the focused link after this handler, so the jump is
   * applied again on the next frame to win over it.
   */
  const focusChapter = (index: number) => {
    goTo(index, false);
    requestAnimationFrame(() => goTo(index, false));
  };

  return (
    <div
      ref={root}
      className={styles.gallery}
      data-mode="stack"
      data-sg-root=""
      style={{ "--sg-count": chapters.length } as CSSProperties}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: galleryBootScript }} />
      <div ref={track} className={styles.track}>
        <div className={styles.stage} data-v6-lane="">
          <ol className={styles.chapters} aria-label="Servicios por capítulo">
            {chapters.map((chapter, index) => (
              <li
                key={chapter.id}
                id={`servicio-${chapter.id}`}
                className={styles.chapter}
                data-sg-chapter={chapter.id}
                data-state={pinned ? (index === active ? "active" : index < active ? "before" : "after") : undefined}
                style={{ "--sg-glow": chapter.glow } as CSSProperties}
                onFocus={pinned && index !== active ? () => focusChapter(index) : undefined}
              >
                <span className={styles.numeral} aria-hidden="true">
                  {chapter.n}
                </span>
                <div className={styles.scene} aria-hidden="true">
                  <Scene kind={chapter.scene} />
                </div>
                <div className={styles.copy}>
                  <p className={styles.eyebrow}>
                    Capítulo {chapter.n} <span aria-hidden="true">/</span>
                    <span className={styles.srOnly}> de </span> 0{chapters.length}
                  </p>
                  <h3 className={styles.title}>{chapter.label}</h3>
                  <p className={styles.short}>{chapter.short}</p>
                  <ul className={styles.links}>
                    {chapter.links.map((link) => (
                      <li key={link.slug}>
                        <Link className={styles.link} href={`/servicios/${link.slug}`}>
                          {link.title}
                          <span aria-hidden="true"> →</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <ul className={styles.bullets} aria-label={`Incluye, ${chapter.label}`}>
                    {chapter.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
          {pinned ? (
            <div className={styles.rail} role="group" aria-label="Capítulos de servicios">
              {chapters.map((chapter, index) => (
                <button
                  key={chapter.id}
                  type="button"
                  className={styles.railButton}
                  aria-current={index === active ? "step" : undefined}
                  data-state={index === active ? "active" : index < active ? "before" : "after"}
                  onClick={() => goTo(index, !window.matchMedia("(prefers-reduced-motion: reduce)").matches)}
                >
                  <span className={styles.railBar} aria-hidden="true" />
                  <span className={styles.railLabel}>
                    <span className={styles.srOnly}>Ir al capítulo </span>
                    {chapter.n} {chapter.tag}
                    <span className={styles.srOnly}>: {chapter.label}</span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
