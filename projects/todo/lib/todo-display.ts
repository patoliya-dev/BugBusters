import type { Todo } from "@/lib/todos"

export const STATUS_LABELS = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
}

export const PRIORITY_LABELS = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" }

const dates = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

/** A due date is a calendar date, so it is never moved to a local time zone. */
export const formatDate = (date: string) =>
  dates.format(new Date(`${date}T00:00:00Z`))

/** The same rule as the API's `overdue` filter. */
export const isOverdue = ({ dueDate, status }: Todo) =>
  dueDate !== null &&
  status !== "DONE" &&
  dueDate < new Date().toISOString().slice(0, 10)

export const openSubtasks = ({ subtasks }: Todo) =>
  subtasks.filter((subtask) => !subtask.done).length

/** Focuses the first match once the current change is on screen. */
export function focusSoon(...selectors: string[]) {
  setTimeout(() => {
    for (const selector of selectors) {
      const element = document.querySelector<HTMLElement>(selector)
      if (element?.offsetParent) return element.focus()
    }
  }, 50)
}
