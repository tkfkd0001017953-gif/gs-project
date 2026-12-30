'use client'

import { useEffect, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'

export type TimerPhase = 'focus' | 'break'

interface Props {
  taskKey: string
  taskDurationMin: number
  onStateChange?: (state: { running: boolean; phase: TimerPhase }) => void
}

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds)
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const RING_RADIUS = 56
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export function PomodoroTimer({ taskKey, taskDurationMin, onStateChange }: Props) {
  const initialFocusMin = Math.min(Math.max(taskDurationMin, 5), 120)
  const [phase, setPhase] = useState<TimerPhase>('focus')
  const [totalMinutes, setTotalMinutes] = useState(25)
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(false)

  // Reset cleanly when moving to the next scheduled task
  useEffect(() => {
    const defaultMin = taskDurationMin >= 5 && taskDurationMin <= 25 ? taskDurationMin : 25
    setPhase('focus')
    setTotalMinutes(defaultMin)
    setSecondsLeft(defaultMin * 60)
    setRunning(false)
    setCompleted(false)
  }, [taskKey, taskDurationMin])

  useEffect(() => {
    onStateChange?.({ running, phase })
  }, [running, phase, onStateChange])

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          setCompleted(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [running])

  const selectPreset = (nextPhase: TimerPhase, minutes: number) => {
    setPhase(nextPhase)
    setTotalMinutes(minutes)
    setSecondsLeft(minutes * 60)
    setRunning(false)
    setCompleted(false)
  }

  const reset = () => {
    setSecondsLeft(totalMinutes * 60)
    setRunning(false)
    setCompleted(false)
  }

  const totalSeconds = Math.max(1, totalMinutes * 60)
  const progress = (totalSeconds - secondsLeft) / totalSeconds
  const dashOffset = RING_CIRCUMFERENCE * (1 - Math.min(Math.max(progress, 0), 1))
  const remainingMinutes = Math.ceil(secondsLeft / 60)

  const presets: { label: string; phase: TimerPhase; minutes: number }[] = [
    { label: '25분 집중', phase: 'focus', minutes: 25 },
    { label: '50분 몰입', phase: 'focus', minutes: 50 },
    { label: `일정 ${initialFocusMin}분`, phase: 'focus', minutes: initialFocusMin },
    { label: '5분 휴식', phase: 'break', minutes: 5 },
  ]

  // Deduplicate if task duration happens to match 25 or 50
  const uniquePresets = presets.filter(
    (p, idx, arr) => arr.findIndex((other) => other.phase === p.phase && other.minutes === p.minutes) === idx,
  )

  return (
    <section
      aria-label="뽀모도로 타이머"
      className="flex flex-col gap-4 rounded-3xl bg-card p-4 ring-1 ring-border shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          {phase === 'break' ? '잠깐 쉬는 시간' : '뽀모도로 타이머'}
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="타이머 시간 선택">
          {uniquePresets.map((preset) => {
            const active = phase === preset.phase && totalMinutes === preset.minutes
            return (
              <button
                key={`${preset.phase}-${preset.minutes}`}
                type="button"
                aria-pressed={active}
                onClick={() => selectPreset(preset.phase, preset.minutes)}
                className={cn(
                  'h-7 rounded-full px-2.5 text-[11px] font-medium ring-1 transition',
                  active
                    ? preset.phase === 'break'
                      ? 'bg-fixed text-foreground ring-input'
                      : 'bg-primary text-primary-foreground ring-primary'
                    : 'bg-secondary/70 text-muted-foreground ring-input hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex items-center gap-5 sm:gap-6">
        {/* Visual circular countdown ring */}
        <div className="relative flex size-32 shrink-0 items-center justify-center sm:size-36">
          <svg viewBox="0 0 132 132" className="size-full -rotate-90" aria-hidden="true">
            <circle
              cx="66"
              cy="66"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="10"
              className="stroke-muted"
            />
            <circle
              cx="66"
              cy="66"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className={cn(
                'transition-[stroke-dashoffset] duration-700 ease-linear',
                phase === 'break' ? 'stroke-[#8b7355]' : 'stroke-primary',
              )}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
              {formatClock(secondsLeft)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {completed ? '시간 끝!' : `${remainingMinutes}분 남음`}
            </span>
          </div>
        </div>

        {/* Status text + clean controls */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {completed
              ? phase === 'break'
                ? '휴식 끝이다! 다시 시작하지 못해!'
                : '시간 끝! 잠깐 5분만 쉬고 와라!'
              : running
                ? phase === 'break'
                  ? '이번만 쉬게 해주는 거다! 푹 쉬어!'
                  : '집중해라! 내가 지켜보고 있다!'
                : '시작 버튼 눌러! 어서 공부하지 못해!'}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (completed) {
                  setSecondsLeft(totalMinutes * 60)
                  setCompleted(false)
                  setRunning(true)
                } else {
                  setRunning((r) => !r)
                }
              }}
              className={cn(
                'inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.99]',
                running
                  ? 'bg-secondary text-foreground ring-1 ring-input hover:bg-muted'
                  : 'bg-primary text-primary-foreground hover:brightness-95',
              )}
            >
              {running ? (
                <>
                  <Pause className="size-4" aria-hidden="true" />
                  일시정지
                </>
              ) : (
                <>
                  <Play className="size-4" aria-hidden="true" />
                  {completed ? '다시 시작' : '시작'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={reset}
              aria-label="타이머 초기화"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground ring-1 ring-input transition hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
