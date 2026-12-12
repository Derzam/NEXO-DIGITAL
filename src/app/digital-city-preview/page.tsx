import type { Metadata } from "next";
import { DigitalCity } from "@/components/digital-city/digital-city";

export const metadata: Metadata = {
  title: "Nexo Digital City",
  robots: { index: false, follow: false },
};

export default function DigitalCityPreview() {
  return <DigitalCity preview />;
}
