"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ASSISTANT_PANEL_ID, NexoAssistantPanel } from "./nexo-assistant-panel";
import { NexoAssistantFallback } from "./nexo-assistant-fallback";
import styles from "./nexo-assistant.module.css";
import { useCollisionDodge } from "./use-collision-dodge";

/**
 * NEXO-ASSISTANT-V1 · Asistente visual fijo en la esquina inferior derecha.
 *
 * - Aislado del hero y del ratón premium: vive en el layout raíz, fuera de <main>.
 * - three.js no entra en la carga inicial: el póster (un render del mismo robot) se ve desde
 *   el principio y la escena 3D se descarga con la primera interacción de la persona
 *   (puntero, toque, desplazamiento o teclado), en un momento ocioso.
 * - Sin WebGL, con movimiento reducido o con ahorro de datos se queda el póster.
 * - El botón abre un panel comercial con mensajes de WhatsApp por tipo de proyecto.
 */
const loadScene = () => import("./nexo-assistant-scene");
const NexoAssistantScene = dynamic(loadScene, { ssr: false, loading: () => null });

const REDUCE = "(prefers-reduced-motion: reduce)";
const FINE = "(hover: hover) and (pointer: fine)";

function subscribeMedia(onChange: () => void) {
  const queries = [REDUCE, FINE].map((query) => window.matchMedia(query));
  queries.forEach((query) => query.addEventListener("change", onChange));
  return () => queries.forEach((query) => query.removeEventListener("change", onChange));
}
const prefersReduced = () => window.matchMedia(REDUCE).matches;
const finePointer = () => window.matchMedia(FINE).matches;
const serverFalse = () => false;
const noSubscribe = () => () => {};

let webglSupport: boolean | undefined;
/**
 * WebGL available, the person has not asked to save data and the device is not a low-end phone
 * (touch screen with ≤ 2 GB of memory or ≤ 2 cores): there the light poster is the better robot.
 * Checked once per page load; the probe context is released at once.
 */
