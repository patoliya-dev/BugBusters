import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { type App, failure, startApp } from "./helpers"

let app: App

beforeAll(async () => {
  app = await startApp()
})

afterAll(async () => {
  await app?.stop()
})

const post = (body?: unknown) => app.call("POST", "/categories", body)
const list = async () => (await app.call("GET", "/categories")).body.data
const remove = (id: string) => app.call("DELETE", `/categories/${id}`)

// Runs first, while the database is still empty.
it("M1 No categories (AC1): lists an empty array", async () => {
  expect(await app.call("GET", "/categories")).toMatchObject({
    status: 200,
    body: { data: [] },
  })
})

describe("create", () => {
  it("M1 Valid name (AC1): returns 201 with a text id and the name", async () => {
    const response = await post({ name: "Work" })
    expect(response.status).toBe(201)
    expect(response.body).toStrictEqual({
      id: expect.any(String),
      name: "Work",
    })
  })

  it("M1 Valid name (AC1): removes surrounding spaces and ignores a sent id", async () => {
    const response = await post({ name: "  Home  ", id: "999", extra: 1 })
    expect(response.status).toBe(201)
    expect(response.body).toStrictEqual({
      id: expect.any(String),
      name: "Home",
    })
    expect(response.body.id).not.toBe("999")
  })

  it("M1 Categories exist (AC1): lists them in the order they were created", async () => {
    const response = await app.call("GET", "/categories")
    expect(response.status).toBe(200)
    expect(Object.keys(response.body)).toEqual(["data"])
    expect(response.body.data.map((c: { name: string }) => c.name)).toEqual([
      "Work",
      "Home",
    ])
  })

  it.each([
    ["no name", {}],
    ["null", { name: null }],
    ["a number", { name: 5 }],
    ["a boolean", { name: true }],
    ["an array", { name: ["x"] }],
    ["an object", { name: {} }],
    ["empty", { name: "" }],
    ["only spaces", { name: "   " }],
  ])(
    "M1 Missing, null, non-text or blank name (AC5): rejects %s",
    async (_, body) => {
      expect(await post(body)).toMatchObject(
        failure(400, "Category name is required")
      )
    }
  )

  it("M1 Name already used (AC5): ignores case and surrounding spaces", async () => {
    expect(await post({ name: " wORK " })).toMatchObject(
      failure(409, "Category already exists")
    )
    expect(await list()).toHaveLength(2)
  })

  it("M1 Name already used (AC5): ignores case for non-ASCII letters", async () => {
    await app.create("/categories", { name: "Été" })
    expect(await post({ name: "ÉTÉ" })).toMatchObject(
      failure(409, "Category already exists")
    )
  })

  it.each([
    ["not JSON", "{name:"],
    ["empty", ""],
    ["null", "null"],
    ["an array", '[{"name":"x"}]'],
    ["a string", '"x"'],
    ["a number", "5"],
    ["a boolean", "true"],
  ])("M1 Invalid body (AC5): rejects a body that is %s", async (_, body) => {
    expect(await post(body)).toMatchObject(failure(400, "Invalid request body"))
  })
})

describe("delete", () => {
  it("M1 Unused category (AC1): returns 204 with no body and drops it", async () => {
    const { id } = await app.create("/categories", { name: "Unused" })
    const response = await remove(id)
    expect(response.status).toBe(204)
    expect(response.text).toBe("")
    expect(await list()).not.toContainEqual({ id, name: "Unused" })
  })

  it("M1 Valid name (AC1): never reuses the id of a deleted category", async () => {
    const first = await app.create("/categories", { name: "Reuse" })
    expect((await remove(first.id)).status).toBe(204)
    const second = await app.create("/categories", { name: "Reuse" })
    expect(second.id).not.toBe(first.id)
  })

  it("M1 Category in use (AC4): returns 409 and keeps the category", async () => {
    const category = await app.create("/categories", { name: "Busy" })
    await app.create("/todos", { title: "a", categoryId: category.id })
    expect(await remove(category.id)).toMatchObject(
      failure(409, "Category is in use")
    )
    expect(await list()).toContainEqual(category)
  })

  it("M1 Category no longer used (AC4): returns 204 after its todo is deleted", async () => {
    const category = await app.create("/categories", { name: "Freed1" })
    const todo = await app.create("/todos", {
      title: "a",
      categoryId: category.id,
    })
    expect((await app.call("DELETE", `/todos/${todo.id}`)).status).toBe(204)
    expect((await remove(category.id)).status).toBe(204)
  })

  it("M1 Category no longer used (AC4): returns 204 after categoryId is cleared", async () => {
    const category = await app.create("/categories", { name: "Freed2" })
    const todo = await app.create("/todos", {
      title: "a",
      categoryId: category.id,
    })
    const patched = await app.call("PATCH", `/todos/${todo.id}`, {
      categoryId: null,
    })
    expect(patched.status).toBe(200)
    expect((await remove(category.id)).status).toBe(204)
  })

  it.each(["999999", "abc", "0", "-1", "1.0", "01"])(
    "M1 Unknown category (AC5): returns 404 for id %s",
    async (id) => {
      expect(await remove(id)).toMatchObject(failure(404, "Category not found"))
    }
  )

  it("M1 Unknown category (AC5): returns 404 when deleted twice", async () => {
    const { id } = await app.create("/categories", { name: "Twice" })
    expect((await remove(id)).status).toBe(204)
    expect(await remove(id)).toMatchObject(failure(404, "Category not found"))
  })
})
