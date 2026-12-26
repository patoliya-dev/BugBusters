import { categoryExists } from "@/lib/categories"
import { getDb, toRowId } from "@/lib/db"
import { ApiError } from "@/lib/errors"
import {
  type TodoFields,
  validateNewTodo,
  validateTodoFields,
} from "@/lib/validation"

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface Todo extends Required<TodoFields> {
  id: string
  subtasks: Subtask[]
  createdAt: string
  updatedAt: string
}

type TodoRow = Omit<Todo, "subtasks">

interface SubtaskRow {
  id: string
  todoId: string
  title: string
  done: number
}

const select = `
  SELECT CAST(id AS TEXT) AS id, title, description, status, priority,
    due_date AS dueDate, CAST(category_id AS TEXT) AS categoryId,
    created_at AS createdAt, updated_at AS updatedAt
  FROM todos
`

const selectSubtasks = `
  SELECT CAST(id AS TEXT) AS id, CAST(todo_id AS TEXT) AS todoId, title, done
  FROM subtasks
`

function toSubtask({ id, title, done }: SubtaskRow): Subtask {
  return { id, title, done: done === 1 }
}

function toTodo(
  { createdAt, updatedAt, ...row }: TodoRow,
  subtasks: SubtaskRow[]
): Todo {
  return { ...row, subtasks: subtasks.map(toSubtask), createdAt, updatedAt }
}

/** A time for updatedAt that moves forward even within the same millisecond. */
export function nextUpdatedAt(previous: string) {
  return new Date(Math.max(Date.now(), Date.parse(previous) + 1)).toISOString()
}

function checkCategory(categoryId: string | null | undefined) {
  if (typeof categoryId === "string" && !categoryExists(categoryId))
    throw new ApiError(400, "Category does not exist")
}

export function listTodos() {
  const db = getDb()
  // One transaction, so both queries see the same data.
  return db.transaction(() => {
    const subtasks = Map.groupBy(
      db
        .prepare<[], SubtaskRow>(`${selectSubtasks} ORDER BY subtasks.id`)
        .all(),
      (subtask) => subtask.todoId
    )
    return db
      .prepare<[], TodoRow>(`${select} ORDER BY todos.id`)
      .all()
      .map((row) => toTodo(row, subtasks.get(row.id) ?? []))
  })()
}

export function getTodo(id: string) {
  const db = getDb()
  const row = db
    .prepare<[number | null], TodoRow>(`${select} WHERE todos.id = ?`)
    .get(toRowId(id))
  if (!row) throw new ApiError(404, "Todo not found")
  const subtasks = db
    .prepare<[number | null], SubtaskRow>(
      `${selectSubtasks} WHERE todo_id = ? ORDER BY subtasks.id`
    )
    .all(toRowId(id))
  return toTodo(row, subtasks)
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
      if (fields.status === "DONE" && current.subtasks.some((s) => !s.done))
        throw new ApiError(409, "Complete all subtasks first")
      const updatedAt = nextUpdatedAt(current.updatedAt)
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
