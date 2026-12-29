'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  availableStartOptions,
  formatDuration,
  formatTimeRange,
  toTimeLabel,
  type ScheduleItem,
} from '@/lib/schedule'

export function TimeSheet({
  item,
  items,
  dayEndMin,
  onClose,
  onSave,
}: {
  item: ScheduleItem
  items: ScheduleItem[]
  dayEndMin: number
  onClose: () => void
  onSave: (startMin: number) => void
}) {
  const options = useMemo(() => availableStartOptions(items, item, dayEndMin), [items, item, dayEndMin])
  const hasAlternatives = options.some((t) => t !== item.startMin)
  const [startMin, setStartMin] = useState(() => (options.includes(item.startMin) ? item.startMin : (options[0] ?? item.startMin)))
  const selectRef = useRef<HTMLSelectElement>(null)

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
        className="absolute inset-0 bg-foreground/25 backdrop-blur-xs animate-in fade-in duration-200"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="relative flex w-full max-w-[460px] flex-col gap-4 rounded-t-3xl bg-popover px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] ring-1 ring-border shadow-xl animate-in slide-in-from-bottom duration-300 sm:rounded-3xl sm:p-6 sm:shadow-2xl sm:fade-in sm:zoom-in-95 sm:slide-in-from-bottom-0"
      >
        <span className="mx-auto h-1 w-10 rounded-full bg-muted sm:hidden" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h2 id="sheet-title" className="text-base font-semibold">시간 바꾸기</h2>
          <p className="text-sm text-muted-foreground">
            {item.title} · {formatDuration(item.duration)}
          </p>
        </div>

        {options.length > 0 ? (
          <div className="flex items-center gap-3">
            <label htmlFor="sheet-start" className="shrink-0 text-sm text-muted-foreground">시작</label>
            <select
              id="sheet-start"
              ref={selectRef}
              value={startMin}
              onChange={(e) => setStartMin(Number(e.target.value))}
              className="h-12 flex-1 rounded-xl bg-secondary px-3 font-mono text-sm ring-1 ring-input outline-none focus:ring-2 focus:ring-ring"
            >
              {options.map((t) => (
                <option key={t} value={t}>
                  {formatTimeRange(t, t + item.duration, ' ~ ')}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {!hasAlternatives && (
          <p className="rounded-xl bg-secondary px-3 py-2.5 text-xs text-muted-foreground" role="status" aria-live="polite">
            옮길 빈 시간이 없어요. 다른 일정 시간을 먼저 바꿔보세요.
          </p>
        )}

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
            disabled={options.length === 0 || startMin === item.startMin}
            onClick={() => onSave(startMin)}
            className="h-12 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-95 disabled:opacity-40"
          >
            {toTimeLabel(startMin)}로 변경
          </button>
        </div>
      </div>
    </div>
  )
}
