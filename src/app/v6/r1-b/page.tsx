import type { Metadata, Viewport } from "next";
import { HeroB } from "@/components/v6/r1/hero-b";

// NEXO-V6-P2-R1 · exploración de dirección visual: propuesta B. Solo el hero; no indexada.
export const metadata: Metadata = {
  title: "Exploración R1 · propuesta B | Nexo Digital Studio",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#070c17" };

export default function Page() {
  return <HeroB />;
}
