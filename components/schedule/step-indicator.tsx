import { cn } from '@/lib/utils'

export type Step = 'input' | 'result' | 'focus'

const STEPS: { key: Step; label: string }[] = [
  { key: 'input', label: '입력' },
  { key: 'result', label: '확인' },
  { key: 'focus', label: '포커스' },
]

export function StepIndicator({ current }: { current: Step }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current)
  return (
    <nav aria-label="진행 단계" className="px-5 pt-4 lg:px-8 lg:pt-6">
      <ol className="flex items-center gap-2 lg:mx-auto lg:max-w-2xl lg:gap-4">
        {STEPS.map((step, i) => (
          <li key={step.key} className="flex flex-1 flex-col gap-1.5" aria-current={i === currentIndex ? 'step' : undefined}>
            <span
              className={cn(
                'h-0.5 rounded-full transition-colors duration-500 lg:h-1',
                i <= currentIndex ? 'bg-primary' : 'bg-muted',
              )}
            />
            <span
              className={cn(
                'text-xs font-medium transition-colors lg:text-[13px]',
                i === currentIndex ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {step.label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
