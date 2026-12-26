import { PencilIcon, Trash2Icon } from "lucide-react"

import { ActionError } from "@/components/action-error"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { useAction } from "@/components/use-action"
import * as api from "@/lib/api-client"
import { focusSoon, openSubtasks } from "@/lib/todo-display"
import type { Subtask, Todo } from "@/lib/todos"

/** Sends a change to the open todo, then updates the detail and the list. */
export type Change = (request: () => Promise<Todo | void>) => Promise<void>

/** Text typed but not sent yet, kept by the detail so leaving can ask first. */
export interface SubtaskDrafts {
  adding: string
  renames: Record<string, string>
}

function SubtaskItem({
  todo,
  subtask,
  draft,
  onDraft,
  onChange,
}: {
  todo: Todo
  subtask: Subtask
  draft?: string
  onDraft: (title?: string) => void
  onChange: Change
}) {
  const { error, run } = useAction()
  const rename = useAction()
  const { id, title, done } = subtask

  function closeRename() {
    onDraft(undefined)
    focusSoon(`[data-rename="${id}"]`)
  }

  async function remove() {
    const index = todo.subtasks.indexOf(subtask)
    const next = todo.subtasks[index + 1] ?? todo.subtasks[index - 1]
    if (await run(() => onChange(() => api.deleteSubtask(todo.id, id))))
      focusSoon(
        next ? `[data-remove="${next.id}"]` : "#new-subtask:enabled",
        "#todo-status"
      )
  }

  if (draft !== undefined)
    return (
      <li>
        <form
          noValidate
          className="grid gap-2 py-1"
          onSubmit={async (event) => {
            event.preventDefault()
            const saved = await rename.run(() =>
              onChange(() => api.updateSubtask(todo.id, id, { title: draft }))
            )
            if (saved) closeRename()
          }}
        >
          <div className="flex gap-2">
            <Input
              autoFocus
              aria-label={`New title for "${title}"`}
              aria-invalid={!!rename.error}
              aria-describedby={`rename-error-${id}`}
              value={draft}
              onChange={(event) => onDraft(event.target.value)}
              onKeyDown={(event) => event.key === "Escape" && closeRename()}
            />
            <Button type="submit">Rename</Button>
            <Button variant="ghost" onClick={closeRename}>
              Cancel
            </Button>
          </div>
          <ActionError id={`rename-error-${id}`}>{rename.error}</ActionError>
        </form>
      </li>
    )

  return (
    <li>
      <div className="flex items-start gap-1">
        <label className="flex min-w-0 flex-1 items-start gap-3 py-2">
          <Checkbox
            className="mt-0.5"
            aria-labelledby={`subtask-${id}`}
            checked={done}
            disabled={todo.status === "DONE"}
            onCheckedChange={(checked) =>
              run(() =>
                onChange(() =>
                  api.updateSubtask(todo.id, id, { done: checked })
                )
              )
            }
          />
          <span
            id={`subtask-${id}`}
            className={
              done
                ? "wrap-anywhere text-muted-foreground line-through"
                : "wrap-anywhere"
            }
          >
            {title}
          </span>
        </label>
        <Button
          variant="ghost"
          size="icon"
          data-rename={id}
          aria-label={`Rename "${title}"`}
          onClick={() => onDraft(title)}
        >
          <PencilIcon aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          data-remove={id}
          aria-label={`Delete "${title}"`}
          onClick={remove}
        >
          <Trash2Icon aria-hidden />
        </Button>
      </div>
      <ActionError>{error}</ActionError>
    </li>
  )
}

export function SubtaskList({
  todo,
  drafts,
  onDrafts,
  onChange,
}: {
  todo: Todo
  drafts: SubtaskDrafts
  onDrafts: (update: (drafts: SubtaskDrafts) => SubtaskDrafts) => void
  onChange: Change
}) {
  const { error, run } = useAction()
  const open = openSubtasks(todo)
  const count = todo.subtasks.length
  const done = todo.status === "DONE"

  function setRename(id: string, title?: string) {
    onDrafts((current) => {
      const renames = { ...current.renames }
      if (title === undefined) delete renames[id]
      else renames[id] = title
      return { ...current, renames }
    })
  }

  return (
    <section aria-labelledby="subtasks-title" className="grid gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h3 id="subtasks-title" className="font-semibold">
          Subtasks
        </h3>
        {count > 0 && (
          <span className="text-sm text-muted-foreground tabular-nums">
            {count - open} of {count} done
          </span>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {done
          ? "Move this out of done to add or reopen subtasks."
          : open > 0 &&
            `Finish ${open} more ${open === 1 ? "subtask" : "subtasks"} to mark this done.`}
      </p>
      {count > 0 && (
        <ul>
          {todo.subtasks.map((subtask) => (
            <SubtaskItem
              key={subtask.id}
              todo={todo}
              subtask={subtask}
              draft={drafts.renames[subtask.id]}
              onDraft={(title) => setRename(subtask.id, title)}
              onChange={onChange}
            />
          ))}
        </ul>
      )}
      <form
        noValidate
        className="grid gap-2"
        onSubmit={async (event) => {
          event.preventDefault()
          const added = await run(() =>
            onChange(() => api.createSubtask(todo.id, drafts.adding))
          )
          if (added) onDrafts((current) => ({ ...current, adding: "" }))
        }}
      >
        <div className="flex gap-2">
          <Input
            id="new-subtask"
            aria-label="New subtask"
            placeholder="Add a subtask"
            aria-invalid={!!error}
            aria-describedby="new-subtask-error"
            disabled={done}
            value={drafts.adding}
            onChange={({ target }) =>
              onDrafts((current) => ({ ...current, adding: target.value }))
            }
          />
          <Button type="submit" variant="outline" disabled={done}>
            Add subtask
          </Button>
        </div>
        <ActionError id="new-subtask-error">{error}</ActionError>
      </form>
    </section>
  )
}
