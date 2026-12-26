import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { type App, failure, startApp } from "./helpers"

let app: App
let categoryId: string

beforeAll(async () => {
  app = await startApp()
})

afterAll(async () => {
  await app?.stop()
})

const post = (body?: unknown) => app.call("POST", "/todos", body)
const get = (id: string) => app.call("GET", `/todos/${id}`)
const patch = (id: string, body?: unknown) =>
  app.call("PATCH", `/todos/${id}`, body)
const create = (body: object = { title: "Task" }) => app.create("/todos", body)
const total = async () => (await app.call("GET", "/todos")).body.total
const later = () => new Promise((resolve) => setTimeout(resolve, 10))

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
const FIELDS = [
  "id",
  "title",
  "description",
  "status",
  "priority",
  "dueDate",
  "categoryId",
  "subtasks",
  "createdAt",
  "updatedAt",
].sort()

// Runs first, while the database is still empty.
it("M1 No todos (AC1): lists an empty array and total 0", async () => {
  expect(await app.call("GET", "/todos")).toMatchObject({
    status: 200,
    body: { data: [], total: 0 },
  })
  categoryId = (await app.create("/categories", { name: "Work" })).id
})

it("M1 Todos exist (AC1): lists in creation order with the total after a change", async () => {
  const made = []
  for (const title of ["one", "two", "three"])
    made.push(await create({ title }))
  await later()
  expect((await patch(made[0].id, { title: "one changed" })).status).toBe(200)
  const response = await app.call("GET", "/todos")
  expect(response.status).toBe(200)
  expect(response.body.total).toBe(3)
  expect(response.body.data.map((t: { id: string }) => t.id)).toEqual(
    made.map((t) => t.id)
  )
  expect(response.body.data[0].title).toBe("one changed")
  expect(response.body.data[1]).toStrictEqual(made[1])
})

describe("create", () => {
  it("M1 Example from KAN-1 (AC1): returns the full representation", async () => {
    const response = await post({
      title: "Prepare demo",
      priority: "HIGH",
      dueDate: "2026-12-31",
    })
    expect(response.status).toBe(201)
    expect(Object.keys(response.body).sort()).toEqual(FIELDS)
    expect(response.body).toMatchObject({
      id: expect.any(String),
      title: "Prepare demo",
      description: null,
      status: "TODO",
      priority: "HIGH",
      dueDate: "2026-12-31",
      categoryId: null,
      subtasks: [],
    })
    expect(response.body.createdAt).toMatch(ISO)
    expect(response.body.updatedAt).toBe(response.body.createdAt)
    expect(
      Math.abs(Date.now() - Date.parse(response.body.createdAt))
    ).toBeLessThan(60_000)
  })

  it("M1 Only a title (AC1): applies the defaults", async () => {
    const response = await post({ title: "Buy milk" })
    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      title: "Buy milk",
      status: "TODO",
      priority: "MEDIUM",
      subtasks: [],
      description: null,
      dueDate: null,
      categoryId: null,
    })
  })

  it("M1 All fields (AC1): keeps the values sent", async () => {
    const sent = {
      title: "All",
      description: "Every field",
      status: "DONE",
      priority: "LOW",
      dueDate: "2028-02-29",
      categoryId,
    }
    const response = await post(sent)
    expect(response.status).toBe(201)
    expect(response.body).toMatchObject(sent)
  })

  it("M1 All fields (AC1): accepts null for the optional fields", async () => {
    const sent = { description: null, dueDate: null, categoryId: null }
    const response = await post({ title: "Nulls", ...sent })
    expect(response.status).toBe(201)
    expect(response.body).toMatchObject(sent)
  })

  it("M1 Ignored fields (AC1): ignores app-set, subtasks and unknown fields", async () => {
    const response = await post({
      title: "Ignore",
      id: "999999",
      createdAt: "2000-01-01T00:00:00.000Z",
      updatedAt: "2000-01-01T00:00:00.000Z",
      subtasks: [{ id: "1", title: "x", done: false }],
      colour: "red",
    })
    expect(response.status).toBe(201)
    expect(Object.keys(response.body).sort()).toEqual(FIELDS)
    expect(response.body.id).not.toBe("999999")
    expect(response.body.createdAt).not.toContain("2000")
    expect(response.body.updatedAt).not.toContain("2000")
    expect(response.body.subtasks).toEqual([])
  })

  it("M1 Title missing or empty (AC5): rejects a create with no title", async () => {
    expect(await post({})).toMatchObject(failure(400, "Title is required"))
  })
})

