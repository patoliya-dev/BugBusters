import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import path from "node:path"

// The tests call the real app over HTTP, so build it once before they run.
export default function setup() {
  const next = createRequire(import.meta.url).resolve("next/dist/bin/next")
  execFileSync(process.execPath, [next, "build"], {
    cwd: path.join(import.meta.dirname, ".."),
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_DIST_DIR: ".next-test",
    },
    stdio: ["ignore", "ignore", "inherit"],
  })
}
