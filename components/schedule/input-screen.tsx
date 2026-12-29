'use client'

import { useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, Plus, Wand2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  SAMPLE_FIXED,
  SAMPLE_TASKS,
  dateInputValue,
  formatDueDate,
  formatDuration,
  timeOptions,
  toTime,
  uid,
  type Deadline,
  type FixedEvent,
  type Importance,
  type Task,
} from '@/lib/schedule'
import { ScreenFooter, ScreenHeader } from './screen-layout'
import { ShihTzuMascot } from './shih-tzu-mascot'

const FIELD =
  'h-11 rounded-xl bg-secondary px-3 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-input outline-none transition focus:ring-2 focus:ring-ring'

const TIMES = timeOptions(6 * 60, 24 * 60, 30)

function blockImeEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
}

interface Props {
  fixed: FixedEvent[]
  tasks: Task[]
  savedPulse: number
  onChangeFixed: (fixed: FixedEvent[]) => void
  onChangeTasks: (tasks: Task[]) => void
  onGenerate: () => void
  onToast: (message: string) => void
}

export function InputScreen({ fixed, tasks, savedPulse, onChangeFixed, onChangeTasks, onGenerate, onToast }: Props) {
  const fillSample = () => {
    onChangeFixed(SAMPLE_FIXED.map((f) => ({ ...f, id: uid() })))
    onChangeTasks(SAMPLE_TASKS.map((t) => ({ ...t, id: uid() })))
    onToast('예시 일정을 채웠어요.')
  }

  return (
    <>
      <ScreenHeader
        title="스케줄 내비"
        actions={
          <span
            key={savedPulse}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground animate-in fade-in duration-500"
          >
            <Check className="size-3 text-primary" aria-hidden="true" />
            자동 저장됨
          </span>
        }
      />

      <div className="flex flex-1 flex-col gap-5 px-5 pb-6 lg:gap-6 lg:px-8">
        <section
          aria-label="시츄 환영 배너"
          className="flex items-center gap-4 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5 lg:gap-6 lg:rounded-3xl lg:p-6"
        >
          <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-background/70 ring-1 ring-primary/25 shadow-[0_0_32px_-12px] shadow-primary/40 sm:size-24 lg:size-28">
            <ShihTzuMascot className="size-full p-0.5" label="일정 정리를 도와주는 귀여운 시츄" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-[15px] font-semibold tracking-tight text-foreground sm:text-base lg:text-lg">
                내일 시간표와 할 일을 간단히 적어주세요.
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground text-pretty sm:text-sm">
                처음이라면 [예시 채우기]로 바로 확인해보세요.
              </p>
            </div>
            <button
              type="button"
              onClick={fillSample}
              className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-primary ring-1 ring-primary/40 transition hover:bg-primary/10 lg:px-4 lg:py-2.5 lg:text-sm"
            >
              <Wand2 className="size-3.5 lg:size-4" aria-hidden="true" />
              예시 채우기
            </button>
          </div>
        </section>

        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <FixedSection fixed={fixed} onChange={onChangeFixed} onToast={onToast} />
          <TaskSection tasks={tasks} onChange={onChangeTasks} onToast={onToast} />
        </div>
      </div>

      <ScreenFooter>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:rounded-2xl lg:bg-card lg:p-4 lg:ring-1 lg:ring-border">
          <p className="hidden text-sm text-muted-foreground lg:block">
            {fixed.length > 0 || tasks.length > 0 ? (
              <>
                고정 일정 <span className="font-mono font-medium text-foreground">{fixed.length}</span>개 · 할 일{' '}
                <span className="font-mono font-medium text-foreground">{tasks.length}</span>개 준비됐어요.
              </>
            ) : (
              '고정 시간표나 할 일을 추가하거나 "예시 채우기"로 바로 체험해 보세요.'
            )}
          </p>
          <button
            type="button"
            onClick={onGenerate}
            className="h-14 w-full rounded-2xl bg-primary text-base font-semibold text-primary-foreground transition hover:brightness-105 active:scale-[0.99] lg:h-12 lg:w-auto lg:min-w-48 lg:px-8"
          >
            일정 짜기
          </button>
        </div>
      </ScreenFooter>
    </>
  )
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
      {title}
      {count > 0 && <span className="font-mono text-xs font-normal text-muted-foreground">{count}</span>}
    </h2>
  )
}

