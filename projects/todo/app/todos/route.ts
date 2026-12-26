import { handle, readBody } from "@/lib/http"
import { createTodo, listTodos } from "@/lib/todos"

export const GET = handle(() => {
  const data = listTodos()
  return Response.json({ data, total: data.length })
})

export const POST = handle(async (request: Request) =>
  Response.json(createTodo(await readBody(request)), { status: 201 })
)
