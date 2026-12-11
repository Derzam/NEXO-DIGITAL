"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./service-gallery.module.css";

export type GalleryScene = "web" | "software" | "apps" | "flows" | "ai" | "extras";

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
    const update = () => {
      frame = 0;
      const { top, step } = geometry.current;
      const progress = (window.scrollY - top) / step;
      const next = Math.min(chapters.length - 1, Math.max(0, Math.round(progress)));
      // Chapter position (0…count-1, fractional), drives the scroll-linked depth of each scene.
      node.style.setProperty("--sg-progress", Math.min(chapters.length - 1, Math.max(0, progress)).toFixed(3));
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
      if (pin) {
        measure();
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
      } else {
        window.removeEventListener("scroll", onScroll);
      }
    };
    const resize = new ResizeObserver(() => {
      if (media.matches) {
        measure();
        onScroll();
      }
    });
    resize.observe(document.documentElement);
    resize.observe(rail);
    media.addEventListener("change", apply);
    apply();
    return () => {
      media.removeEventListener("change", apply);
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
                style={{ "--sg-glow": chapter.glow, "--sg-i": index } as CSSProperties}
                onFocus={pinned && index !== active ? () => goTo(index, false) : undefined}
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

/** One drawn scene per family: what the service builds, not a stock picture. */
function Scene({ kind }: { kind: GalleryScene }) {
  switch (kind) {
    case "web":
      return (
        <div className={styles.web}>
          <span className={styles.webSheet} />
          <span className={styles.webSheet} />
          <span className={`${styles.webSheet} ${styles.webFront} ${styles.float}`}>
            <i className={styles.lineAccent} />
            <i className={styles.lineTitle} />
            <i className={styles.lineTitleShort} />
            <i className={styles.lineText} />
            <b className={styles.pill}>Escríbenos</b>
          </span>
        </div>
      );
    case "software":
      return (
        <div className={styles.software}>
          <div className={`${styles.grid} ${styles.float}`}>
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} data-tone={[1, 5, 7, 10].includes(i) ? (i === 5 ? "fill" : i === 10 ? "cyan" : "on") : undefined} />
            ))}
          </div>
        </div>
      );
    case "apps":
      return (
        <div className={styles.apps}>
          <span className={`${styles.phone} ${styles.phoneSide}`} />
          <span className={`${styles.phone} ${styles.phoneFront} ${styles.float}`}>
            <i className={styles.phoneMedia} />
            <i className={styles.lineText} />
            <i className={styles.lineTextShort} />
            <b className={styles.pill}>Confirmar</b>
          </span>
          <span className={`${styles.phone} ${styles.phoneSide} ${styles.phoneRight}`} />
        </div>
      );
    case "flows":
      return (
        <div className={styles.flows}>
          <div className={styles.flowRow}>
            <i className={styles.node} />
            <i className={styles.wire} />
            <i className={`${styles.node} ${styles.nodeHub} ${styles.float}`} />
            <i className={styles.wire} />
            <i className={styles.node} />
          </div>
        </div>
      );
    case "ai":
      return (
        <div className={styles.ai}>
          <i className={styles.ring} />
          <i className={`${styles.ring} ${styles.ringInner}`} />
          <i className={`${styles.orb} ${styles.float}`} />
          <span className={`${styles.bubble} ${styles.bubbleAsk}`}>¿Qué horarios tienen?</span>
          <span className={`${styles.bubble} ${styles.bubbleAnswer}`}>Te propongo dos opciones.</span>
        </div>
      );
    case "extras":
      return (
        <div className={styles.extras}>
          <span className={styles.tower}>API</span>
          <span className={`${styles.tower} ${styles.towerTall} ${styles.float}`}>QA</span>
          <span className={`${styles.tower} ${styles.towerShort}`}>SEO</span>
        </div>
      );
  }
}
