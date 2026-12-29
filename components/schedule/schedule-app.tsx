'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { buildPlan, nextStrategy, type FixedEvent, type Plan, type Task } from '@/lib/schedule'
import { StepIndicator, type Step } from './step-indicator'
import { Toast } from './toast'
import { InputScreen } from './input-screen'
import { ResultScreen } from './result-screen'
import { FocusScreen } from './focus-screen'

const STORAGE_KEY = 'schedule-navi-v1'

interface SavedState {
  step: Step
  fixed: FixedEvent[]
  tasks: Task[]
  plan: Plan | null
  focusIndex: number
  fallbackComment: boolean
}

const INITIAL: SavedState = {
  step: 'input',
  fixed: [],
  tasks: [],
  plan: null,
  focusIndex: 0,
  fallbackComment: false,
}

export function ScheduleApp() {
  const [state, setState] = useState<SavedState>(INITIAL)
  const [hydrated, setHydrated] = useState(false)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [savedPulse, setSavedPulse] = useState(0)
  const firstSave = useRef(true)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setState({ ...INITIAL, ...(JSON.parse(raw) as Partial<SavedState>) })
    } catch {
      // ignore corrupted storage and start fresh
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    if (firstSave.current) {
      firstSave.current = false
      return
    }
    setSavedPulse((n) => n + 1)
  }, [state, hydrated])

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message })
  }, [])

  const update = useCallback((patch: Partial<SavedState>) => {
    setState((s) => ({ ...s, ...patch }))
  }, [])

  const goTo = (step: Step) => {
    update({ step })
    window.scrollTo({ top: 0 })
  }

  const generate = () => {
    if (!state.fixed.length && !state.tasks.length) {
      showToast('일정이나 할 일을 1개 이상 입력해주세요.')
      return
    }
    update({ plan: buildPlan(state.fixed, state.tasks, 'priority'), focusIndex: 0, step: 'result' })
    window.scrollTo({ top: 0 })
  }

  const regenerate = () => {
    if (!state.plan) return
    const strategy = nextStrategy(state.plan.strategy)
    update({ plan: buildPlan(state.fixed, state.tasks, strategy), focusIndex: 0 })
    showToast('새 순서로 다시 짰어요.')
  }

  const startFocus = () => {
    const total = state.plan?.items.length ?? 0
    update({ step: 'focus', focusIndex: state.focusIndex >= total ? 0 : state.focusIndex })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col bg-background sm:max-w-2xl lg:max-w-5xl xl:max-w-6xl">
      <StepIndicator current={state.step} />
      {!hydrated ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground" aria-busy="true">
          불러오는 중…
        </div>
      ) : state.step === 'input' ? (
        <InputScreen
          fixed={state.fixed}
          tasks={state.tasks}
          savedPulse={savedPulse}
          onChangeFixed={(fixed) => update({ fixed })}
          onChangeTasks={(tasks) => update({ tasks })}
          onGenerate={generate}
          onToast={showToast}
        />
      ) : state.step === 'result' && state.plan ? (
        <ResultScreen
          plan={state.plan}
          fallbackComment={state.fallbackComment}
          onToggleFallback={(fallbackComment) => update({ fallbackComment })}
          onChangePlan={(plan) => update({ plan })}
          onRegenerate={regenerate}
          onBack={() => goTo('input')}
          onFocus={startFocus}
          onToast={showToast}
        />
      ) : state.step === 'focus' && state.plan ? (
        <FocusScreen
          items={state.plan.items}
          index={state.focusIndex}
          onComplete={() => update({ focusIndex: state.focusIndex + 1 })}
          onShowPlan={() => goTo('result')}
          onRestart={() => update({ step: 'input', focusIndex: 0 })}
        />
      ) : (
        <InputScreen
          fixed={state.fixed}
          tasks={state.tasks}
          savedPulse={savedPulse}
          onChangeFixed={(fixed) => update({ fixed })}
          onChangeTasks={(tasks) => update({ tasks })}
          onGenerate={generate}
          onToast={showToast}
        />
      )}
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