function FixedSection({
  fixed,
  onChange,
  onToast,
}: {
  fixed: FixedEvent[]
  onChange: (fixed: FixedEvent[]) => void
  onToast: (message: string) => void
}) {
  const [start, setStart] = useState(9 * 60)
  const [end, setEnd] = useState(10 * 60)
  const [title, setTitle] = useState('')

  const add = () => {
    if (!title.trim()) return onToast('일정명을 적어주세요.')
    if (end <= start) return onToast('종료 시간을 시작 시간보다 늦게 골라주세요.')
    onChange([...fixed, { id: uid(), start, end, title: title.trim() }].sort((a, b) => a.start - b.start))
    setTitle('')
    setStart(end)
    setEnd(Math.min(end + 60, 24 * 60))
  }

  return (
    <section aria-labelledby="fixed-title" className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
      <div id="fixed-title">
        <SectionTitle title="고정 시간표" count={fixed.length} />
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="fixed-start">시작 시간</label>
          <select id="fixed-start" value={start} onChange={(e) => setStart(Number(e.target.value))} className={cn(FIELD, 'flex-1 font-mono')}>
            {TIMES.slice(0, -1).map((t) => (
              <option key={t} value={t}>{toTime(t)}</option>
            ))}
          </select>
          <span className="text-muted-foreground" aria-hidden="true">~</span>
          <label className="sr-only" htmlFor="fixed-end">종료 시간</label>
          <select id="fixed-end" value={end} onChange={(e) => setEnd(Number(e.target.value))} className={cn(FIELD, 'flex-1 font-mono')}>
            {TIMES.slice(1).map((t) => (
              <option key={t} value={t}>{toTime(t)}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="fixed-name">일정명</label>
          <input
            id="fixed-name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={blockImeEnter}
            placeholder="일정명 (예: 전공수업)"
            maxLength={30}
            className={cn(FIELD, 'min-w-0 flex-1')}
          />
          <AddButton />
        </div>
      </form>

      {fixed.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {fixed.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-xl bg-fixed px-3 py-2.5 text-fixed-foreground">
              <span className="font-mono text-xs">{toTime(f.start)}–{toTime(f.end)}</span>
              <span className="min-w-0 flex-1 truncate text-sm">{f.title}</span>
              <RemoveButton label={`${f.title} 삭제`} onClick={() => onChange(fixed.filter((x) => x.id !== f.id))} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const IMPORTANCE: Importance[] = ['상', '중', '하']
const DEADLINES: Deadline[] = ['오늘', '내일', '여유']

function minDueDate() {
  const date = new Date()
  date.setDate(date.getDate() + 2)
  return dateInputValue(date)
}

function TaskSection({
  tasks,
  onChange,
  onToast,
}: {
  tasks: Task[]
  onChange: (tasks: Task[]) => void
  onToast: (message: string) => void
}) {
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState('')
  const [showOptions, setShowOptions] = useState(false)
  const [importance, setImportance] = useState<Importance>()
  const [deadline, setDeadline] = useState<Deadline>()
  const [dueDate, setDueDate] = useState('')

  const changeDeadline = (value: Deadline | undefined) => {
    setDeadline(value)
    if (value !== '여유') setDueDate('')
  }

  const add = () => {
    const minutes = Number(duration)
    if (!title.trim()) return onToast('할 일 제목을 적어주세요.')
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 600) return onToast('소요시간은 5~600분으로 적어주세요.')
    if (dueDate && dueDate < minDueDate()) return onToast('여유 마감일은 모레 이후로 골라주세요.')
    onChange([
      ...tasks,
      {
        id: uid(),
        title: title.trim(),
        duration: minutes,
        importance,
        deadline,
        dueDate: deadline === '여유' && dueDate ? dueDate : undefined,
      },
    ])
    setTitle('')
    setDuration('')
    setImportance(undefined)
    setDeadline(undefined)
    setDueDate('')
  }

  return (
    <section aria-labelledby="task-title" className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border">
      <div id="task-title">
        <SectionTitle title="할 일 목록" count={tasks.length} />
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="task-name">할 일 제목</label>
          <input
            id="task-name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={blockImeEnter}
            placeholder="할 일 (예: 과제 PPT)"
            maxLength={30}
            className={cn(FIELD, 'min-w-0 flex-1')}
          />
          <div className="relative w-20">
            <label className="sr-only" htmlFor="task-duration">소요시간(분)</label>
            <input
              id="task-duration"
              type="number"
              inputMode="numeric"
              min={5}
              max={600}
              step={5}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="30"
              className={cn(FIELD, 'w-full pr-7 font-mono [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none')}
            />
            <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">분</span>
          </div>
          <AddButton />
        </div>

        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          aria-expanded={showOptions}
          aria-controls="task-options"
          className="inline-flex w-fit items-center gap-1 py-1 text-xs text-muted-foreground transition hover:text-foreground"
        >
          선택 옵션
          <ChevronDown className={cn('size-3.5 transition-transform', showOptions && 'rotate-180')} aria-hidden="true" />
        </button>

        {showOptions && (
          <div id="task-options" className="flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
            <ChipGroup label="중요도" options={IMPORTANCE} value={importance} onChange={setImportance} />
            <ChipGroup label="마감" options={DEADLINES} value={deadline} onChange={changeDeadline} />
            {deadline === '여유' && (
              <div className="flex items-center gap-2 pl-12 animate-in fade-in slide-in-from-top-1 duration-200">
                <label htmlFor="task-due-date" className="shrink-0 text-xs text-muted-foreground">
                  마감일 직접 선택
                </label>
                <input
                  id="task-due-date"
                  type="date"
                  min={minDueDate()}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={cn(FIELD, 'min-w-0 flex-1 py-2 font-mono text-sm [color-scheme:dark]')}
                />
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="shrink-0 py-1 text-xs text-muted-foreground transition hover:text-foreground"
                  >
                    지우기
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </form>

      {tasks.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate text-sm">{t.title}</span>
              <span className="font-mono text-xs text-muted-foreground">{formatDuration(t.duration)}</span>
              {t.importance && <OptionBadge>중요 {t.importance}</OptionBadge>}
              {t.deadline && <OptionBadge>{t.dueDate ? formatDueDate(t.dueDate) : t.deadline}</OptionBadge>}
              <RemoveButton label={`${t.title} 삭제`} onClick={() => onChange(tasks.filter((x) => x.id !== t.id))} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: T[]
  value?: T
  onChange: (v: T | undefined) => void
}) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <span className="w-10 text-xs text-muted-foreground">{label}</span>
      <div className="flex gap-1.5">
        {options.map((opt) => {
          const active = value === opt
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : opt)}
              className={cn(
                'h-8 rounded-full px-3.5 text-xs font-medium ring-1 transition',
                active
                  ? 'bg-primary text-primary-foreground ring-primary'
                  : 'bg-transparent text-muted-foreground ring-input hover:text-foreground',
              )}
            >
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function OptionBadge({ children }: { children: React.ReactNode }) {
  return <span className="shrink-0 rounded-md bg-primary/12 px-1.5 py-0.5 text-[11px] font-medium text-primary">{children}</span>
}

function AddButton() {
  return (
    <button
      type="submit"
      className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl bg-foreground/90 px-3.5 text-sm font-medium text-background transition hover:bg-foreground"
    >
      <Plus className="size-4" aria-hidden="true" />
      추가
    </button>
  )
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="-mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background/40 hover:text-foreground"
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  )
}
