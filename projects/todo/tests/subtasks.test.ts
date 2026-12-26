import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { type App, failure, startApp } from "./helpers"

let app: App

beforeAll(async () => {
  app = await startApp()
})

afterAll(async () => {
  await app?.stop()
})

type Subtask = { id: string; title: string; done: boolean }

const get = async (id: string) => (await app.call("GET", `/todos/${id}`)).body
const add = (id: string, body?: unknown) =>
  app.call("POST", `/todos/${id}/subtasks`, body)
const change = (id: string, subtaskId: string, body?: unknown) =>
  app.call("PATCH", `/todos/${id}/subtasks/${subtaskId}`, body)
const remove = (id: string, subtaskId: string) =>
  app.call("DELETE", `/todos/${id}/subtasks/${subtaskId}`)
const setStatus = (id: string, status: string) =>
  app.call("PATCH", `/todos/${id}`, { status })
const later = () => new Promise((resolve) => setTimeout(resolve, 10))

/** A todo with one subtask per title, and the ids of those subtasks. */
async function withSubtasks(...titles: string[]) {
  let todo = await app.create("/todos", { title: "Task" })
  for (const title of titles) {
    const response = await add(todo.id, { title })
    expect(response.status, response.text).toBe(201)
    todo = response.body
  }
  const ids: string[] = todo.subtasks.map((s: Subtask) => s.id)
  return { todo, id: todo.id as string, ids }
}

/** A DONE todo whose subtasks are all done. */
async function doneTodo(...titles: string[]) {
  const { id, ids } = await withSubtasks(...titles)
  for (const subtaskId of ids)
    expect((await change(id, subtaskId, { done: true })).status).toBe(200)
  const response = await setStatus(id, "DONE")
  expect(response.status, response.text).toBe(200)
  return { todo: response.body, id, ids }
}

const NOT_JSON_OBJECTS = [
  "{bad",
  "",
  "null",
  "[]",
  '["title"]',
  '"x"',
  "5",
  "true",
]
const BAD_TITLES = [null, 5, true, ["x"], {}, "", "   ", " \t\n "]
const BAD_IDS = ["999999", "abc", "0", "-1", "1.0", "01"]

describe("add", () => {
  it("M2 Valid title (AC1): returns 201 and the todo ending with the subtask", async () => {
    const { todo, id } = await withSubtasks("first")
    const response = await add(id, { title: "Draft slides" })
    expect(response.status).toBe(201)
    expect(response.body).toStrictEqual({
      ...todo,
      updatedAt: expect.any(String),
      subtasks: [
        todo.subtasks[0],
        { id: expect.any(String), title: "Draft slides", done: false },
      ],
    })
    expect(await get(id)).toStrictEqual(response.body)
  })

  it("M2 Several subtasks (AC1): each todo keeps its own, in creation order", async () => {
    const a = await withSubtasks("z first", "a second")
    const b = await withSubtasks("other")
    await change(a.id, a.ids[0], { title: "zz changed", done: true })
    const expected = [
      { id: a.ids[0], title: "zz changed", done: true },
      { id: a.ids[1], title: "a second", done: false },
    ]
    expect((await get(a.id)).subtasks).toStrictEqual(expected)
    const { data } = (await app.call("GET", "/todos")).body
    const listed = (id: string) => data.find((t: { id: string }) => t.id === id)
    expect(listed(a.id).subtasks).toStrictEqual(expected)
    expect(listed(b.id).subtasks).toStrictEqual(b.todo.subtasks)
  })

  it("M2 Ignored fields (AC1): ignores done, id and unknown fields", async () => {
    const { id } = await withSubtasks()
    const response = await add(id, {
      title: "Valid",
      done: true,
      id: "999999",
      colour: "red",
    })
    expect(response.status).toBe(201)
    expect(response.body.subtasks).toStrictEqual([
      { id: expect.any(String), title: "Valid", done: false },
    ])
    expect(response.body.subtasks[0].id).not.toBe("999999")
  })

  it("M2 Ignored fields (AC1): ignores a done that is not true or false", async () => {
    const { id } = await withSubtasks()
    const response = await add(id, { title: "Valid", done: "yes" })
    expect(response.status).toBe(201)
    expect(response.body.subtasks[0].done).toBe(false)
  })

  it("M2 Ids (AC1): never reuses the id of a deleted subtask", async () => {
    const { id, ids } = await withSubtasks("one")
    await remove(id, ids[0])
    const response = await add(id, { title: "two" })
    expect(response.status).toBe(201)
    expect(typeof response.body.subtasks[0].id).toBe("string")
    expect(response.body.subtasks[0].id).not.toBe(ids[0])
  })
})

