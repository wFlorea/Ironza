import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A stray lockfile in a parent folder would otherwise be picked as the workspace root.
  turbopack: { root: __dirname },
  // CLAUDE.md has the rules for AI assistants; `next dev` would add its own, which contradict them.
  agentRules: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        // The service worker: browsers should always pick up a new version.
        source: '/sw.js',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/javascript; charset=utf-8',
          },
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
    ];
  },
};

export default function config(phase: string): NextConfig {
  // Without these every page fails. Stopping the build here keeps the last good deployment live instead.
  if (phase === PHASE_PRODUCTION_BUILD) {
    for (const name of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']) {
      if (!process.env[name]) throw new Error(`${name} is not set, so no page would open.`);
    }
  }
  return nextConfig;
}
