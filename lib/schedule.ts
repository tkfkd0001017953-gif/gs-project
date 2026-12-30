// === v3 Domain Constants ===
export const INPUT_START = 6 * 60 // 06:00 (360)
export const INPUT_END = 28 * 60 // 새벽 04:00 (1680)
export const DAY_START = 9 * 60 // 09:00 (540)
export const DEFAULT_DAY_END = 26 * 60 // 새벽 02:00 (1560)

export const DAY_END_PRESETS = [
  { key: 'midnight', label: '자정', timeLabel: '00:00', minutes: 24 * 60 },
  { key: 'default', label: '기본', timeLabel: '새벽 02:00', minutes: 26 * 60 },
  { key: 'allNight', label: '밤샘', timeLabel: '새벽 04:00', minutes: 28 * 60 },
] as const

export type DayEndMin = (typeof DAY_END_PRESETS)[number]['minutes']
export type SortMode = 0 | 1 | 2 // 0: 큰 돌 먼저, 1: 짧은 일 우선, 2: 유연 셔플
export type Screen = 'input' | 'result' | 'focus'

export type Priority = 'high' | 'medium' | 'low'
export type TaskDeadline = 'today' | 'tomorrow' | 'relaxed'

// Legacy Korean literal unions kept for incremental Phase 2-4 UI migration
export type Importance = '상' | '중' | '하'
export type Deadline = '오늘' | '내일' | '여유'
export type Strategy = 'priority' | 'short' | 'shuffle'

// === v3 Data Schema (PRD §6.3) ===
export interface FixedEventV3 {
  id: string
  title: string
  startMin: number
  endMin: number
}

export interface TaskV3 {
  id: string
  title: string
  duration: number
  priority?: Priority | null
  deadline?: TaskDeadline | null
  dueDate?: string
}

export interface ScheduleItem {
  id: string
  refId: string
  type: 'fixed' | 'task'
  title: string
  startMin: number
  endMin: number
  duration: number
  done: boolean
}

export interface UnscheduledTask {
  id: string
  title: string
  duration: number
}

export interface AiCommentCache {
  hash: string
  comment: string
  source: 'gemini' | 'fallback'
}

export interface DayRecord {
  fixedEvents: FixedEventV3[]
  tasks: TaskV3[]
  dayEndMin: number
  sortMode: SortMode
  schedule: ScheduleItem[]
  unscheduled: UnscheduledTask[]
  aiCommentCache: AiCommentCache | null
}

export interface AppState {
  version: 3
  lastScreen: Screen
  selectedDate?: string // YYYY-MM-DD (Asia/Seoul)
  dayEndMin: number
  sortMode: SortMode
  fixedEvents: FixedEventV3[]
  tasks: TaskV3[]
  schedule: ScheduleItem[]
  unscheduled: UnscheduledTask[]
  aiCommentCache: AiCommentCache | null
  plansByDate?: Record<string, DayRecord>
}

export const INITIAL_APP_STATE: AppState = {
  version: 3,
  lastScreen: 'input',
  dayEndMin: DEFAULT_DAY_END,
  sortMode: 0,
  fixedEvents: [],
  tasks: [],
  schedule: [],
  unscheduled: [],
  aiCommentCache: null,
}

// === Legacy Types (kept until Phase 2-4 migration) ===
export interface FixedEvent {
  id: string
  start: number
  end: number
  title: string
}

export interface Task {
  id: string
  title: string
  duration: number
  importance?: Importance
  deadline?: Deadline
  dueDate?: string
}

export interface PlanItem {
  id: string
  kind: 'fixed' | 'auto'
  title: string
  start: number
  duration: number
}

export interface Plan {
  items: PlanItem[]
  unplaced: Task[]
  strategy: Strategy
}

export const DAY_END = 22 * 60 // Legacy default (replaced by dayEndMin in Phase 2-4)