describe("change and delete", () => {
  it.each([
    ["done", { done: true }],
    ["title", { title: "Draft the slides" }],
    ["title and done", { title: "Both", done: true }],
  ])(
    "M2 Change %s (AC1): only that and the todo's updatedAt differ",
    async (_, sent) => {
      const { todo, id, ids } = await withSubtasks("one", "two")
      await later()
      const response = await change(id, ids[1], {
        ...sent,
        id: "999999",
        colour: "red",
      })
      expect(response.status).toBe(200)
      expect(response.body).toStrictEqual({
        ...todo,
        updatedAt: expect.any(String),
        subtasks: [todo.subtasks[0], { ...todo.subtasks[1], ...sent }],
      })
      expect(await get(id)).toStrictEqual(response.body)
    }
  )

  it("M2 Change done (AC1): a done subtask of an open todo can be reopened", async () => {
    const { id, ids } = await withSubtasks("one")
    await change(id, ids[0], { done: true })
    const response = await change(id, ids[0], { done: false })
    expect(response.status).toBe(200)
    expect(response.body.subtasks[0].done).toBe(false)
  })

  it("M2 Change title (AC1): trims the title on add and change", async () => {
    const { todo, id, ids } = await withSubtasks("  padded  ")
    expect(todo.subtasks[0].title).toBe("padded")
    const response = await change(id, ids[0], { title: "  New  " })
    expect(response.body.subtasks[0].title).toBe("New")
  })

  it("M2 Rejected change (AC5): a valid title with a non-boolean done changes nothing", async () => {
    const { todo, id, ids } = await withSubtasks("one")
    expect(
      await change(id, ids[0], { title: "Valid", done: "true" })
    ).toMatchObject(failure(400, "Invalid request body"))
    expect(await get(id)).toStrictEqual(todo)
  })

  it("M2 Existing subtask (AC1): deletes with 204 and keeps the other", async () => {
    const { todo, id, ids } = await withSubtasks("one", "two")
    const response = await remove(id, ids[0])
    expect(response.status).toBe(204)
    expect(response.text).toBe("")
    expect((await get(id)).subtasks).toStrictEqual([todo.subtasks[1]])
    expect(await remove(id, ids[0])).toMatchObject(
      failure(404, "Subtask not found")
    )
  })

  it("M2 Each kind of change (AC1): updatedAt moves forward and createdAt stays", async () => {
    const { todo, id } = await withSubtasks()
    let previous = todo
    const moved = async () => {
      const current = await get(id)
      expect(Date.parse(current.updatedAt)).toBeGreaterThan(
        Date.parse(previous.updatedAt)
      )
      expect(current.createdAt).toBe(todo.createdAt)
      previous = current
      return current
    }
    // No waits: changes right after each other must still move it forward.
    await add(id, { title: "one" })
    const subtaskId = (await moved()).subtasks[0].id
    await change(id, subtaskId, { done: true })
    await moved()
    await change(id, subtaskId, { title: "new" })
    await moved()
    await change(id, subtaskId, {})
    await moved()
    await change(id, subtaskId, { title: "new" })
    await moved()
    await remove(id, subtaskId)
    await moved()
  })

  it("M2 Each kind of change (AC1): an empty change differs only in updatedAt", async () => {
    const { todo, id, ids } = await withSubtasks("one")
    const response = await change(id, ids[0], {})
    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual({
      ...todo,
      updatedAt: expect.any(String),
    })
  })
})

