"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { INTRO_KEY, introState, markIntroSeen, setIntroState } from "./intro";
import styles from "./portfolio-motion.module.css";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCED = "(prefers-reduced-motion: reduce)";
const COMPOSITION = "(min-width: 1200px)";

type CursorMode = "dot" | "link" | "view";

const modeFor = (target: EventTarget | null): { mode: CursorMode; label: string } => {
  if (!(target instanceof Element)) return { mode: "dot", label: "" };
  const view = target.closest<HTMLElement>("[data-pf-cursor]");
  if (view) return { mode: "view", label: view.dataset.pfCursor ?? "" };
  if (target.closest("a, button, summary")) return { mode: "link", label: "" };
  return { mode: "dot", label: "" };
};

/**
 * Mejora progresiva del portafolio, sin estado de React por movimiento:
 * - Intro: se reproduce una vez por sesión, se omite con cualquier tecla o clic.
 * - Profundidad e InkSpotlight del hero: variables CSS escritas en requestAnimationFrame.
 * - InkCursor: un anillo que acompaña al cursor nativo (no lo oculta), solo con puntero fino.
 */
export function PortfolioMotion() {
  const cursorRef = useRef<HTMLDivElement>(null);

  // Intro: en navegaciones del cliente decide antes del pintado si la cortina debe mostrarse.
  useLayoutEffect(() => {
    try {
      if (introState() !== "playing") {
        if (sessionStorage.getItem(INTRO_KEY)) markIntroSeen();
        else {
          sessionStorage.setItem(INTRO_KEY, "1");
          setIntroState("playing");
        }
      }
    } catch {
      /* sessionStorage no disponible: la intro se reproduce y termina sola. */
    }
    const curtain = document.querySelector<HTMLElement>("[data-pf-curtain]");
    const finish = () => {
      if (introState() !== "playing") return;
      setIntroState("done");
      if (curtain) curtain.style.display = "none";
    };
    // Omitir: cualquier tecla o clic cierra la cortina y asienta el hero al instante.
    const skip = () => {
      if (introState() !== "playing") return;
      finish();
      markIntroSeen();
    };
    const timer = window.setTimeout(finish, 1400);
    const onCurtainEnd = (event: AnimationEvent) => {
      if (event.target === curtain) finish();
    };
    curtain?.addEventListener("animationend", onCurtainEnd);
    window.addEventListener("keydown", skip, { once: true });
    window.addEventListener("pointerdown", skip, { once: true });
    return () => {
      window.clearTimeout(timer);
      curtain?.removeEventListener("animationend", onCurtainEnd);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      // Al salir de la página (no en el doble montaje de desarrollo) la intro queda vista.
      window.setTimeout(() => {
        if (curtain && !curtain.isConnected) {
          setIntroState("done");
          markIntroSeen();
        }
      }, 0);
    };
  }, []);

  useEffect(() => {
    const fine = window.matchMedia(FINE_POINTER);
    const reduced = window.matchMedia(REDUCED);
    const composition = window.matchMedia(COMPOSITION);
    const hero = document.querySelector<HTMLElement>("[data-pf-hero]");
    const canvas = hero?.querySelector<HTMLElement>("[data-pf-canvas]");
    const root = document.querySelector<HTMLElement>("[data-pf-root]");
    const cursor = cursorRef.current;
    const disc = cursor?.querySelector<HTMLElement>("[data-pf-disc]");
    if (!hero || !canvas || !root || !cursor) return;

    let enabled = false;
    let frame = 0;
    let visible = false;
    let spotReady = false;
    const pointer = { x: -100, y: -100, nx: 0, ny: 0 };
    const trail = { x: -100, y: -100 };
    const depth = { x: 0, y: 0, tx: 0, ty: 0 };
    let heroInside = false;
    let mode: CursorMode = "dot";
    const spotTimer = window.setTimeout(() => (spotReady = true), introState() === "playing" ? 1500 : 700);

    const tick = () => {
      frame = 0;
      trail.x += (pointer.x - trail.x) * 0.24;
      trail.y += (pointer.y - trail.y) * 0.24;
      depth.x += (depth.tx - depth.x) * 0.08;
      depth.y += (depth.ty - depth.y) * 0.08;
      cursor.style.setProperty("--pf-cx", `${pointer.x}px`);
      cursor.style.setProperty("--pf-cy", `${pointer.y}px`);
      cursor.style.setProperty("--pf-tx", `${trail.x}px`);
      cursor.style.setProperty("--pf-ty", `${trail.y}px`);
      hero.style.setProperty("--pf-px", depth.x.toFixed(4));
      hero.style.setProperty("--pf-py", depth.y.toFixed(4));
      const settled =
        Math.abs(pointer.x - trail.x) < 0.3 &&
        Math.abs(pointer.y - trail.y) < 0.3 &&
        Math.abs(depth.tx - depth.x) < 0.002 &&
        Math.abs(depth.ty - depth.y) < 0.002;
      if (!settled) frame = requestAnimationFrame(tick);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!visible) {
        visible = true;
        trail.x = pointer.x;
        trail.y = pointer.y;
        cursor.dataset.visible = "true";
      }
      const next = modeFor(event.target);
      if (next.mode !== mode || cursor.dataset.label !== next.label) {
        mode = next.mode;
        cursor.dataset.mode = mode;
        cursor.dataset.label = next.label;
        if (disc && next.label) disc.textContent = next.label;
      }
      if (heroInside) {
        depth.tx = (event.clientX / window.innerWidth) * 2 - 1;
        depth.ty = (event.clientY / window.innerHeight) * 2 - 1;
        if (spotReady && composition.matches) {
          const rect = canvas.getBoundingClientRect();
          canvas.style.setProperty("--pf-sx", `${event.clientX - rect.left}px`);
          canvas.style.setProperty("--pf-sy", `${event.clientY - rect.top}px`);
          canvas.dataset.spot = "on";
        }
      }
      schedule();
    };
    // Tras un clic el destino puede cambiar su rótulo (Abrir → Cerrar) sin que el puntero se mueva.
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      requestAnimationFrame(() => {
        const next = modeFor(target);
        mode = next.mode;
        cursor.dataset.mode = mode;
        cursor.dataset.label = next.label;
        if (disc && next.label) disc.textContent = next.label;
      });
    };
    const onRootLeave = () => {
      visible = false;
      cursor.dataset.visible = "false";
    };
    const onHeroEnter = () => (heroInside = true);
    const onHeroLeave = () => {
      heroInside = false;
      depth.tx = 0;
      depth.ty = 0;
      canvas.dataset.spot = "off";
      schedule();
    };

    const attach = () => {
      const shouldEnable = fine.matches && !reduced.matches;
      if (shouldEnable === enabled) return;
      enabled = shouldEnable;
      if (enabled) {
        root.dataset.pfCursorEnabled = "true";
        root.addEventListener("pointermove", onMove, { passive: true });
        root.addEventListener("pointerleave", onRootLeave);
        root.addEventListener("click", onClick);
        hero.addEventListener("pointerenter", onHeroEnter);
        hero.addEventListener("pointerleave", onHeroLeave);
      } else {
        delete root.dataset.pfCursorEnabled;
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onRootLeave);
        root.removeEventListener("click", onClick);
        hero.removeEventListener("pointerenter", onHeroEnter);
        hero.removeEventListener("pointerleave", onHeroLeave);
        onRootLeave();
        onHeroLeave();
      }
    };

    attach();
    fine.addEventListener("change", attach);
    reduced.addEventListener("change", attach);
    return () => {
      window.clearTimeout(spotTimer);
      cancelAnimationFrame(frame);
      fine.removeEventListener("change", attach);
      reduced.removeEventListener("change", attach);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onRootLeave);
      root.removeEventListener("click", onClick);
      hero.removeEventListener("pointerenter", onHeroEnter);
      hero.removeEventListener("pointerleave", onHeroLeave);
      delete root.dataset.pfCursorEnabled;
    };
  }, []);

  return (
    <div ref={cursorRef} className={styles.cursor} aria-hidden="true" data-mode="dot" data-visible="false">
      <span className={styles.ring} />
      <span className={styles.disc} data-pf-disc />
      <span className={styles.dot} />
    </div>
  );
}
