import { cn } from "cn"
import { CheckIcon } from "lucide-react"

import { openSubtasks } from "@/lib/todo-display"
import type { Todo } from "@/lib/todos"

const RADIUS = 13
const LENGTH = 2 * Math.PI * RADIUS
const GAP = 4
const MAX_SEGMENTS = 12

function Arc({
  start,
  length,
  className,
}: {
  start: number
  length: number
  className: string
}) {
  return (
    <circle
      cx="16"
      cy="16"
      r={RADIUS}
      className={cn(
        "fill-none stroke-3 transition-[stroke-dasharray,stroke-dashoffset] ease-out",
        className
      )}
      strokeDasharray={`${length} ${LENGTH - length}`}
      strokeDashoffset={-start}
    />
  )
}

/**
 * One segment per subtask. With nothing left open, the ring is the button that
 * marks the todo done.
 */
export function CompletionRing({
  todo,
  onComplete,
  className,
}: {
  todo: Todo
  onComplete: () => void
  className?: string
}) {
  const count = todo.subtasks.length
  const done = todo.status === "DONE"
  const ready = !done && openSubtasks(todo) === 0
  const closed = done || (ready && count > 0)
  // The gaps between segments close when the last subtask is ticked.
  const gap = closed || count < 2 ? 0 : GAP
  const step = LENGTH / count

  const ring = (
    <>
      <svg viewBox="0 0 32 32" aria-hidden className="size-full -rotate-90">
        {count === 0 || count > MAX_SEGMENTS ? (
          <>
            <Arc start={0} length={LENGTH} className="stroke-input" />
            <Arc
              start={0}
              length={
                done
                  ? LENGTH
                  : count && LENGTH * (1 - openSubtasks(todo) / count)
              }
              className={cn(
                "stroke-primary duration-[180ms]",
                count === 0 && !done && "opacity-0"
              )}
            />
          </>
        ) : (
          todo.subtasks.map((subtask, index) => {
            const start = index * step + gap / 2
            return (
              <g key={subtask.id} data-segment={subtask.done ? "done" : "open"}>
                <Arc
                  start={start}
                  length={step - gap}
                  className="stroke-input duration-[240ms]"
                />
                <Arc
                  start={start}
                  length={subtask.done || done ? step - gap : 0}
                  className={cn(
                    "stroke-primary",
                    closed ? "duration-[240ms]" : "duration-[180ms]",
                    !subtask.done && !done && "opacity-0"
                  )}
                />
              </g>
            )
          })
        )}
      </svg>
      <span
        aria-hidden
        className={cn(
          "absolute inset-[22%] grid place-items-center rounded-full transition-colors duration-[240ms]",
          done && "bg-primary text-primary-foreground",
          ready &&
            (closed ? "text-primary" : "text-transparent") +
              " group-hover/ring:bg-primary group-hover/ring:text-primary-foreground group-focus-visible/ring:bg-primary group-focus-visible/ring:text-primary-foreground",
          !done && !ready && "text-transparent"
        )}
      >
        <CheckIcon className="size-3/4" strokeWidth={3} />
      </span>
    </>
  )

  const shape = cn("relative block size-8 shrink-0 rounded-full", className)
  if (!ready) return <span className={shape}>{ring}</span>
  return (
    <button
      type="button"
      aria-label={`Mark "${todo.title}" done`}
      onClick={onComplete}
      className={cn(
        shape,
        "group/ring z-10 cursor-pointer outline-none after:absolute after:-inset-1.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      )}
    >
      {ring}
    </button>
  )
}
