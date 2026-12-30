import { createHash } from 'node:crypto'
import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

const MAX_NICKNAME_LEN = 15
const MAX_MESSAGE_LEN = 200
const MAX_PIN_LEN = 12
const MAX_ENTRIES = 30
const DEFAULT_NICKNAME = '익명의 모몽가'

export interface GuestbookEntry {
  id: string
  nickname: string
  message: string
  createdAt: string
  hasPin: boolean
}

interface MemoryEntry extends GuestbookEntry {
  pinHash: string | null
}

interface GlobalWithGuestbook {
  __guestbookFallback?: MemoryEntry[]
  __guestbookTableReady?: boolean
}

function getMemoryStore(): MemoryEntry[] {
  const g = globalThis as unknown as GlobalWithGuestbook
  if (!g.__guestbookFallback) {
    g.__guestbookFallback = [
      {
        id: 'welcome-1',
        nickname: '모몽가',
        message: '왔으면 방명록 한 줄 쓰고 가라! 칭찬이면 더 좋고!',
        createdAt: new Date().toISOString(),
        hasPin: false,
        pinHash: null,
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
      pin_hash TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    ALTER TABLE guestbook
      ADD COLUMN IF NOT EXISTS pin_hash TEXT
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

function hashPin(rawPin: unknown): string | null {
  if (typeof rawPin !== 'string') return null
  const trimmed = rawPin.trim().slice(0, MAX_PIN_LEN)
  if (!trimmed) return null
  return createHash('sha256').update(`gs-guestbook:${trimmed}`).digest('hex')
}

function toPublicEntry(row: {
  id: string | number
  nickname: string
  message: string
  pin_hash?: string | null
  created_at: string | Date
}): GuestbookEntry {
  return {
    id: String(row.id),
    nickname: row.nickname || DEFAULT_NICKNAME,
    message: row.message,
    hasPin: Boolean(row.pin_hash),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }
}

export async function GET() {
  const dbUrl = getDatabaseUrl()
  if (!dbUrl) {
    const entries: GuestbookEntry[] = getMemoryStore()
      .slice(0, MAX_ENTRIES)
      .map(({ pinHash: _pinHash, ...rest }) => rest)
    return Response.json({ entries, storage: 'memory' })
  }

  try {
    const sql = neon(dbUrl)
    await ensureGuestbookTable(sql)
    const rows = (await sql`
      SELECT id, nickname, message, pin_hash, created_at
      FROM guestbook
      ORDER BY created_at DESC
      LIMIT ${MAX_ENTRIES}
    `) as {
      id: string | number
      nickname: string
      message: string
      pin_hash: string | null
      created_at: string | Date
    }[]

    return Response.json({
      entries: rows.map(toPublicEntry),
      storage: 'neon',
    })
  } catch {
    return Response.json({ error: '방명록을 못 불러왔다!' }, { status: 502 })
  }
}

export async function POST(request: Request) {
  let body: { nickname?: unknown; message?: unknown; pin?: unknown }
  try {
    body = (await request.json()) as { nickname?: unknown; message?: unknown; pin?: unknown }
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const message = sanitizeText(body.message, MAX_MESSAGE_LEN)
  if (!message) {
    return Response.json({ error: '내용을 한 글자라도 적고 내라!' }, { status: 400 })
  }

  const nickname = sanitizeText(body.nickname, MAX_NICKNAME_LEN) || DEFAULT_NICKNAME
  const pinHash = hashPin(body.pin)
  const dbUrl = getDatabaseUrl()

  if (!dbUrl) {
    const entry: MemoryEntry = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nickname,
      message,
      createdAt: new Date().toISOString(),
      hasPin: Boolean(pinHash),
      pinHash,
    }
    const store = getMemoryStore()
    store.unshift(entry)
    if (store.length > MAX_ENTRIES) store.length = MAX_ENTRIES
    const { pinHash: _pinHash, ...pub } = entry
    return Response.json({ entry: pub, storage: 'memory' }, { status: 201 })
  }

  try {
    const sql = neon(dbUrl)
    await ensureGuestbookTable(sql)
    const rows = (await sql`
      INSERT INTO guestbook (nickname, message, pin_hash)
      VALUES (${nickname}, ${message}, ${pinHash})
      RETURNING id, nickname, message, pin_hash, created_at
    `) as {
      id: string | number
      nickname: string
      message: string
      pin_hash: string | null
      created_at: string | Date
    }[]

    const created = rows[0]
    if (!created) {
      return Response.json({ error: 'Empty response from Neon DB' }, { status: 502 })
    }

    return Response.json(
      {
        entry: toPublicEntry(created),
        storage: 'neon',
      },
      { status: 201 },
    )
  } catch {
    return Response.json({ error: '저장에 실패했다! 잠시 후 다시 해봐!' }, { status: 502 })
  }
}

export async function PATCH(request: Request) {
  let body: { id?: unknown; nickname?: unknown; message?: unknown; pin?: unknown }
  try {
    body = (await request.json()) as { id?: unknown; nickname?: unknown; message?: unknown; pin?: unknown }
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const id = typeof body.id === 'string' ? body.id.trim() : ''
  const message = sanitizeText(body.message, MAX_MESSAGE_LEN)
  if (!id) return Response.json({ error: '수정할 글 ID가 없다!' }, { status: 400 })
  if (!message) return Response.json({ error: '내용을 한 글자라도 적고 내라!' }, { status: 400 })

  const nextNickname = sanitizeText(body.nickname, MAX_NICKNAME_LEN)
  const providedPinHash = hashPin(body.pin)
  const dbUrl = getDatabaseUrl()

  if (!dbUrl) {
    const store = getMemoryStore()
    const target = store.find((item) => item.id === id)
    if (!target) return Response.json({ error: '이미 지워졌거나 없는 글이다!' }, { status: 404 })
    if (target.pinHash && target.pinHash !== providedPinHash) {
      return Response.json({ error: '비밀번호가 틀렸다!' }, { status: 403 })
    }
    target.message = message
    if (nextNickname) target.nickname = nextNickname
    const { pinHash: _pinHash, ...pub } = target
    return Response.json({ entry: pub, storage: 'memory' })
  }

  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return Response.json({ error: '잘못된 글 ID다!' }, { status: 400 })
  }

  try {
    const sql = neon(dbUrl)
    await ensureGuestbookTable(sql)
    const found = (await sql`
      SELECT id, nickname, message, pin_hash, created_at
      FROM guestbook
      WHERE id = ${numericId}
      LIMIT 1
    `) as {
      id: number
      nickname: string
      message: string
      pin_hash: string | null
      created_at: string | Date
    }[]

    const target = found[0]
    if (!target) return Response.json({ error: '이미 지워졌거나 없는 글이다!' }, { status: 404 })
    if (target.pin_hash && target.pin_hash !== providedPinHash) {
      return Response.json({ error: '비밀번호가 틀렸다!' }, { status: 403 })
    }

    const updatedNickname = nextNickname || target.nickname
    const updatedRows = (await sql`
      UPDATE guestbook
      SET nickname = ${updatedNickname}, message = ${message}
      WHERE id = ${numericId}
      RETURNING id, nickname, message, pin_hash, created_at
    `) as {
      id: number
      nickname: string
      message: string
      pin_hash: string | null
      created_at: string | Date
    }[]

    return Response.json({
      entry: toPublicEntry(updatedRows[0]),
      storage: 'neon',
    })
  } catch {
    return Response.json({ error: '수정에 실패했다! 잠시 후 다시 해봐!' }, { status: 502 })
  }
}

export async function DELETE(request: Request) {
  let body: { id?: unknown; pin?: unknown }
  try {
    body = (await request.json()) as { id?: unknown; pin?: unknown }
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!id) return Response.json({ error: '삭제할 글 ID가 없다!' }, { status: 400 })

  const providedPinHash = hashPin(body.pin)
  const dbUrl = getDatabaseUrl()

  if (!dbUrl) {
    const store = getMemoryStore()
    const idx = store.findIndex((item) => item.id === id)
    if (idx === -1) return Response.json({ error: '이미 지워졌거나 없는 글이다!' }, { status: 404 })
    if (store[idx].pinHash && store[idx].pinHash !== providedPinHash) {
      return Response.json({ error: '비밀번호가 틀렸다!' }, { status: 403 })
    }
    store.splice(idx, 1)
    return Response.json({ deletedId: id, storage: 'memory' })
  }

  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return Response.json({ error: '잘못된 글 ID다!' }, { status: 400 })
  }

  try {
    const sql = neon(dbUrl)
    await ensureGuestbookTable(sql)
    const found = (await sql`
      SELECT id, pin_hash
      FROM guestbook
      WHERE id = ${numericId}
      LIMIT 1
    `) as { id: number; pin_hash: string | null }[]

    const target = found[0]
    if (!target) return Response.json({ error: '이미 지워졌거나 없는 글이다!' }, { status: 404 })
    if (target.pin_hash && target.pin_hash !== providedPinHash) {
      return Response.json({ error: '비밀번호가 틀렸다!' }, { status: 403 })
    }

    await sql`DELETE FROM guestbook WHERE id = ${numericId}`
    return Response.json({ deletedId: id, storage: 'neon' })
  } catch {
    return Response.json({ error: '삭제에 실패했다! 잠시 후 다시 해봐!' }, { status: 502 })
  }
}