// === Mapping helpers (Korean UI <-> v3 schema) ===
const IMPORTANCE_TO_PRIORITY: Record<Importance, Priority> = { 상: 'high', 중: 'medium', 하: 'low' }
const DEADLINE_TO_TASK: Record<Deadline, TaskDeadline> = { 오늘: 'today', 내일: 'tomorrow', 여유: 'relaxed' }
const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
const TASK_DEADLINE_RANK: Record<TaskDeadline, number> = { today: 0, tomorrow: 1, relaxed: 2 }
const PRIORITY_LABEL: Record<Priority, Importance> = { high: '상', medium: '중', low: '하' }
const TASK_DEADLINE_LABEL: Record<TaskDeadline, Deadline> = { today: '오늘', tomorrow: '내일', relaxed: '여유' }

export const PRIORITY_OPTIONS: { value: Priority; label: Importance }[] = [
  { value: 'high', label: '상' },
  { value: 'medium', label: '중' },
  { value: 'low', label: '하' },
]

export const DEADLINE_OPTIONS: { value: TaskDeadline; label: Deadline }[] = [
  { value: 'today', label: '오늘' },
  { value: 'tomorrow', label: '내일' },
  { value: 'relaxed', label: '여유' },
]

export function priorityToLabel(priority?: Priority | null): Importance | undefined {
  return priority ? PRIORITY_LABEL[priority] : undefined
}

export function deadlineToLabel(deadline?: TaskDeadline | null): Deadline | undefined {
  return deadline ? TASK_DEADLINE_LABEL[deadline] : undefined
}

// === Time & Date Formatting ===
export function dateInputValue(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatDueDate(value: string) {
  const [, m, d] = value.split('-').map(Number)
  return `${m}/${d}까지`
}

/** 한국 표준시(Asia/Seoul) 기준 오늘 날짜 키 ("YYYY-MM-DD") */
export function kstTodayKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const m = parts.find((p) => p.type === 'month')?.value ?? '01'
  const d = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${y}-${m}-${d}`
}

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토']

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number)
  return {
    year: Number.isFinite(y) ? y : 2026,
    month: Number.isFinite(m) ? m : 1,
    day: Number.isFinite(d) ? d : 1,
  }
}

export function makeDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function formatKoreanDateLabel(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey)
  const weekday = WEEKDAYS_KO[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${month}월 ${day}일 (${weekday})`
}

export function formatShortDateLabel(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey)
  return `${month}.${day}`
}

/** 24시간 내 HH:MM 문자열 (24:00 이상은 00:00부터 순환) */
export function toTime(minutes: number) {
  const normalized = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(normalized / 60)
  const m = normalized % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** 연장 분 표기: 1440 이상은 "새벽 HH:MM" */
export function toTimeLabel(minutes: number) {
  if (minutes >= 1440) return `새벽 ${toTime(minutes)}`
  return toTime(minutes)
}

/** 시간 구간 표기: 같은 새벽 구간에서는 뒤쪽 "새벽" 중복 생략 (예: 새벽 00:00-01:30) */
export function formatTimeRange(startMin: number, endMin: number, separator = '-') {
  const startText = toTimeLabel(startMin)
  const endText = startMin >= 1440 && endMin >= 1440 ? toTime(endMin) : toTimeLabel(endMin)
  return `${startText}${separator}${endText}`
}

export function formatDayEndLabel(dayEndMin: number) {
  const preset = DAY_END_PRESETS.find((p) => p.minutes === dayEndMin)
  return preset ? preset.timeLabel : toTimeLabel(dayEndMin)
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h && m) return `${h}시간 ${m}분`
  if (h) return `${h}시간`
  return `${m}분`
}

export function timeOptions(from: number, to: number, step = 30) {
  const list: number[] = []
  for (let t = from; t <= to; t += step) list.push(t)
  return list
}

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}

