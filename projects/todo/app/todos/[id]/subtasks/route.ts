import { handle, readBody } from "@/lib/http"
import { createSubtask } from "@/lib/subtasks"
import { getTodo } from "@/lib/todos"

type Context = { params: Promise<{ id: string }> }

export const POST = handle(async (request: Request, { params }: Context) => {
  const { id } = await params
  // An unknown todo is reported before anything wrong with the body.
  getTodo(id)
  return Response.json(createSubtask(id, await readBody(request)), {
    status: 201,
  })
})
