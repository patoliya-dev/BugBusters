// Starts the built app on a free port. Shared by the smoke check and the tests.
import { spawn } from "node:child_process"
import { createRequire } from "node:module"
import net from "node:net"
import path from "node:path"

const root = path.join(import.meta.dirname, "..")
const next = createRequire(import.meta.url).resolve("next/dist/bin/next")

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once("error", reject)
    probe.listen(0, () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

/** @param {{ databasePath: string, distDir?: string }} options */
export async function startServer({ databasePath, distDir = ".next" }) {
  const port = await freePort()
  const child = spawn(process.execPath, [next, "start", "-p", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "production",
      DATABASE_PATH: databasePath,
      NEXT_DIST_DIR: distDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  let output = ""
  child.stdout.on("data", (chunk) => (output += chunk))
  child.stderr.on("data", (chunk) => (output += chunk))
  const exited = new Promise((resolve) => child.once("exit", resolve))

  const stop = async () => {
    child.kill("SIGTERM")
    await exited
  }

  const url = `http://localhost:${port}`
  const deadline = Date.now() + 20_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null)
      throw new Error(`The app stopped while starting:\n${output}`)
    try {
      await fetch(url)
      return { url, stop }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }
  await stop()
  throw new Error(`The app did not start in time:\n${output}`)
}
