import { useState } from "react"
import { Trash2Icon } from "lucide-react"

import { ActionError } from "@/components/action-error"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useAction } from "@/components/use-action"
import * as api from "@/lib/api-client"
import type { Category } from "@/lib/categories"
import { focusSoon } from "@/lib/todo-display"

function CategoryItem({
  category,
  onDeleted,
}: {
  category: Category
  onDeleted: () => void
}) {
  const { error, run } = useAction()
  return (
    <li>
      <div className="flex items-start gap-2">
        <span className="min-w-0 flex-1 py-2 wrap-anywhere">
          {category.name}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete "${category.name}"`}
          onClick={async () => {
            if (await run(() => api.deleteCategory(category.id))) {
              onDeleted()
              focusSoon("#new-category")
            }
          }}
        >
          <Trash2Icon aria-hidden />
        </Button>
      </div>
      <ActionError>{error}</ActionError>
    </li>
  )
}

export function CategoriesDialog({
  categories,
  failed,
  onReload,
  onAdded,
  onDeleted,
}: {
  /** Null until they first load. */
  categories: Category[] | null
  failed: boolean
  onReload: () => void
  onAdded: (category: Category) => void
  onDeleted: (id: string) => void
}) {
  const [name, setName] = useState("")
  const { error, run } = useAction()

  return (
    <Dialog onOpenChange={(open) => open && onReload()}>
      <DialogTrigger render={<Button variant="outline" />}>
        Categories
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
          <DialogDescription>
            A category can be deleted when no todo uses it.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-2"
          onSubmit={async (event) => {
            event.preventDefault()
            const added = await run(async () =>
              onAdded(await api.createCategory(name))
            )
            if (added) setName("")
          }}
        >
          <div className="flex gap-2">
            <Input
              id="new-category"
              aria-label="Category name"
              placeholder="Category name"
              aria-invalid={!!error}
              aria-describedby="new-category-error"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <Button type="submit">Add category</Button>
          </div>
          <ActionError id="new-category-error">{error}</ActionError>
        </form>
        {failed && (
          <div role="alert" className="grid justify-items-start gap-3">
            <p>
              Couldn&rsquo;t load your categories. Check that the app is
              running, then try again.
            </p>
            <Button variant="outline" onClick={onReload}>
              Try again
            </Button>
          </div>
        )}
        {categories && categories.length > 0 && (
          <ul aria-label="Categories">
            {categories.map((category) => (
              <CategoryItem
                key={category.id}
                category={category}
                onDeleted={() => onDeleted(category.id)}
              />
            ))}
          </ul>
        )}
        {categories?.length === 0 && !failed && (
          <p className="text-muted-foreground">
            No categories yet. Add your first one above.
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
