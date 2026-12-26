import { getDb, toRowId } from "@/lib/db"
import { ApiError } from "@/lib/errors"
import { getTodo, nextUpdatedAt } from "@/lib/todos"
import { validateNewSubtask, validateSubtaskFields } from "@/lib/validation"

/** The todo and its subtask; an unknown todo is reported first. */
export function findSubtask(todoId: string, subtaskId: string) {
  const todo = getTodo(todoId)
  const subtask = todo.subtasks.find(({ id }) => id === subtaskId)
  if (!subtask) throw new ApiError(404, "Subtask not found")
  return { todo, subtask }
}

function touchTodo(todo: { id: string; updatedAt: string }) {
  getDb()
    .prepare("UPDATE todos SET updated_at = ? WHERE id = ?")
    .run(nextUpdatedAt(todo.updatedAt), toRowId(todo.id))
}

export function createSubtask(todoId: string, body: Record<string, unknown>) {
  const db = getDb()
  return db
    .transaction(() => {
      const todo = getTodo(todoId)
      const { title } = validateNewSubtask(body)
      if (todo.status === "DONE")
        throw new ApiError(409, "Todo is already done")
      db.prepare(
        "INSERT INTO subtasks (todo_id, title, done) VALUES (?, ?, 0)"
      ).run(toRowId(todoId), title)
      touchTodo(todo)
      return getTodo(todoId)
    })
    .immediate()
}

export function updateSubtask(
  todoId: string,
  subtaskId: string,
  body: Record<string, unknown>
) {
  const db = getDb()
  return db
    .transaction(() => {
      const { todo, subtask } = findSubtask(todoId, subtaskId)
      const fields = validateSubtaskFields(body)
      if (fields.done === false && todo.status === "DONE")
        throw new ApiError(409, "Todo is already done")
      const { title, done } = { ...subtask, ...fields }
      db.prepare("UPDATE subtasks SET title = ?, done = ? WHERE id = ?").run(
        title,
        Number(done),
        toRowId(subtaskId)
      )
      touchTodo(todo)
      return getTodo(todoId)
    })
    .immediate()
}

export function deleteSubtask(todoId: string, subtaskId: string) {
  const db = getDb()
  db.transaction(() => {
    const { todo } = findSubtask(todoId, subtaskId)
    db.prepare("DELETE FROM subtasks WHERE id = ?").run(toRowId(subtaskId))
    touchTodo(todo)
  }).immediate()
}
