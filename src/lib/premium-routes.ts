// Expanded phase by phase; legacy routes retain their original shell until migrated.
export const premiumRoutes: readonly string[] = ["/", "/servicios", "/portafolio", "/nosotros", "/blog", "/contacto"];

export function isPremiumRoute(pathname: string) {
  return premiumRoutes.some(
    (route) =>
      pathname === route || (route !== "/" && pathname.startsWith(route + "/")),
  );
}

/**
 * NEXO-SERVICES-CONSOLIDATION-01: the general Services presentation is the Home's cinematic
 * gallery. /servicios redirects there (308, next.config.ts); only /servicios/[slug] remain pages.
 */
export const SERVICES_HREF = "/#servicios";
export const SOLUTIONS_HREF = "/#soluciones";
// Section links that stand for a family of pages: their pages are "location" for the link.
const sectionPages: Record<string, string> = { [SERVICES_HREF]: "/servicios" };

export function navigationCurrent(
  pathname: string,
  href: string,
): "page" | "location" | undefined {
  const section = sectionPages[href];
  if (section) return pathname.startsWith(section + "/") ? "location" : undefined;
  if (pathname === href) return "page";
  return href !== "/" && pathname.startsWith(href + "/")
    ? "location"
    : undefined;
}
