'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  formatKoreanDateLabel,
  makeDateKey,
  parseDateKey,
  type DayRecord,
} from '@/lib/schedule'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

interface Props {
  todayKey: string
  selectedDate: string
  plansByDate: Record<string, DayRecord>
  onSelectDate: (dateKey: string) => void
}

export function MiniCalendar({ todayKey, selectedDate, plansByDate, onSelectDate }: Props) {
  const initial = parseDateKey(selectedDate)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month)

  // Keep visible month synced when jumping to another date (e.g. "오늘" button)
  useEffect(() => {
    const { year, month } = parseDateKey(selectedDate)
    setViewYear(year)
    setViewMonth(month)
  }, [selectedDate])

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1)
      setViewMonth(12)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1)
      setViewMonth(1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate()

  const cells: (number | null)[] = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  const selectedRecord = plansByDate[selectedDate]
  const fixedCount = selectedRecord?.fixedEvents.length ?? 0
  const taskCount = selectedRecord?.tasks.length ?? 0
  const previewTitles = [
    ...(selectedRecord?.fixedEvents.map((f) => ({ id: f.id, title: f.title, type: 'fixed' as const })) ?? []),
    ...(selectedRecord?.tasks.map((t) => ({ id: t.id, title: t.title, type: 'task' as const })) ?? []),
  ]

  const isSelectedToday = selectedDate === todayKey

  return (
    <section
      aria-label="날짜별 일정 캘린더"
      className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border shadow-xs lg:p-5"
    >
      {/* Header: month nav + today jump */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-base">
            {viewYear}년 {viewMonth}월
          </h2>
        </div>

        <div className="flex items-center gap-1">
          {!isSelectedToday && (
            <button
              type="button"
              onClick={() => onSelectDate(todayKey)}
              className="mr-1 h-7 rounded-full bg-secondary px-2.5 text-[11px] font-medium text-foreground ring-1 ring-border transition hover:bg-muted"
            >
              오늘로
            </button>
          )}
          <button
            type="button"
            onClick={prevMonth}
            aria-label="이전 달"
            className="inline-flex size-7 items-center justify-center rounded-full bg-secondary text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="다음 달"
            className="inline-flex size-7 items-center justify-center rounded-full bg-secondary text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted-foreground">
        {WEEKDAYS.map((day, idx) => (
          <span
            key={day}
            className={cn(
              'py-0.5',
              idx === 0 && 'text-destructive/80',
              idx === 6 && 'text-blush',
            )}
          >
            {day}
          </span>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`${viewYear}년 ${viewMonth}월 달력`}>
        {cells.map((day, idx) => {
          if (day === null) return <div key={`empty-${idx}`} className="h-10 sm:h-11" aria-hidden="true" />

          const dateKey = makeDateKey(viewYear, viewMonth, day)
          const record = plansByDate[dateKey]
          const hasFixed = (record?.fixedEvents.length ?? 0) > 0
          const hasTasks = (record?.tasks.length ?? 0) > 0
          const isToday = dateKey === todayKey
          const isSelected = dateKey === selectedDate
          const weekday = idx % 7

          return (
            <button
              key={dateKey}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${viewMonth}월 ${day}일${isToday ? ' (오늘)' : ''}${hasFixed || hasTasks ? `, 고정 ${record?.fixedEvents.length ?? 0}건 할 일 ${record?.tasks.length ?? 0}건` : ''}`}
              onClick={() => onSelectDate(dateKey)}
              className={cn(
                'relative flex h-10 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium transition sm:h-11 sm:text-sm',
                isSelected
                  ? 'bg-primary font-bold text-primary-foreground shadow-xs'
                  : isToday
                    ? 'bg-accent/70 font-semibold text-foreground ring-1 ring-primary/45 hover:bg-accent'
                    : 'text-foreground hover:bg-secondary',
                !isSelected && weekday === 0 && 'text-destructive/85',
                !isSelected && weekday === 6 && 'text-blush',
              )}
            >
              <span className="leading-none">{day}</span>
              <span className="flex h-1.5 items-center gap-0.5" aria-hidden="true">
                {hasFixed && (
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      isSelected ? 'bg-white/90' : 'bg-blush',
                    )}
                  />
                )}
                {hasTasks && (
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      isSelected ? 'bg-accent' : 'bg-primary',
                    )}
                  />
                )}
              </span>
            </button>
          )
        })}
      </div>

      {/* Selected date summary + registered items preview */}
      <div className="flex flex-col gap-2 rounded-xl bg-secondary/75 px-3 py-2.5 ring-1 ring-border/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground sm:text-sm">
              {formatKoreanDateLabel(selectedDate)}
            </span>
            {isSelectedToday && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-foreground ring-1 ring-border">
                오늘
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            고정 {fixedCount} · 할일 {taskCount}
          </span>
        </div>

        {previewTitles.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {previewTitles.slice(0, 6).map((item) => (
              <li
                key={`${item.type}-${item.id}`}
                className={cn(
                  'max-w-[160px] truncate rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                  item.type === 'fixed'
                    ? 'bg-fixed text-fixed-foreground ring-1 ring-border/70'
                    : 'bg-primary/12 text-foreground ring-1 ring-primary/25',
                )}
              >
                {item.title}
              </li>
            ))}
            {previewTitles.length > 6 && (
              <li className="px-1.5 py-0.5 text-[11px] text-muted-foreground">
                +{previewTitles.length - 6}개 더
              </li>
            )}
          </ul>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            아직 등록된 일정이 없다! 아래에서 바로 적어봐!
          </p>
        )}
      </div>
    </section>
  )
}
