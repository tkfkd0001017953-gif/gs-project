import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function ScreenHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 lg:px-8 lg:pt-6 lg:pb-5">
      <h2 className="text-xl font-bold tracking-tight text-balance lg:text-2xl">{title}</h2>
      {actions && <div className="flex items-center gap-1.5 lg:gap-2">{actions}</div>}
    </header>
  )
}

export function ScreenFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'sticky bottom-0 z-10 bg-gradient-to-t from-background from-70% to-transparent px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:static lg:bg-none lg:px-8 lg:pt-2 lg:pb-8',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function HeaderButton({
  onClick,
  children,
  label,
}: {
  onClick: () => void
  children: ReactNode
  label?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-medium text-secondary-foreground ring-1 ring-border transition hover:bg-muted hover:ring-input lg:h-9 lg:px-3.5"
    >
      {children}
    </button>
  )
}