// === Overlap & Free-Block Helpers ===
export function intervalsOverlap(startA: number, endA: number, startB: number, endB: number) {
  return startA < endB && startB < endA
}

export function hasFixedOverlap(fixedEvents: FixedEventV3[], candidate: { id?: string; startMin: number; endMin: number }) {
  return fixedEvents.some(
    (ev) => ev.id !== candidate.id && intervalsOverlap(candidate.startMin, candidate.endMin, ev.startMin, ev.endMin),
  )
}

export function hasScheduleOverlap(items: ScheduleItem[], target: { id: string; startMin: number; endMin: number }) {
  return items.some(
    (item) => item.id !== target.id && intervalsOverlap(target.startMin, target.endMin, item.startMin, item.endMin),
  )
}

/** [540, dayEndMin] 구간에서 고정 일정을 클리핑 차감해 빈 블록 목록을 오름차순 반환 */
export function getFreeBlocks(fixedEvents: FixedEventV3[], dayEndMin: number = DEFAULT_DAY_END) {
  const clipped = fixedEvents
    .map((ev) => ({
      startMin: Math.max(DAY_START, ev.startMin),
      endMin: Math.min(dayEndMin, ev.endMin),
    }))
    .filter((ev) => ev.endMin > ev.startMin)
    .sort((a, b) => a.startMin - b.startMin)

  const blocks: { startMin: number; endMin: number }[] = []
  let cursor = DAY_START

  for (const ev of clipped) {
    if (ev.startMin > cursor) blocks.push({ startMin: cursor, endMin: ev.startMin })
    cursor = Math.max(cursor, ev.endMin)
  }
  if (cursor < dayEndMin) blocks.push({ startMin: cursor, endMin: dayEndMin })

  return blocks.filter((b) => b.endMin > b.startMin)
}

// === Sorting & First-Fit Auto Scheduling (PRD §6.1) ===
function compareByDeadlineAndPriority(a: TaskV3, b: TaskV3) {
  const da = a.deadline ? TASK_DEADLINE_RANK[a.deadline] : 3
  const db = b.deadline ? TASK_DEADLINE_RANK[b.deadline] : 3
  if (da !== db) return da - db

  const dueA = a.dueDate ?? '9999'
  const dueB = b.dueDate ?? '9999'
  if (dueA !== dueB) return dueA.localeCompare(dueB)

  const pa = a.priority ? PRIORITY_RANK[a.priority] : 3
  const pb = b.priority ? PRIORITY_RANK[b.priority] : 3
  return pa - pb
}

function shuffleInPlace<T>(arr: T[], random: () => number) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function orderTasksV3(
  tasks: TaskV3[],
  sortMode: SortMode,
  options?: { previousOrderIds?: string[]; random?: () => number },
) {
  const list = [...tasks]
  if (sortMode === 1) {
    return list.sort((a, b) => compareByDeadlineAndPriority(a, b) || a.duration - b.duration)
  }
  if (sortMode === 2) {
    const random = options?.random ?? Math.random
    const prevKey = options?.previousOrderIds?.join(',')
    const urgent = list
      .filter((t) => t.deadline === 'today')
      .sort((a, b) => compareByDeadlineAndPriority(a, b) || b.duration - a.duration)
    const rest = list.filter((t) => t.deadline !== 'today')

    if (rest.length <= 1) return [...urgent, ...rest]

    let candidate = [...urgent, ...shuffleInPlace([...rest], random)]
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!prevKey || candidate.map((t) => t.id).join(',') !== prevKey) break
      candidate = [...urgent, ...shuffleInPlace([...rest], random)]
    }
    return candidate
  }
  return list.sort((a, b) => compareByDeadlineAndPriority(a, b) || b.duration - a.duration)
}

export function sortScheduleItems(items: ScheduleItem[]) {
  return [...items].sort((a, b) => a.startMin - b.startMin || (a.type === 'fixed' ? -1 : 1))
}

