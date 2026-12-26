import fs from "node:fs"
import os from "node:os"
import path from "node:path"

import { expect } from "vitest"

import { startServer } from "../scripts/server.mjs"

export const tempDir = () =>
  fs.mkdtempSync(path.join(os.tmpdir(), "todo-test-"))

/** One app on its own temporary database. */
export async function startApp(databasePath?: string) {
  const dir = tempDir()
  const file = databasePath ?? path.join(dir, "todo.db")
  let server = await startServer({ databasePath: file, distDir: ".next-test" })

  /** A string body is sent as it is; anything else is sent as JSON. */
  async function call(method: string, url: string, body?: unknown) {
    const response = await fetch(server.url + url, {
      method,
      headers: { "content-type": "application/json" },
      body:
        body === undefined || typeof body === "string"
          ? body
          : JSON.stringify(body),
    })
    const text = await response.text()
    let json
    try {
      json = text ? JSON.parse(text) : undefined
    } catch {
      json = undefined
    }
    return { status: response.status, body: json, text }
  }

  return {
    call,
    async create(url: "/todos" | "/categories", body: object) {
      const response = await call("POST", url, body)
      expect(response.status, response.text).toBe(201)
      return response.body
    },
    async restart() {
      await server.stop()
      server = await startServer({ databasePath: file, distDir: ".next-test" })
    },
    async stop() {
      await server.stop()
      fs.rmSync(dir, { recursive: true, force: true })
    },
  }
}

export type App = Awaited<ReturnType<typeof startApp>>

export const failure = (status: number, error: string) => ({
  status,
  body: { error },
})
