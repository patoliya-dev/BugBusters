import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { type App, failure, startApp } from "./helpers"

let app: App

beforeAll(async () => {
  app = await startApp()
})

afterAll(async () => {
  await app?.stop()
})

type Item = { id: string; title: string; subtasks: unknown[] }

const list = (query: Record<string, string> | string = "") =>
  app.call(
    "GET",
    `/todos?${typeof query === "string" ? query : new URLSearchParams(query)}`
  )
const create = (body: object = {}): Promise<Item> =>
  app.create("/todos", { title: "Task", ...body })
/** One after another, so creation order is the order given. */
async function createAll(bodies: object[]) {
  const made: Item[] = []
  for (const body of bodies) made.push(await create(body))
  return made
}
const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
const titles = (data: Item[]) => data.map((todo) => todo.title)

/** Asserts a 200 list holding exactly these todos, in this order. */
async function expectList(
  query: Record<string, string> | string,
  expected: Item[],
  rest: { total?: number; page?: number; limit?: number } = {}
) {
  const response = await list(query)
  expect(response.status, response.text).toBe(200)
  expect(response.body).toStrictEqual({
    data: expected,
    total: expected.length,
    page: 1,
    limit: 20,
    ...rest,
  })
}

async function clear() {
  for (;;) {
    const { body } = await list({ limit: "100" })
    if (!body.total) return
    await Promise.all(
      body.data.map((todo: Item) => app.call("DELETE", `/todos/${todo.id}`))
    )
  }
}

describe("list and read", () => {
  beforeEach(clear)

  it("KAN-2 AC5: No todos - returns an empty first page", async () => {
    await expectList("", [])
  })

  it("KAN-2 AC5: Todos exist and Read one - keeps creation order after a change", async () => {
    const made = await createAll([
      { title: "one" },
      { title: "two" },
      { title: "three" },
    ])
    const changed = await app.call("PATCH", `/todos/${made[0].id}`, {
      title: "one changed",
    })
    expect(changed.status).toBe(200)
    await expectList("", [changed.body, made[1], made[2]])
    expect(await app.call("GET", `/todos/${made[1].id}`)).toMatchObject({
      status: 200,
      body: made[1],
    })
  })

  it("KAN-2 AC5: Unknown and repeated parameters - ignores them and uses the first value", async () => {
    const [todo] = await createAll([{ status: "TODO" }, { status: "DONE" }])
    await expectList("color=red&status=TODO&status=DONE", [todo])
    await expectList("status=TODO&status=OPEN", [todo])
  })
})

describe("filters", () => {
  let work: string
  let all: Item[]
  const only = (...names: string[]) =>
    names.map((name) => all.find((todo) => todo.title === name)!)

  beforeAll(async () => {
    await clear()
    work = (await app.create("/categories", { name: "Work" })).id
    const home = (await app.create("/categories", { name: "Home" })).id
    const late = { dueDate: day(-1), priority: "HIGH", categoryId: work }
    all = await createAll([
      { ...late, title: "late todo demo", status: "TODO" },
      { ...late, title: "late doing", status: "IN_PROGRESS" },
      { ...late, title: "late done demo", status: "DONE" },
      { title: "today", dueDate: day(0), priority: "LOW", categoryId: home },
      { title: "tomorrow", dueDate: day(1) },
      { title: "never" },
      // Each of these misses exactly one of the combined filters below.
      { ...late, title: "other status demo", status: "IN_PROGRESS" },
      { ...late, title: "other priority demo", priority: "LOW" },
      { ...late, title: "other category demo", categoryId: home },
      { ...late, title: "other text" },
      { ...late, title: "not overdue demo", dueDate: day(0) },
    ])
  })

  it("KAN-2 AC1: Status or priority alone - filters in any letter case", async () => {
    await expectList(
      "status=in_progress",
      only("late doing", "other status demo")
    )
    await expectList("status=Done", only("late done demo"))
    await expectList(
      "priority=High",
      all.filter(
        (t) =>
          !["today", "tomorrow", "never", "other priority demo"].includes(
            t.title
          )
      )
    )
    await expectList("priority=low", only("today", "other priority demo"))
    await expectList("priority=mEdIuM", only("tomorrow", "never"))
  })

  it("KAN-2 AC1: Category alone - returns that category's todos", async () => {
    await expectList(
      { categoryId: work },
      all.filter(
        (t) =>
          !["today", "tomorrow", "never", "other category demo"].includes(
            t.title
          )
      )
    )
  })

  it("KAN-2 AC7: Unknown category - returns an empty list", async () => {
    for (const categoryId of [
      "999999",
      "abc",
      "",
      `0${work}`,
      `${work}.0`,
      " ",
    ])
      await expectList({ categoryId }, [])
  })

  it("KAN-2 AC1: Overdue - keeps unfinished todos due before today", async () => {
    await expectList(
      "overdue=true",
      only(
        "late todo demo",
        "late doing",
        "other status demo",
        "other priority demo",
        "other category demo",
        "other text"
      )
    )
  })

  it("KAN-2 AC1: Overdue false - has no effect", async () => {
    await expectList("overdue=false", all)
    await expectList("", all)
  })

  it("KAN-2 AC1: Several filters - matches all of them and counts only those", async () => {
    const query = {
      status: "todo",
      priority: "high",
      categoryId: work,
      search: "DEMO",
      overdue: "true",
    }
    await expectList(query, only("late todo demo"))
    await expectList({ ...query, limit: "1", page: "2" }, [], {
      total: 1,
      page: 2,
      limit: 1,
    })
  })

  it("KAN-2 AC1: Filters that exclude each other - DONE and overdue match nothing", async () => {
    await expectList("status=DONE&overdue=true", [])
  })
})

