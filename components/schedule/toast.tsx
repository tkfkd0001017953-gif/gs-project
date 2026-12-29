'use client'

import { useEffect } from 'react'

export function Toast({
  toast,
  onDone,
}: {
  toast: { id: number; message: string } | null
  onDone: () => void
}) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onDone, 2200)
    return () => clearTimeout(timer)
  }, [toast, onDone])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-5 lg:bottom-10"
    >
      {toast && (
        <p
          key={toast.id}
          className="max-w-[420px] rounded-full bg-popover px-4 py-2.5 text-sm text-popover-foreground shadow-lg ring-1 ring-border animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          {toast.message}
        </p>
      )}
    </div>
  )
}
