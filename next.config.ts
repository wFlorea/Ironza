import type { NextConfig } from "next";

// Without these every page fails, so a deployment that misses one gets the live project's. They're public: every browser
// gets them too.
if (process.env.VERCEL) {
  process.env.NEXT_PUBLIC_SUPABASE_URL ||= 'https://yqwpqvaocamozhxhsbtu.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||= 'sb_publishable_FWvpjM04rlqORJlJ4HgK1A_pxoMSFEY';
}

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
        // The muscle and profile pictures and the exercise videos: a phone keeps them for a day, and after that shows them
        // while it looks for newer ones. When they change, raise `PICTURES_VERSION` in `MusclePicture.tsx` or
        // `ProfilePicture.tsx`, or `VIDEOS_VERSION` in `ExerciseVideo.tsx`, so everyone gets the new ones straight away.
        source: '/:folder(muscles|profile-pictures|videos)/:file',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=2592000',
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

export default nextConfig;
