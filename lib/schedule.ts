export type Importance = '상' | '중' | '하'
export type Deadline = '오늘' | '내일' | '여유'
export type Strategy = 'priority' | 'short' | 'shuffle'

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

export const DAY_START = 9 * 60
export const DAY_END = 22 * 60

export function toTime(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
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

const DEADLINE_RANK: Record<Deadline, number> = { 오늘: 0, 내일: 1, 여유: 2 }
const IMPORTANCE_RANK: Record<Importance, number> = { 상: 0, 중: 1, 하: 2 }

function orderTasks(tasks: Task[], strategy: Strategy) {
  const list = [...tasks]
  if (strategy === 'short') return list.sort((a, b) => a.duration - b.duration)
  if (strategy === 'shuffle') {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  return list.sort(
    (a, b) =>
      DEADLINE_RANK[a.deadline ?? '여유'] - DEADLINE_RANK[b.deadline ?? '여유'] ||
      (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
      IMPORTANCE_RANK[a.importance ?? '중'] - IMPORTANCE_RANK[b.importance ?? '중'] ||
      b.duration - a.duration,
  )
}

function freeGaps(fixed: FixedEvent[]) {
  const sorted = [...fixed].sort((a, b) => a.start - b.start)
  const gaps: { start: number; end: number }[] = []
  let cursor = DAY_START
  for (const ev of sorted) {
    if (ev.start > cursor) gaps.push({ start: cursor, end: Math.min(ev.start, DAY_END) })
    cursor = Math.max(cursor, ev.end)
  }
  if (cursor < DAY_END) gaps.push({ start: cursor, end: DAY_END })
  return gaps.filter((g) => g.end > g.start)
}

export function buildPlan(fixed: FixedEvent[], tasks: Task[], strategy: Strategy): Plan {
  const gaps = freeGaps(fixed)
  const items: PlanItem[] = fixed.map((f) => ({
    id: f.id,
    kind: 'fixed',
    title: f.title,
    start: f.start,
    duration: f.end - f.start,
  }))
  const unplaced: Task[] = []

  for (const task of orderTasks(tasks, strategy)) {
    const gap = gaps.find((g) => g.end - g.start >= task.duration)
    if (!gap) {
      unplaced.push(task)
      continue
    }
    items.push({ id: task.id, kind: 'auto', title: task.title, start: gap.start, duration: task.duration })
    gap.start += task.duration
  }

  return { items: sortItems(items), unplaced, strategy }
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

export const FALLBACK_COMMENT = '일정 사이 틈새 시간에 할 일을 알맞게 배치했어요.'

export function mockComment(strategy: Strategy) {
  return MOCK_COMMENTS[strategy]
}

export function hasOverlap(items: PlanItem[], target: PlanItem) {
  const end = target.start + target.duration
  return items.some((i) => i.id !== target.id && i.start < end && target.start < i.start + i.duration)
}

export function planToText(plan: Plan, _comment?: string) {
  const lines = ['[하루 스케줄 내비 결과]']
  for (const item of plan.items) {
    const tag = item.kind === 'fixed' ? '고정' : '할일'
    lines.push(`${toTime(item.start)}-${toTime(item.start + item.duration)} [${tag}] ${item.title}`)
  }
  if (plan.unplaced.length) {
    lines.push(`(안 들어간 일: ${plan.unplaced.map((t) => t.title).join(', ')})`)
  }
  return lines.join('\n')
}

export const SAMPLE_FIXED: Omit<FixedEvent, 'id'>[] = [
  { start: 9 * 60, end: 12 * 60, title: '전공수업' },
  { start: 14 * 60, end: 16 * 60, title: '팀플 회의' },
]

export const SAMPLE_TASKS: Omit<Task, 'id'>[] = [
  { title: '과제 PPT 만들기', duration: 60, importance: '상', deadline: '내일' },
  { title: '빨래 돌리기', duration: 30 },
  { title: '영단어 암기', duration: 20, importance: '하' },
  { title: '방 청소', duration: 90 },
]