function canRender3D() {
  if (webglSupport === undefined) {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const lowEnd =
      coarse && ((nav.deviceMemory !== undefined && nav.deviceMemory <= 2) || (nav.hardwareConcurrency ?? 8) <= 2);
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      webglSupport = !nav.connection?.saveData && !lowEnd && Boolean(gl);
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

const INTERACTIONS = ["pointermove", "pointerdown", "touchstart", "scroll", "keydown", "wheel"] as const;
// Creating the WebGL scene costs one long task, so it waits until the page has been quiet
// (no scrolling or typing) for a moment: it must never stall a scroll or a section's animation.
const BUSY = ["scroll", "wheel", "touchmove", "keydown"] as const;
const QUIET_MS = 1800;
// It also waits for the page's own finite animations (a drawing, a reveal) to end, re-checking
// every ANIMATION_POLL_MS, for at most ANIMATION_WAIT_MS; endless ambient loops don't count.
const ANIMATION_POLL_MS = 250;
const ANIMATION_WAIT_MS = 6000;
// The robot's own moves (lift, compact, dock) last 0.35 s at most: one still running after twice that is stuck.
const STUCK_MOVE_MS = 700;
// A move that has not even started after this long is stuck already.
const STUCK_START_MS = 200;

function pageIsAnimating(own: Element | null) {
  if (typeof document.getAnimations !== "function") return false;
  return document.getAnimations().some((animation) => {
    if (animation.playState !== "running") return false;
    const effect = animation.effect;
    if (!effect || !Number.isFinite(Number(effect.getComputedTiming().endTime))) return false;
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    return !(target && own?.contains(target));
  });
}

export function NexoAssistant() {
  const pathname = usePathname();
  // The admin panel is a private tool, not a sales page.
  if (pathname?.startsWith("/admin")) return null;
  return <Assistant />;
}

function Assistant() {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduce = useSyncExternalStore(subscribeMedia, prefersReduced, serverFalse);
  const fine = useSyncExternalStore(subscribeMedia, finePointer, serverFalse);
  const capable = useSyncExternalStore(noSubscribe, canRender3D, serverFalse);

  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const allow3D = capable && !reduce && !failed;

  // The scene is requested on the first sign of a person and mounted once the page is quiet.
  useEffect(() => {
    if (!allow3D || wanted) return;
    let idle = 0;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const mount = () => setWanted(true);
    let waitedSince = 0;
    const whenIdle = () => {
      if (!waitedSince) waitedSince = performance.now();
      if (pageIsAnimating(root.current) && performance.now() - waitedSince < ANIMATION_WAIT_MS) {
        quiet = setTimeout(whenIdle, ANIMATION_POLL_MS);
        return;
      }
      BUSY.forEach((type) => window.removeEventListener(type, rearm));
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(mount, { timeout: 3000 });
      else mount();
    };
    function rearm() {
      if (quiet) clearTimeout(quiet);
      waitedSince = 0;
      quiet = setTimeout(whenIdle, QUIET_MS);
    }
    const request = () => {
      INTERACTIONS.forEach((type) => window.removeEventListener(type, request));
      void loadScene();
      BUSY.forEach((type) => window.addEventListener(type, rearm, { passive: true }));
      rearm();
    };
    INTERACTIONS.forEach((type) => window.addEventListener(type, request, { passive: true, once: true }));
    return () => {
      INTERACTIONS.forEach((type) => window.removeEventListener(type, request));
      BUSY.forEach((type) => window.removeEventListener(type, rearm));
      if (idle && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      if (quiet) clearTimeout(quiet);
    };
  }, [allow3D, wanted]);

  // Intent towards the assistant itself (hover, focus, opening it) mounts the scene at once.
  const intent = useCallback(() => {
    if (allow3D) setWanted(true);
  }, [allow3D]);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }, []);

  // Open: focus the panel; Escape or a press outside closes it.
  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) close(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close]);

  const showScene = allow3D && wanted;
  const onSceneReady = useCallback(() => setReady(true), []);
  const onSceneError = useCallback(() => setFailed(true), []);
  // R1: steps aside from CTAs, fields and controls under it (frozen while the panel is open).
  const dodge = useCollisionDodge(trigger, root, !open);
  useEffect(() => {
    root.current?.style.setProperty("--a-lift", `${dodge.lift}px`);
  }, [dodge.lift]);
  // WebKit can leave a transform transition stuck at its first frame (startTime and currentTime 0)
  // when it starts during a long paint, such as the folders' glass blur appearing for the first time:
  // the robot then stays where it was, on top of what it meant to avoid. A move that has not started
  // after STUCK_START_MS, or is still running after STUCK_MOVE_MS (its moves last 0.35 s at most), is
  // finished at once: the robot lands where the dodge put it.
  useEffect(() => {
    const element = root.current;
    if (!element || typeof element.getAnimations !== "function") return;
    const settle = (all: boolean) => {
      for (const animation of element.getAnimations({ subtree: true })) {
        if (!(animation instanceof CSSTransition) || animation.transitionProperty !== "transform") continue;
        if (animation.playState !== "running") continue;
        const stuck = !animation.startTime && !animation.currentTime;
        if (all || stuck) animation.finish();
      }
    };
    const early = setTimeout(() => settle(false), STUCK_START_MS);
    const late = setTimeout(() => settle(true), STUCK_MOVE_MS);
    return () => {
      clearTimeout(early);
      clearTimeout(late);
    };
  }, [dodge.lift, dodge.compact, dodge.docked]);

  return (
    <div
      ref={root}
      className={styles.root}
      data-nexo-assistant=""
      data-compact={dodge.compact ? "true" : undefined}
      data-docked={dodge.docked ? "true" : undefined}
      data-state={open ? "open" : "closed"}
      data-scene={showScene ? (ready ? "ready" : "loading") : "poster"}
    >
      {open ? <NexoAssistantPanel ref={panel} onClose={() => close(true)} /> : null}
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={open ? ASSISTANT_PANEL_ID : undefined}
        aria-haspopup="dialog"
        aria-label={open ? "Cerrar el asistente de Nexo" : "Hola, soy Nexo. Cotiza tu proyecto por WhatsApp"}
        onClick={() => {
          setOpen((value) => !value);
          // The panel paints first; building the WebGL scene (one long task) waits until after.
          window.setTimeout(intent, 320);
        }}
        onFocus={(event) => {
          // A keyboard focus is intent; a click focuses too, and that path already defers the scene.
          if (event.currentTarget.matches(":focus-visible")) intent();
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === "touch") return;
          intent();
          setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
      >
        <span className={styles.halo} aria-hidden="true" />
        <NexoAssistantFallback className={styles.poster} />
        {showScene ? (
          <span className={styles.scene} aria-hidden="true">
            <NexoAssistantScene
              active={open}
              highlighted={hovered}
              followPointer={fine}
              onReady={onSceneReady}
              onError={onSceneError}
            />
          </span>
        ) : null}
      </button>
    </div>
  );
}
