'use client'

import { useState } from 'react'
import { CalendarDays, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDuration, formatTimeRange, type ScheduleItem } from '@/lib/schedule'
import { HeaderButton, ScreenFooter, ScreenHeader } from './screen-layout'
import { ShihTzuMascot } from './shih-tzu-mascot'

interface Props {
  items: ScheduleItem[]
  index: number
  onComplete: () => void
  onShowPlan: () => void
  onRestart: () => void
}

export function FocusScreen({ items, index, onComplete, onShowPlan, onRestart }: Props) {
  const [leaving, setLeaving] = useState(false)
  const total = items.length
  const current = items[index]
  const next = items[index + 1]
  const finished = !current

  const complete = () => {
    if (leaving) return
    setLeaving(true)
    setTimeout(() => {
      onComplete()
      setLeaving(false)
    }, 250)
  }

  return (
    <>
      <ScreenHeader
        title="포커스 모드"
        actions={
          <HeaderButton onClick={onShowPlan}>
            <CalendarDays className="size-3.5" aria-hidden="true" />
            일정표 보기
          </HeaderButton>
        }
      />

      <div className="mx-auto flex w-full flex-1 flex-col gap-6 px-5 pb-6 lg:max-w-2xl lg:px-8">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-muted-foreground" aria-live="polite">
              <span className="text-foreground">{Math.min(index + 1, total)}</span> / {total}
            </span>
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="완료한 일정"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={Math.min(index, total)}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                style={{ width: `${total ? (Math.min(index, total) / total) * 100 : 100}%` }}
              />
            </div>
          </div>
          {!finished && <p className="text-xs text-muted-foreground">차근차근 하나씩 진행 중이에요.</p>}
        </div>

        {finished ? (
          <FinishedState />
        ) : (
          <div className="flex flex-1 flex-col justify-center gap-5">
            <article
              key={current.id}
              aria-label="지금 할 일"
              className={cn(
                'flex flex-col gap-5 rounded-3xl px-6 py-10 transition-all duration-250 animate-in fade-in slide-in-from-bottom-6 zoom-in-95',
                current.type === 'task'
                  ? 'bg-card ring-1 ring-primary/40 shadow-[0_12px_40px_-20px] shadow-primary/35'
                  : 'bg-fixed ring-1 ring-border',
                leaving && '-translate-y-4 scale-95 opacity-0',
              )}
            >
              <span className="text-xs font-medium text-muted-foreground">
                지금 할 일 · {current.type === 'task' ? '할일' : '고정'}
              </span>
              <p className="text-4xl leading-tight font-bold tracking-tight text-balance lg:text-5xl">{current.title}</p>
              <div className="flex flex-wrap items-baseline gap-2 font-mono">
                <span className={cn('text-xl sm:text-2xl', current.type === 'task' ? 'text-primary' : 'text-fixed-foreground')}>
                  {formatTimeRange(current.startMin, current.endMin, ' ~ ')}
                </span>
                <span className="text-sm text-muted-foreground">({formatDuration(current.duration)})</span>
              </div>
              <p className="text-xs text-muted-foreground">지금 예정된 일정 하나에만 집중해보세요.</p>
            </article>

            {next ? (
              <aside aria-label="다음 예정" className="flex items-center gap-3 rounded-2xl bg-card px-4 py-3.5 ring-1 ring-border">
                <span className="shrink-0 text-xs text-muted-foreground">다음</span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground sm:text-sm">
                  {formatTimeRange(next.startMin, next.endMin, '~')}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{next.title}</span>
              </aside>
            ) : (
              <p className="px-1 text-sm text-muted-foreground">마지막 일정입니다.</p>
            )}
          </div>
        )}
      </div>

      <ScreenFooter className="lg:mx-auto lg:w-full lg:max-w-2xl">
        {finished ? (
          <button
            type="button"
            onClick={onRestart}
            className="h-14 w-full rounded-2xl bg-secondary text-base font-semibold ring-1 ring-border transition hover:bg-muted lg:mx-auto lg:block lg:w-auto lg:min-w-60 lg:px-10"
          >
            처음으로 돌아가기
          </button>
        ) : (
          <button
            type="button"
            onClick={complete}
            disabled={leaving}
            className="inline-flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-primary-foreground shadow-sm transition hover:brightness-95 active:scale-[0.99] disabled:opacity-70 lg:mx-auto lg:flex lg:w-auto lg:min-w-64 lg:px-12"
          >
            <Check className="size-5" aria-hidden="true" />
            완료
          </button>
        )}
      </ScreenFooter>
    </>
  )
}

function FinishedState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center animate-in fade-in zoom-in-95 duration-700">
      <div className="relative flex size-32 items-center justify-center rounded-full bg-primary/12 p-1 ring-1 ring-primary/30 shadow-[0_12px_48px_-14px] shadow-primary/40">
        <ShihTzuMascot mood="happy" className="size-full" label="일정 완료를 축하하는 기쁜 시츄" />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-xl font-bold text-balance lg:text-2xl">오늘 일정을 모두 마쳤어요. 고생했어요.</p>
      </div>
    </div>
  )
}
