'use client'

import { cn } from '@/lib/utils'

export type ShihTzuMood = 'wave' | 'sit' | 'lying' | 'sleepy' | 'calm' | 'happy' | 'cheer'

interface Props {
  className?: string
  mood?: ShihTzuMood
  label?: string
}

export function ShihTzuMascot({
  className,
  mood = 'wave',
  label = '책을 읽으며 일정을 정리하는 모몽가',
}: Props) {
  const isSleepy = mood === 'lying' || mood === 'sleepy'
  const isHappy = mood === 'happy' || mood === 'cheer'

  return (
    <div className={cn('relative flex items-center justify-center overflow-hidden bg-white select-none', className)}>
      <img
        src="/assets/momonga.webp"
        alt={label}
        width={548}
        height={548}
        draggable={false}
        className={cn(
          'size-full object-contain transition-transform duration-300',
          mood === 'sit' && 'scale-[1.03]',
          isSleepy && 'translate-y-0.5 scale-[0.98] opacity-95',
          isHappy && 'scale-[1.06]',
        )}
      />

      {isSleepy && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 right-1.5 font-sans text-[10px] leading-none font-bold text-[#6fa8c9]"
        >
          zz
        </span>
      )}

      {isHappy && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 right-1.5 text-xs leading-none text-primary"
        >
          ✦
        </span>
      )}
    </div>
  )
}
