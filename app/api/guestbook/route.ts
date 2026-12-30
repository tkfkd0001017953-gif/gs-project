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

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '')
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim()
  if (!url || !key) return null
  return { url, key }
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export async function GET() {
  const sb = getSupabaseConfig()
  if (!sb) {
    return Response.json({
      entries: getMemoryStore().slice(0, MAX_ENTRIES),
      storage: 'memory',
    })
  }

  try {
    const res = await fetch(
      `${sb.url}/rest/v1/guestbook?select=id,nickname,message,created_at&order=created_at.desc&limit=${MAX_ENTRIES}`,
      {
        headers: {
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`,
        },
        cache: 'no-store',
      },
    )

    if (!res.ok) {
      return Response.json({ error: 'Failed to load guestbook' }, { status: 502 })
    }

    const rows = (await res.json()) as {
      id: string | number
      nickname: string
      message: string
      created_at: string
    }[]

    const entries: GuestbookEntry[] = rows.map((r) => ({
      id: String(r.id),
      nickname: r.nickname || DEFAULT_NICKNAME,
      message: r.message,
      createdAt: r.created_at,
    }))

    return Response.json({ entries, storage: 'supabase' })
  } catch {
    return Response.json({ error: 'Guestbook service unavailable' }, { status: 502 })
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
  const sb = getSupabaseConfig()

  if (!sb) {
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
    const res = await fetch(`${sb.url}/rest/v1/guestbook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
      },
      body: JSON.stringify({ nickname, message }),
    })

    if (!res.ok) {
      return Response.json({ error: '저장에 실패했다! 잠시 후 다시 해봐!' }, { status: 502 })
    }

    const rows = (await res.json()) as {
      id: string | number
      nickname: string
      message: string
      created_at: string
    }[]
    const created = rows[0]
    if (!created) {
      return Response.json({ error: 'Empty response from DB' }, { status: 502 })
    }

    return Response.json(
      {
        entry: {
          id: String(created.id),
          nickname: created.nickname || DEFAULT_NICKNAME,
          message: created.message,
          createdAt: created.created_at,
        },
        storage: 'supabase',
      },
      { status: 201 },
    )
  } catch {
    return Response.json({ error: 'Guestbook service unavailable' }, { status: 502 })
  }
}
