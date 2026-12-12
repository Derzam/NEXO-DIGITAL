import type { NextConfig } from 'next';
import { SERVICES_HREF, SOLUTIONS_HREF } from './src/lib/premium-routes';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // NEXO-SERVICES-CONSOLIDATION-01: the Home's cinematic gallery is the only general Services
  // presentation. Only the root /servicios redirects (308); /servicios/[slug] stay pages.
  async redirects() {
    return [
      { source: "/servicios", destination: SERVICES_HREF, permanent: true },
      { source: "/soluciones", destination: SOLUTIONS_HREF, permanent: true },
    ];
  },
};

export default nextConfig;