export function buildSchedule(
  fixedEvents: FixedEventV3[],
  tasks: TaskV3[],
  sortMode: SortMode,
  dayEndMin: number = DEFAULT_DAY_END,
  options?: { previousSchedule?: ScheduleItem[]; random?: () => number },
): { schedule: ScheduleItem[]; unscheduled: UnscheduledTask[]; sortMode: SortMode } {
  const blocks = getFreeBlocks(fixedEvents, dayEndMin).map((b) => ({ ...b }))
  const schedule: ScheduleItem[] = fixedEvents.map((f) => ({
    id: `fixed-${f.id}`,
    refId: f.id,
    type: 'fixed',
    title: f.title,
    startMin: f.startMin,
    endMin: f.endMin,
    duration: f.endMin - f.startMin,
    done: false,
  }))
  const unscheduled: UnscheduledTask[] = []

  const previousOrderIds = options?.previousSchedule?.filter((i) => i.type === 'task').map((i) => i.refId)
  const ordered = orderTasksV3(tasks, sortMode, { previousOrderIds, random: options?.random })

  for (const task of ordered) {
    const block = blocks.find((b) => b.endMin - b.startMin >= task.duration)
    if (!block) {
      unscheduled.push({ id: task.id, title: task.title, duration: task.duration })
      continue
    }
    schedule.push({
      id: `task-${task.id}`,
      refId: task.id,
      type: 'task',
      title: task.title,
      startMin: block.startMin,
      endMin: block.startMin + task.duration,
      duration: task.duration,
      done: false,
    })
    block.startMin += task.duration
  }

  return {
    schedule: sortScheduleItems(schedule),
    unscheduled,
    sortMode,
  }
}

export function nextSortMode(current: SortMode): SortMode {
  return ((current + 1) % 3) as SortMode
}

/** [시간 바꾸기] 후보: 09:00 ~ (dayEndMin - 소요시간) 범위 내 겹치지 않는 시작 시각 (30분 격자 + 현재 빈 블록 시작) */
export function availableStartOptions(
  schedule: ScheduleItem[],
  target: ScheduleItem,
  dayEndMin: number = DEFAULT_DAY_END,
): number[] {
  const maxStart = dayEndMin - target.duration
  if (maxStart < DAY_START) return []

  const others = schedule.filter((item) => item.id !== target.id)
  const candidateSet = new Set<number>()

  for (let t = DAY_START; t <= maxStart; t += 30) candidateSet.add(t)

  // 다른 일정 사이의 빈 블록 시작 시각도 후보에 포함
  const sortedOthers = [...others]
    .map((item) => ({
      startMin: Math.max(DAY_START, item.startMin),
      endMin: Math.min(dayEndMin, item.endMin),
    }))
    .filter((item) => item.endMin > item.startMin)
    .sort((a, b) => a.startMin - b.startMin)

  let cursor = DAY_START
  for (const ev of sortedOthers) {
    if (ev.startMin - cursor >= target.duration && cursor <= maxStart) candidateSet.add(cursor)
    cursor = Math.max(cursor, ev.endMin)
  }
  if (dayEndMin - cursor >= target.duration && cursor <= maxStart) candidateSet.add(cursor)

  // 현재 시작 시각이 범위 안이면 유지 가능
  if (target.startMin >= DAY_START && target.startMin <= maxStart) candidateSet.add(target.startMin)

  return [...candidateSet]
    .filter((start) => !hasScheduleOverlap(schedule, { id: target.id, startMin: start, endMin: start + target.duration }))
    .sort((a, b) => a - b)
}

// === Hash, Export Text & AI Comment Helpers (PRD §5.2, §6.3, §7.3) ===
export function buildPlanHash(
  dayEndMin: number,
  sortMode: SortMode,
  schedule: ScheduleItem[],
  unscheduled: UnscheduledTask[],
) {
  const summary = schedule
    .map((item) => `${item.startMin}-${item.endMin}${item.type === 'fixed' ? 'F' : 'T'}`)
    .join(',')
  return `${dayEndMin}|${sortMode}|${summary}|U${unscheduled.length}`
}

