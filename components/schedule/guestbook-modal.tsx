'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { MessageSquareHeart, Send, X } from 'lucide-react'
import { ChiikawaMascot } from './chiikawa-mascot'

interface GuestbookEntry {
  id: string
  nickname: string
  message: string
  createdAt: string
}

function formatEntryDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function GuestbookModal({
  onClose,
  onToast,
}: {
  onClose: () => void
  onToast: (message: string) => void
}) {
  const [entries, setEntries] = useState<GuestbookEntry[]>([])
  const [storageMode, setStorageMode] = useState<'supabase' | 'memory'>('memory')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [nickname, setNickname] = useState('')
  const [message, setMessage] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const loadEntries = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/guestbook', { cache: 'no-store' })
      if (!res.ok) throw new Error('load failed')
      const data = (await res.json()) as { entries?: GuestbookEntry[]; storage?: 'supabase' | 'memory' }
      setEntries(data.entries ?? [])
      setStorageMode(data.storage === 'supabase' ? 'supabase' : 'memory')
    } catch {
      onToast('방명록을 못 불러왔다!')
    } finally {
      setLoading(false)
    }
  }, [onToast])

  useEffect(() => {
    void loadEntries()
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loadEntries, onClose])

  const submit = async () => {
    const trimmed = message.trim()
    if (!trimmed) {
      onToast('한 줄이라도 적고 내라!')
      return
    }
    if (submitting) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: nickname.trim(), message: trimmed }),
      })
      const data = (await res.json()) as { entry?: GuestbookEntry; error?: string }
      if (!res.ok || !data.entry) {
        onToast(data.error ?? '저장에 실패했다!')
        return
      }
      setEntries((prev) => [data.entry!, ...prev].slice(0, 30))
      setMessage('')
      onToast('방명록 남겼다! 잘했다!')
    } catch {
      onToast('네트워크 오류다! 다시 해봐!')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-foreground/25 backdrop-blur-xs animate-in fade-in duration-200"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guestbook-title"
        className="relative flex max-h-[85dvh] w-full max-w-[480px] flex-col gap-4 rounded-t-3xl bg-popover px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] ring-1 ring-border shadow-2xl animate-in slide-in-from-bottom duration-300 sm:rounded-3xl sm:p-6 sm:fade-in sm:zoom-in-95 sm:slide-in-from-bottom-0"
      >
        <span className="mx-auto h-1 w-10 rounded-full bg-muted sm:hidden" aria-hidden="true" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-10 shrink-0">
              <ChiikawaMascot mood="comment" className="size-full" label="방명록 반기는 캐릭터" />
            </div>
            <div className="flex flex-col">
              <h2 id="guestbook-title" className="inline-flex items-center gap-1.5 text-base font-bold">
                <MessageSquareHeart className="size-4 text-primary" aria-hidden="true" />
                무기명 방명록
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {storageMode === 'supabase'
                  ? '아무나 한 줄씩 남기고 가라!'
                  : '미리보기 모드 (Supabase 연결 시 영구 저장)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="gb-nickname">닉네임(선택)</label>
            <input
              id="gb-nickname"
              ref={inputRef}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임 (선택 · 익명의 모몽가)"
              maxLength={15}
              className="h-10 min-w-0 flex-1 rounded-xl bg-secondary px-3 text-xs text-foreground placeholder:text-muted-foreground ring-1 ring-input outline-none transition focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex gap-2">
            <label className="sr-only" htmlFor="gb-message">방명록 내용</label>
            <input
              id="gb-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="방명록 한 줄 남겨봐! (최대 200자)"
              maxLength={200}
              className="h-11 min-w-0 flex-1 rounded-xl bg-secondary px-3 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-input outline-none transition focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition hover:brightness-95 disabled:opacity-50"
            >
              <Send className="size-3.5" aria-hidden="true" />
              남기기
            </button>
          </div>
        </form>

        {/* Entries list */}
        <div className="flex min-h-32 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {loading ? (
            <p className="py-8 text-center text-xs text-muted-foreground">불러오는 중이다…</p>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">아직 아무도 안 썼다! 첫 글 주인공 해라!</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {entries.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 rounded-2xl bg-secondary/75 px-3.5 py-2.5 ring-1 ring-border/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary">{item.nickname}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">{formatEntryDate(item.createdAt)}</span>
                  </div>
                  <p className="text-sm leading-relaxed break-words text-foreground">{item.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
