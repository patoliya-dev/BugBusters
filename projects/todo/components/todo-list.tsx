import { cn } from "cn"

import { ActionError } from "@/components/action-error"
import { CompletionRing } from "@/components/completion-ring"
import { useAction } from "@/components/use-action"
import type { Category } from "@/lib/categories"
import {
  focusSoon,
  formatDate,
  isOverdue,
  openSubtasks,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from "@/lib/todo-display"
import type { Todo } from "@/lib/todos"

function TodoRow({
  todo,
  category,
  selected,
  onOpen,
  onComplete,
}: {
  todo: Todo
  category?: string
  selected: boolean
  onOpen: () => void
  onComplete: () => Promise<void>
}) {
  const { error, run } = useAction()
  const count = todo.subtasks.length
  const overdue = isOverdue(todo)

  async function complete() {
    // The ring stops being a button, so focus moves to the row.
    if (await run(onComplete))
      focusSoon(`[data-row="${todo.id}"]`, "[data-row]", "#new-todo")
  }

  return (
    <li
      className={cn(
        "relative -mx-3 flex gap-4 px-3 py-3 hover:bg-muted/60",
        selected && "bg-muted hover:bg-muted"
      )}
    >
      <CompletionRing todo={todo} onComplete={complete} className="mt-1.5" />
      <div className="grid min-w-0 flex-1 gap-1">
        <button
          type="button"
          data-row={todo.id}
          aria-current={selected || undefined}
          onClick={onOpen}
          className={cn(
            "cursor-pointer text-left font-medium wrap-anywhere outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset",
            todo.status === "DONE" && "text-muted-foreground"
          )}
        >
          {todo.title}
        </button>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
          <span
            className={cn(
              todo.status === "IN_PROGRESS" &&
                "rounded-sm bg-progress px-1.5 font-medium text-progress-foreground"
            )}
          >
            {STATUS_LABELS[todo.status]}
          </span>
          <span
            className={cn(
              todo.priority === "HIGH" && "font-semibold text-foreground"
            )}
          >
            {PRIORITY_LABELS[todo.priority]}
            <span className="sr-only"> priority</span>
          </span>
          {todo.dueDate && (
            <span className={cn(overdue && "font-medium text-destructive")}>
              {overdue && <span className="normal-nums">Overdue, </span>}due{" "}
              {formatDate(todo.dueDate)}
            </span>
          )}
          {category && <span className="wrap-anywhere">{category}</span>}
          {count > 0 && (
            <span>
              {count - openSubtasks(todo)} of {count} done
            </span>
          )}
        </p>
        <ActionError>{error}</ActionError>
      </div>
    </li>
  )
}

export function TodoList({
  todos,
  categories,
  openId,
  onOpen,
  onComplete,
}: {
  todos: Todo[]
  categories: Category[]
  openId?: string
  onOpen: (todo: Todo) => void
  onComplete: (todo: Todo) => Promise<void>
}) {
  return (
    <ul aria-label="Todos" className="grid gap-1">
      {todos.map((todo) => (
        <TodoRow
          key={todo.id}
          todo={todo}
          category={categories.find(({ id }) => id === todo.categoryId)?.name}
          selected={todo.id === openId}
          onOpen={() => onOpen(todo)}
          onComplete={() => onComplete(todo)}
        />
      ))}
    </ul>
  )
}
