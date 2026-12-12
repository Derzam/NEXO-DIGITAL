"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./city.module.css";

export function CityPlan({ children }: { children: ReactNode }) {
  const planRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const plan = planRef.current;
    if (!plan) return;
    let active = true;

    // Decode both endpoints before painting a route. Keep the other districts
    // available if an individual WebP fails, and leave the radios in native HTML.
    const core = plan.querySelector<HTMLImageElement>("img");
    if (!core) return;
    const coreReady = core.decode();
    for (const route of plan.querySelectorAll<HTMLElement>("[data-city-route]")) {
      const building = route.querySelector("img");
      if (!building) continue;
      Promise.all([coreReady, building.decode()]).then(() => {
        if (active) route.dataset.cityReady = "";
      }).catch(() => {});
    }

    return () => { active = false; };
  }, []);

  return (
    <div ref={planRef} className={styles.plan} role="group" aria-label="Soluciones por sector">
      {children}
    </div>
  );
}
