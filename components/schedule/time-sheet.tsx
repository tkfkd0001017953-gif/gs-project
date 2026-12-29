'use client'

import { useEffect, useRef, useState } from 'react'
import { formatDuration, hasOverlap, timeOptions, toTime, type PlanItem } from '@/lib/schedule'

export function TimeSheet({
  item,
  items,
  onClose,
  onSave,
}: {
  item: PlanItem
  items: PlanItem[]
  onClose: () => void
  onSave: (start: number) => void
}) {
  const [start, setStart] = useState(item.start)
  const selectRef = useRef<HTMLSelectElement>(null)
  const options = timeOptions(6 * 60, 24 * 60 - item.duration, 10)
  const overlap = hasOverlap(items, { ...item, start })

  useEffect(() => {
    selectRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm animate-in fade-in duration-200"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="relative flex w-full max-w-[460px] flex-col gap-4 rounded-t-3xl bg-popover px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] ring-1 ring-border animate-in slide-in-from-bottom duration-300 sm:rounded-3xl sm:p-6 sm:shadow-2xl sm:fade-in sm:zoom-in-95 sm:slide-in-from-bottom-0"
      >
        <span className="mx-auto h-1 w-10 rounded-full bg-muted sm:hidden" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h2 id="sheet-title" className="text-base font-semibold">시간 바꾸기</h2>
          <p className="text-sm text-muted-foreground">
            {item.title} · {formatDuration(item.duration)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="sheet-start" className="text-sm text-muted-foreground">시작</label>
          <select
            id="sheet-start"
            ref={selectRef}
            value={start}
            onChange={(e) => setStart(Number(e.target.value))}
            className="h-12 flex-1 rounded-xl bg-secondary px-3 font-mono text-base ring-1 ring-input outline-none focus:ring-2 focus:ring-ring"
          >
            {options.map((t) => (
              <option key={t} value={t}>{toTime(t)}</option>
            ))}
          </select>
          <span className="font-mono text-sm text-muted-foreground">~ {toTime(start + item.duration)}</span>
        </div>

        <p className="min-h-5 text-xs text-destructive" aria-live="polite">
          {overlap ? '다른 일정과 겹쳐요. 그래도 옮길 수 있어요.' : ''}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-12 w-24 rounded-xl bg-secondary text-sm font-medium ring-1 ring-border transition hover:bg-muted"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => onSave(start)}
            className="h-12 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-105"
          >
            이 시간으로 변경
          </button>
        </div>
      </div>
    </div>
  )
}
