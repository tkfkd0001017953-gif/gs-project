import { type SortMode } from '@/lib/schedule'

const MAX_LINES = 25
const MAX_BODY_CHARS = 1200
const GEMINI_TIMEOUT_MS = 3000
const DEFAULT_MODEL = 'gemini-2.5-flash-lite'

const SYSTEM_PROMPT =
  '한국어 1~2문장(60자 이내)으로 일정 배치 이유만 담백하게 답하세요. 따옴표, 마크다운, 잔소리, 과장은 쓰지 마세요.'

interface CommentRequestBody {
  sortMode?: unknown
  dayEndLabel?: unknown
  unscheduledCount?: unknown
  lines?: unknown
}

function isOriginAllowed(origin: string | null, requestUrl: string): boolean {
  if (!origin) return true

  let parsedOrigin: URL
  try {
    parsedOrigin = new URL(origin)
  } catch {
    return false
  }

  // Same-origin requests are always allowed
  try {
    if (parsedOrigin.origin === new URL(requestUrl).origin) return true
  } catch {
    // continue checking allowlist
  }

  // Allow Vercel Preview deployments (*.vercel.app over HTTPS)
  if (parsedOrigin.protocol === 'https:' && parsedOrigin.hostname.endsWith('.vercel.app')) {
    return true
  }

  const configured = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)

  if (configured.includes(parsedOrigin.origin)) return true

  // Allow localhost in development
  if (
    process.env.NODE_ENV !== 'production' &&
    (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1')
  ) {
    return true
  }

  return false
}

function serverFallbackComment(sortMode: SortMode, unscheduledCount: number, lines: string[]): string {
  const hasFixed = lines.some((l) => l.includes('[고정]'))
  const hasTask = lines.some((l) => l.includes('[할일]')) || unscheduledCount > 0

  if (hasFixed && !hasTask) return '등록한 고정 시간표를 시간순으로 깔끔하게 정리했어요.'
  if (!hasFixed && hasTask) return '오전부터 우선순위 순서대로 할 일을 차근차근 배치했어요.'
  if (unscheduledCount >= 1) return '빈 시간이 부족해 마감·중요도가 높은 일정부터 채웠어요.'
  if (sortMode === 1) return '짧은 할 일부터 배치해 빠르게 끝낼 수 있게 했어요.'
  if (lines.some((l) => l.includes('[할일]') && l.includes('새벽'))) {
    return '저녁과 밤 빈 시간까지 활용해 남은 할 일을 이어서 넣었어요.'
  }
  return '일정 사이 틈새 시간에 할 일을 알맞게 배치했어요.'
}

function normalizeSortMode(value: unknown): SortMode {
  return value === 1 || value === 2 ? value : 0
}

function sanitizeComment(raw: string): string {
  return raw
    .replace(/[`*_#>"'“”‘’]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (!isOriginAllowed(origin, request.url)) {
    return Response.json({ error: 'Forbidden origin' }, { status: 403 })
  }

  let rawText = ''
  try {
    rawText = await request.text()
  } catch {
    return Response.json(
      { comment: '일정 사이 틈새 시간에 할 일을 알맞게 배치했어요.', source: 'fallback' },
      { status: 200 },
    )
  }

  if (!rawText || rawText.length > MAX_BODY_CHARS) {
    return Response.json({ error: 'Payload exceeds limit' }, { status: 400 })
  }

  let body: CommentRequestBody
  try {
    body = JSON.parse(rawText) as CommentRequestBody
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const lines = Array.isArray(body.lines)
    ? body.lines.filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
    : []
  if (lines.length === 0 || lines.length > MAX_LINES) {
    return Response.json({ error: 'Invalid lines count' }, { status: 400 })
  }

  const sortMode = normalizeSortMode(body.sortMode)
  const unscheduledCount =
    typeof body.unscheduledCount === 'number' && Number.isFinite(body.unscheduledCount) && body.unscheduledCount >= 0
      ? Math.floor(body.unscheduledCount)
      : 0
  const dayEndLabel = typeof body.dayEndLabel === 'string' ? body.dayEndLabel.slice(0, 20) : '새벽 02:00'

  const fallback = serverFallbackComment(sortMode, unscheduledCount, lines)
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    return Response.json({ comment: fallback, source: 'fallback' }, { status: 200 })
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  const sortLabel = sortMode === 1 ? '짧은 일 우선' : sortMode === 2 ? '유연 셔플' : '큰 돌 먼저'
  const userPrompt = [
    `정렬: ${sortLabel}`,
    `마감: ${dayEndLabel}`,
    `못 넣은 일: ${unscheduledCount}건`,
    '일정:',
    ...lines,
  ].join('\n')

  const generationConfig: Record<string, unknown> = {
    maxOutputTokens: 150,
    temperature: 0.4,
  }
  if (model.includes('2.5')) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig,
      }),
      signal: controller.signal,
    })

    // Step 4 guard: Fail-fast on 429 / 5xx / non-OK — never retry
    if (!res.ok) {
      return Response.json({ comment: fallback, source: 'fallback' }, { status: 200 })
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join(' ')
      .trim()
    const cleaned = text ? sanitizeComment(text) : ''

    if (!cleaned) {
      return Response.json({ comment: fallback, source: 'fallback' }, { status: 200 })
    }

    return Response.json({ comment: cleaned, source: 'gemini' }, { status: 200 })
  } catch {
    return Response.json({ comment: fallback, source: 'fallback' }, { status: 200 })
  } finally {
    clearTimeout(timeout)
  }
}