export function scheduleToCompressedLines(schedule: ScheduleItem[], tasks: TaskV3[] = []) {
  const taskMap = new Map(tasks.map((t) => [t.id, t]))
  return schedule.map((item) => {
    const tag = item.type === 'fixed' ? '고정' : '할일'
    const range = formatTimeRange(item.startMin, item.endMin, '-')
    if (item.type === 'task') {
      const task = taskMap.get(item.refId)
      const pLabel = task?.priority ? PRIORITY_LABEL[task.priority] : undefined
      const dLabel = task?.deadline ? TASK_DEADLINE_LABEL[task.deadline] : undefined
      const meta = [pLabel, dLabel].filter(Boolean).join('/')
      return meta ? `${range} [${tag}] ${item.title} (${meta})` : `${range} [${tag}] ${item.title}`
    }
    return `${range} [${tag}] ${item.title}`
  })
}

export function scheduleToText(schedule: ScheduleItem[], unscheduled: UnscheduledTask[]) {
  const lines = ['[하루 스케줄 내비 결과]']
  for (const item of schedule) {
    const tag = item.type === 'fixed' ? '고정' : '할일'
    lines.push(`${formatTimeRange(item.startMin, item.endMin, '-')} [${tag}] ${item.title}`)
  }
  if (unscheduled.length > 0) {
    lines.push(`(안 들어간 일: ${unscheduled.map((t) => t.title).join(', ')})`)
  }
  return lines.join('\n')
}

/** 조건부 폴백 멘트 6단계 우선순위 (PRD §7.3) */
export function buildFallbackComment(params: {
  schedule: ScheduleItem[]
  unscheduledCount: number
  sortMode: SortMode
}): string {
  const { schedule, unscheduledCount, sortMode } = params
  const hasFixed = schedule.some((i) => i.type === 'fixed')
  const hasTask = schedule.some((i) => i.type === 'task') || unscheduledCount > 0

  if (hasFixed && !hasTask) return '고정 시간표만 시간순으로 딱 정리해줬다!'
  if (!hasFixed && hasTask) return '오전부터 급한 일 순서로 쫙 채워놨다! 어서 해!'
  if (unscheduledCount >= 1) return '빈 시간이 없어서 중요한 거부터 먼저 넣었다!'
  if (sortMode === 1) return '짧은 일부터 해치우게 짰다! 딴짓하지 마!'
  if (schedule.some((i) => i.type === 'task' && i.endMin > 1440)) {
    return '새벽까지 싹 다 채워놨다! 각오해라!'
  }
  return '틈새 시간에 알맞게 넣어줬다! 어서 시작하지 못해!'
}

// === PRD v0.3 Confirmed Sample Data (§5.1) ===
export const SAMPLE_FIXED_V3: Omit<FixedEventV3, 'id'>[] = [
  { startMin: 9 * 60, endMin: 12 * 60, title: '전공수업' },
  { startMin: 14 * 60, endMin: 16 * 60, title: '팀플 회의' },
  { startMin: 18 * 60, endMin: 22 * 60, title: '아르바이트' },
]

export const SAMPLE_TASKS_V3: Omit<TaskV3, 'id'>[] = [
  { title: '과제 PPT 만들기', duration: 90, priority: 'high', deadline: 'today' },
  { title: '전공 기출문제 풀이', duration: 120, priority: 'high', deadline: 'tomorrow' },
  { title: '발표 대본 정리', duration: 120, priority: 'medium', deadline: 'tomorrow' },
  { title: '영단어 암기', duration: 30, priority: 'low', deadline: 'relaxed' },
  { title: '빨래 돌리기', duration: 60, priority: 'low' },
  { title: '방 청소', duration: 90, priority: 'low' },
]

