import type { Viewport } from "next";
import { V6Page } from "@/components/v6/v6-page";
import { pageMetadata } from "@/lib/seo";

// Server-render approved testimonials on each request; never cache pending reviews.
export const dynamic = "force-dynamic";

export const metadata = pageMetadata("/", "Páginas web y software a medida en Ecuador | Nexo Digital Studio", "Diseñamos páginas web, sistemas empresariales, aplicaciones móviles y soluciones de inteligencia artificial para negocios en Ecuador.");

// Warm paper browser chrome for the editorial Home; interiors keep the dark theme colour.
export const viewport: Viewport = { themeColor: "#EFE9DD", colorScheme: "light" };

// NEXO V6 "Beyond the Click". Previous Home: LegacyHome in
// src/components/proposal/legacy-home.tsx (see the rollback plan in the P2 report).
export default function Home() {
  return <V6Page variant="home" />;
}
