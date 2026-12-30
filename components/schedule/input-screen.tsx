'use client'

import { useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, MessageSquareHeart, Moon, Plus, Trash2, Wand2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DAY_END_PRESETS,
  DEADLINE_OPTIONS,
  INPUT_END,
  INPUT_START,
  PRIORITY_OPTIONS,
  SAMPLE_FIXED_V3,
  SAMPLE_TASKS_V3,
  dateInputValue,
  deadlineToLabel,
  formatDayEndLabel,
  formatDueDate,
  formatDuration,
  formatShortDateLabel,
  formatTimeRange,
  hasFixedOverlap,
  priorityToLabel,
  timeOptions,
  toTimeLabel,
  uid,
  type DayRecord,
  type FixedEventV3,
  type Priority,
  type TaskDeadline,
  type TaskV3,
} from '@/lib/schedule'
import { ScreenFooter, ScreenHeader } from './screen-layout'
import { ChiikawaMascot } from './chiikawa-mascot'
import { MiniCalendar } from './mini-calendar'
import { GuestbookModal } from './guestbook-modal'

const FIELD =
  'h-11 rounded-xl bg-secondary px-3 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-input outline-none transition focus:ring-2 focus:ring-ring'

const TIMES = timeOptions(INPUT_START, INPUT_END, 30)
const QUICK_DURATIONS = [30, 60, 90] as const

function blockImeEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
}

interface Props {
  todayKey: string
  selectedDate: string
  plansByDate: Record<string, DayRecord>
  onSelectDate: (dateKey: string) => void
  fixedEvents: FixedEventV3[]
  tasks: TaskV3[]
  dayEndMin: number
  savedPulse: number
  onChangeFixed: (fixed: FixedEventV3[]) => void
  onChangeTasks: (tasks: TaskV3[]) => void
  onChangeDayEndMin: (dayEndMin: number) => void
  onClearAll: () => void
  onGenerate: () => void
  onToast: (message: string) => void
}

