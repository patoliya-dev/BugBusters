import fs from "node:fs"
import path from "node:path"

import Database from "better-sqlite3"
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
    page: 1,
    limit: 20,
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

it("M2 Restart (AC6): returns subtasks and keeps the completion rules", async () => {
  const app = await start()
  const open = await app.create("/todos", { title: "Open" })
  const url = `/todos/${open.id}/subtasks`
  const added = []
  for (const title of ["one", "two", "gone"]) {
    const response = await app.call("POST", url, { title })
    added.push(response.body.subtasks.at(-1).id)
  }
  await app.call("PATCH", `${url}/${added[0]}`, { title: "1", done: true })
  await app.call("DELETE", `${url}/${added[2]}`)
  const closed = await app.create("/todos", { title: "Done", status: "DONE" })
  const before = (await app.call("GET", "/todos")).body

  await app.restart()

  expect((await app.call("GET", "/todos")).body).toStrictEqual(before)
  expect(before.data[0].subtasks).toStrictEqual([
    { id: added[0], title: "1", done: true },
    { id: added[1], title: "two", done: false },
  ])
  expect(
    await app.call("PATCH", `/todos/${open.id}`, { status: "DONE" })
  ).toMatchObject(failure(409, "Complete all subtasks first"))
  expect(
    await app.call("POST", `/todos/${closed.id}/subtasks`, { title: "x" })
  ).toMatchObject(failure(409, "Todo is already done"))
  const next = await app.call("POST", url, { title: "new" })
  expect(added).not.toContain(next.body.subtasks.at(-1).id)
})

// The tables as M1 created them (commit 3407beb).
const M1_SCHEMA = `
  CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE
  );
  CREATE TABLE todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL,
    priority TEXT NOT NULL,
    due_date TEXT,
    category_id INTEGER REFERENCES categories (id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`

it("M2 M1 database (AC6): keeps its rows and works with subtasks", async () => {
  const file = path.join(folder(), "todo.db")
  const time = "2026-01-02T03:04:05.006Z"
  const db = new Database(file)
  db.exec(M1_SCHEMA)
  db.exec(`
    INSERT INTO categories VALUES (4, 'Work', 'work');
    INSERT INTO todos VALUES
      (7, 'Old open', 'kept', 'TODO', 'HIGH', '2026-12-31', 4, '${time}', '${time}'),
      (9, 'Old done', NULL, 'DONE', 'LOW', NULL, NULL, '${time}', '${time}');
  `)
  db.close()

  const app = await start(file)
  const old = {
    id: "7",
    title: "Old open",
    description: "kept",
    status: "TODO",
    priority: "HIGH",
    dueDate: "2026-12-31",
    categoryId: "4",
    subtasks: [],
    createdAt: time,
    updatedAt: time,
  }
  const listed = await app.call("GET", "/todos")
  expect(listed.status).toBe(200)
  expect(listed.body.total).toBe(2)
  expect(listed.body.data[0]).toStrictEqual(old)
  expect(listed.body.data[1]).toMatchObject({ id: "9", subtasks: [] })
  expect((await app.call("GET", "/categories")).body).toStrictEqual({
    data: [{ id: "4", name: "Work" }],
  })

  const added = await app.call("POST", "/todos/7/subtasks", { title: "step" })
  expect(added.status).toBe(201)
  const [subtask] = added.body.subtasks
  expect(await app.call("PATCH", "/todos/7", { status: "DONE" })).toMatchObject(
    failure(409, "Complete all subtasks first")
  )
  expect(
    await app.call("POST", "/todos/9/subtasks", { title: "x" })
  ).toMatchObject(failure(409, "Todo is already done"))
  const url = `/todos/7/subtasks/${subtask.id}`
  expect((await app.call("PATCH", url, { done: true })).status).toBe(200)
  expect((await app.call("PATCH", "/todos/7", { status: "DONE" })).status).toBe(
    200
  )
  expect((await app.call("DELETE", "/todos/7")).status).toBe(204)
  expect((await app.call("GET", "/todos")).body.total).toBe(1)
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
    ["POST", "/todos/1/subtasks", { title: "x" }],
    ["PATCH", "/todos/1/subtasks/1", { done: true }],
    ["DELETE", "/todos/1/subtasks/1"],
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