describe("search", () => {
  let made: Item[]

  beforeAll(async () => {
    await clear()
    made = await createAll([
      { title: "Demo day" },
      { title: "Slides", description: "for the demo" },
      { title: "Lunch" },
      { title: "Été" },
      { title: "Plan", description: "ÜBER alles" },
      { title: "50% off" },
      { title: "50 off" },
      { title: "a_c" },
      { title: "abc" },
      { title: "x\\y" },
      { title: "xy" },
    ])
  })

  const found = (search: string, ...indexes: number[]) =>
    expectList(
      { search },
      indexes.map((i) => made[i])
    )

  it("KAN-2 AC2: Search title and description - ignores letter case", async () => {
    await found("DEMO", 0, 1)
  })

  it("KAN-2 AC2: Search title and description - removes surrounding spaces", async () => {
    await found("   demo  ", 0, 1)
  })

  it("KAN-2 AC2: Search non-English letters - ignores their case", async () => {
    await found("éTÉ", 3)
    await found("über", 4)
  })

  it("KAN-2 AC2: Search special characters - matches them literally", async () => {
    await found("50%", 5)
    await found("%", 5)
    await found("a_c", 7)
    await found("_", 7)
    await found("x\\y", 9)
    await found("\\", 9)
    await found("' OR 1=1 --")
  })

  it("KAN-2 AC2: Blank search - does not filter", async () => {
    await expectList("search=", made)
    await expectList("search=%20%20%20", made)
  })
})

describe("sort", () => {
  let made: Item[]
  const names = async (query: string) => {
    const response = await list(query)
    expect(response.status, response.text).toBe(200)
    return titles(response.body.data).join("")
  }

  beforeAll(async () => {
    await clear()
    made = await createAll([
      { title: "a", priority: "MEDIUM" },
      { title: "b", priority: "HIGH", dueDate: "2027-05-01" },
      { title: "c", priority: "LOW", dueDate: "2027-01-01" },
      { title: "d", priority: "HIGH" },
      { title: "e", priority: "LOW", dueDate: "2027-05-01" },
      { title: "f", priority: "MEDIUM", dueDate: "2027-03-01" },
    ])
  })

  it("KAN-2 AC3: Newest first - reverses creation order", async () => {
    const newest = [...made].reverse()
    await expectList("order=desc", newest)
    await expectList("sort=createdAt&order=desc", newest)
    await expectList("sort=createdAt", made)
    await expectList("sort=createdAt&order=asc", made)
  })

  it("KAN-2 AC3: Priority - sorts LOW, MEDIUM, HIGH and back", async () => {
    expect(await names("sort=priority")).toBe("ceafbd")
    expect(await names("sort=priority&order=asc")).toBe("ceafbd")
    expect(await names("sort=priority&order=desc")).toBe("bdafce")
  })

  it("KAN-2 AC4: Due date - sorts by date with missing dates last", async () => {
    expect(await names("sort=dueDate")).toBe("cfbead")
    expect(await names("sort=dueDate&order=asc")).toBe("cfbead")
    expect(await names("sort=dueDate&order=desc")).toBe("befcad")
  })

  it("KAN-2 AC4: Ties - stay in creation order across pages in both orders", async () => {
    for (const [query, expected] of [
      ["sort=priority&order=desc", "bdafce"],
      ["sort=dueDate&order=desc", "befcad"],
    ]) {
      let seen = ""
      for (const page of [1, 2, 3, 4, 5, 6])
        seen += await names(`${query}&limit=1&page=${page}`)
      expect(seen).toBe(expected)
    }
  })
})