describe("read and delete", () => {
  it("M1 Read one (AC1): returns the todo", async () => {
    const todo = await create()
    const response = await get(todo.id)
    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual(todo)
  })

  it("M1 Existing todo (AC1): deletes with 204, then returns 404", async () => {
    const todo = await create()
    const before = await total()
    const response = await app.call("DELETE", `/todos/${todo.id}`)
    expect(response.status).toBe(204)
    expect(response.text).toBe("")
    expect(await get(todo.id)).toMatchObject(failure(404, "Todo not found"))
    expect(await total()).toBe(before - 1)
  })

  it("M1 Existing todo (AC1): never reuses the id of a deleted todo", async () => {
    const first = await create()
    await app.call("DELETE", `/todos/${first.id}`)
    expect((await create()).id).not.toBe(first.id)
  })

  it.each(["999999", "abc", "0", "-1", "1.0", "01"])(
    "M1 Unknown todo (AC5): returns 404 to get, patch and delete of id %s",
    async (id) => {
      const notFound = failure(404, "Todo not found")
      expect(await get(id)).toMatchObject(notFound)
      expect(await patch(id, { title: "x" })).toMatchObject(notFound)
      expect(await app.call("DELETE", `/todos/${id}`)).toMatchObject(notFound)
    }
  )

  it.each(["{bad", "[]", "null", "", '{"title":""}', '{"status":"no"}'])(
    "M1 Unknown todo (AC5): reports 404 before the invalid body %s",
    async (body) => {
      expect(await patch("999999", body)).toMatchObject(
        failure(404, "Todo not found")
      )
    }
  )
})

describe("change", () => {
  const full = () =>
    create({
      title: "Full",
      description: "text",
      status: "TODO",
      priority: "LOW",
      dueDate: "2026-12-31",
      categoryId,
    })

  it("M1 One field sent (AC1): changes only status and updatedAt", async () => {
    const todo = await full()
    await later()
    const response = await patch(todo.id, { status: "IN_PROGRESS" })
    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual({
      ...todo,
      status: "IN_PROGRESS",
      updatedAt: expect.stringMatching(ISO),
    })
    expect(Date.parse(response.body.updatedAt)).toBeGreaterThan(
      Date.parse(todo.updatedAt)
    )
    expect((await get(todo.id)).body).toStrictEqual(response.body)
  })

  it("M1 One field sent (AC1): moves updatedAt forward on immediate changes", async () => {
    const todo = await create()
    let previous = todo.updatedAt
    for (let i = 0; i < 5; i++) {
      const { body } = await patch(todo.id, {})
      expect(Date.parse(body.updatedAt)).toBeGreaterThan(Date.parse(previous))
      previous = body.updatedAt
    }
  })

  it("M1 One field sent (AC1): changes every editable field and trims the title", async () => {
    const todo = await create()
    const sent = {
      description: "new",
      status: "DONE",
      priority: "HIGH",
      dueDate: "2027-01-05",
      categoryId,
    }
    const response = await patch(todo.id, { title: "  New  ", ...sent })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ title: "New", ...sent })
  })

  it("M1 Ignored fields (AC1): a change ignores app-set and unknown fields", async () => {
    const todo = await create()
    const response = await patch(todo.id, {
      id: "999999",
      createdAt: "2000-01-01T00:00:00.000Z",
      subtasks: [{ title: "x" }],
      colour: "red",
    })
    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual({
      ...todo,
      updatedAt: expect.any(String),
    })
  })

  it("M1 Clear optional fields (AC1): null clears the three fields", async () => {
    const todo = await full()
    const sent = { description: null, dueDate: null, categoryId: null }
    const response = await patch(todo.id, sent)
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject(sent)
    expect((await get(todo.id)).body).toMatchObject(sent)
  })

  it("M1 Empty change (AC1): only updatedAt differs", async () => {
    const todo = await full()
    await later()
    const response = await patch(todo.id, {})
    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual({
      ...todo,
      updatedAt: expect.any(String),
    })
    expect(Date.parse(response.body.updatedAt)).toBeGreaterThan(
      Date.parse(todo.updatedAt)
    )
  })

  it("M1 Rejected change (AC5): leaves the todo as it was", async () => {
    const todo = await full()
    expect(
      await patch(todo.id, { title: "Valid", status: "NOPE" })
    ).toMatchObject(
      failure(400, "Invalid status. Allowed values: TODO, IN_PROGRESS, DONE")
    )
    expect((await get(todo.id)).body).toStrictEqual(todo)
  })
})

