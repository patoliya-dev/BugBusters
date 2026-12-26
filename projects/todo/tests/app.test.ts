import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { afterAll, beforeAll, expect, it } from "vitest"

import { startServer } from "../scripts/server.mjs"

let dir: string
let server: Awaited<ReturnType<typeof startServer>>

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "todo-test-"))
  server = await startServer({
    databasePath: path.join(dir, "todo.db"),
    distDir: ".next-test",
  })
})

afterAll(async () => {
  await server?.stop()
  fs.rmSync(dir, { recursive: true, force: true })
})

it("setup: serves the app page", async () => {
  const response = await fetch(server.url)
  expect(response.status).toBe(200)
  expect(await response.text()).toContain("Todos")
})
