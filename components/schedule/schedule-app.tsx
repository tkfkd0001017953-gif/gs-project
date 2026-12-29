'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_DAY_END,
  INITIAL_APP_STATE,
  buildFallbackComment,
  buildPlanHash,
  buildSchedule,
  nextSortMode,
  type AppState,
  type FixedEventV3,
  type ScheduleItem,
  type Screen,
  type TaskV3,
} from '@/lib/schedule'
import { scheduleRepository } from '@/lib/storage'
import { requestAiComment } from '@/lib/ai-comment'
import { StepIndicator } from './step-indicator'
import { Toast } from './toast'
import { InputScreen } from './input-screen'
import { ResultScreen } from './result-screen'
import { FocusScreen } from './focus-screen'

export function ScheduleApp() {
  const [state, setState] = useState<AppState>(INITIAL_APP_STATE)
  const [hydrated, setHydrated] = useState(false)
  const [fallbackPreview, setFallbackPreview] = useState(false)
  const [commentLoading, setCommentLoading] = useState(false)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [savedPulse, setSavedPulse] = useState(0)
  const firstSave = useRef(true)
  const commentRequestId = useRef(0)

  useEffect(() => {
    let active = true
    void scheduleRepository.load().then((loaded) => {
      if (!active) return
      setState(loaded)
      setHydrated(true)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    void scheduleRepository.save(state)
    if (firstSave.current) {
      firstSave.current = false
      return
    }
    setSavedPulse((n) => n + 1)
  }, [state, hydrated])

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message })
  }, [])

  const update = useCallback((patch: Partial<AppState>) => {
    setState((s) => ({ ...s, ...patch }))
  }, [])

  const goTo = (lastScreen: Screen) => {
    update({ lastScreen })
    window.scrollTo({ top: 0 })
  }

  const focusIndex = useMemo(() => {
    const idx = state.schedule.findIndex((item) => !item.done)
    return idx === -1 ? state.schedule.length : idx
  }, [state.schedule])

  const handleChangeFixed = (fixedEvents: FixedEventV3[]) => {
    update({ fixedEvents })
  }

  const handleChangeTasks = (tasks: TaskV3[]) => {
    update({ tasks })
  }

  const handleChangeDayEndMin = (dayEndMin: number) => {
    update({ dayEndMin })
  }

  const handleClearAll = () => {
    void scheduleRepository.clear()
    setState({
      ...INITIAL_APP_STATE,
      dayEndMin: state.dayEndMin || DEFAULT_DAY_END,
      fixedEvents: [],
      tasks: [],
      schedule: [],
      unscheduled: [],
      aiCommentCache: null,
    })
  }

  const fetchCommentIfNeeded = useCallback(
    (params: {
      hash: string
      dayEndMin: number
      sortMode: AppState['sortMode']
      schedule: ScheduleItem[]
      unscheduled: AppState['unscheduled']
      tasks: TaskV3[]
    }) => {
      const requestId = ++commentRequestId.current
      setCommentLoading(true)
      void requestAiComment(params).then((result) => {
        if (commentRequestId.current !== requestId) return
        setState((s) => ({ ...s, aiCommentCache: result }))
        setCommentLoading(false)
      })
    },
    [],
  )

  const generate = () => {
    if (!state.fixedEvents.length && !state.tasks.length) {
      showToast('일정이나 할 일을 1개 이상 입력해주세요.')
      return
    }
    const built = buildSchedule(state.fixedEvents, state.tasks, 0, state.dayEndMin)
    const hash = buildPlanHash(state.dayEndMin, built.sortMode, built.schedule, built.unscheduled)
    const cached = state.aiCommentCache?.hash === hash ? state.aiCommentCache : null
    update({
      sortMode: built.sortMode,
      schedule: built.schedule,
      unscheduled: built.unscheduled,
      lastScreen: 'result',
      aiCommentCache: cached,
    })
    if (!cached) {
      fetchCommentIfNeeded({
        hash,
        dayEndMin: state.dayEndMin,
        sortMode: built.sortMode,
        schedule: built.schedule,
        unscheduled: built.unscheduled,
        tasks: state.tasks,
      })
    } else {
      setCommentLoading(false)
    }
    window.scrollTo({ top: 0 })
  }

  const regenerate = () => {
    if (!state.schedule.length && !state.unscheduled.length) return
    const sortMode = nextSortMode(state.sortMode)
    const built = buildSchedule(state.fixedEvents, state.tasks, sortMode, state.dayEndMin, {
      previousSchedule: state.schedule,
    })
    const hash = buildPlanHash(state.dayEndMin, built.sortMode, built.schedule, built.unscheduled)
    const cached = state.aiCommentCache?.hash === hash ? state.aiCommentCache : null
    update({
      sortMode: built.sortMode,
      schedule: built.schedule,
      unscheduled: built.unscheduled,
      aiCommentCache: cached,
    })
    if (!cached) {
      fetchCommentIfNeeded({
        hash,
        dayEndMin: state.dayEndMin,
        sortMode: built.sortMode,
        schedule: built.schedule,
        unscheduled: built.unscheduled,
        tasks: state.tasks,
      })
    } else {
      setCommentLoading(false)
    }
    showToast('새 순서로 다시 짰어요.')
  }

  const handleChangeSchedule = (schedule: ScheduleItem[]) => {
    update({ schedule })
  }

  const handleCompleteFocus = () => {
    setState((s) => {
      const idx = s.schedule.findIndex((item) => !item.done)
      if (idx === -1) return s
      const next = [...s.schedule]
      next[idx] = { ...next[idx], done: true }
      return { ...s, schedule: next }
    })
  }

  const handleRestart = () => {
    // PRD §4 / §5.3: S3-엔딩 [처음으로 돌아가기] 시 done만 초기화, 입력 데이터 유지
    setState((s) => ({
      ...s,
      lastScreen: 'input',
      schedule: s.schedule.map((item) => ({ ...item, done: false })),
    }))
    window.scrollTo({ top: 0 })
  }

  const startFocus = () => {
    update({ lastScreen: 'focus' })
    window.scrollTo({ top: 0 })
  }

  const currentComment =
    state.aiCommentCache?.comment ??
    buildFallbackComment({
      schedule: state.schedule,
      unscheduledCount: state.unscheduled.length,
      sortMode: state.sortMode,
    })

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col bg-background sm:max-w-2xl lg:max-w-5xl xl:max-w-6xl">
      <StepIndicator current={state.lastScreen} />
      {!hydrated ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground" aria-busy="true">
          불러오는 중…
        </div>
      ) : state.lastScreen === 'input' ? (
        <InputScreen
          fixedEvents={state.fixedEvents}
          tasks={state.tasks}
          dayEndMin={state.dayEndMin}
          savedPulse={savedPulse}
          onChangeFixed={handleChangeFixed}
          onChangeTasks={handleChangeTasks}
          onChangeDayEndMin={handleChangeDayEndMin}
          onClearAll={handleClearAll}
          onGenerate={generate}
          onToast={showToast}
        />
      ) : state.lastScreen === 'result' && (state.schedule.length > 0 || state.unscheduled.length > 0) ? (
        <ResultScreen
          schedule={state.schedule}
          unscheduled={state.unscheduled}
          dayEndMin={state.dayEndMin}
          sortMode={state.sortMode}
          comment={currentComment}
          commentLoading={commentLoading}
          isFallback={(state.aiCommentCache?.source ?? 'fallback') === 'fallback'}
          fallbackPreview={fallbackPreview}
          onToggleFallbackPreview={setFallbackPreview}
          onChangeSchedule={handleChangeSchedule}
          onRegenerate={regenerate}
          onBack={() => goTo('input')}
          onFocus={startFocus}
          onToast={showToast}
        />
      ) : state.lastScreen === 'focus' && state.schedule.length > 0 ? (
        <FocusScreen
          items={state.schedule}
          index={focusIndex}
          onComplete={handleCompleteFocus}
          onShowPlan={() => goTo('result')}
          onRestart={handleRestart}
        />
      ) : (
        <InputScreen
          fixedEvents={state.fixedEvents}
          tasks={state.tasks}
          dayEndMin={state.dayEndMin}
          savedPulse={savedPulse}
          onChangeFixed={handleChangeFixed}
          onChangeTasks={handleChangeTasks}
          onChangeDayEndMin={handleChangeDayEndMin}
          onClearAll={handleClearAll}
          onGenerate={generate}
          onToast={showToast}
        />
      )}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
