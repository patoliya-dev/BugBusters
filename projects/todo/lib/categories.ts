import { getDb, toRowId } from "@/lib/db"
import { ApiError } from "@/lib/errors"
import { validateCategoryName } from "@/lib/validation"

export interface Category {
  id: string
  name: string
}

export function listCategories() {
  return getDb()
    .prepare<[], Category>(
      "SELECT CAST(id AS TEXT) AS id, name FROM categories ORDER BY categories.id"
    )
    .all()
}

export function categoryExists(id: string) {
  return !!getDb()
    .prepare("SELECT 1 FROM categories WHERE id = ?")
    .get(toRowId(id))
}

export function createCategory(body: Record<string, unknown>): Category {
  const name = validateCategoryName(body.name)
  const nameKey = name.toLowerCase()
  const db = getDb()
  return db
    .transaction(() => {
      if (
        db.prepare("SELECT 1 FROM categories WHERE name_key = ?").get(nameKey)
      )
        throw new ApiError(409, "Category already exists")
      const { lastInsertRowid } = db
        .prepare("INSERT INTO categories (name, name_key) VALUES (?, ?)")
        .run(name, nameKey)
      return { id: String(lastInsertRowid), name }
    })
    .immediate()
}

export function deleteCategory(id: string) {
  const db = getDb()
  db.transaction(() => {
    if (!categoryExists(id)) throw new ApiError(404, "Category not found")
    const rowId = toRowId(id)
    if (db.prepare("SELECT 1 FROM todos WHERE category_id = ?").get(rowId))
      throw new ApiError(409, "Category is in use")
    db.prepare("DELETE FROM categories WHERE id = ?").run(rowId)
  }).immediate()
}