/** Checks that a create and a change both reject the fields, changing nothing. */
async function rejects(fields: object, message: string) {
  const todo = await create()
  const before = await total()
  expect(await post({ title: "Valid", ...fields })).toMatchObject(
    failure(400, message)
  )
  expect(await patch(todo.id, fields)).toMatchObject(failure(400, message))
  expect(await total()).toBe(before)
  expect((await get(todo.id)).body).toStrictEqual(todo)
}

describe("validation", () => {
  it.each([null, 5, true, ["x"], {}, "", "   ", " \t\n "])(
    "M1 Title missing or empty (AC5): rejects title %j",
    async (title) => {
      await rejects({ title }, "Title is required")
    }
  )

  it("M1 Title length (AC5): accepts 100 characters, also with spaces around", async () => {
    const title = "a".repeat(100)
    for (const sent of [title, `  ${title}  `]) {
      const response = await post({ title: sent })
      expect(response.status).toBe(201)
      expect(response.body.title).toBe(title)
      const changed = await patch(response.body.id, { title: sent })
      expect(changed.status).toBe(200)
      expect(changed.body.title).toBe(title)
    }
  })

  it("M1 Title length (AC5): rejects 101 characters", async () => {
    await rejects(
      { title: "a".repeat(101) },
      "Title must be 100 characters or less"
    )
  })

  it.each(["todo", "done", "OPEN", "", " TODO ", null, 1, ["DONE"]])(
    "M1 Invalid status (AC5): rejects %j",
    async (status) => {
      await rejects(
        { status },
        "Invalid status. Allowed values: TODO, IN_PROGRESS, DONE"
      )
    }
  )

  it.each(["low", "high", "URGENT", "", " LOW ", null, 1, ["LOW"]])(
    "M1 Invalid priority (AC5): rejects %j",
    async (priority) => {
      await rejects(
        { priority },
        "Invalid priority. Allowed values: LOW, MEDIUM, HIGH"
      )
    }
  )

  it.each([
    "31-12-2026",
    "2026-02-30",
    "2027-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-1-5",
    "2026-12-31T00:00:00Z",
    " 2026-12-31 ",
    "2026-12-31\n",
    "",
    "   ",
    20261231,
    0,
    false,
    ["2026-12-31"],
  ])("M1 Invalid due date (AC5): rejects %j", async (dueDate) => {
    await rejects({ dueDate }, "Invalid due date. Use YYYY-MM-DD")
  })

  it.each(["999999", "abc", "", "  ", 999999, false, {}])(
    "M1 Unknown category (AC5): rejects categoryId %j",
    async (value) => {
      await rejects({ categoryId: value }, "Category does not exist")
    }
  )

  it("M1 Unknown category (AC5): rejects the id of a deleted category", async () => {
    const { id } = await app.create("/categories", { name: "Gone" })
    await app.call("DELETE", `/categories/${id}`)
    await rejects({ categoryId: id }, "Category does not exist")
  })

  it.each([5, true, ["x"], {}])(
    "M1 Invalid body (AC5): rejects description %j",
    async (description) => {
      await rejects({ description }, "Invalid request body")
    }
  )

  it.each(["{bad", "", "null", "[]", '["title"]', '"x"', "5", "true"])(
    "M1 Invalid body (AC5): rejects the body %j",
    async (body) => {
      const todo = await create()
      const invalid = failure(400, "Invalid request body")
      expect(await post(body)).toMatchObject(invalid)
      expect(await patch(todo.id, body)).toMatchObject(invalid)
      expect((await get(todo.id)).body).toStrictEqual(todo)
    }
  )
})

describe("error order", () => {
  it("M1 Several invalid fields (AC5): reports the title before the status", async () => {
    expect(await post({ title: " ", status: "no" })).toMatchObject(
      failure(400, "Title is required")
    )
  })

  // Each entry is invalid; the first one present wins.
  const invalid = [
    ["title", "", "Title is required"],
    ["description", 5, "Invalid request body"],
    ["status", "no", "Invalid status. Allowed values: TODO, IN_PROGRESS, DONE"],
    ["priority", "no", "Invalid priority. Allowed values: LOW, MEDIUM, HIGH"],
    ["dueDate", "no", "Invalid due date. Use YYYY-MM-DD"],
    ["categoryId", "no", "Category does not exist"],
  ] as const

  it.each(invalid.map(([field], index) => [field, index] as const))(
    "M1 Several invalid fields (AC5): reports %s before every later field",
    async (_, index) => {
      // Sent in reverse, so the order of the JSON keys does not decide.
      const fields = Object.fromEntries(
        invalid
          .slice(index)
          .reverse()
          .map(([name, value]) => [name, value])
      )
      await rejects(fields, invalid[index][2])
    }
  )
})
