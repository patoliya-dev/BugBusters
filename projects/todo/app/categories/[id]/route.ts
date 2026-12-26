import { deleteCategory } from "@/lib/categories"
import { handle } from "@/lib/http"

type Context = { params: Promise<{ id: string }> }

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  deleteCategory((await params).id)
  return new Response(null, { status: 204 })
})
