import { handle, readBody } from "@/lib/http"
import { createTodo, listTodos } from "@/lib/todos"
import { validateListQuery } from "@/lib/validation"

export const GET = handle((request: Request) => {
  const { searchParams } = new URL(request.url)
  return Response.json(listTodos(validateListQuery(searchParams)))
})

export const POST = handle(async (request: Request) =>
  Response.json(createTodo(await readBody(request)), { status: 201 })
)
