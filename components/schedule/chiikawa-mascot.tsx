'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export type CharacterMood =
  | 'wave'
  | 'sit'
  | 'lying'
  | 'sleepy'
  | 'calm'
  | 'happy'
  | 'cheer'
  | 'input'
  | 'comment'
  | 'fallback'
  | 'unscheduled'
  | 'focus-ready'
  | 'focus-running'
  | 'focus-break'

interface SpriteDef {
  src: string
  alt: string
  badge?: 'zz' | 'sparkle'
}

const POOLS: Record<CharacterMood, SpriteDef[]> = {
  input: [
    { src: '/assets/chiikawa/momonga-stars.webp', alt: '별 안경을 쓴 모몽가' },
    { src: '/assets/chiikawa/hachiware-wave.webp', alt: '반갑게 손 흔드는 하치와레' },
    { src: '/assets/chiikawa/momonga-ribbon.webp', alt: '리본 쓴 모몽가' },
    { src: '/assets/chiikawa/usagi-jump.webp', alt: '신나게 뛰는 우사기' },
  ],
  comment: [
    { src: '/assets/chiikawa/hachiware-wave.webp', alt: '반갑게 손 흔드는 하치와레' },
    { src: '/assets/chiikawa/hachiware-sit.webp', alt: '얌전히 앉아 있는 하치와레' },
    { src: '/assets/chiikawa/momonga-fluffy.webp', alt: '복슬복슬한 모몽가' },
    { src: '/assets/chiikawa/usagi-smug.webp', alt: '으쓱하는 우사기' },
  ],
  fallback: [
    { src: '/assets/chiikawa/momonga-fluffy.webp', alt: '복슬복슬한 모몽가' },
    { src: '/assets/chiikawa/hachiware-panic.webp', alt: '당황한 하치와레' },
    { src: '/assets/chiikawa/momonga-tail.webp', alt: '꼬리 흔드는 모몽가' },
  ],
  unscheduled: [
    { src: '/assets/chiikawa/chiikawa-sweat.webp', alt: '땀 흘리며 걱정하는 치이카와' },
    { src: '/assets/chiikawa/hachiware-panic.webp', alt: '당황한 하치와레' },
    { src: '/assets/chiikawa/chiikawa-tears.webp', alt: '울먹이는 치이카와' },
  ],
  'focus-ready': [
    { src: '/assets/chiikawa/momonga-stars.webp', alt: '별 안경을 쓴 모몽가' },
    { src: '/assets/chiikawa/momonga-ribbon.webp', alt: '리본 쓴 모몽가' },
    { src: '/assets/chiikawa/momonga-reading.webp', alt: '책 읽는 모몽가' },
    { src: '/assets/chiikawa/momonga-tail.webp', alt: '꼬리 흔드는 모몽가' },
    { src: '/assets/chiikawa/momonga-fluffy.webp', alt: '복슬복슬한 모몽가' },
  ],
  'focus-running': [
    { src: '/assets/chiikawa/momonga-reading.webp', alt: '책 보며 집중하는 모몽가' },
    { src: '/assets/chiikawa/momonga-stars.webp', alt: '별 안경 쓰고 지켜보는 모몽가' },
    { src: '/assets/chiikawa/momonga-fluffy.webp', alt: '복슬복슬 응원하는 모몽가' },
    { src: '/assets/chiikawa/momonga-tail.webp', alt: '꼬리 살랑이며 지켜보는 모몽가' },
    { src: '/assets/chiikawa/momonga-ribbon.webp', alt: '리본 쓰고 응원하는 모몽가' },
  ],
  'focus-break': [
    { src: '/assets/chiikawa/momonga-fluffy.webp', alt: '꼬리 베고 쉬는 모몽가', badge: 'zz' },
    { src: '/assets/chiikawa/momonga-reading.webp', alt: '누워서 쉬는 모몽가', badge: 'zz' },
    { src: '/assets/chiikawa/momonga-ribbon.webp', alt: '기분 좋게 쉬는 모몽가', badge: 'zz' },
    { src: '/assets/chiikawa/momonga-tail.webp', alt: '느긋하게 쉬는 모몽가', badge: 'zz' },
    { src: '/assets/chiikawa/momonga-stars.webp', alt: '쉬면서 뽐내는 모몽가', badge: 'zz' },
  ],

  wave: [
    { src: '/assets/chiikawa/momonga-stars.webp', alt: '별 안경을 쓴 모몽가' },
    { src: '/assets/chiikawa/hachiware-wave.webp', alt: '반갑게 손 흔드는 하치와레' },
  ],
  sit: [
    { src: '/assets/chiikawa/rakko-focus.webp', alt: '진지하게 집중하는 랏코' },
    { src: '/assets/chiikawa/hachiware-sit.webp', alt: '얌전히 앉아 있는 하치와레' },
  ],
  calm: [
    { src: '/assets/chiikawa/hachiware-sit.webp', alt: '얌전히 앉아 있는 하치와레' },
    { src: '/assets/chiikawa/momonga-fluffy.webp', alt: '복슬복슬한 모몽가' },
  ],
  lying: [
    { src: '/assets/chiikawa/chiikawa-lie.webp', alt: '엎드려 쉬는 치이카와', badge: 'zz' },
    { src: '/assets/chiikawa/usagi-chill.webp', alt: '느긋하게 쉬는 우사기', badge: 'zz' },
    { src: '/assets/chiikawa/hachiware-lie.webp', alt: '엎드려 쉬는 하치와레', badge: 'zz' },
  ],
  sleepy: [
    { src: '/assets/chiikawa/usagi-chill.webp', alt: '느긋하게 쉬는 우사기', badge: 'zz' },
    { src: '/assets/chiikawa/chiikawa-lie.webp', alt: '엎드려 쉬는 치이카와', badge: 'zz' },
  ],
  happy: [
    { src: '/assets/chiikawa/chiikawa-fairy.webp', alt: '완료 축하하는 마법소녀 치이카와', badge: 'sparkle' },
    { src: '/assets/chiikawa/momonga-ribbon.webp', alt: '리본 쓴 축하 모몽가', badge: 'sparkle' },
    { src: '/assets/chiikawa/chiikawa-tears.webp', alt: '감동한 치이카와', badge: 'sparkle' },
  ],
  cheer: [
    { src: '/assets/chiikawa/chiikawa-fairy.webp', alt: '완료 축하하는 마법소녀 치이카와', badge: 'sparkle' },
    { src: '/assets/chiikawa/usagi-jump.webp', alt: '신나게 뛰는 우사기', badge: 'sparkle' },
  ],
}