describe("validation", () => {
  it("M2 Title missing or empty (AC5): rejects an add with no title", async () => {
    const { todo, id } = await withSubtasks()
    for (const body of [{}, { done: true }])
      expect(await add(id, body)).toMatchObject(
        failure(400, "Title is required")
      )
    expect(await get(id)).toStrictEqual(todo)
  })

  it.each(BAD_TITLES)(
    "M2 Title missing or empty (AC5): rejects title %j on add and change",
    async (title) => {
      const { todo, id, ids } = await withSubtasks("one")
      const required = failure(400, "Title is required")
      expect(await add(id, { title })).toMatchObject(required)
      expect(await change(id, ids[0], { title })).toMatchObject(required)
      expect(await get(id)).toStrictEqual(todo)
    }
  )

  it("M2 Title length (AC5): accepts 100 characters, also with spaces around", async () => {
    const title = "a".repeat(100)
    const { id, ids } = await withSubtasks("one")
    for (const sent of [title, `  ${title}  `]) {
      const added = await add(id, { title: sent })
      expect(added.status).toBe(201)
      expect(added.body.subtasks.at(-1).title).toBe(title)
      const changed = await change(id, ids[0], { title: sent })
      expect(changed.status).toBe(200)
      expect(changed.body.subtasks[0].title).toBe(title)
    }
  })

  it("M2 Title length (AC5): rejects 101 characters on add and change", async () => {
    const { todo, id, ids } = await withSubtasks("one")
    const sent = { title: "a".repeat(101) }
    const tooLong = failure(400, "Title must be 100 characters or less")
    expect(await add(id, sent)).toMatchObject(tooLong)
    expect(await change(id, ids[0], sent)).toMatchObject(tooLong)
    expect(await get(id)).toStrictEqual(todo)
  })

  it.each(NOT_JSON_OBJECTS)(
    "M2 Invalid body (AC5): rejects the body %j on add and change",
    async (body) => {
      const { todo, id, ids } = await withSubtasks("one")
      const invalid = failure(400, "Invalid request body")
      expect(await add(id, body)).toMatchObject(invalid)
      expect(await change(id, ids[0], body)).toMatchObject(invalid)
      expect(await get(id)).toStrictEqual(todo)
    }
  )

  it.each([null, "true", "false", "", 0, 1, [], {}])(
    "M2 Invalid body (AC5): rejects a change with done %j",
    async (done) => {
      const { todo, id, ids } = await withSubtasks("one")
      expect(await change(id, ids[0], { done })).toMatchObject(
        failure(400, "Invalid request body")
      )
      expect(await get(id)).toStrictEqual(todo)
    }
  )
})

describe("done todo", () => {
  const closed = failure(409, "Todo is already done")

  it("M2 Add to a done todo (AC4): returns 409 and adds nothing", async () => {
    const { todo, id } = await doneTodo("one")
    expect(await add(id, { title: "Valid" })).toMatchObject(closed)
    expect(await get(id)).toStrictEqual(todo)
  })

  it("M2 Add to a done todo (AC4): also when created as DONE with no subtasks", async () => {
    const todo = await app.create("/todos", { title: "Done", status: "DONE" })
    expect(await add(todo.id, { title: "Valid" })).toMatchObject(closed)
    expect(await get(todo.id)).toStrictEqual(todo)
  })

  it("M2 Reopen on a done todo (AC4): returns 409 and changes nothing", async () => {
    const { todo, id, ids } = await doneTodo("one")
    expect(await change(id, ids[0], { done: false })).toMatchObject(closed)
    expect(
      await change(id, ids[0], { title: "Renamed", done: false })
    ).toMatchObject(closed)
    expect(await get(id)).toStrictEqual(todo)
  })

  it.each(["IN_PROGRESS", "TODO"])(
    "M2 Moved out of done first (AC4): add and reopen succeed once %s",
    async (status) => {
      const { id, ids } = await doneTodo("one")
      expect((await setStatus(id, status)).status).toBe(200)
      expect((await add(id, { title: "two" })).status).toBe(201)
      const response = await change(id, ids[0], { done: false })
      expect(response.status).toBe(200)
      expect(response.body.subtasks.map((s: Subtask) => s.done)).toEqual([
        false,
        false,
      ])
    }
  )

  it("M2 Rename and delete on a done todo (AC4): each succeeds and stays DONE", async () => {
    const { id, ids } = await doneTodo("one", "two")
    for (const sent of [{ title: "New" }, { done: true }, {}]) {
      const response = await change(id, ids[0], sent)
      expect(response.status).toBe(200)
      expect(response.body.status).toBe("DONE")
    }
    expect((await remove(id, ids[1])).status).toBe(204)
    expect(await get(id)).toMatchObject({
      status: "DONE",
      subtasks: [{ id: ids[0], title: "New", done: true }],
    })
  })
})

