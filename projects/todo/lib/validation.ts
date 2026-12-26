import { ApiError } from "@/lib/errors"

const STATUSES = ["TODO", "IN_PROGRESS", "DONE"] as const
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const
const SORTS = ["createdAt", "dueDate", "priority"] as const
const ORDERS = ["asc", "desc"] as const

export interface TodoFields {
  title?: string
  description?: string | null
  status?: (typeof STATUSES)[number]
  priority?: (typeof PRIORITIES)[number]
  dueDate?: string | null
  categoryId?: string | null
}

function invalid(message: string): never {
  throw new ApiError(400, message)
}

export function validateCategoryName(value: unknown) {
  const name = typeof value === "string" ? value.trim() : ""
  if (!name) invalid("Category name is required")
  return name
}

function validateTitle(value: unknown) {
  const title = typeof value === "string" ? value.trim() : ""
  if (!title) invalid("Title is required")
  // Spread counts characters, so an emoji is not counted twice.
  if ([...title].length > 100) invalid("Title must be 100 characters or less")
  return title
}

function validateChoice<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string
) {
  if (!allowed.includes(value as T))
    invalid(`Invalid ${field}. Allowed values: ${allowed.join(", ")}`)
  return value as T
}

function validateDueDate(value: unknown) {
  if (value === null) return null
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00Z`)
    // A date such as 30 February rolls over, so it does not round trip.
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value))
      return value
  }
  invalid("Invalid due date. Use YYYY-MM-DD")
}

/**
 * Checks the fields that were sent, in the order errors are reported. Whether
 * the category exists is checked by the caller.
 */
export function validateTodoFields(body: Record<string, unknown>) {
  const { title, description, status, priority, dueDate, categoryId } = body
  const fields: TodoFields = {}
  if (title !== undefined) fields.title = validateTitle(title)
  if (description !== undefined) {
    if (description !== null && typeof description !== "string")
      invalid("Invalid request body")
    fields.description = description
  }
  if (status !== undefined)
    fields.status = validateChoice(status, STATUSES, "status")
  if (priority !== undefined)
    fields.priority = validateChoice(priority, PRIORITIES, "priority")
  if (dueDate !== undefined) fields.dueDate = validateDueDate(dueDate)
  if (categoryId !== undefined) {
    if (categoryId !== null && typeof categoryId !== "string")
      invalid("Category does not exist")
    fields.categoryId = categoryId
  }
  return fields
}

export function validateNewTodo(body: Record<string, unknown>) {
  // A missing title is checked like an empty one, ahead of the other fields.
  const fields = validateTodoFields({ ...body, title: body.title ?? null })
  return { ...fields, title: fields.title! }
}

export function validateNewSubtask(body: Record<string, unknown>) {
  return { title: validateTitle(body.title) }
}

/** Checks the fields that were sent, title before done. */
export function validateSubtaskFields(body: Record<string, unknown>) {
  const { title, done } = body
  const fields: { title?: string; done?: boolean } = {}
  if (title !== undefined) fields.title = validateTitle(title)
  if (done !== undefined) {
    if (typeof done !== "boolean") invalid("Invalid request body")
    fields.done = done
  }
  return fields
}

function validateNumber(value: string, max: number, message: string) {
  const number = Number(value)
  if (!/^\d+$/.test(value) || number < 1 || number > max) invalid(message)
  return number
}

/** Checks the list parameters, in the order errors are reported. */
export function validateListQuery(params: URLSearchParams) {
  const status = params.get("status")
  const priority = params.get("priority")
  return {
    status:
      status === null
        ? null
        : validateChoice(status.toUpperCase(), STATUSES, "status"),
    priority:
      priority === null
        ? null
        : validateChoice(priority.toUpperCase(), PRIORITIES, "priority"),
    overdue:
      validateChoice(
        params.get("overdue") ?? "false",
        ["true", "false"],
        "overdue"
      ) === "true",
    sort: validateChoice(params.get("sort") ?? "createdAt", SORTS, "sort"),
    order: validateChoice(params.get("order") ?? "asc", ORDERS, "order"),
    page: validateNumber(
      params.get("page") ?? "1",
      Number.MAX_SAFE_INTEGER,
      "Invalid page. Use a number from 1"
    ),
    limit: validateNumber(
      params.get("limit") ?? "20",
      100,
      "Invalid limit. Use a number from 1 to 100"
    ),
    categoryId: params.get("categoryId"),
    search: params.get("search")?.trim() || null,
  }
}

export type ListQuery = ReturnType<typeof validateListQuery>
