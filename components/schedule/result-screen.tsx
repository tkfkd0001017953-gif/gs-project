'use client'

import { Fragment, useState } from 'react'
import { Clock3, Copy, RefreshCw, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DAY_END,
  DAY_START,
  FALLBACK_COMMENT,
  formatDuration,
  hasOverlap,
  mockComment,
  planToText,
  sortItems,
  toTime,
  type Plan,
  type PlanItem,
} from '@/lib/schedule'
import { HeaderButton, ScreenFooter, ScreenHeader } from './screen-layout'
import { TimeSheet } from './time-sheet'
import { ShihTzuMascot } from './shih-tzu-mascot'

interface Props {
  plan: Plan
  fallbackComment: boolean
  onToggleFallback: (fallback: boolean) => void
  onChangePlan: (plan: Plan) => void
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
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

export function ResultScreen({
  plan,
  fallbackComment,
  onToggleFallback,
  onChangePlan,
  onRegenerate,
  onBack,
  onFocus,
  onToast,
}: Props) {
  const [editing, setEditing] = useState<PlanItem | null>(null)
  const comment = fallbackComment ? FALLBACK_COMMENT : mockComment(plan.strategy)

  const copy = async () => {
    const ok = await copyText(planToText(plan, comment))
    onToast(ok ? '카톡에 붙여넣을 수 있게 복사했어요.' : '아래 글을 길게 눌러 복사해주세요.')
  }

  const saveTime = (id: string, start: number) => {
    onChangePlan({ ...plan, items: sortItems(plan.items.map((i) => (i.id === id ? { ...i, start } : i))) })
    setEditing(null)
    onToast(`${toTime(start)}로 옮겼어요.`)
  }

  return (
    <>
      <ScreenHeader
        title="내일의 시간표"
        actions={
          <>
            <HeaderButton onClick={onRegenerate}>
              <RefreshCw className="size-3.5" aria-hidden="true" />
              다시 짜기
            </HeaderButton>
            <HeaderButton onClick={copy}>
              <Copy className="size-3.5" aria-hidden="true" />
              결과 복사
            </HeaderButton>
          </>
        }
      />

      <div className="flex flex-1 flex-col gap-5 px-5 pb-6 lg:grid lg:grid-cols-[340px_1fr] lg:items-start lg:gap-8 lg:px-8 lg:pb-10">
        <div className="flex flex-col gap-5 lg:sticky lg:top-6">
          <CommentCard comment={comment} fallback={fallbackComment} onToggle={onToggleFallback} />

          {plan.unplaced.length > 0 && (
            <section aria-labelledby="unplaced-title-desktop" className="hidden flex-col gap-2 rounded-2xl p-4 ring-1 ring-dashed ring-input lg:flex">
              <h3 id="unplaced-title-desktop" className="text-sm font-semibold">오늘 못 넣은 일</h3>
              <p className="text-xs text-muted-foreground">빈 시간이 부족해 내일 일정에 넣지 못했어요.</p>
              <ul className="flex flex-wrap gap-1.5">
                {plan.unplaced.map((t) => (
                  <li key={t.id} className="rounded-full bg-secondary px-3 py-1 text-xs">
                    {t.title} <span className="font-mono text-muted-foreground">· {formatDuration(t.duration)}</span>
                  </li>
                ))}
              </ul>
            </section>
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
              disabled={plan.items.length === 0}
              className="h-12 flex-1 rounded-2xl bg-primary text-sm font-semibold text-primary-foreground transition hover:brightness-105 active:scale-[0.99] disabled:opacity-40"
            >
              포커스 시작
            </button>
          </div>
        </div>

        <Timeline key={plan.strategy + plan.items.length} items={plan.items} onEdit={setEditing} />

        {plan.unplaced.length > 0 && (
          <section aria-labelledby="unplaced-title" className="flex flex-col gap-2 rounded-2xl p-4 ring-1 ring-dashed ring-input lg:hidden">
            <h3 id="unplaced-title" className="text-sm font-semibold">오늘 못 넣은 일</h3>
            <p className="text-xs text-muted-foreground">빈 시간이 부족해 내일 일정에 넣지 못했어요.</p>
            <ul className="flex flex-wrap gap-1.5">
              {plan.unplaced.map((t) => (
                <li key={t.id} className="rounded-full bg-secondary px-3 py-1 text-xs">
                  {t.title} <span className="font-mono text-muted-foreground">· {formatDuration(t.duration)}</span>
                </li>
              ))}
            </ul>
          </section>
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
            disabled={plan.items.length === 0}
            className="h-14 flex-1 rounded-2xl bg-primary text-base font-semibold text-primary-foreground transition hover:brightness-105 active:scale-[0.99] disabled:opacity-40"
          >
            포커스 시작
          </button>
        </div>
      </ScreenFooter>

      {editing && (
        <TimeSheet
          item={editing}
          items={plan.items}
          onClose={() => setEditing(null)}
          onSave={(start) => saveTime(editing.id, start)}
        />
      )}
    </>
  )
}

function CommentCard({
  comment,
  fallback,
  onToggle,
}: {
  comment: string
  fallback: boolean
  onToggle: (fallback: boolean) => void
}) {
  return (
    <section aria-label="AI 한 줄 코멘트" className="relative flex flex-col gap-2 rounded-2xl bg-card p-4 ring-1 ring-border">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" aria-hidden="true" />
          AI 한 줄 코멘트
        </span>
        <div role="group" aria-label="코멘트 미리보기 상태" className="flex rounded-full bg-secondary p-0.5 text-[11px]">
          {[
            { label: '정상', value: false },
            { label: '폴백 예시', value: true },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              aria-pressed={fallback === opt.value}
              onClick={() => onToggle(opt.value)}
              className={cn(
                'rounded-full px-2 py-0.5 transition',
                fallback === opt.value ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="size-11 shrink-0 overflow-hidden rounded-full bg-background/70 ring-1 ring-primary/25">
          <ShihTzuMascot className="size-full" label="코멘트를 전하는 시츄" />
        </div>
        <p key={comment} className="text-[15px] leading-relaxed text-pretty animate-in fade-in duration-300">
          {comment}
        </p>
      </div>
    </section>
  )
}

function Timeline({ items, onEdit }: { items: PlanItem[]; onEdit: (item: PlanItem) => void }) {
  let cursor = DAY_START
  return (
    <section aria-label="시간대별 일정">
      <ol className="relative flex flex-col gap-2">
        {items.map((item, i) => {
          const gap = item.start - cursor
          const gapStart = cursor
          cursor = Math.max(cursor, item.start + item.duration)
          return (
            <Fragment key={item.id}>
              {gap >= 10 && <GapRow start={gapStart} minutes={gap} />}
              <TimelineRow item={item} index={i} overlap={hasOverlap(items, item)} onEdit={() => onEdit(item)} />
            </Fragment>
          )
        })}
        {DAY_END - cursor >= 10 && <GapRow start={cursor} minutes={DAY_END - cursor} />}
      </ol>
    </section>
  )
}

function GapRow({ start, minutes }: { start: number; minutes: number }) {
  return (
    <li className="flex items-center gap-3 py-0.5">
      <span className="w-11 shrink-0 font-mono text-[11px] text-muted-foreground/60">{toTime(start)}</span>
      <span className="flex flex-1 items-center gap-2 text-[11px] text-muted-foreground/70">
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
  item: PlanItem
  index: number
  overlap: boolean
  onEdit: () => void
}) {
  const isAuto = item.kind === 'auto'
  const tall = Math.min(Math.max(item.duration / 60, 1), 3)
  return (
    <li
      className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <span className="w-11 shrink-0 pt-3 font-mono text-xs text-muted-foreground">{toTime(item.start)}</span>
      <div
        className={cn(
          'flex flex-1 items-start justify-between gap-3 rounded-2xl px-4 py-3',
          isAuto
            ? 'bg-primary/10 text-foreground ring-1 ring-primary/35 shadow-[0_0_24px_-8px] shadow-primary/40'
            : 'bg-fixed text-fixed-foreground',
        )}
        style={{ minHeight: `${3.25 + (tall - 1) * 1.25}rem` }}
      >
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                isAuto ? 'bg-primary text-primary-foreground' : 'bg-background/40 text-fixed-foreground',
              )}
            >
              {isAuto ? '자동' : '고정'}
            </span>
            {overlap && <span className="text-[10px] font-medium text-destructive">시간 겹침</span>}
          </div>
          <p className={cn('truncate text-[15px] font-medium', isAuto && 'text-foreground')}>{item.title}</p>
          <p className="font-mono text-[11px] opacity-70">
            {toTime(item.start)}–{toTime(item.start + item.duration)} · {formatDuration(item.duration)}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`${item.title} 시간 바꾸기`}
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-current/25 transition hover:bg-background/30"
        >
          <Clock3 className="size-3" aria-hidden="true" />
          시간 바꾸기
        </button>
      </div>
    </li>
  )
}
