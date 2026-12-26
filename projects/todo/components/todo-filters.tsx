import { useState } from "react"
import { SlidersHorizontalIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import type { TodoQuery } from "@/lib/api-client"
import type { Category } from "@/lib/categories"
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/todo-display"

const all = (label: string, options: object) => [
  ["", label],
  ...Object.entries(options),
]

export function TodoFilters({
  search,
  onSearch,
  query,
  onChange,
  categories,
}: {
  search: string
  onSearch: (search: string) => void
  query: TodoQuery
  onChange: (change: Partial<TodoQuery>) => void
  categories: Category[]
}) {
  const [expanded, setExpanded] = useState(false)
  const active = [
    query.status,
    query.priority,
    query.categoryId,
    query.overdue,
  ].filter(Boolean).length

  const select = (
    name: "status" | "priority" | "categoryId" | "sort" | "order",
    label: string,
    options: string[][]
  ) => (
    <div className="grid gap-2">
      <Label htmlFor={`filter-${name}`}>{label}</Label>
      <NativeSelect
        id={`filter-${name}`}
        value={query[name]}
        onChange={(event) => onChange({ [name]: event.target.value })}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </NativeSelect>
    </div>
  )

  return (
    <section aria-label="Search and filters" className="grid gap-4">
      <div className="flex gap-2">
        <Input
          type="search"
          aria-label="Search todos"
          placeholder="Search todos"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
        <Button
          variant="outline"
          aria-expanded={expanded}
          aria-controls="filters"
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontalIcon aria-hidden />
          Filters{active > 0 && ` (${active})`}
        </Button>
      </div>
      <div
        id="filters"
        hidden={!expanded}
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 [&[hidden]]:hidden"
      >
        {select("status", "Status", all("Any status", STATUS_LABELS))}
        {select("priority", "Priority", all("Any priority", PRIORITY_LABELS))}
        {select("categoryId", "Category", [
          ["", "All categories"],
          ...categories.map(({ id, name }) => [id, name]),
        ])}
        {select("sort", "Sort by", [
          ["createdAt", "Created"],
          ["dueDate", "Due date"],
          ["priority", "Priority"],
        ])}
        {select("order", "Order", [
          ["asc", "Ascending"],
          ["desc", "Descending"],
        ])}
        <label className="flex h-10 items-center gap-3 self-end">
          <Checkbox
            aria-labelledby="filter-overdue"
            checked={query.overdue}
            onCheckedChange={(overdue) => onChange({ overdue })}
          />
          <span id="filter-overdue">Overdue only</span>
        </label>
      </div>
    </section>
  )
}
