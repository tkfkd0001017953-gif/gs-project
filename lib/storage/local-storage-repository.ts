import {
  DAY_START,
  INITIAL_APP_STATE,
  INPUT_END,
  type AiCommentCache,
  type AppState,
  type FixedEventV3,
  type ScheduleItem,
  type Screen,
  type SortMode,
  type TaskV3,
  type UnscheduledTask,
} from '@/lib/schedule'
import type { ScheduleRepository } from './types'

export const STORAGE_KEY = 'schedule_navi_mvp_v3'

const VALID_SCREENS = new Set<Screen>(['input', 'result', 'focus'])
const VALID_SORT_MODES = new Set<SortMode>([0, 1, 2])
const VALID_PRIORITIES = new Set(['high', 'medium', 'low'])
const VALID_DEADLINES = new Set(['today', 'tomorrow', 'relaxed'])

function cloneInitialState(): AppState {
  return {
    ...INITIAL_APP_STATE,
    fixedEvents: [],
    tasks: [],
    schedule: [],
    unscheduled: [],
    aiCommentCache: null,
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidFixedEvent(value: unknown): value is FixedEventV3 {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    isFiniteNumber(value.startMin) &&
    isFiniteNumber(value.endMin)
  )
}

function isValidTask(value: unknown): value is TaskV3 {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.title !== 'string' ||
    !isFiniteNumber(value.duration)
  ) {
    return false
  }
  if (value.priority !== undefined && value.priority !== null && (typeof value.priority !== 'string' || !VALID_PRIORITIES.has(value.priority))) {
    return false
  }
  if (value.deadline !== undefined && value.deadline !== null && (typeof value.deadline !== 'string' || !VALID_DEADLINES.has(value.deadline))) {
    return false
  }
  if (value.dueDate !== undefined && typeof value.dueDate !== 'string') {
    return false
  }
  return true
}

function isValidScheduleItem(value: unknown): value is ScheduleItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.refId === 'string' &&
    (value.type === 'fixed' || value.type === 'task') &&
    typeof value.title === 'string' &&
    isFiniteNumber(value.startMin) &&
    isFiniteNumber(value.endMin) &&
    isFiniteNumber(value.duration) &&
    typeof value.done === 'boolean'
  )
}

function isValidUnscheduledTask(value: unknown): value is UnscheduledTask {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    isFiniteNumber(value.duration)
  )
}

function isValidAiCommentCache(value: unknown): value is AiCommentCache | null {
  if (value === null) return true
  return (
    isRecord(value) &&
    typeof value.hash === 'string' &&
    typeof value.comment === 'string' &&
    (value.source === 'gemini' || value.source === 'fallback')
  )
}

export function isValidAppState(value: unknown): value is AppState {
  if (!isRecord(value)) return false
  if (value.version !== 3) return false
  if (typeof value.lastScreen !== 'string' || !VALID_SCREENS.has(value.lastScreen as Screen)) return false
  if (!isFiniteNumber(value.dayEndMin) || value.dayEndMin < DAY_START || value.dayEndMin > INPUT_END) return false
  if (typeof value.sortMode !== 'number' || !VALID_SORT_MODES.has(value.sortMode as SortMode)) return false
  if (!Array.isArray(value.fixedEvents) || !value.fixedEvents.every(isValidFixedEvent)) return false
  if (!Array.isArray(value.tasks) || !value.tasks.every(isValidTask)) return false
  if (!Array.isArray(value.schedule) || !value.schedule.every(isValidScheduleItem)) return false
  if (!Array.isArray(value.unscheduled) || !value.unscheduled.every(isValidUnscheduledTask)) return false
  if (value.aiCommentCache !== undefined && !isValidAiCommentCache(value.aiCommentCache)) return false
  if (value.selectedDate !== undefined && typeof value.selectedDate !== 'string') return false
  if (value.plansByDate !== undefined && !isRecord(value.plansByDate)) return false
  return true
}

/**
 * 파싱 실패 · version !== 3 · 핵심 필드 타입 검증 실패 시 기본 빈 상태로 조용히 복구한다.
 * 또한 배치 결과(schedule)가 비어 있으면 강제로 'input'(S1)으로 복구한다 (PRD §4, §6.3).
 */
export function parseAppState(raw: string | null): AppState {
  if (!raw) return cloneInitialState()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isValidAppState(parsed)) return cloneInitialState()
    return {
      ...parsed,
      lastScreen: parsed.schedule.length === 0 ? 'input' : parsed.lastScreen,
      aiCommentCache: parsed.aiCommentCache ?? null,
    }
  } catch {
    return cloneInitialState()
  }
}

export class LocalStorageScheduleRepository implements ScheduleRepository {
  private readonly key: string

  constructor(key: string = STORAGE_KEY) {
    this.key = key
  }

  async load(): Promise<AppState> {
    if (typeof window === 'undefined') return cloneInitialState()
    try {
      return parseAppState(window.localStorage.getItem(this.key))
    } catch {
      return cloneInitialState()
    }
  }

  async save(state: AppState): Promise<void> {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(this.key, JSON.stringify(state))
    } catch {
      // ignore storage quota / private browsing errors gracefully
    }
  }

  async clear(): Promise<void> {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(this.key)
    } catch {
      // ignore storage errors gracefully
    }
  }
}