describe("pages", () => {
  beforeEach(clear)

  it("KAN-2 AC5: Example from KAN-2 - returns the 10 of 12 due first", async () => {
    const match = { status: "TODO", priority: "HIGH" }
    // Created latest due first, so creation order is not the answer.
    const made = await createAll(
      Array.from({ length: 12 }, (_, i) => ({
        ...match,
        dueDate: `2027-01-${String(12 - i).padStart(2, "0")}`,
      }))
    )
    await Promise.all(
      [{ priority: "LOW" }, { status: "DONE", priority: "HIGH" }].map((body) =>
        create({ ...body, dueDate: "2026-01-01" })
      )
    )
    await expectList(
      "status=TODO&priority=HIGH&sort=dueDate&page=1&limit=10",
      made.reverse().slice(0, 10),
      { total: 12, limit: 10 }
    )
  })

  it("KAN-2 AC5: Default limit - returns 20 of 21, then the last one with its subtasks", async () => {
    const made = await createAll(
      Array.from({ length: 21 }, (_, i) => ({ title: `t${i}` }))
    )
    for (const title of ["first", "second"])
      expect(
        (await app.call("POST", `/todos/${made[20].id}/subtasks`, { title }))
          .status
      ).toBe(201)
    const last = (await app.call("GET", `/todos/${made[20].id}`)).body
    expect(last.subtasks).toMatchObject([
      { title: "first" },
      { title: "second" },
    ])
    await expectList("", made.slice(0, 20), { total: 21 })
    await expectList("page=2", [last], { total: 21, page: 2 })
  })

  it("KAN-2 AC5: All pages - holds each todo once in list order", async () => {
    const made = await createAll(
      Array.from({ length: 5 }, (_, i) => ({ title: `t${i}` }))
    )
    for (const page of [1, 2, 3])
      await expectList(
        `limit=2&page=${page}`,
        made.slice((page - 1) * 2, page * 2),
        { total: 5, page, limit: 2 }
      )
  })

  it("KAN-2 AC5: Past the end - returns no data but the matching total", async () => {
    await createAll([{}, {}, { status: "DONE" }])
    await expectList("page=2", [], { total: 3, page: 2 })
    await expectList("status=TODO&page=3&limit=1", [], {
      total: 2,
      page: 3,
      limit: 1,
    })
    await expectList("page=9007199254740991&limit=100", [], {
      total: 3,
      page: 9007199254740991,
      limit: 100,
    })
  })

  it("KAN-2 AC5: Limit boundaries - returns at most 1 and at most 100", async () => {
    await Promise.all(Array.from({ length: 101 }, () => create()))
    for (const limit of [1, 100]) {
      const response = await list(`limit=${limit}`)
      expect(response.status).toBe(200)
      expect(response.body).toMatchObject({ total: 101, page: 1, limit })
      expect(response.body.data).toHaveLength(limit)
    }
  }, 30_000)
})

describe("invalid parameters", () => {
  const messages = {
    status: "Invalid status. Allowed values: TODO, IN_PROGRESS, DONE",
    priority: "Invalid priority. Allowed values: LOW, MEDIUM, HIGH",
    overdue: "Invalid overdue. Allowed values: true, false",
    sort: "Invalid sort. Allowed values: createdAt, dueDate, priority",
    order: "Invalid order. Allowed values: asc, desc",
    page: "Invalid page. Use a number from 1",
    limit: "Invalid limit. Use a number from 1 to 100",
  }
  const invalid: Record<keyof typeof messages, string[]> = {
    status: ["OPEN", "", "   ", " TODO", "null"],
    priority: ["URGENT", "", "   ", "null"],
    overdue: ["yes", "1", "TRUE", "False", "", " true"],
    sort: ["title", "duedate", "CREATEDAT", "", "constructor"],
    order: ["up", "DESC", "", "   "],
    page: ["0", "-1", "1.5", "1e1", "abc", "9007199254740992", "", " 1", "0x1"],
    limit: ["0", "101", "-1", "1.5", "abc", "", "   ", "1e1"],
  }

  it.each(Object.keys(messages) as (keyof typeof messages)[])(
    "KAN-2 AC6: Invalid %s - returns 400 with its message",
    async (name) => {
      for (const value of invalid[name])
        expect(
          await list({ [name]: value }),
          `${name}=${JSON.stringify(value)}`
        ).toMatchObject(failure(400, messages[name]))
    }
  )

  it("KAN-2 AC6: Several invalid values - reports the first in the fixed order", async () => {
    expect(await list("limit=0&sort=title&status=OPEN")).toMatchObject(
      failure(400, messages.status)
    )
    const names = Object.keys(messages) as (keyof typeof messages)[]
    for (const [i, name] of names.entries()) {
      // This one and every later one are invalid, sent in reverse order.
      const query = names
        .slice(i)
        .reverse()
        .map((other) => `${other}=bad`)
        .join("&")
      expect(await list(query), query).toMatchObject(
        failure(400, messages[name])
      )
    }
  })
})