describe("error order", () => {
  it.each(BAD_IDS)(
    "M2 Unknown todo (AC5): returns 404 to add, change and delete under id %s",
    async (id) => {
      const { ids } = await withSubtasks("one")
      const notFound = failure(404, "Todo not found")
      for (const body of [{ title: "x" }, { title: "", done: "x" }, "{bad"]) {
        expect(await add(id, body)).toMatchObject(notFound)
        expect(await change(id, ids[0], body)).toMatchObject(notFound)
        expect(await change(id, "999999", body)).toMatchObject(notFound)
      }
      expect(await remove(id, ids[0])).toMatchObject(notFound)
    }
  )

  it.each(BAD_IDS)(
    "M2 Unknown subtask (AC5): returns 404 to change and delete of id %s",
    async (subtaskId) => {
      const { todo, id } = await withSubtasks("one")
      const notFound = failure(404, "Subtask not found")
      for (const body of [{ done: true }, { title: "" }, "{bad", "[]", ""])
        expect(await change(id, subtaskId, body)).toMatchObject(notFound)
      expect(await remove(id, subtaskId)).toMatchObject(notFound)
      expect(await get(id)).toStrictEqual(todo)
    }
  )

  it("M2 Unknown subtask (AC5): another todo's subtask is not found", async () => {
    const mine = await withSubtasks("mine")
    const theirs = await withSubtasks("theirs")
    const notFound = failure(404, "Subtask not found")
    for (const body of [{ title: "x", done: true }, "{bad"])
      expect(await change(mine.id, theirs.ids[0], body)).toMatchObject(notFound)
    expect(await remove(mine.id, theirs.ids[0])).toMatchObject(notFound)
    expect(await get(theirs.id)).toStrictEqual(theirs.todo)
    expect(await get(mine.id)).toStrictEqual(mine.todo)
  })

  it("M2 Several errors (AC5): reports the title before done", async () => {
    const { id, ids } = await withSubtasks("one")
    expect(await change(id, ids[0], { done: "x", title: " " })).toMatchObject(
      failure(400, "Title is required")
    )
  })

  it("M2 Invalid title on a done todo (AC5): reports 400 before the 409", async () => {
    const { todo, id, ids } = await doneTodo("one")
    const required = failure(400, "Title is required")
    const invalid = failure(400, "Invalid request body")
    expect(await add(id, { title: "  " })).toMatchObject(required)
    expect(await add(id, {})).toMatchObject(required)
    expect(await add(id, "{bad")).toMatchObject(invalid)
    expect(await add(id, { title: "a".repeat(101) })).toMatchObject(
      failure(400, "Title must be 100 characters or less")
    )
    expect(await change(id, ids[0], { title: "", done: false })).toMatchObject(
      required
    )
    expect(await change(id, ids[0], { done: "false" })).toMatchObject(invalid)
    expect(await get(id)).toStrictEqual(todo)
  })
})

