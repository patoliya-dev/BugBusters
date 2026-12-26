import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Tests build into their own folder so they never disturb a running app.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Pinned because the repo root has its own lockfile.
  turbopack: { root: import.meta.dirname },
}

export default nextConfig
