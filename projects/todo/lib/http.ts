import { ApiError } from "@/lib/errors"

export async function readBody(
  request: Request
): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => undefined)
  if (typeof body !== "object" || body === null || Array.isArray(body))
    throw new ApiError(400, "Invalid request body")
  return body as Record<string, unknown>
}

export function handle<Args extends unknown[]>(
  handler: (...args: Args) => Response | Promise<Response>
) {
  return async (...args: Args) => {
    try {
      return await handler(...args)
    } catch (error) {
      if (error instanceof ApiError)
        return Response.json({ error: error.message }, { status: error.status })
      console.error(error)
      return Response.json({ error: "Internal server error" }, { status: 500 })
    }
  }
}
