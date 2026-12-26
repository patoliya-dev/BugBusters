import { handle, readBody } from "@/lib/http"
import { deleteSubtask, findSubtask, updateSubtask } from "@/lib/subtasks"

type Context = { params: Promise<{ id: string; subtaskId: string }> }

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id, subtaskId } = await params
  // An unknown todo or subtask is reported before anything wrong with the body.
  findSubtask(id, subtaskId)
  return Response.json(updateSubtask(id, subtaskId, await readBody(request)))
})

export const DELETE = handle(async (_request: Request, { params }: Context) => {
  const { id, subtaskId } = await params
  deleteSubtask(id, subtaskId)
  return new Response(null, { status: 204 })
})
