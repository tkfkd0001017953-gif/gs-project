'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { Clock3, Copy, RefreshCw, Sparkles, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DAY_START,
  FALLBACK_COMMENT,
  formatDuration,
  formatKoreanDateLabel,
  formatTimeRange,
  hasScheduleOverlap,
  scheduleToText,
  sortScheduleItems,
  toTimeLabel,
  type ScheduleItem,
  type SortMode,
  type UnscheduledTask,
} from '@/lib/schedule'
import { HeaderButton, ScreenFooter, ScreenHeader } from './screen-layout'
import { TimeSheet } from './time-sheet'
import { ChiikawaMascot } from './chiikawa-mascot'

const COOLDOWN_SECONDS = 3

interface Props {
  schedule: ScheduleItem[]
  unscheduled: UnscheduledTask[]
  dayEndMin: number
  selectedDate: string
  sortMode: SortMode
  comment: string
  commentLoading?: boolean
  isFallback: boolean
  fallbackPreview: boolean
  onToggleFallbackPreview: (fallback: boolean) => void
  onChangeSchedule: (schedule: ScheduleItem[]) => void
  onRegenerate: () => void
  onBack: () => void
  onFocus: () => void
  onToast: (message: string) => void
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

export function ResultScreen({
  schedule,
  unscheduled,
  dayEndMin,
  selectedDate,
  sortMode,
  comment,
  commentLoading = false,
  isFallback,
  fallbackPreview,
  onToggleFallbackPreview,
  onChangeSchedule,
  onRegenerate,
  onBack,
  onFocus,
  onToast,
}: Props) {
  const [editing, setEditing] = useState<ScheduleItem | null>(null)
  const [copyModalText, setCopyModalText] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const displayedComment = fallbackPreview
    ? FALLBACK_COMMENT
    : commentLoading
      ? '어떻게 짰는지 정리하는 중이다! 기다려!'
      : comment
  const showCalmMascot = fallbackPreview || (!commentLoading && isFallback)

  const handleRegenerate = () => {
    if (cooldown > 0) return
    setCooldown(COOLDOWN_SECONDS)
    onRegenerate()
  }

  const copy = async () => {
    const text = scheduleToText(schedule, unscheduled)
    const ok = await copyText(text)
    if (ok) {
      onToast('카톡에 붙여넣게 복사해놨다!')
    } else {
      setCopyModalText(text)
      onToast('아래 글을 길게 눌러서 복사해라!')
    }
  }

  const saveTime = (id: string, startMin: number) => {
    onChangeSchedule(
      sortScheduleItems(
        schedule.map((item) =>
          item.id === id ? { ...item, startMin, endMin: startMin + item.duration } : item,
        ),
      ),
    )
    setEditing(null)
    onToast(`${toTimeLabel(startMin)}로 옮겨줬다!`)
  }

  return (
    <>
      <ScreenHeader
        title={`${formatKoreanDateLabel(selectedDate)} 시간표`}
        actions={
          <>
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={cooldown > 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-medium text-secondary-foreground ring-1 ring-border transition hover:bg-muted hover:ring-input disabled:opacity-50 lg:h-9 lg:px-3.5"
            >
              <RefreshCw className={cn('size-3.5', cooldown > 0 && 'opacity-60')} aria-hidden="true" />
              {cooldown > 0 ? `다시 짜기 (${cooldown}s)` : '다시 짜기'}
            </button>
            <HeaderButton onClick={copy}>
              <Copy className="size-3.5" aria-hidden="true" />
              결과 복사
            </HeaderButton>
          </>
        }
      />

      <div className="flex flex-1 flex-col gap-5 px-5 pb-6 lg:grid lg:grid-cols-[340px_1fr] lg:items-start lg:gap-8 lg:px-8 lg:pb-10">
        <div className="flex flex-col gap-5 lg:sticky lg:top-6">
          <CommentCard
            comment={displayedComment}
            showCalmMascot={showCalmMascot}
            fallbackPreview={fallbackPreview}
            onToggle={onToggleFallbackPreview}
          />

          {unscheduled.length > 0 && (
            <UnscheduledSection id="unplaced-title-desktop" unscheduled={unscheduled} className="hidden lg:flex" />
          )}

          <div className="hidden gap-2 lg:flex">
            <button
              type="button"
              onClick={onBack}
              className="h-12 w-28 shrink-0 rounded-2xl bg-secondary text-sm font-medium text-secondary-foreground ring-1 ring-border transition hover:bg-muted"
            >
              다시 입력
            </button>
            <button
              type="button"
              onClick={onFocus}
              disabled={schedule.length === 0}
              className="h-12 flex-1 rounded-2xl bg-primary text-sm font-semibold text-primary-foreground shadow-[0_8px_20px_-8px_rgba(221,119,150,0.6)] transition hover:brightness-95 active:scale-[0.99] disabled:opacity-40"
            >
              포커스 시작
            </button>
          </div>
        </div>

        <Timeline key={`${sortMode}-${schedule.length}`} items={schedule} dayEndMin={dayEndMin} onEdit={setEditing} />

        {unscheduled.length > 0 && (
          <UnscheduledSection id="unplaced-title" unscheduled={unscheduled} className="flex lg:hidden" />
        )}
      </div>

      <ScreenFooter className="lg:hidden">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-14 w-28 shrink-0 rounded-2xl bg-secondary text-sm font-medium text-secondary-foreground ring-1 ring-border transition hover:bg-muted"
          >
            다시 입력
          </button>
          <button
            type="button"
            onClick={onFocus}
            disabled={schedule.length === 0}
            className="h-14 flex-1 rounded-2xl bg-primary text-base font-semibold text-primary-foreground shadow-[0_8px_20px_-8px_rgba(221,119,150,0.6)] transition hover:brightness-95 active:scale-[0.99] disabled:opacity-40"
          >
            포커스 시작
          </button>
        </div>
      </ScreenFooter>

      {editing && (
        <TimeSheet
          item={editing}
          items={schedule}
          dayEndMin={dayEndMin}
          onClose={() => setEditing(null)}
          onSave={(startMin) => saveTime(editing.id, startMin)}
        />
      )}

      {copyModalText !== null && (
        <CopyFallbackModal text={copyModalText} onClose={() => setCopyModalText(null)} />
      )}
    </>
  )
}

function CommentCard({
  comment,
  showCalmMascot,
  fallbackPreview,
  onToggle,
}: {
  comment: string
  showCalmMascot: boolean
  fallbackPreview: boolean
  onToggle: (fallback: boolean) => void
}) {
  return (
    <section aria-label="AI 한 줄 코멘트" className="relative flex flex-col gap-2.5 rounded-2xl bg-card p-4 ring-1 ring-border shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" aria-hidden="true" />
          AI 한 줄 코멘트
        </span>
        {process.env.NODE_ENV !== 'production' && (
          <div role="group" aria-label="코멘트 미리보기 상태" className="flex rounded-full bg-secondary p-0.5 text-[11px]">
            {[
              { label: '정상', value: false },
              { label: '폴백 예시', value: true },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={fallbackPreview === opt.value}
                onClick={() => onToggle(opt.value)}
                className={cn(
                  'rounded-full px-2 py-0.5 transition',
                  fallbackPreview === opt.value ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className="size-16 shrink-0">
          <ChiikawaMascot
            mood={showCalmMascot ? 'fallback' : 'comment'}
            className="size-full"
            label={showCalmMascot ? '복슬복슬한 모몽가' : '반갑게 손 흔드는 하치와레'}
          />
        </div>
        <p key={comment} className="text-[15px] leading-relaxed text-pretty animate-in fade-in duration-300">
          {comment}
        </p>
      </div>
    </section>
  )
}

function UnscheduledSection({
  id,
  unscheduled,
  className,
}: {
  id: string
  unscheduled: UnscheduledTask[]
  className?: string
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn('flex-col gap-2.5 rounded-2xl bg-card/70 p-4 ring-1 ring-dashed ring-input', className)}
    >
      <div className="flex items-center gap-2.5">
        <div className="size-14 shrink-0">
          <ChiikawaMascot mood="unscheduled" className="size-full" label="땀 흘리며 걱정하는 치이카와" />
        </div>
        <div className="flex flex-col gap-0.5">
          <h3 id={id} className="text-sm font-semibold">오늘 못 넣은 일</h3>
          <p className="text-xs text-muted-foreground">빈 시간이 없어서 못 넣었다! 딴 날로 미뤄!</p>
        </div>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {unscheduled.map((t) => (
          <li key={t.id} className="rounded-full bg-secondary px-3 py-1 text-xs">
            {t.title} <span className="font-mono text-muted-foreground">· {formatDuration(t.duration)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Timeline({
  items,
  dayEndMin,
  onEdit,
}: {
  items: ScheduleItem[]
  dayEndMin: number
  onEdit: (item: ScheduleItem) => void
}) {
  let cursor = DAY_START
  return (
    <section aria-label="시간대별 일정">
      <ol className="relative flex flex-col gap-2">
        {items.map((item, i) => {
          const gap = item.startMin - cursor
          const gapStart = cursor
          cursor = Math.max(cursor, item.endMin)
          return (
            <Fragment key={item.id}>
              {gap >= 10 && <GapRow startMin={gapStart} minutes={gap} />}
              <TimelineRow
                item={item}
                index={i}
                overlap={hasScheduleOverlap(items, item)}
                onEdit={() => onEdit(item)}
              />
            </Fragment>
          )
        })}
        {dayEndMin - cursor >= 10 && <GapRow startMin={cursor} minutes={dayEndMin - cursor} />}
      </ol>
    </section>
  )
}

function GapRow({ startMin, minutes }: { startMin: number; minutes: number }) {
  return (
    <li className="flex items-center gap-3 py-0.5">
      <span className="w-16 shrink-0 font-mono text-[11px] text-muted-foreground/75">{toTimeLabel(startMin)}</span>
      <span className="flex flex-1 items-center gap-2 text-[11px] text-muted-foreground/80">
        <span className="h-px flex-1 border-t border-dashed border-input" aria-hidden="true" />
        빈 시간 {formatDuration(minutes)}
        <span className="h-px flex-1 border-t border-dashed border-input" aria-hidden="true" />
      </span>
    </li>
  )
}

function TimelineRow({
  item,
  index,
  overlap,
  onEdit,
}: {
  item: ScheduleItem
  index: number
  overlap: boolean
  onEdit: () => void
}) {
  const isTask = item.type === 'task'
  const tall = Math.min(Math.max(item.duration / 60, 1), 3)
  return (
    <li
      className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <span className="w-16 shrink-0 pt-3 font-mono text-xs text-muted-foreground">{toTimeLabel(item.startMin)}</span>
      <div
        className={cn(
          'flex flex-1 items-start justify-between gap-3 rounded-2xl px-4 py-3',
          isTask
            ? 'bg-primary/10 text-foreground ring-1 ring-primary/35 shadow-xs'
            : 'bg-fixed text-fixed-foreground ring-1 ring-border/70',
        )}
        style={{ minHeight: `${3.25 + (tall - 1) * 1.15}rem` }}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                isTask ? 'bg-primary text-primary-foreground' : 'bg-background/70 text-fixed-foreground',
              )}
            >
              {isTask ? '할일' : '고정'}
            </span>
            {item.done && <span className="text-[10px] font-medium text-primary">완료</span>}
            {overlap && <span className="text-[10px] font-medium text-destructive">시간 겹침</span>}
          </div>
          <p className={cn('truncate text-[15px] font-medium', item.done && 'line-through opacity-65')}>{item.title}</p>
          <p className="font-mono text-[11px] opacity-75">
            {formatTimeRange(item.startMin, item.endMin, '–')} · {formatDuration(item.duration)}
          </p>
        </div>

        {/* PRD FR-S2-03: [시간 바꾸기]는 [할일](자동) 항목에만 제공 */}
        {isTask && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`${item.title} 시간 바꾸기`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card/70 px-2.5 py-1 text-[11px] font-medium text-foreground ring-1 ring-primary/30 transition hover:bg-card"
          >
            <Clock3 className="size-3 text-primary" aria-hidden="true" />
            시간 바꾸기
          </button>
        )}
      </div>
    </li>
  )
}

function CopyFallbackModal({ text, onClose }: { text: string; onClose: () => void }) {
  const areaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    areaRef.current?.focus()
    areaRef.current?.select()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-foreground/25 backdrop-blur-xs animate-in fade-in duration-200"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="copy-modal-title"
        className="relative flex w-full max-w-[440px] flex-col gap-3 rounded-3xl bg-popover p-5 ring-1 ring-border shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="copy-modal-title" className="text-base font-semibold">결과 직접 복사</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <p className="text-xs text-muted-foreground">아래 글을 길게 눌러서 복사해라!</p>
        <textarea
          ref={areaRef}
          readOnly
          value={text}
          rows={9}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full resize-none rounded-2xl bg-secondary p-3 font-mono text-xs leading-relaxed text-foreground ring-1 ring-input outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-95"
        >
          확인
        </button>
      </div>
    </div>
  )
}
