import {
  buildFallbackComment,
  formatDayEndLabel,
  scheduleToCompressedLines,
  type AiCommentCache,
  type ScheduleItem,
  type SortMode,
  type TaskV3,
  type UnscheduledTask,
} from './schedule'

const MAX_LINES = 25
const MAX_BODY_CHARS = 1200
const CLIENT_TIMEOUT_MS = 3000

export interface RequestCommentParams {
  hash: string
  dayEndMin: number
  sortMode: SortMode
  schedule: ScheduleItem[]
  unscheduled: UnscheduledTask[]
  tasks: TaskV3[]
}

/**
 * 압축 포맷으로 POST /api/comment 호출.
 * 빈 배열 / 25개 초과 / 1,200자 초과 요청은 클라이언트에서 사전 차단하고 즉시 조건부 폴백을 반환한다.
 * 429 / 5xx / 3000ms 타임아웃 시 재시도 없이 즉시 폴백으로 전환한다 (PRD §7.2).
 */
export async function requestAiComment(params: RequestCommentParams): Promise<AiCommentCache> {
  const fallback: AiCommentCache = {
    hash: params.hash,
    comment: buildFallbackComment({
      schedule: params.schedule,
      unscheduledCount: params.unscheduled.length,
      sortMode: params.sortMode,
    }),
    source: 'fallback',
  }

  const lines = scheduleToCompressedLines(params.schedule, params.tasks)
  if (lines.length === 0 || lines.length > MAX_LINES) return fallback

  const payload = JSON.stringify({
    sortMode: params.sortMode,
    dayEndLabel: formatDayEndLabel(params.dayEndMin),
    unscheduledCount: params.unscheduled.length,
    lines,
  })
  if (payload.length > MAX_BODY_CHARS) return fallback

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS)

  try {
    const res = await fetch('/api/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      signal: controller.signal,
    })

    if (!res.ok) return fallback
    const data = (await res.json()) as { comment?: unknown; source?: unknown }
    if (typeof data.comment !== 'string' || !data.comment.trim()) return fallback

    return {
      hash: params.hash,
      comment: data.comment.trim(),
      source: data.source === 'gemini' ? 'gemini' : 'fallback',
    }
  } catch {
    return fallback
  } finally {
    clearTimeout(timer)
  }
}
