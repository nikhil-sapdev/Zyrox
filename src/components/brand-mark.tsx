import { cn } from "@/lib/utils"

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/20",
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none">
        <path
          d="M7 4.5v15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M8.5 5.5 18 9.25l-9.5 4V5.5Z" fill="currentColor" opacity=".65" />
        <circle cx="7" cy="20" r="1.4" fill="currentColor" opacity=".55" />
      </svg>
    </div>
  )
}
