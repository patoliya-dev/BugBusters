import postgres from "@prisma/orm-postgres/runtime"
import { contractFromJson } from "@prisma/orm-postgres/static"

import type { Contract } from "@/prisma/contract"
import contractJson from "@/prisma/contract.json" with { type: "json" }

function createClient() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")

  return postgres({ contract: contractFromJson<Contract>(contractJson), url })
}

// Reuse one client (and its pool) across hot reloads in development.
const globalForDb = globalThis as unknown as {
  db?: ReturnType<typeof createClient>
}

export const db = globalForDb.db ?? createClient()

if (process.env.NODE_ENV !== "production") globalForDb.db = db
