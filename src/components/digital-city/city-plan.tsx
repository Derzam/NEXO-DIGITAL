"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import styles from "./city.module.css";

function navigateDistrict(event: KeyboardEvent<HTMLDivElement>) {
  if (
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
    !(event.target instanceof HTMLInputElement) || event.target.type !== "radio"
  ) return;

  const { key } = event;
  if (key !== "ArrowRight" && key !== "ArrowDown" && key !== "ArrowLeft" && key !== "ArrowUp") return;

  const radios = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const direction = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
  const next = radios[(radios.indexOf(event.target) + direction + radios.length) % radios.length];
  event.preventDefault();
  next.click();
  next.focus();
}

export function CityPlan({ children }: { children: ReactNode }) {
  const planRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const plan = planRef.current;
    if (!plan) return;
    const [core, ...buildings] = plan.querySelectorAll<HTMLImageElement>("img");
    const decoded = new Set<HTMLImageElement>();
    let active = true;

    async function prepare(image: HTMLImageElement) {
      if (!image.complete || !image.naturalWidth) return;
      // A lazy image may reject decode() before its request starts in WebKit.
      // After load, an available image is usable even if explicit decoding fails.
      try { await image.decode(); } catch { /* Use the loaded image. */ }
      if (!active || !image.naturalWidth) return;
      decoded.add(image);
      if (!decoded.has(core)) return;
      for (const building of buildings) {
        if (decoded.has(building)) {
          const route = building.closest<HTMLElement>("[data-city-route]");
          if (route) route.dataset.cityReady = "";
        }
      }
    }

    const onLoad = (event: Event) => {
      if (event.target instanceof HTMLImageElement) void prepare(event.target);
    };

    plan.addEventListener("load", onLoad, true);
    for (const image of [core, ...buildings]) void prepare(image);
    return () => {
      active = false;
      plan.removeEventListener("load", onLoad, true);
    };
  }, []);

  return (
    <div ref={planRef} className={styles.plan} role="radiogroup" aria-label="Soluciones por sector" onKeyDown={navigateDistrict}>
      {children}
    </div>
  );
}
