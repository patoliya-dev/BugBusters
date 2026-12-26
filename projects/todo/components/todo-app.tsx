"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "cn"

import { ActionError } from "@/components/action-error"
import { CategoriesDialog } from "@/components/categories-dialog"
import { TodoDetail, type TodoDetailHandle } from "@/components/todo-detail"
import { TodoFilters } from "@/components/todo-filters"
import { TodoList } from "@/components/todo-list"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAction } from "@/components/use-action"
import * as api from "@/lib/api-client"
import type { Category } from "@/lib/categories"
import { focusSoon } from "@/lib/todo-display"
import type { Todo } from "@/lib/todos"

const NO_FILTERS = {
  search: "",
  status: "",
  priority: "",
  categoryId: "",
  overdue: false,
}

export function TodoApp() {
  const [query, setQuery] = useState<api.TodoQuery>({
    ...NO_FILTERS,
    sort: "createdAt",
    order: "asc",
    page: 1,
  })
  const [search, setSearch] = useState("")
  const [list, setList] = useState<api.TodoPage | null>(null)
  const [listFailed, setListFailed] = useState(false)
  const [listVersion, setListVersion] = useState(0)
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [categoriesFailed, setCategoriesFailed] = useState(false)
  const [categoriesVersion, setCategoriesVersion] = useState(0)
  const [open, setOpen] = useState<Todo | null>(null)
  const [leaving, setLeaving] = useState<(() => void) | null>(null)
  const [title, setTitle] = useState("")
  const [added, setAdded] = useState<Todo | null>(null)
  const add = useAction()
  const openAdded = useAction()
  const detail = useRef<TodoDetailHandle>(null)
  const searchTimer = useRef<number | undefined>(undefined)
  const discarded = useRef(false)

  const refresh = () => setListVersion((version) => version + 1)
  const filtered =
    !!query.search ||
    !!query.status ||
    !!query.priority ||
    !!query.categoryId ||
    query.overdue

  useEffect(() => {
    // Aborting keeps a slow earlier answer from replacing a later one.
    const controller = new AbortController()
    const { signal } = controller
    api.listTodos(query, signal).then(
      (result) => {
        if (signal.aborted) return
        setListFailed(false)
        if (!result.data.length && result.total)
          setQuery((current) => ({
            ...current,
            page: Math.ceil(result.total / result.limit),
          }))
        else setList(result)
      },
      () => {
        if (!signal.aborted) setListFailed(true)
      }
    )
    return () => controller.abort()
  }, [query, listVersion])

  useEffect(() => {
    let current = true
    api.listCategories().then(
      (data) => {
        if (!current) return
        setCategories(data)
        setCategoriesFailed(false)
      },
      () => {
        if (current) setCategoriesFailed(true)
      }
    )
    return () => {
      current = false
    }
  }, [categoriesVersion])

  const changeQuery = (change: Partial<api.TodoQuery>) =>
    setQuery((current) => ({ ...current, ...change, page: 1 }))

  function changeSearch(text: string) {
    setSearch(text)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(
      () =>
        setQuery((current) =>
          current.search === text.trim()
            ? current
            : { ...current, search: text.trim(), page: 1 }
        ),
      300
    )
  }

  function clearFilters() {
    window.clearTimeout(searchTimer.current)
    setSearch("")
    changeQuery(NO_FILTERS)
    focusSoon('input[type="search"]')
  }

  /** Runs now, or after the user agrees to lose unsaved edits. */
  function leave(action: () => void) {
    if (detail.current?.hasUnsavedEdits()) {
      discarded.current = false
      setLeaving(() => action)
    } else action()
  }

  function openTodo(todo: Todo) {
    if (todo.id === open?.id) focusSoon("#todo-detail")
    else leave(() => setOpen(todo))
  }

  const replaceOpen = (todo: Todo) =>
    setOpen((current) => (current?.id === todo.id ? todo : current))

  async function change(id: string, request: () => Promise<Todo | void>) {
    try {
      replaceOpen((await request()) ?? (await api.getTodo(id)))
    } catch (error) {
      // Another client may have changed the todo, so show its current state.
      api.getTodo(id).then(replaceOpen, () => {})
      throw error
    } finally {
      refresh()
    }
  }

  async function deleteOpen(id: string) {
    const rows = list?.data ?? []
    const index = rows.findIndex((todo) => todo.id === id)
    const next = rows[index + 1] ?? rows[index - 1]
    try {
      await api.deleteTodo(id)
    } finally {
      refresh()
    }
    setOpen(null)
    setAdded((current) => (current?.id === id ? null : current))
    focusSoon(`[data-row="${next?.id}"]`, "#new-todo")
  }

  function closeDetail(id: string) {
    leave(() => {
      setOpen(null)
      focusSoon(`[data-row="${id}"]`, "[data-row]", "#new-todo")
    })
  }

  const first = list ? (list.page - 1) * list.limit + 1 : 0

  return (
    <div className="mx-auto grid min-h-dvh max-w-[80rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      <main
        className={cn(
          "grid min-w-0 content-start gap-6 px-4 py-6 sm:px-10 sm:py-10",
          open && "max-lg:hidden"
        )}
      >
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-[1.75rem] leading-[2.125rem] font-bold">Todos</h1>
          <CategoriesDialog
            categories={categories}
            failed={categoriesFailed}
            onReload={() => setCategoriesVersion((version) => version + 1)}
            onAdded={(category) =>
              setCategories((current) => [...(current ?? []), category])
            }
            onDeleted={(id) => {
              setCategories(
                (current) =>
                  current?.filter((category) => category.id !== id) ?? null
              )
              if (query.categoryId === id) changeQuery({ categoryId: "" })
            }}
          />
        </header>

        <form
          noValidate
          className="grid gap-2"
          onSubmit={async (event) => {
            event.preventDefault()
            const created = await add.run(async () =>
              setAdded(await api.createTodo(title))
            )
            if (!created) return
            setTitle("")
            refresh()
          }}
        >
          <div className="flex gap-2">
            <Input
              id="new-todo"
              aria-label="Title of the new todo"
              placeholder="Add a todo"
              aria-invalid={!!add.error}
              aria-describedby="new-todo-error"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <Button type="submit">Add todo</Button>
          </div>
          <ActionError id="new-todo-error">{add.error}</ActionError>
          <div role="status">
            {added && (
              <p className="flex items-center gap-3 text-sm">
                <span className="min-w-0 wrap-anywhere">
                  Added &quot;{added.title}&quot;
                </span>
                <Button
                  variant="link"
                  className="h-8 px-1"
                  onClick={() =>
                    openAdded.run(async () =>
                      openTodo(await api.getTodo(added.id))
                    )
                  }
                >
                  Open
                </Button>
              </p>
            )}
          </div>
          <ActionError>{openAdded.error}</ActionError>
        </form>

        <TodoFilters
          search={search}
          onSearch={changeSearch}
          query={query}
          onChange={changeQuery}
          categories={categories ?? []}
        />

        <div className="grid gap-4">
          <p role="status" className="sr-only">
            {list && !listFailed && `${list.total} todos found`}
          </p>
          {listFailed && (
            <div role="alert" className="grid justify-items-start gap-3">
              <p>
                Couldn&rsquo;t load your todos. Check that the app is running,
                then try again.
              </p>
              <Button variant="outline" onClick={refresh}>
                Try again
              </Button>
            </div>
          )}
          {!list && !listFailed && (
            <p className="text-muted-foreground">Loading your todos…</p>
          )}
          {list && list.data.length > 0 && (
            <TodoList
              todos={list.data}
              categories={categories ?? []}
              openId={open?.id}
              onOpen={openTodo}
              onComplete={({ id }) =>
                change(id, () => api.updateTodo(id, { status: "DONE" }))
              }
            />
          )}
          {list?.total === 0 &&
            !listFailed &&
            (filtered ? (
              <div className="grid justify-items-start gap-3">
                <p>No todos match your search and filters.</p>
                <Button variant="outline" onClick={clearFilters}>
                  Clear search and filters
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground">
                No todos yet. Add your first one above.
              </p>
            ))}
          {list && list.total > list.limit && (
            <nav
              aria-label="Pages"
              className="flex items-center justify-between gap-4"
            >
              <Button
                variant="outline"
                focusableWhenDisabled
                disabled={list.page === 1}
                onClick={() =>
                  setQuery({ ...query, page: Math.max(1, list.page - 1) })
                }
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">
                {first} to {first + list.data.length - 1} of {list.total}
              </span>
              <Button
                variant="outline"
                focusableWhenDisabled
                disabled={list.page * list.limit >= list.total}
                onClick={() => setQuery({ ...query, page: list.page + 1 })}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      </main>

      <aside
        aria-label="Details"
        className={cn(
          "min-w-0 bg-muted px-4 py-6 sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:px-8 lg:py-10",
          !open && "max-lg:hidden"
        )}
      >
        {open ? (
          <TodoDetail
            key={open.id}
            ref={detail}
            todo={open}
            categories={categories ?? []}
            onChange={(request) => change(open.id, request)}
            onDelete={() => deleteOpen(open.id)}
            onClose={() => closeDetail(open.id)}
          />
        ) : (
          <p className="text-muted-foreground">
            Open a todo to see its details and subtasks.
          </p>
        )}
      </aside>

      <AlertDialog
        open={!!leaving}
        onOpenChange={(isOpen) => !isOpen && setLeaving(null)}
      >
        <AlertDialogContent finalFocus={() => !discarded.current}>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This todo has edits that are not saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                discarded.current = true
                leaving?.()
                setLeaving(null)
              }}
            >
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
