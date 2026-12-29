'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_DAY_END,
  INITIAL_APP_STATE,
  buildFallbackComment,
  buildPlanHash,
  buildSchedule,
  nextSortMode,
  sortScheduleItems,
  type AppState,
  type FixedEventV3,
  type Plan,
  type Screen,
  type SortMode,
  type Strategy,
  type TaskV3,
} from '@/lib/schedule'
import { scheduleRepository } from '@/lib/storage'
import { StepIndicator } from './step-indicator'
import { Toast } from './toast'
import { InputScreen } from './input-screen'
import { ResultScreen } from './result-screen'
import { FocusScreen } from './focus-screen'

const SORT_TO_STRATEGY: Record<SortMode, Strategy> = { 0: 'priority', 1: 'short', 2: 'shuffle' }

export function ScheduleApp() {
  const [state, setState] = useState<AppState>(INITIAL_APP_STATE)
  const [hydrated, setHydrated] = useState(false)
  const [fallbackComment, setFallbackComment] = useState(false)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [savedPulse, setSavedPulse] = useState(0)
  const firstSave = useRef(true)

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

  // Legacy UI adapter for S2/S3 (removed in Phase 4)
  const legacyPlan = useMemo<Plan | null>(() => {
    if (state.schedule.length === 0 && state.unscheduled.length === 0) return null
    return {
      items: state.schedule.map((item) => ({
        id: item.id,
        kind: item.type === 'fixed' ? 'fixed' : 'auto',
        title: item.title,
        start: item.startMin,
        duration: item.duration,
      })),
      unplaced: state.unscheduled.map((u) => ({ id: u.id, title: u.title, duration: u.duration })),
      strategy: SORT_TO_STRATEGY[state.sortMode],
    }
  }, [state.schedule, state.unscheduled, state.sortMode])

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
      aiCommentCache: cached ?? {
        hash,
        comment: buildFallbackComment({
          schedule: built.schedule,
          unscheduledCount: built.unscheduled.length,
          sortMode: built.sortMode,
        }),
        source: 'fallback',
      },
    })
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
      aiCommentCache: cached ?? {
        hash,
        comment: buildFallbackComment({
          schedule: built.schedule,
          unscheduledCount: built.unscheduled.length,
          sortMode: built.sortMode,
        }),
        source: 'fallback',
      },
    })
    showToast('새 순서로 다시 짰어요.')
  }

  const handleChangePlan = (plan: Plan) => {
    const byId = new Map(state.schedule.map((item) => [item.id, item]))
    const updated = sortScheduleItems(
      plan.items.map((p) => {
        const existing = byId.get(p.id)
        if (existing) {
          return {
            ...existing,
            startMin: p.start,
            endMin: p.start + p.duration,
            duration: p.duration,
          }
        }
        return {
          id: p.id,
          refId: p.id,
          type: p.kind === 'fixed' ? 'fixed' : 'task',
          title: p.title,
          startMin: p.start,
          endMin: p.start + p.duration,
          duration: p.duration,
          done: false,
        }
      }),
    )
    update({ schedule: updated })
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
      ) : state.lastScreen === 'result' && legacyPlan ? (
        <ResultScreen
          plan={legacyPlan}
          fallbackComment={fallbackComment}
          onToggleFallback={setFallbackComment}
          onChangePlan={handleChangePlan}
          onRegenerate={regenerate}
          onBack={() => goTo('input')}
          onFocus={startFocus}
          onToast={showToast}
        />
      ) : state.lastScreen === 'focus' && legacyPlan ? (
        <FocusScreen
          items={legacyPlan.items}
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
