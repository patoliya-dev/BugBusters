import { useRef, useState } from "react"

/** Runs one request at a time and keeps the message of the last failure. */
export function useAction() {
  const busy = useRef(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<unknown>) {
    if (busy.current) return false
    busy.current = true
    try {
      await action()
      setError(null)
      return true
    } catch (failure) {
      setError((failure as Error).message)
      return false
    } finally {
      busy.current = false
    }
  }

  return { error, run }
}
