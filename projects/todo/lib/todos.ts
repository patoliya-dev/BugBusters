import { categoryExists } from "@/lib/categories"
import { getDb, toRowId } from "@/lib/db"
import { ApiError } from "@/lib/errors"
import {
  type TodoFields,
  validateNewTodo,
  validateTodoFields,
} from "@/lib/validation"

export interface Todo extends Required<TodoFields> {
  id: string
  // Always empty until subtasks are added.
  subtasks: []
  createdAt: string
  updatedAt: string
}

type TodoRow = Omit<Todo, "subtasks">

const select = `
  SELECT CAST(id AS TEXT) AS id, title, description, status, priority,
    due_date AS dueDate, CAST(category_id AS TEXT) AS categoryId,
    created_at AS createdAt, updated_at AS updatedAt
  FROM todos
`

function toTodo({ createdAt, updatedAt, ...row }: TodoRow): Todo {
  return { ...row, subtasks: [], createdAt, updatedAt }
}

function checkCategory(categoryId: string | null | undefined) {
  if (typeof categoryId === "string" && !categoryExists(categoryId))
    throw new ApiError(400, "Category does not exist")
}

export function listTodos() {
  return getDb()
    .prepare<[], TodoRow>(`${select} ORDER BY todos.id`)
    .all()
    .map(toTodo)
}

export function getTodo(id: string) {
  const row = getDb()
    .prepare<[number | null], TodoRow>(`${select} WHERE todos.id = ?`)
    .get(toRowId(id))
  if (!row) throw new ApiError(404, "Todo not found")
  return toTodo(row)
}

export function createTodo(body: Record<string, unknown>) {
  const fields = validateNewTodo(body)
  const db = getDb()
  return db
    .transaction(() => {
      checkCategory(fields.categoryId)
      const now = new Date().toISOString()
      const { lastInsertRowid } = db
        .prepare(
          `INSERT INTO todos (title, description, status, priority, due_date,
             category_id, created_at, updated_at)
           VALUES (@title, @description, @status, @priority, @dueDate,
             @categoryId, @now, @now)`
        )
        .run({
          description: null,
          status: "TODO",
          priority: "MEDIUM",
          dueDate: null,
          categoryId: null,
          ...fields,
          now,
        })
      return getTodo(String(lastInsertRowid))
    })
    .immediate()
}

export function updateTodo(id: string, body: Record<string, unknown>) {
  const db = getDb()
  return db
    .transaction(() => {
      const current = getTodo(id)
      const fields = validateTodoFields(body)
      checkCategory(fields.categoryId)
      // updatedAt moves forward even within the same millisecond.
      const updatedAt = new Date(
        Math.max(Date.now(), Date.parse(current.updatedAt) + 1)
      ).toISOString()
      db.prepare(
        `UPDATE todos SET title = @title, description = @description,
           status = @status, priority = @priority, due_date = @dueDate,
           category_id = @categoryId, updated_at = @updatedAt
         WHERE id = @id`
      ).run({ ...current, ...fields, updatedAt })
      return getTodo(id)
    })
    .immediate()
}

export function deleteTodo(id: string) {
  const { changes } = getDb()
    .prepare("DELETE FROM todos WHERE id = ?")
    .run(toRowId(id))
  if (!changes) throw new ApiError(404, "Todo not found")
}
