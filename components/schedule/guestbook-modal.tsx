'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Lock, MessageSquareHeart, Pencil, Send, Trash2, X } from 'lucide-react'
import { ChiikawaMascot } from './chiikawa-mascot'

interface GuestbookEntry {
  id: string
  nickname: string
  message: string
  createdAt: string
  hasPin?: boolean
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
  const [storageMode, setStorageMode] = useState<'neon' | 'memory'>('memory')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [nickname, setNickname] = useState('')
  const [pin, setPin] = useState('')
  const [message, setMessage] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editMessage, setEditMessage] = useState('')
  const [editPin, setEditPin] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deletePin, setDeletePin] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)

  const loadEntries = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/guestbook', { cache: 'no-store' })
      if (!res.ok) throw new Error('load failed')
      const data = (await res.json()) as { entries?: GuestbookEntry[]; storage?: 'neon' | 'memory' }
      setEntries(data.entries ?? [])
      setStorageMode(data.storage === 'neon' ? 'neon' : 'memory')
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
        body: JSON.stringify({
          nickname: nickname.trim(),
          message: trimmed,
          pin: pin.trim(),
        }),
      })
      const data = (await res.json()) as { entry?: GuestbookEntry; error?: string }
      if (!res.ok || !data.entry) {
        onToast(data.error ?? '저장에 실패했다!')
        return
      }
      setEntries((prev) => [data.entry!, ...prev].slice(0, 30))
      setMessage('')
      setPin('')
      onToast('방명록 남겼다! 잘했다!')
    } catch {
      onToast('네트워크 오류다! 다시 해봐!')
    } finally {
      setSubmitting(false)
    }
  }

  const startEdit = (item: GuestbookEntry) => {
    setDeletingId(null)
    setDeletePin('')
    setEditingId(item.id)
    setEditMessage(item.message)
    setEditPin('')
  }

  const saveEdit = async (item: GuestbookEntry) => {
    const trimmed = editMessage.trim()
    if (!trimmed) {
      onToast('수정할 내용을 적고 내라!')
      return
    }
    if (item.hasPin && !editPin.trim()) {
      onToast('비밀번호를 입력해라!')
      return
    }
    setBusyId(item.id)
    try {
      const res = await fetch('/api/guestbook', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          message: trimmed,
          pin: editPin.trim(),
        }),
      })
      const data = (await res.json()) as { entry?: GuestbookEntry; error?: string }
      if (!res.ok || !data.entry) {
        onToast(data.error ?? '수정에 실패했다!')
        return
      }
      setEntries((prev) => prev.map((e) => (e.id === item.id ? data.entry! : e)))
      setEditingId(null)
      setEditPin('')
      onToast('방명록 고쳐놨다!')
    } catch {
      onToast('네트워크 오류다! 다시 해봐!')
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async (item: GuestbookEntry) => {
    if (item.hasPin && !deletePin.trim()) {
      onToast('비밀번호를 입력해라!')
      return
    }
    setBusyId(item.id)
    try {
      const res = await fetch('/api/guestbook', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          pin: deletePin.trim(),
        }),
      })
      const data = (await res.json()) as { deletedId?: string; error?: string }
      if (!res.ok) {
        onToast(data.error ?? '삭제에 실패했다!')
        return
      }
      setEntries((prev) => prev.filter((e) => e.id !== item.id))
      setDeletingId(null)
      setDeletePin('')
      onToast('깔끔하게 지웠다!')
    } catch {
      onToast('네트워크 오류다! 다시 해봐!')
    } finally {
      setBusyId(null)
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
                {storageMode === 'neon'
                  ? '아무나 한 줄씩 남기고 가라! (영구 저장 중)'
                  : '미리보기 모드 (Neon DB 연결 시 영구 저장)'}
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
            <label className="sr-only" htmlFor="gb-pin">비밀번호(수정/삭제용)</label>
            <input
              id="gb-pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="비번 (수정/삭제용)"
              maxLength={12}
              className="h-10 w-32 shrink-0 rounded-xl bg-secondary px-3 text-xs text-foreground placeholder:text-muted-foreground ring-1 ring-input outline-none transition focus:ring-2 focus:ring-ring"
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
              {entries.map((item) => {
                const isEditing = editingId === item.id
                const isDeleting = deletingId === item.id
                const isBusy = busyId === item.id

                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1.5 rounded-2xl bg-secondary/75 px-3.5 py-2.5 ring-1 ring-border/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-primary">{item.nickname}</span>
                        {item.hasPin && (
                          <Lock className="size-3 text-muted-foreground" aria-label="비밀번호 설정됨" />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {formatEntryDate(item.createdAt)}
                        </span>
                        <button
                          type="button"
                          aria-label="글 수정"
                          onClick={() => (isEditing ? setEditingId(null) : startEdit(item))}
                          className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground transition hover:bg-card hover:text-foreground"
                        >
                          <Pencil className="size-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="글 삭제"
                          onClick={() => {
                            setEditingId(null)
                            setDeletePin('')
                            setDeletingId(isDeleting ? null : item.id)
                          }}
                          className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-col gap-1.5 pt-1">
                        <input
                          value={editMessage}
                          onChange={(e) => setEditMessage(e.target.value)}
                          maxLength={200}
                          className="h-9 w-full rounded-lg bg-card px-2.5 text-sm text-foreground ring-1 ring-input outline-none focus:ring-2 focus:ring-ring"
                        />
                        <div className="flex items-center gap-1.5">
                          {item.hasPin && (
                            <input
                              type="password"
                              value={editPin}
                              onChange={(e) => setEditPin(e.target.value)}
                              placeholder="비밀번호"
                              maxLength={12}
                              className="h-8 min-w-0 flex-1 rounded-lg bg-card px-2.5 text-xs text-foreground ring-1 ring-input outline-none focus:ring-2 focus:ring-ring"
                            />
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void saveEdit(item)}
                            className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:brightness-95 disabled:opacity-50"
                          >
                            <Check className="size-3" aria-hidden="true" />
                            저장
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="h-8 rounded-lg bg-card px-2.5 text-xs text-muted-foreground ring-1 ring-border transition hover:text-foreground"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed break-words text-foreground">{item.message}</p>
                    )}

                    {isDeleting && (
                      <div className="flex items-center gap-1.5 rounded-xl bg-destructive/10 px-2.5 py-1.5 ring-1 ring-destructive/20">
                        {item.hasPin ? (
                          <input
                            type="password"
                            value={deletePin}
                            onChange={(e) => setDeletePin(e.target.value)}
                            placeholder="비번 입력 후 삭제"
                            maxLength={12}
                            className="h-7 min-w-0 flex-1 rounded-md bg-card px-2 text-xs text-foreground ring-1 ring-input outline-none"
                          />
                        ) : (
                          <span className="flex-1 text-xs font-medium text-destructive">진짜 지울 거냐?</span>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void confirmDelete(item)}
                          className="h-7 rounded-md bg-destructive px-2.5 text-xs font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
                        >
                          삭제
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(null)}
                          className="h-7 rounded-md bg-card px-2 text-xs text-muted-foreground ring-1 ring-border"
                        >
                          취소
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
