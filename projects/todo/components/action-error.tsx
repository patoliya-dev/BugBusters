export function ActionError({
  id,
  children,
}: {
  id?: string
  children: string | null
}) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="text-sm wrap-anywhere text-destructive">
      {children}
    </p>
  )
}