export function InputScreen({
  todayKey,
  selectedDate,
  plansByDate,
  onSelectDate,
  fixedEvents,
  tasks,
  dayEndMin,
  savedPulse,
  onChangeFixed,
  onChangeTasks,
  onChangeDayEndMin,
  onClearAll,
  onGenerate,
  onToast,
}: Props) {
  const [confirmClear, setConfirmClear] = useState(false)
  const [guestbookOpen, setGuestbookOpen] = useState(false)
  const hasAnyItem = fixedEvents.length > 0 || tasks.length > 0

  const fillSample = () => {
    onChangeFixed(SAMPLE_FIXED_V3.map((f) => ({ ...f, id: uid() })))
    onChangeTasks(SAMPLE_TASKS_V3.map((t) => ({ ...t, id: uid() })))
    setConfirmClear(false)
    onToast('예시 채워놨다! 감사해라!')
  }

  const handleConfirmClear = () => {
    onClearAll()
    setConfirmClear(false)
    onToast('싹 다 지워버렸다!')
  }

  return (
    <>
      <ScreenHeader
        title="스케줄 내비"
        actions={
          <div className="flex items-center gap-1.5">
            {hasAnyItem &&
              (confirmClear ? (
                <div
                  role="group"
                  aria-label="전체 지우기 확인"
                  className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-1 text-xs ring-1 ring-destructive/25"
                >
                  <span className="pl-1 font-medium text-destructive">정말 지울까요?</span>
                  <button
                    type="button"
                    onClick={handleConfirmClear}
                    className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold text-white transition hover:brightness-95"
                  >
                    확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-full px-1.5 py-0.5 text-[11px] text-muted-foreground transition hover:text-foreground"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  전체 지우기
                </button>
              ))}
            <button
              type="button"
              onClick={() => setGuestbookOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-accent px-2.5 text-xs font-semibold text-foreground ring-1 ring-border transition hover:brightness-95"
            >
              <MessageSquareHeart className="size-3.5 text-primary" aria-hidden="true" />
              방명록
            </button>
            <span
              key={savedPulse}
              className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground animate-in fade-in duration-500"
            >
              <Check className="size-3 text-primary" aria-hidden="true" />
              저장됨
            </span>
          </div>
        }
      />

      <div className="flex flex-1 flex-col gap-4 px-5 pb-6 lg:gap-5 lg:px-8">
        {/* Hero kept compact (88~104px mascot) so 360x640 shows mascot + copy + fixed input */}
        <section
          aria-label="시츄 환영 배너"
          className="flex items-center gap-3.5 rounded-2xl bg-card p-3.5 ring-1 ring-border shadow-xs sm:gap-4 sm:p-4 lg:gap-5 lg:rounded-3xl lg:p-5"
        >
          <div className="flex size-28 shrink-0 items-center justify-center sm:size-32 lg:size-36">
            <ChiikawaMascot mood="input" className="size-full" label="별 안경을 쓴 모몽가" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex flex-col gap-0.5">
              <p className="text-[15px] font-semibold tracking-tight text-foreground sm:text-base lg:text-lg">
                내일 뭐 할지 어서 적지 못해!
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground text-pretty sm:text-sm">
                귀찮으면 [예시 채우기]라도 당장 눌러!
              </p>
            </div>
            <button
              type="button"
              onClick={fillSample}
              className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary ring-1 ring-primary/35 transition hover:bg-primary/15 lg:px-4 lg:py-2 lg:text-sm"
            >
              <Wand2 className="size-3.5 lg:size-4" aria-hidden="true" />
              예시 채우기
            </button>
          </div>
        </section>

        <MiniCalendar
          todayKey={todayKey}
          selectedDate={selectedDate}
          plansByDate={plansByDate}
          onSelectDate={onSelectDate}
        />

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <FixedSection fixedEvents={fixedEvents} onChange={onChangeFixed} onToast={onToast} />
          <TaskSection tasks={tasks} onChange={onChangeTasks} onToast={onToast} />
        </div>

        <NightEndPresetSection dayEndMin={dayEndMin} onChange={onChangeDayEndMin} />
      </div>

      <ScreenFooter>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:rounded-2xl lg:bg-card lg:p-4 lg:ring-1 lg:ring-border lg:shadow-xs">
          <p className="hidden text-sm text-muted-foreground lg:block">
            {hasAnyItem ? (
              <>
                <span className="font-mono font-semibold text-primary">{formatShortDateLabel(selectedDate)}</span> · 고정 일정{' '}
                <span className="font-mono font-medium text-foreground">{fixedEvents.length}</span>개 · 할 일{' '}
                <span className="font-mono font-medium text-foreground">{tasks.length}</span>개 · 마감{' '}
                <span className="font-mono font-medium text-foreground">{formatDayEndLabel(dayEndMin)}</span>
              </>
            ) : (
              `${formatShortDateLabel(selectedDate)} · 고정 시간표나 할 일을 추가하거나 [예시 채우기]로 바로 확인해보세요.`
            )}
          </p>
          <button
            type="button"
            onClick={onGenerate}
            className="h-14 w-full rounded-2xl bg-primary text-base font-semibold text-primary-foreground shadow-[0_8px_20px_-8px_rgba(221,119,150,0.6)] transition hover:brightness-95 active:scale-[0.99] lg:h-12 lg:w-auto lg:min-w-48 lg:px-8"
          >
            일정 짜기
          </button>
        </div>
      </ScreenFooter>

      {guestbookOpen && <GuestbookModal onClose={() => setGuestbookOpen(false)} onToast={onToast} />}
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

function NightEndPresetSection({
  dayEndMin,
  onChange,
}: {
  dayEndMin: number
  onChange: (value: number) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <section aria-label="오늘 밤 마감 시간" className="rounded-2xl bg-card px-4 py-3 ring-1 ring-border shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="night-end-options"
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <Moon className="size-4 text-primary" aria-hidden="true" />
          오늘 밤 마감 시간
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground ring-1 ring-border">
          마감: {formatDayEndLabel(dayEndMin)}
          <ChevronDown className={cn('size-3.5 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div id="night-end-options" className="mt-3 flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="야간 마감 프리셋">
            {DAY_END_PRESETS.map((preset) => {
              const active = dayEndMin === preset.minutes
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(preset.minutes)}
                  className={cn(
                    'flex h-11 flex-col items-center justify-center rounded-xl text-xs ring-1 transition',
                    active
                      ? 'bg-primary font-semibold text-primary-foreground ring-primary'
                      : 'bg-secondary text-muted-foreground ring-input hover:text-foreground',
                  )}
                >
                  <span>{preset.label}</span>
                  <span className="font-mono text-[11px] opacity-85">{preset.timeLabel}</span>
                </button>
              )
            })}
          </div>
          <p className="text-xs text-muted-foreground">자동 배치는 09:00부터 시작한다!</p>
        </div>
      )}
    </section>
  )
}

function FixedSection({
  fixedEvents,
  onChange,
  onToast,
}: {
  fixedEvents: FixedEventV3[]
  onChange: (fixed: FixedEventV3[]) => void
  onToast: (message: string) => void
}) {
  const [startMin, setStartMin] = useState(9 * 60)
  const [endMin, setEndMin] = useState(10 * 60)
  const [title, setTitle] = useState('')

  const add = () => {
    const trimmed = title.trim()
    if (!trimmed) return onToast('일정명 안 적냐?')
    if (endMin <= startMin) return onToast('종료 시간을 시작보다 늦게 골라라!')
    if (hasFixedOverlap(fixedEvents, { startMin, endMin })) return onToast('그 시간엔 이미 일정 있잖아!')
    onChange([...fixedEvents, { id: uid(), startMin, endMin, title: trimmed }].sort((a, b) => a.startMin - b.startMin))
    setTitle('')
    setStartMin(endMin)
    setEndMin(Math.min(endMin + 60, INPUT_END))
  }

  return (
    <section aria-labelledby="fixed-title" className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border shadow-xs">
      <div id="fixed-title">
        <SectionTitle title="고정 시간표" count={fixedEvents.length} />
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
          <select id="fixed-start" value={startMin} onChange={(e) => setStartMin(Number(e.target.value))} className={cn(FIELD, 'flex-1 font-mono')}>
            {TIMES.slice(0, -1).map((t) => (
              <option key={t} value={t}>{toTimeLabel(t)}</option>
            ))}
          </select>
          <span className="text-muted-foreground" aria-hidden="true">~</span>
          <label className="sr-only" htmlFor="fixed-end">종료 시간</label>
          <select id="fixed-end" value={endMin} onChange={(e) => setEndMin(Number(e.target.value))} className={cn(FIELD, 'flex-1 font-mono')}>
            {TIMES.slice(1).map((t) => (
              <option key={t} value={t}>{toTimeLabel(t)}</option>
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

      {fixedEvents.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {fixedEvents.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-xl bg-fixed px-3 py-2.5 text-fixed-foreground">
              <span className="shrink-0 font-mono text-xs">{formatTimeRange(f.startMin, f.endMin, '–')}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.title}</span>
              <RemoveButton label={`${f.title} 삭제`} onClick={() => onChange(fixedEvents.filter((x) => x.id !== f.id))} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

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
  tasks: TaskV3[]
  onChange: (tasks: TaskV3[]) => void
  onToast: (message: string) => void
}) {
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState('')
  const [showOptions, setShowOptions] = useState(false)
  const [priority, setPriority] = useState<Priority>()
  const [deadline, setDeadline] = useState<TaskDeadline>()
  const [dueDate, setDueDate] = useState('')

  const changeDeadline = (value: TaskDeadline | undefined) => {
    setDeadline(value)
    if (value !== 'relaxed') setDueDate('')
  }

  const add = () => {
    const minutes = Number(duration)
    if (!title.trim()) return onToast('할 일 제목 내놔!')
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 360) return onToast('소요시간은 5~360분으로 적어라!')
    if (dueDate && dueDate < minDueDate()) return onToast('여유 마감일은 모레 이후로 골라!')
    onChange([
      ...tasks,
      {
        id: uid(),
        title: title.trim(),
        duration: minutes,
        priority: priority ?? null,
        deadline: deadline ?? null,
        dueDate: deadline === 'relaxed' && dueDate ? dueDate : undefined,
      },
    ])
    setTitle('')
    setDuration('')
    setPriority(undefined)
    setDeadline(undefined)
    setDueDate('')
  }

  return (
    <section aria-labelledby="task-title" className="flex flex-col gap-3 rounded-2xl bg-card p-4 ring-1 ring-border shadow-xs">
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
            maxLength={40}
            className={cn(FIELD, 'min-w-0 flex-1')}
          />
          <div className="relative w-20">
            <label className="sr-only" htmlFor="task-duration">소요시간(분)</label>
            <input
              id="task-duration"
              type="number"
              inputMode="numeric"
              min={5}
              max={360}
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="빠른 소요시간 선택">
            {QUICK_DURATIONS.map((m) => {
              const active = duration === String(m)
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDuration(String(m))}
                  className={cn(
                    'h-8 rounded-full px-3 text-xs font-medium ring-1 transition',
                    active
                      ? 'bg-primary/15 text-primary ring-primary/40'
                      : 'bg-secondary/60 text-muted-foreground ring-input hover:text-foreground',
                  )}
                >
                  {m}분
                </button>
              )
            })}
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
        </div>

        {showOptions && (
          <div id="task-options" className="flex flex-col gap-2.5 pt-1 animate-in fade-in slide-in-from-top-1 duration-200">
            <ChipGroup label="중요도" options={PRIORITY_OPTIONS} value={priority} onChange={setPriority} />
            <ChipGroup label="마감" options={DEADLINE_OPTIONS} value={deadline} onChange={changeDeadline} />
            {deadline === 'relaxed' && (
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
                  className={cn(FIELD, 'min-w-0 flex-1 py-2 font-mono text-sm')}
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
          {tasks.map((t) => {
            const pLabel = priorityToLabel(t.priority)
            const dLabel = deadlineToLabel(t.deadline)
            return (
              <li key={t.id} className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm">{t.title}</span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">{formatDuration(t.duration)}</span>
                {pLabel && <OptionBadge>중요 {pLabel}</OptionBadge>}
                {dLabel && <OptionBadge>{t.dueDate ? formatDueDate(t.dueDate) : dLabel}</OptionBadge>}
                <RemoveButton label={`${t.title} 삭제`} onClick={() => onChange(tasks.filter((x) => x.id !== t.id))} />
              </li>
            )
          })}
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
  options: { value: T; label: string }[]
  value?: T
  onChange: (v: T | undefined) => void
}) {
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <span className="w-10 text-xs text-muted-foreground">{label}</span>
      <div className="flex gap-1.5">
        {options.map((opt) => {
          const active = value === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : opt.value)}
              className={cn(
                'h-8 rounded-full px-3.5 text-xs font-medium ring-1 transition',
                active
                  ? 'bg-primary text-primary-foreground ring-primary'
                  : 'bg-transparent text-muted-foreground ring-input hover:text-foreground',
              )}
            >
              {opt.label}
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
      className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl bg-foreground px-3.5 text-sm font-medium text-background transition hover:bg-foreground/90"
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
      className="-mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background/60 hover:text-foreground"
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  )
}
