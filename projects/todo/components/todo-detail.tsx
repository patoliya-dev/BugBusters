import {
  type FormEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react"
import { ArrowLeftIcon, XIcon } from "lucide-react"

import { ActionError } from "@/components/action-error"
import { CompletionRing } from "@/components/completion-ring"
import {
  type Change,
  type SubtaskDrafts,
  SubtaskList,
} from "@/components/subtask-list"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { useAction } from "@/components/use-action"
import * as api from "@/lib/api-client"
import type { Category } from "@/lib/categories"
import {
  focusSoon,
  openSubtasks,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from "@/lib/todo-display"
import type { Todo } from "@/lib/todos"
import type { TodoFields } from "@/lib/validation"

const FIELDS = [
  "title",
  "description",
  "priority",
  "dueDate",
  "categoryId",
] as const
type Edits = Partial<Record<(typeof FIELDS)[number], string>>

export interface TodoDetailHandle {
  hasUnsavedEdits: () => boolean
}

/** Rendered with the todo's id as key, so each todo starts without edits. */
export function TodoDetail({
  ref,
  todo,
  categories,
  onChange,
  onDelete,
  onClose,
}: {
  ref: Ref<TodoDetailHandle>
  todo: Todo
  categories: Category[]
  onChange: Change
  onDelete: () => Promise<void>
  onClose: () => void
}) {
  const [edits, setEdits] = useState<Edits>({})
  const [drafts, setDrafts] = useState<SubtaskDrafts>({
    adding: "",
    renames: {},
  })
  const [dateError, setDateError] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const section = useRef<HTMLElement>(null)
  const dateInput = useRef<HTMLInputElement>(null)
  const save = useAction()
  const status = useAction()
  const complete = useAction()
  const remove = useAction()

  const saved = (field: (typeof FIELDS)[number]) => todo[field] ?? ""
  const value = (field: (typeof FIELDS)[number]) => edits[field] ?? saved(field)
  const changed = FIELDS.filter((field) => value(field) !== saved(field))
  const canBeDone = todo.status === "DONE" || openSubtasks(todo) === 0

  useEffect(() => section.current?.focus(), [])

  useImperativeHandle(ref, () => ({
    hasUnsavedEdits: () =>
      changed.length > 0 ||
      !!dateInput.current?.validity.badInput ||
      drafts.adding.trim() !== "" ||
      todo.subtasks.some(
        ({ id, title }) => (drafts.renames[id] ?? title) !== title
      ),
  }))

  function edit(field: (typeof FIELDS)[number], text: string) {
    setEdits((current) => ({ ...current, [field]: text }))
    setMessage("")
    if (field === "dueDate") setDateError(null)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    // A partly typed date reads as empty and would clear the stored one.
    if (dateInput.current?.validity.badInput) {
      setDateError("Invalid due date. Use YYYY-MM-DD")
      dateInput.current.focus()
      return
    }
    setDateError(null)
    if (!changed.length) return setMessage("No changes to save.")
    const body = Object.fromEntries(
      changed.map((field) => [
        field,
        field === "title" ? value(field) : value(field) || null,
      ])
    ) as TodoFields
    setMessage("")
    if (await save.run(() => onChange(() => api.updateTodo(todo.id, body)))) {
      // Anything typed while saving is kept.
      setEdits((current) =>
        Object.fromEntries(
          Object.entries(current).filter(
            ([field, text]) => text !== edits[field as keyof Edits]
          )
        )
      )
      setMessage("Changes saved.")
    }
  }

  const setStatus = (next: Todo["status"]) =>
    onChange(() => api.updateTodo(todo.id, { status: next }))

  return (
    <section
      ref={section}
      id="todo-detail"
      tabIndex={-1}
      aria-label={todo.title}
      className="grid gap-6 outline-none max-lg:animate-in max-lg:duration-200 max-lg:fade-in-0 max-lg:slide-in-from-right-4"
    >
      <div className="flex justify-between">
        <Button variant="ghost" className="-ml-3 lg:hidden" onClick={onClose}>
          <ArrowLeftIcon aria-hidden />
          Back
        </Button>
        <h2 className="text-sm font-medium text-muted-foreground max-lg:sr-only">
          Todo details
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close"
          className="-mt-2.5 -mr-2 max-lg:hidden"
          onClick={onClose}
        >
          <XIcon aria-hidden />
        </Button>
      </div>

      <form noValidate onSubmit={submit} className="grid gap-5">
        <div className="grid gap-2">
          <div className="flex items-start gap-3">
            <CompletionRing
              todo={todo}
              className="mt-0.5 size-11"
              onComplete={async () => {
                if (await complete.run(() => setStatus("DONE")))
                  focusSoon("#todo-status")
              }}
            />
            <Textarea
              aria-label="Title"
              rows={1}
              className="min-h-12 resize-none bg-background py-2 text-[1.375rem] leading-7 font-[650] wrap-anywhere md:text-[1.375rem]"
              value={value("title")}
              onChange={(event) =>
                edit("title", event.target.value.replace(/\s*\n\s*/g, " "))
              }
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing)
                  return
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }}
            />
          </div>
          <ActionError>{complete.error}</ActionError>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="grid content-start gap-2">
            <Label htmlFor="todo-status">Status</Label>
            <NativeSelect
              id="todo-status"
              value={todo.status}
              aria-describedby="todo-status-error"
              onChange={(event) => {
                const next = event.target.value as Todo["status"]
                status.run(() => setStatus(next))
              }}
            >
              {Object.entries(STATUS_LABELS)
                .filter(([key]) => key !== "DONE" || canBeDone)
                .map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
            </NativeSelect>
            <ActionError id="todo-status-error">{status.error}</ActionError>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="todo-priority">Priority</Label>
            <NativeSelect
              id="todo-priority"
              value={value("priority")}
              onChange={(event) => edit("priority", event.target.value)}
            >
              {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="todo-due">Due date</Label>
            <Input
              ref={dateInput}
              id="todo-due"
              type="date"
              max="9999-12-31"
              className="tabular-nums"
              aria-invalid={!!dateError}
              aria-describedby="todo-due-error"
              value={value("dueDate")}
              onChange={(event) => edit("dueDate", event.target.value)}
            />
            <ActionError id="todo-due-error">{dateError}</ActionError>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="todo-category">Category</Label>
            <NativeSelect
              id="todo-category"
              value={value("categoryId")}
              onChange={(event) => edit("categoryId", event.target.value)}
            >
              <option value="">No category</option>
              {categories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              {value("categoryId") &&
                !categories.some(({ id }) => id === value("categoryId")) && (
                  <option value={value("categoryId")}>
                    Category unavailable
                  </option>
                )}
            </NativeSelect>
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="todo-description">Description</Label>
          <Textarea
            id="todo-description"
            className="min-h-24 bg-background wrap-anywhere"
            value={value("description")}
            onChange={(event) => edit("description", event.target.value)}
          />
        </div>

        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button type="submit">Save changes</Button>
            <span role="status" className="text-sm text-muted-foreground">
              {message || (changed.length > 0 && "Unsaved changes")}
            </span>
          </div>
          <ActionError>{save.error}</ActionError>
        </div>
      </form>

      <SubtaskList
        todo={todo}
        drafts={drafts}
        onDrafts={setDrafts}
        onChange={onChange}
      />

      <AlertDialog>
        <AlertDialogTrigger
          render={
            <Button variant="destructive" className="justify-self-start" />
          }
        >
          Delete todo
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this todo?</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              &ldquo;{todo.title}&rdquo; and its subtasks will be deleted. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ActionError>{remove.error}</ActionError>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => remove.run(onDelete)}
            >
              Delete todo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