// One random seed per browser page load (stable during the session, fresh on reload/revisit)
let visitSeed: number | null = null
function getVisitSeed() {
  if (visitSeed === null) {
    visitSeed = Math.floor(Math.random() * 10000)
  }
  return visitSeed
}

interface Props {
  className?: string
  mood?: CharacterMood
  label?: string
  seedKey?: string | number
}

export function ChiikawaMascot({ className, mood = 'input', label, seedKey }: Props) {
  const pool = POOLS[mood] ?? POOLS.input
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const key = `${mood}:${seedKey ?? ''}`
    const hash = key.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), 0)
    setIndex((getVisitSeed() + hash) % pool.length)
  }, [mood, seedKey, pool.length])

  const sprite = pool[index] ?? pool[0]

  return (
    <div className={cn('relative flex items-center justify-center overflow-visible select-none', className)}>
      <img
        src={sprite.src}
        alt={label ?? sprite.alt}
        width={440}
        height={440}
        draggable={false}
        className="size-full object-contain drop-shadow-[0_4px_10px_rgba(46,38,43,0.14)] transition-transform duration-300"
      />

      {sprite.badge === 'zz' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-1 font-sans text-xs leading-none font-bold text-blush"
        >
          zz
        </span>
      )}

      {sprite.badge === 'sparkle' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 right-1 text-base leading-none text-primary"
        >
          ✦
        </span>
      )}
    </div>
  )
}