// === Legacy Compatibility Wrappers (removed once Phase 2-4 migrate UI) ===
function toLegacyPlan(
  fixed: FixedEvent[],
  tasks: Task[],
  strategy: Strategy,
): Plan {
  const sortMode: SortMode = strategy === 'short' ? 1 : strategy === 'shuffle' ? 2 : 0
  const fixedV3: FixedEventV3[] = fixed.map((f) => ({ id: f.id, title: f.title, startMin: f.start, endMin: f.end }))
  const taskMap = new Map(tasks.map((t) => [t.id, t]))
  const tasksV3: TaskV3[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    duration: t.duration,
    priority: t.importance ? IMPORTANCE_TO_PRIORITY[t.importance] : undefined,
    deadline: t.deadline ? DEADLINE_TO_TASK[t.deadline] : undefined,
    dueDate: t.dueDate,
  }))
  const built = buildSchedule(fixedV3, tasksV3, sortMode, DAY_END)
  return {
    items: built.schedule.map((i) => ({
      id: i.refId,
      kind: i.type === 'fixed' ? 'fixed' : 'auto',
      title: i.title,
      start: i.startMin,
      duration: i.duration,
    })),
    unplaced: built.unscheduled.map((u) => taskMap.get(u.id) ?? { id: u.id, title: u.title, duration: u.duration }),
    strategy,
  }
}

export function buildPlan(fixed: FixedEvent[], tasks: Task[], strategy: Strategy): Plan {
  return toLegacyPlan(fixed, tasks, strategy)
}

export function sortItems(items: PlanItem[]) {
  return [...items].sort((a, b) => a.start - b.start || (a.kind === 'fixed' ? -1 : 1))
}

export function nextStrategy(current: Strategy): Strategy {
  if (current === 'priority') return 'short'
  if (current === 'short') return 'shuffle'
  return 'priority'
}

const MOCK_COMMENTS: Record<Strategy, string> = {
  priority: '오전과 낮 빈 시간에 급한 일부터 넣었어요.',
  short: '짧은 할 일부터 배치해 빠르게 끝낼 수 있게 했어요.',
  shuffle: '순서를 새로 섞어봤어요. 마음에 드는 구성을 골라보세요.',
}

export const FALLBACK_COMMENT = '틈새 시간에 알맞게 넣어줬다! 어서 시작하지 못해!'

export function mockComment(strategy: Strategy) {
  return MOCK_COMMENTS[strategy]
}

export function hasOverlap(items: PlanItem[], target: PlanItem) {
  return items.some(
    (i) => i.id !== target.id && intervalsOverlap(target.start, target.start + target.duration, i.start, i.start + i.duration),
  )
}

export function planToText(plan: Plan, _comment?: string) {
  const schedule: ScheduleItem[] = plan.items.map((item) => ({
    id: item.id,
    refId: item.id,
    type: item.kind === 'fixed' ? 'fixed' : 'task',
    title: item.title,
    startMin: item.start,
    endMin: item.start + item.duration,
    duration: item.duration,
    done: false,
  }))
  const unscheduled: UnscheduledTask[] = plan.unplaced.map((t) => ({ id: t.id, title: t.title, duration: t.duration }))
  return scheduleToText(schedule, unscheduled)
}

export const SAMPLE_FIXED: Omit<FixedEvent, 'id'>[] = SAMPLE_FIXED_V3.map((f) => ({
  start: f.startMin,
  end: f.endMin,
  title: f.title,
}))

export const SAMPLE_TASKS: Omit<Task, 'id'>[] = SAMPLE_TASKS_V3.map((t) => ({
  title: t.title,
  duration: t.duration,
  importance: t.priority ? PRIORITY_LABEL[t.priority] : undefined,
  deadline: t.deadline ? TASK_DEADLINE_LABEL[t.deadline] : undefined,
}))