describe("two clients at once", () => {
  const closed = failure(409, "Todo is already done")
  const open = failure(409, "Complete all subtasks first")

  // The held request has passed its first checks; the rules must be checked
  // again when it writes.
  it("M2 Two clients (AC4): an add finishing after DONE is refused", async () => {
    const { id } = await withSubtasks()
    const send = await app.hold("POST", `/todos/${id}/subtasks`, {
      title: "late",
    })
    expect((await setStatus(id, "DONE")).status).toBe(200)
    expect(await send()).toMatchObject(closed)
    expect(await get(id)).toMatchObject({ status: "DONE", subtasks: [] })
  })

  it("M2 Two clients (AC4): a reopen finishing after DONE is refused", async () => {
    const { id, ids } = await withSubtasks("one")
    await change(id, ids[0], { done: true })
    const send = await app.hold("PATCH", `/todos/${id}/subtasks/${ids[0]}`, {
      done: false,
    })
    expect((await setStatus(id, "DONE")).status).toBe(200)
    expect(await send()).toMatchObject(closed)
    expect((await get(id)).subtasks[0].done).toBe(true)
  })

  it("M2 Two clients (AC4): DONE finishing after an add is refused", async () => {
    const { id } = await withSubtasks()
    const send = await app.hold("PATCH", `/todos/${id}`, { status: "DONE" })
    expect((await add(id, { title: "first" })).status).toBe(201)
    expect(await send()).toMatchObject(open)
    expect((await get(id)).status).toBe("TODO")
  })

  it("M2 Two clients (AC5): a change finishing after its todo or subtask is deleted gives 404", async () => {
    const { id, ids } = await withSubtasks("one", "two")
    const first = await app.hold("PATCH", `/todos/${id}/subtasks/${ids[0]}`, {
      done: true,
    })
    await remove(id, ids[0])
    expect(await first()).toMatchObject(failure(404, "Subtask not found"))

    const second = await app.hold("PATCH", `/todos/${id}/subtasks/${ids[1]}`, {
      done: true,
    })
    const third = await app.hold("POST", `/todos/${id}/subtasks`, {
      title: "late",
    })
    await app.call("DELETE", `/todos/${id}`)
    expect(await second()).toMatchObject(failure(404, "Todo not found"))
    expect(await third()).toMatchObject(failure(404, "Todo not found"))
  })

  it.each(["add", "reopen"])(
    "M2 Two clients (AC4): DONE and %s sent together never leave a DONE todo with an open subtask",
    async (kind) => {
      for (let i = 0; i < 40; i++) {
        const { id, ids } = await withSubtasks("one")
        await change(id, ids[0], { done: true })
        const other = () =>
          kind === "add"
            ? add(id, { title: "two" })
            : change(id, ids[0], { done: false })
        const finish = () => setStatus(id, "DONE")
        let done, opened
        if (i % 2) [done, opened] = await Promise.all([finish(), other()])
        else [opened, done] = await Promise.all([other(), finish()])
        const todo = await get(id)
        const hasOpen = todo.subtasks.some((s: Subtask) => !s.done)
        if (done.status === 200) {
          expect(opened).toMatchObject(closed)
          expect([todo.status, hasOpen]).toEqual(["DONE", false])
        } else {
          expect(done).toMatchObject(open)
          expect(opened.status).toBe(kind === "add" ? 201 : 200)
          expect([todo.status, hasOpen]).toEqual(["TODO", true])
        }
      }
    },
    30_000
  )

  it("M2 Two clients (AC1): subtasks added together are all kept", async () => {
    const { id } = await withSubtasks()
    const responses = await Promise.all(
      Array.from({ length: 20 }, (_, i) => add(id, { title: `s${i}` }))
    )
    expect(responses.map((r) => r.status)).toEqual(Array(20).fill(201))
    const { subtasks } = await get(id)
    expect(subtasks).toHaveLength(20)
    expect(new Set(subtasks.map((s: Subtask) => s.id)).size).toBe(20)
  })

  it("M2 Two clients (AC5): deleting one subtask twice gives 204 and 404", async () => {
    const { id, ids } = await withSubtasks("one")
    const responses = await Promise.all([
      remove(id, ids[0]),
      remove(id, ids[0]),
    ])
    expect(responses.map((r) => r.status).sort()).toEqual([204, 404])
  })
})
