import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // NEXO-SERVICES-CONSOLIDATION-01: the Home's cinematic gallery is the only general Services
  // presentation. Only the root /servicios redirects (308); /servicios/[slug] stay pages.
  async redirects() {
    return [{ source: "/servicios", destination: "/#servicios", permanent: true }];
  },
};

export default nextConfig;
