import * as React from "react"
import { cn } from "@/lib/utils"

const Slider = React.forwardRef(({ className, value = [0], onValueChange, min = 0, max = 100, step = 1, disabled, ...props }, ref) => {
  const [isDragging, setIsDragging] = React.useState(false)
  const trackRef = React.useRef(null)
  
  const currentValue = Array.isArray(value) ? value[0] : value
  const percentage = ((currentValue - min) / (max - min)) * 100

  const updateValue = React.useCallback((e) => {
    if (!trackRef.current) return
    
    const rect = trackRef.current.getBoundingClientRect()
    const percentage = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    const newValue = min + (percentage / 100) * (max - min)
    const steppedValue = Math.round(newValue / step) * step
    
    onValueChange?.([Math.max(min, Math.min(max, steppedValue))])
  }, [min, max, step, onValueChange])

  const handleMouseDown = (e) => {
    if (disabled) return
    setIsDragging(true)
    updateValue(e)
  }

  React.useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDragging) updateValue(e)
    }
    
    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, updateValue])

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex w-full touch-none select-none items-center",
        className
      )}
      {...props}
    >
      <div
        ref={trackRef}
        className="relative h-2 w-full grow overflow-hidden rounded-full bg-[var(--surface-2)] cursor-pointer"
        onMouseDown={handleMouseDown}
      >
        <div
          className="absolute h-full bg-[var(--accent)] transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div
        className={cn(
          "block h-5 w-5 rounded-full border-2 border-[var(--accent)] bg-[var(--surface-1)] absolute transition-colors cursor-grab",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50",
          isDragging && "cursor-grabbing"
        )}
        style={{ left: `calc(${percentage}% - 10px)` }}
        onMouseDown={handleMouseDown}
      />
    </div>
  )
})
Slider.displayName = "Slider"

export { Slider }