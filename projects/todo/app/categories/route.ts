import { createCategory, listCategories } from "@/lib/categories"
import { handle, readBody } from "@/lib/http"

export const GET = handle(() => Response.json({ data: listCategories() }))

export const POST = handle(async (request: Request) =>
  Response.json(createCategory(await readBody(request)), { status: 201 })
)
