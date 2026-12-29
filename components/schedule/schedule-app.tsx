'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  INITIAL_APP_STATE,
  buildFallbackComment,
  buildPlanHash,
  buildSchedule,
  deadlineToLabel,
  nextSortMode,
  priorityToLabel,
  sortScheduleItems,
  type AppState,
  type Deadline,
  type FixedEvent,
  type Importance,
  type Plan,
  type Priority,
  type Screen,
  type SortMode,
  type Strategy,
  type Task,
  type TaskDeadline,
} from '@/lib/schedule'
import { scheduleRepository } from '@/lib/storage'
import { StepIndicator } from './step-indicator'
import { Toast } from './toast'
import { InputScreen } from './input-screen'
import { ResultScreen } from './result-screen'
import { FocusScreen } from './focus-screen'

const IMPORTANCE_TO_PRIORITY: Record<Importance, Priority> = { 상: 'high', 중: 'medium', 하: 'low' }
const DEADLINE_TO_TASK: Record<Deadline, TaskDeadline> = { 오늘: 'today', 내일: 'tomorrow', 여유: 'relaxed' }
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

  // Legacy UI adapters (replaced when Phases 3-4 migrate child screens to v3 directly)
  const legacyFixed = useMemo<FixedEvent[]>(
    () => state.fixedEvents.map((f) => ({ id: f.id, start: f.startMin, end: f.endMin, title: f.title })),
    [state.fixedEvents],
  )

  const legacyTasks = useMemo<Task[]>(
    () =>
      state.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        duration: t.duration,
        importance: priorityToLabel(t.priority),
        deadline: deadlineToLabel(t.deadline),
        dueDate: t.dueDate,
      })),
    [state.tasks],
  )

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

  const handleChangeFixed = (fixed: FixedEvent[]) => {
    update({
      fixedEvents: fixed.map((f) => ({ id: f.id, title: f.title, startMin: f.start, endMin: f.end })),
    })
  }

  const handleChangeTasks = (tasks: Task[]) => {
    update({
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        duration: t.duration,
        priority: t.importance ? IMPORTANCE_TO_PRIORITY[t.importance] : null,
        deadline: t.deadline ? DEADLINE_TO_TASK[t.deadline] : null,
        dueDate: t.dueDate,
      })),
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
          fixed={legacyFixed}
          tasks={legacyTasks}
          savedPulse={savedPulse}
          onChangeFixed={handleChangeFixed}
          onChangeTasks={handleChangeTasks}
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
          fixed={legacyFixed}
          tasks={legacyTasks}
          savedPulse={savedPulse}
          onChangeFixed={handleChangeFixed}
          onChangeTasks={handleChangeTasks}
          onGenerate={generate}
          onToast={showToast}
        />
      )}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
