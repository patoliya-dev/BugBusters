import * as React from "react"
import { cn } from "cn"
import { ChevronDownIcon } from "lucide-react"

function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative min-w-0">
      <select
        data-slot="native-select"
        className={cn(
          "h-10 w-full appearance-none truncate rounded-lg border border-input bg-background pr-9 pl-3 text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring",
          className
        )}
        {...props}
      />
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute top-3 right-3 size-4 text-muted-foreground"
      />
    </div>
  )
}

export { NativeSelect }
