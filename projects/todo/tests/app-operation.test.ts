import fs from "node:fs"
import path from "node:path"

import { afterAll, describe, expect, it } from "vitest"

import { type App, failure, startApp, tempDir } from "./helpers"

const dirs: string[] = []
const apps: App[] = []

async function start(databasePath?: string) {
  const app = await startApp(databasePath)
  apps.push(app)
  return app
}

function folder() {
  const dir = tempDir()
  dirs.push(dir)
  return dir
}

afterAll(async () => {
  await Promise.all(apps.map((app) => app.stop()))
  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true })
})

it("M1 Restart (AC6): returns categories and todos exactly as before", async () => {
  const app = await start()
  const category = await app.create("/categories", { name: "Work" })
  const todo = await app.create("/todos", {
    title: "Keep",
    description: "me",
    status: "IN_PROGRESS",
    priority: "HIGH",
    dueDate: "2026-12-31",
    categoryId: category.id,
  })
  const gone = await app.create("/todos", { title: "Gone" })
  await app.call("DELETE", `/todos/${gone.id}`)

  await app.restart()

  expect((await app.call("GET", "/categories")).body).toStrictEqual({
    data: [category],
  })
  expect((await app.call("GET", "/todos")).body).toStrictEqual({
    data: [todo],
    total: 1,
  })
  expect((await app.create("/todos", { title: "New" })).id).not.toBe(gone.id)
  expect(await app.call("POST", "/categories", { name: "work" })).toMatchObject(
    failure(409, "Category already exists")
  )
})

it("M1 First start (AC6): creates the missing folder and file", async () => {
  const file = path.join(folder(), "missing", "deeper", "todo.db")
  const app = await start(file)
  expect((await app.call("POST", "/todos", { title: "First" })).status).toBe(
    201
  )
  expect(fs.existsSync(file)).toBe(true)
})

describe("storage that cannot be used", () => {
  const endpoints: [string, string, object?][] = [
    ["GET", "/categories"],
    ["POST", "/categories", { name: "Work" }],
    ["DELETE", "/categories/1"],
    ["GET", "/todos"],
    ["POST", "/todos", { title: "x" }],
    ["GET", "/todos/1"],
    ["PATCH", "/todos/1", { title: "x" }],
    ["DELETE", "/todos/1"],
  ]

  it.each([
    [
      "the folder is a file",
      () => {
        const file = path.join(folder(), "blocker")
        fs.writeFileSync(file, "")
        return path.join(file, "todo.db")
      },
    ],
    [
      "the file is not a database",
      () => {
        const file = path.join(folder(), "todo.db")
        fs.writeFileSync(file, "not a database ".repeat(100))
        return file
      },
    ],
  ])(
    "M1 Storage fails (AC5): every endpoint returns a plain 500 when %s",
    async (_, databasePath) => {
      const app = await start(databasePath())
      for (const [method, url, body] of endpoints) {
        const response = await app.call(method, url, body)
        expect(response.status, `${method} ${url}`).toBe(500)
        expect(response.body, `${method} ${url}`).toStrictEqual({
          error: "Internal server error",
        })
      }
    }
  )
})
