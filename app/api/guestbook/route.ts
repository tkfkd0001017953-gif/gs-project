import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

const MAX_NICKNAME_LEN = 15
const MAX_MESSAGE_LEN = 200
const MAX_ENTRIES = 30
const DEFAULT_NICKNAME = '익명의 모몽가'

export interface GuestbookEntry {
  id: string
  nickname: string
  message: string
  createdAt: string
}

interface GlobalWithGuestbook {
  __guestbookFallback?: GuestbookEntry[]
  __guestbookTableReady?: boolean
}

function getMemoryStore(): GuestbookEntry[] {
  const g = globalThis as unknown as GlobalWithGuestbook
  if (!g.__guestbookFallback) {
    g.__guestbookFallback = [
      {
        id: 'welcome-1',
        nickname: '모몽가',
        message: '왔으면 방명록 한 줄 쓰고 가라! 칭찬이면 더 좋고!',
        createdAt: new Date().toISOString(),
      },
    ]
  }
  return g.__guestbookFallback
}

function getDatabaseUrl(): string | null {
  const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL)?.trim()
  return url || null
}

async function ensureGuestbookTable(sql: NeonQueryFunction<false, false>) {
  const g = globalThis as unknown as GlobalWithGuestbook
  if (g.__guestbookTableReady) return

  await sql`
    CREATE TABLE IF NOT EXISTS guestbook (
      id BIGSERIAL PRIMARY KEY,
      nickname VARCHAR(15) NOT NULL DEFAULT '익명의 모몽가',
      message VARCHAR(200) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    CREATE INDEX IF NOT EXISTS guestbook_created_at_idx
      ON guestbook (created_at DESC)
  `
  g.__guestbookTableReady = true
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export async function GET() {
  const dbUrl = getDatabaseUrl()
  if (!dbUrl) {
    return Response.json({
      entries: getMemoryStore().slice(0, MAX_ENTRIES),
      storage: 'memory',
    })
  }

  try {
    const sql = neon(dbUrl)
    await ensureGuestbookTable(sql)
    const rows = (await sql`
      SELECT id, nickname, message, created_at
      FROM guestbook
      ORDER BY created_at DESC
      LIMIT ${MAX_ENTRIES}
    `) as {
      id: string | number
      nickname: string
      message: string
      created_at: string | Date
    }[]

    const entries: GuestbookEntry[] = rows.map((r) => ({
      id: String(r.id),
      nickname: r.nickname || DEFAULT_NICKNAME,
      message: r.message,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }))

    return Response.json({ entries, storage: 'neon' })
  } catch {
    return Response.json({ error: '방명록을 못 불러왔다!' }, { status: 502 })
  }
}

export async function POST(request: Request) {
  let body: { nickname?: unknown; message?: unknown }
  try {
    body = (await request.json()) as { nickname?: unknown; message?: unknown }
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const message = sanitizeText(body.message, MAX_MESSAGE_LEN)
  if (!message) {
    return Response.json({ error: '내용을 한 글자라도 적고 내라!' }, { status: 400 })
  }

  const nickname = sanitizeText(body.nickname, MAX_NICKNAME_LEN) || DEFAULT_NICKNAME
  const dbUrl = getDatabaseUrl()

  if (!dbUrl) {
    const entry: GuestbookEntry = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nickname,
      message,
      createdAt: new Date().toISOString(),
    }
    const store = getMemoryStore()
    store.unshift(entry)
    if (store.length > MAX_ENTRIES) store.length = MAX_ENTRIES
    return Response.json({ entry, storage: 'memory' }, { status: 201 })
  }

  try {
    const sql = neon(dbUrl)
    await ensureGuestbookTable(sql)
    const rows = (await sql`
      INSERT INTO guestbook (nickname, message)
      VALUES (${nickname}, ${message})
      RETURNING id, nickname, message, created_at
    `) as {
      id: string | number
      nickname: string
      message: string
      created_at: string | Date
    }[]

    const created = rows[0]
    if (!created) {
      return Response.json({ error: 'Empty response from Neon DB' }, { status: 502 })
    }

    return Response.json(
      {
        entry: {
          id: String(created.id),
          nickname: created.nickname || DEFAULT_NICKNAME,
          message: created.message,
          createdAt: created.created_at instanceof Date ? created.created_at.toISOString() : String(created.created_at),
        },
        storage: 'neon',
      },
      { status: 201 },
    )
  } catch {
    return Response.json({ error: '저장에 실패했다! 잠시 후 다시 해봐!' }, { status: 502 })
  }
}
