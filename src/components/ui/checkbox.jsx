
import * as React from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

const Checkbox = React.forwardRef(({ className, checked, onCheckedChange, disabled, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    role="checkbox"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onCheckedChange?.(!checked)}
    className={cn(
      "peer h-4 w-4 shrink-0 rounded-sm border border-[var(--line)] bg-[var(--surface-1)] ring-offset-background",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2",
      "disabled:cursor-not-allowed disabled:opacity-50",
      // Radix's data-[state=checked] is no longer available directly.
      // We apply the checked styles conditionally based on the 'checked' prop.
      checked && "bg-[var(--accent)] text-white border-[var(--accent)]",
      "flex items-center justify-center", // Added to center the checkmark
      className
    )}
    {...props}
  >
    {checked && (
      <Check className="h-3 w-3" />
    )}
  </button>
))
Checkbox.displayName = "Checkbox"

export { Checkbox }
