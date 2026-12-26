import fs from "node:fs"
import path from "node:path"

import Database from "better-sqlite3"

const schema = `
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE
  );
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL,
    priority TEXT NOT NULL,
    due_date TEXT,
    category_id INTEGER REFERENCES categories (id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS subtasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    todo_id INTEGER NOT NULL REFERENCES todos (id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    done INTEGER NOT NULL CHECK (done IN (0, 1))
  );
  CREATE INDEX IF NOT EXISTS subtasks_todo_id ON subtasks (todo_id);
`

// Kept on globalThis so development reloads reuse the connection.
const store = globalThis as typeof globalThis & { todoDb?: Database.Database }

// Opened on first use, not on import, so a build creates no data file.
export function getDb() {
  if (store.todoDb) return store.todoDb
  const file = process.env.DATABASE_PATH || "./data/todo.db"
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new Database(file, { timeout: 5000 })
  try {
    db.pragma("foreign_keys = ON")
    db.exec(schema)
    // SQLite's own lower() only changes A to Z. The final sigma is folded too.
    db.function("fold_case", { deterministic: true }, (text) =>
      typeof text === "string" ? text.toLowerCase().replaceAll("ς", "σ") : null
    )
  } catch (error) {
    db.close()
    throw error
  }
  store.todoDb = db
  return db
}

/** The row id for an id from a request, matched by its exact text form only. */
export function toRowId(id: string) {
  const rowId = Number(id)
  return Number.isSafeInteger(rowId) && String(rowId) === id ? rowId : null
}
