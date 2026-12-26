import type { Category } from "@/lib/categories"
import type { Subtask, Todo } from "@/lib/todos"
import type { TodoFields } from "@/lib/validation"

export const UNREACHABLE =
  "Couldn't reach the app. Check that it is running, then try again."

export interface TodoQuery {
  search: string
  status: string
  priority: string
  categoryId: string
  overdue: boolean
  sort: string
  order: string
  page: number
}

export interface TodoPage {
  data: Todo[]
  total: number
  page: number
  limit: number
}

/** Throws an error whose message can be shown to the user as it is. */
async function request<T>(
  path: string,
  {
    method,
    body,
    signal,
  }: { method?: string; body?: object; signal?: AbortSignal } = {}
): Promise<T> {
  let status: number
  let text: string
  try {
    const response = await fetch(path, {
      method,
      signal,
      cache: "no-store",
      headers: body && { "content-type": "application/json" },
      body: body && JSON.stringify(body),
    })
    status = response.status
    text = await response.text()
  } catch {
    throw new Error(UNREACHABLE)
  }
  if (status === 204) return undefined as T
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error(UNREACHABLE)
  }
  if (status >= 400)
    throw new Error((json as { error?: string }).error ?? UNREACHABLE)
  return json as T
}

export function listTodos(query: TodoQuery, signal: AbortSignal) {
  const { search, status, priority, categoryId, overdue, sort, order } = query
  const params = new URLSearchParams({ sort, order, page: String(query.page) })
  if (search) params.set("search", search)
  if (status) params.set("status", status)
  if (priority) params.set("priority", priority)
  if (categoryId) params.set("categoryId", categoryId)
  if (overdue) params.set("overdue", "true")
  return request<TodoPage>(`/todos?${params}`, { signal })
}

export const getTodo = (id: string) => request<Todo>(`/todos/${id}`)

export const createTodo = (title: string) =>
  request<Todo>("/todos", { method: "POST", body: { title } })

export const updateTodo = (id: string, body: TodoFields) =>
  request<Todo>(`/todos/${id}`, { method: "PATCH", body })

export const deleteTodo = (id: string) =>
  request<void>(`/todos/${id}`, { method: "DELETE" })

export const createSubtask = (todoId: string, title: string) =>
  request<Todo>(`/todos/${todoId}/subtasks`, {
    method: "POST",
    body: { title },
  })

export const updateSubtask = (
  todoId: string,
  id: string,
  body: Partial<Omit<Subtask, "id">>
) => request<Todo>(`/todos/${todoId}/subtasks/${id}`, { method: "PATCH", body })

export const deleteSubtask = (todoId: string, id: string) =>
  request<void>(`/todos/${todoId}/subtasks/${id}`, { method: "DELETE" })

export const listCategories = () =>
  request<{ data: Category[] }>("/categories").then(({ data }) => data)

export const createCategory = (name: string) =>
  request<Category>("/categories", { method: "POST", body: { name } })

export const deleteCategory = (id: string) =>
  request<void>(`/categories/${id}`, { method: "DELETE" })
