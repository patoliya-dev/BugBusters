// Checks that the built app starts and serves its page. Run after `bun run build`.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { startServer } from "./server.mjs"

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "todo-smoke-"))
const server = await startServer({ databasePath: path.join(dir, "todo.db") })
try {
  const response = await fetch(server.url)
  if (response.status !== 200)
    throw new Error(`GET / returned ${response.status}`)
  console.log("Smoke check passed")
} finally {
  await server.stop()
  fs.rmSync(dir, { recursive: true, force: true })
}
