'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_DAY_END,
  INITIAL_APP_STATE,
  buildFallbackComment,
  buildPlanHash,
  buildSchedule,
  formatShortDateLabel,
  kstTodayKey,
  nextSortMode,
  type AppState,
  type DayRecord,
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

function extractDayRecord(state: AppState): DayRecord {
  return {
    fixedEvents: state.fixedEvents,
    tasks: state.tasks,
    dayEndMin: state.dayEndMin,
    sortMode: state.sortMode,
    schedule: state.schedule,
    unscheduled: state.unscheduled,
    aiCommentCache: state.aiCommentCache,
  }
}

function emptyDayRecord(dayEndMin: number = DEFAULT_DAY_END): DayRecord {
  return {
    fixedEvents: [],
    tasks: [],
    dayEndMin,
    sortMode: 0,
    schedule: [],
    unscheduled: [],
    aiCommentCache: null,
  }
}

export function ScheduleApp() {
  const [state, setState] = useState<AppState>(INITIAL_APP_STATE)
  const [todayKey, setTodayKey] = useState<string>(() => kstTodayKey())
  const [hydrated, setHydrated] = useState(false)
  const [fallbackPreview, setFallbackPreview] = useState(false)
  const [commentLoading, setCommentLoading] = useState(false)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [savedPulse, setSavedPulse] = useState(0)
  const firstSave = useRef(true)
  const commentRequestId = useRef(0)

  const selectedDate = state.selectedDate ?? todayKey

  useEffect(() => {
    let active = true
    const currentKstToday = kstTodayKey()
    setTodayKey(currentKstToday)

    void scheduleRepository.load().then((loaded) => {
      if (!active) return
      const initialDate = loaded.selectedDate ?? currentKstToday
      const existingMap = loaded.plansByDate ?? {}
      const plansByDate: Record<string, DayRecord> = {
        ...existingMap,
        [initialDate]: existingMap[initialDate] ?? extractDayRecord(loaded),
      }
      setState({
        ...loaded,
        selectedDate: initialDate,
        plansByDate,
      })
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

  /** Update active day fields AND keep plansByDate[selectedDate] synced */
  const updateDay = useCallback((patch: Partial<DayRecord> & { lastScreen?: Screen }) => {
    setState((s) => {
      const dateKey = s.selectedDate ?? kstTodayKey()
      const next: AppState = { ...s, ...patch }
      return {
        ...next,
        selectedDate: dateKey,
        plansByDate: {
          ...(s.plansByDate ?? {}),
          [dateKey]: extractDayRecord(next),
        },
      }
    })
  }, [])

  const handleSelectDate = useCallback(
    (nextDate: string) => {
      setState((s) => {
        const currentDate = s.selectedDate ?? kstTodayKey()
        if (currentDate === nextDate) return s
        const updatedMap: Record<string, DayRecord> = {
          ...(s.plansByDate ?? {}),
          [currentDate]: extractDayRecord(s),
        }
        const target = updatedMap[nextDate] ?? emptyDayRecord(s.dayEndMin || DEFAULT_DAY_END)
        return {
          ...s,
          selectedDate: nextDate,
          lastScreen: 'input',
          fixedEvents: target.fixedEvents,
          tasks: target.tasks,
          dayEndMin: target.dayEndMin,
          sortMode: target.sortMode,
          schedule: target.schedule,
          unscheduled: target.unscheduled,
          aiCommentCache: target.aiCommentCache,
          plansByDate: {
            ...updatedMap,
            [nextDate]: target,
          },
        }
      })
      showToast(`${formatShortDateLabel(nextDate)} 일정 열었다!`)
    },
    [showToast],
  )

  const goTo = (lastScreen: Screen) => {
    updateDay({ lastScreen })
    window.scrollTo({ top: 0 })
  }

  const focusIndex = useMemo(() => {
    const idx = state.schedule.findIndex((item) => !item.done)
    return idx === -1 ? state.schedule.length : idx
  }, [state.schedule])

  const handleChangeFixed = (fixedEvents: FixedEventV3[]) => {
    updateDay({ fixedEvents })
  }

  const handleChangeTasks = (tasks: TaskV3[]) => {
    updateDay({ tasks })
  }

  const handleChangeDayEndMin = (dayEndMin: number) => {
    updateDay({ dayEndMin })
  }

  const handleClearAll = () => {
    const cleared = emptyDayRecord(state.dayEndMin || DEFAULT_DAY_END)
    updateDay({ ...cleared, lastScreen: 'input' })
  }

  const fetchCommentIfNeeded = useCallback(
    (params: {
      targetDate: string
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
        setState((s) => {
          const prevRecord = s.plansByDate?.[params.targetDate] ?? extractDayRecord(s)
          const updatedRecord: DayRecord = { ...prevRecord, aiCommentCache: result }
          const isCurrent = (s.selectedDate ?? kstTodayKey()) === params.targetDate
          return {
            ...s,
            aiCommentCache: isCurrent ? result : s.aiCommentCache,
            plansByDate: {
              ...(s.plansByDate ?? {}),
              [params.targetDate]: updatedRecord,
            },
          }
        })
        setCommentLoading(false)
      })
    },
    [],
  )

  const generate = () => {
    if (!state.fixedEvents.length && !state.tasks.length) {
      showToast('일정이나 할 일을 하나라도 적고 와라!')
      return
    }
    const built = buildSchedule(state.fixedEvents, state.tasks, 0, state.dayEndMin)
    const hash = buildPlanHash(state.dayEndMin, built.sortMode, built.schedule, built.unscheduled)
    const cached = state.aiCommentCache?.hash === hash ? state.aiCommentCache : null
    updateDay({
      sortMode: built.sortMode,
      schedule: built.schedule,
      unscheduled: built.unscheduled,
      lastScreen: 'result',
      aiCommentCache: cached,
    })
    if (!cached) {
      fetchCommentIfNeeded({
        targetDate: selectedDate,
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
    updateDay({
      sortMode: built.sortMode,
      schedule: built.schedule,
      unscheduled: built.unscheduled,
      aiCommentCache: cached,
    })
    if (!cached) {
      fetchCommentIfNeeded({
        targetDate: selectedDate,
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
    showToast('새 순서로 다시 짜줬다!')
  }

  const handleChangeSchedule = (schedule: ScheduleItem[]) => {
    updateDay({ schedule })
  }

  const handlePrevFocus = () => {
    setState((s) => {
      const idx = s.schedule.findIndex((item) => !item.done)
      const prevIdx = idx === -1 ? s.schedule.length - 1 : idx - 1
      if (prevIdx < 0) return s
      const nextSchedule = [...s.schedule]
      nextSchedule[prevIdx] = { ...nextSchedule[prevIdx], done: false }
      const dateKey = s.selectedDate ?? kstTodayKey()
      const nextState: AppState = { ...s, schedule: nextSchedule }
      return {
        ...nextState,
        plansByDate: {
          ...(s.plansByDate ?? {}),
          [dateKey]: extractDayRecord(nextState),
        },
      }
    })
  }

  const handleCompleteFocus = () => {
    setState((s) => {
      const idx = s.schedule.findIndex((item) => !item.done)
      if (idx === -1) return s
      const nextSchedule = [...s.schedule]
      nextSchedule[idx] = { ...nextSchedule[idx], done: true }
      const dateKey = s.selectedDate ?? kstTodayKey()
      const nextState: AppState = { ...s, schedule: nextSchedule }
      return {
        ...nextState,
        plansByDate: {
          ...(s.plansByDate ?? {}),
          [dateKey]: extractDayRecord(nextState),
        },
      }
    })
  }

  const handleRestart = () => {
    // S3-엔딩 [처음으로 돌아가기] 시 done만 초기화, 입력 데이터 유지
    updateDay({
      lastScreen: 'input',
      schedule: state.schedule.map((item) => ({ ...item, done: false })),
    })
    window.scrollTo({ top: 0 })
  }

  const startFocus = () => {
    updateDay({ lastScreen: 'focus' })
    window.scrollTo({ top: 0 })
  }

  const currentComment =
    state.aiCommentCache?.comment ??
    buildFallbackComment({
      schedule: state.schedule,
      unscheduledCount: state.unscheduled.length,
      sortMode: state.sortMode,
    })

  const plansByDate = useMemo<Record<string, DayRecord>>(
    () => ({
      ...(state.plansByDate ?? {}),
      [selectedDate]: extractDayRecord(state),
    }),
    [state, selectedDate],
  )

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col bg-background sm:max-w-2xl lg:max-w-5xl xl:max-w-6xl">
      <StepIndicator current={state.lastScreen} />
      {!hydrated ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground" aria-busy="true">
          불러오는 중…
        </div>
      ) : state.lastScreen === 'input' ? (
        <InputScreen
          todayKey={todayKey}
          selectedDate={selectedDate}
          plansByDate={plansByDate}
          onSelectDate={handleSelectDate}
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
          selectedDate={selectedDate}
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
          selectedDate={selectedDate}
          index={focusIndex}
          onPrev={handlePrevFocus}
          onComplete={handleCompleteFocus}
          onShowPlan={() => goTo('result')}
          onRestart={handleRestart}
        />
      ) : (
        <InputScreen
          todayKey={todayKey}
          selectedDate={selectedDate}
          plansByDate={plansByDate}
          onSelectDate={handleSelectDate}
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
