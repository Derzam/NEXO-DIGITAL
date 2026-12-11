"use client";

import { useEffect } from "react";

/**
 * NEXO-SERVICES-CONSOLIDATION-01 · in-page anchors after landing with a fragment.
 *
 * /servicios now answers with a 308 to /#servicios, so the Home is often loaded with a hash.
 * Next.js 16.4 then keeps that hash in the route's canonical URL, and a later App Router
 * navigation to an anchor of the same page appends a second one (/#servicios#servicios) and
 * does not scroll. The App Router also ignores a link to the anchor already in the URL (the
 * «Explorar servicios» button after the nav took you to #servicios). In those two cases only —
 * the document was loaded with a hash, or the link repeats the current anchor — the Home's own
 * anchor links are handled here: the browser scrolls to the section (honouring scroll-margin and
 * reduced motion) and a new history entry keeps the router's state, so Back and Forward still
 * belong to the App Router. Every other link is left to it.
 */
// Read once, when the document's first page loads this module: the route cache keeps that
// canonical URL for the whole visit, also after leaving the Home and coming back.
const landedWithHash = typeof window !== "undefined" && window.location.hash !== "";

// Back/Forward into the Home with a fragment (/portafolio → Forward → /#servicios): the browser
// restores the entry's scroll while the previous, shorter page is still on screen, so it can be
// clamped to the top, and nothing scrolls to the section afterwards (intermittent). Remember
// when the last history traversal happened, to repair only that case below.
let lastTraversal = -Infinity;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    lastTraversal = performance.now();
  });
}

export function InPageAnchors() {
  useEffect(() => {
    const page = window.location.pathname;

    // The Home mounted with a fragment and the section did not end up on screen. Two cases seen:
    // - Back/Forward (/portafolio → Forward → /#servicios) left at the very top: the browser
    //   restored the scroll while the shorter previous page was still on screen (intermittent).
    // - A client navigation from a scrolled page (the /portafolio footer «Servicios») in WebKit:
    //   the App Router's scroll to the fragment does not happen and the section is off screen.
    // Put the section in view, without animation, as a load would. Never after the person has
    // scrolled, typed or touched, and after Back/Forward only from the top (another restored
    // position is respected).
    const timers: number[] = [];
    const traversal = performance.now() - lastTraversal < 1500;
    let interacted = false;
    const onInput = () => {
      interacted = true;
    };
    const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    if (window.location.hash) {
      inputs.forEach((type) => window.addEventListener(type, onInput, { passive: true, capture: true }));
      const repair = () => {
        if (interacted) return;
        const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
        if (!target) return;
        const box = target.getBoundingClientRect();
        const offScreen = box.top >= window.innerHeight || box.bottom <= 0;
        if (traversal ? window.scrollY < 1 && box.top > 1 : offScreen) {
          target.scrollIntoView({ behavior: "auto", block: "start" });
        }
      };
      timers.push(window.setTimeout(repair, 120), window.setTimeout(repair, 450));
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== page || url.search !== window.location.search || !url.hash) return;
      if (!landedWithHash && url.hash !== window.location.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      // Before the Link's own handler (React listens at the root): it skips prevented clicks.
      event.preventDefault();
      if (url.hash !== window.location.hash) window.history.pushState(window.history.state, "", url.hash);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
      // A <details> menu that holds the link closes, as it does after a router navigation.
      link.closest("details[open]")?.removeAttribute("open");
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      inputs.forEach((type) => window.removeEventListener(type, onInput, { capture: true }));
      document.removeEventListener("click", onClick, { capture: true });
    };
  }, []);

  return null;
}
