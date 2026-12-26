import { handle, readBody } from "@/lib/http"
import { deleteTodo, getTodo, updateTodo } from "@/lib/todos"

type Context = { params: Promise<{ id: string }> }

export const GET = handle(async (_request: Request, { params }: Context) =>
  Response.json(getTodo((await params).id))
)

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params
  // An unknown todo is reported before anything wrong with the body.
  getTodo(id)
  return Response.json(updateTodo(id, await readBody(request)))
})

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  deleteTodo((await params).id)
  return new Response(null, { status: 204 })
})
