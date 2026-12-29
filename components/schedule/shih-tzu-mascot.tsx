'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'

export type ShihTzuMood = 'sleepy' | 'calm' | 'happy' | 'cheer'

interface Props {
  className?: string
  mood?: ShihTzuMood
  label?: string
}

export function ShihTzuMascot({ className, mood = 'happy', label = '귀여운 시츄 마스코트' }: Props) {
  const id = useId()
  const glowId = `${id}-glow`
  const earId = `${id}-ear`
  const headId = `${id}-head`
  const bodyId = `${id}-body`
  const ribbonId = `${id}-ribbon`
  const isHappy = mood === 'happy' || mood === 'cheer'
  const isSleepy = mood === 'sleepy'

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      className={cn('select-none', className)}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f2b45c" stopOpacity="0.28" />
          <stop offset="65%" stopColor="#f2b45c" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#f2b45c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={earId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c49567" />
          <stop offset="100%" stopColor="#946841" />
        </linearGradient>
        <linearGradient id={headId} x1="90" y1="36" x2="90" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffaf2" />
          <stop offset="78%" stopColor="#f7eee0" />
          <stop offset="100%" stopColor="#e8dac3" />
        </linearGradient>
        <linearGradient id={bodyId} x1="90" y1="112" x2="90" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f7eee0" />
          <stop offset="100%" stopColor="#e1d1b8" />
        </linearGradient>
        <linearGradient id={ribbonId} x1="70" y1="32" x2="110" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8ca7e" />
          <stop offset="100%" stopColor="#d9822b" />
        </linearGradient>
      </defs>

      {/* Warm cozy ambient glow */}
      <circle cx="90" cy="92" r="82" fill={`url(#${glowId})`} />

      {/* Ground shadow */}
      <ellipse cx="90" cy="155" rx="46" ry="8" fill="#8b7355" fillOpacity="0.22" />

      {/* Mood accents */}
      {isSleepy ? (
        <g fill="#b57a34" opacity="0.85" fontFamily="sans-serif" fontWeight="700">
          <text x="132" y="48" fontSize="14">z</text>
          <text x="145" y="34" fontSize="19" opacity="0.65">z</text>
        </g>
      ) : (
        <g fill="#e09438" opacity={isHappy ? '0.95' : '0.6'}>
          <path d="M31 54L33.2 59.8L39 62L33.2 64.2L31 70L28.8 64.2L23 62L28.8 59.8L31 54Z" />
          <path d="M148 44L149.7 48.3L154 50L149.7 51.7L148 56L146.3 51.7L142 50L146.3 48.3L148 44Z" opacity="0.8" />
          <circle cx="152" cy="70" r="2.2" opacity="0.65" />
          <circle cx="29" cy="84" r="1.8" opacity="0.5" />
        </g>
      )}

      {/* Wagging fluffy tail */}
      <path
        d="M126 138C140 135 147 123 141 114C137 109 130 113 128 119C126 113 120 116 119 124"
        fill="#efe3cf"
        stroke="#d8c5a8"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Sitting fluffy body */}
      <path
        d="M54 146C54 126 68 112 90 112C112 112 126 126 126 146C126 151 120 155 90 155C60 155 54 151 54 146Z"
        fill={`url(#${bodyId})`}
      />
      {/* Warm caramel back spots */}
      <path
        d="M60 134C61 123 67 117 75 115C74 126 70 134 62 138C60.5 137 60 135.5 60 134Z"
        fill="#c3956a"
        fillOpacity="0.65"
      />
      <path
        d="M120 134C119 123 113 117 105 115C106 126 110 134 118 138C119.5 137 120 135.5 120 134Z"
        fill="#c3956a"
        fillOpacity="0.65"
      />
      {/* Chest fluff */}
      <path
        d="M74 119C76 134 83 142 90 142C97 142 104 134 106 119C101 122 95 124 90 124C85 124 79 122 74 119Z"
        fill="#fffbf5"
      />

      {/* Tiny planner note held in sleepy mood */}
      {isSleepy && (
        <g transform="rotate(-6 90 142)">
          <rect x="68" y="128" width="44" height="27" rx="5" fill="#fffdf8" stroke="#c9b498" strokeWidth="1.8" />
          <line x1="76" y1="136" x2="104" y2="136" stroke="#d9822b" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="76" y1="143" x2="98" y2="143" stroke="#d6c5ad" strokeWidth="2" strokeLinecap="round" />
          <line x1="76" y1="149" x2="92" y2="149" stroke="#d6c5ad" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Paws */}
      <g fill="#fff8ee" stroke="#dfd0b8" strokeWidth="1.2">
        <ellipse cx="72" cy="151" rx="11" ry="6.5" />
        <ellipse cx="108" cy="151" rx="11" ry="6.5" />
      </g>
      <g stroke="#d1be9f" strokeWidth="1.3" strokeLinecap="round">
        <path d="M68 150V154.5" />
        <path d="M74 150.5V155" />
        <path d="M106 150.5V155" />
        <path d="M112 150V154.5" />
      </g>

      {/* Collar & tiny amber charm */}
      <path
        d="M66 117C73 123 81 125 90 125C99 125 107 123 114 117"
        stroke="#d9822b"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="90" cy="127" r="5" fill="#f8ca7e" stroke="#b87822" strokeWidth="1.3" />
      <circle cx="88.5" cy="125.4" r="1.4" fill="#fff7e2" />

      {/* Left floppy ear */}
      <path
        d="M52 62C40 64 31 78 32 96C33 110 42 118 52 114C60 111 63 97 62 80C61 68 58 61 52 62Z"
        fill={`url(#${earId})`}
      />
      <path
        d="M36 96C38 106 43 113 49 112C53 111 55 107 55 102C49 105 42 103 36 96Z"
        fill="#f3e7d3"
        fillOpacity="0.8"
      />

      {/* Right floppy ear */}
      <path
        d="M128 62C140 64 149 78 148 96C147 110 138 118 128 114C120 111 117 97 118 80C119 68 122 61 128 62Z"
        fill={`url(#${earId})`}
      />
      <path
        d="M144 96C142 106 137 113 131 112C127 111 125 107 125 102C131 105 138 103 144 96Z"
        fill="#f3e7d3"
        fillOpacity="0.8"
      />

      {/* Fluffy Shih Tzu head */}
      <path
        d="M90 42C66 42 46 58 45 81C44 92 49 101 55 107C64 116 76 121 90 121C104 121 116 116 125 107C131 101 136 92 135 81C134 58 114 42 90 42Z"
        fill={`url(#${headId})`}
      />
      {/* Cute side cheek tufts */}
      <path d="M48 84C42 87 40 94 46 98C49 100 54 99 57 96" fill="#fffaf2" />
      <path d="M132 84C138 87 140 94 134 98C131 100 126 99 123 96" fill="#fffaf2" />

      {/* Classic Shih Tzu caramel eye patches */}
      <ellipse cx="67" cy="79" rx="16" ry="14" transform="rotate(-10 67 79)" fill="#c79b71" fillOpacity="0.58" />
      <ellipse cx="113" cy="79" rx="16" ry="14" transform="rotate(10 113 79)" fill="#c79b71" fillOpacity="0.58" />

      {/* Signature white forehead blaze */}
      <path
        d="M90 46C83 46 79 56 80 68C81 74 85 78 90 78C95 78 99 74 100 68C101 56 97 46 90 46Z"
        fill="#fffbf5"
      />

      {/* Topknot fluff */}
      <path
        d="M78 44C73 35 76 23 86 22C88 22 90 24 91 25C93 21 100 20 104 25C108 30 106 39 101 44C94 47 85 47 78 44Z"
        fill="#fffaf2"
      />
      <path
        d="M84 35C86 28 92 27 97 30"
        stroke="#e7d7be"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Amber ribbon bow on topknot */}
      <g>
        <path
          d="M90 41C84 35 75 34 74 40C73 46 82 47 90 42Z"
          fill={`url(#${ribbonId})`}
        />
        <path
          d="M90 41C96 35 105 34 106 40C107 46 98 47 90 42Z"
          fill={`url(#${ribbonId})`}
        />
        <circle cx="90" cy="41.5" r="3.6" fill="#ffd995" stroke="#c8852b" strokeWidth="1" />
      </g>

      {/* Fluffy muzzle / beard tuft */}
      <path
        d="M66 93C66 86 76 82 90 82C104 82 114 86 114 93C117 98 113 106 105 107C102 111 96 113 90 113C84 113 78 111 75 107C67 106 63 98 66 93Z"
        fill="#fffdf9"
      />

      {/* Rosy cheeks */}
      <ellipse cx="62" cy="91" rx="6.5" ry="4" fill="#f29b82" fillOpacity="0.45" />
      <ellipse cx="118" cy="91" rx="6.5" ry="4" fill="#f29b82" fillOpacity="0.45" />

      {/* Eyes by mood */}
      {isHappy ? (
        <g stroke="#2c1f17" strokeWidth="3.6" strokeLinecap="round" fill="none">
          <path d="M62 79C64.5 73.5 71.5 73.5 74 79" />
          <path d="M106 79C108.5 73.5 115.5 73.5 118 79" />
        </g>
      ) : isSleepy ? (
        <g stroke="#2c1f17" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M61.5 79.5C64.5 82.8 71.5 82.8 74.5 79.5" />
          <path d="M105.5 79.5C108.5 82.8 115.5 82.8 118.5 79.5" />
        </g>
      ) : (
        <g>
          {/* Calm gentle eyes */}
          <ellipse cx="68.5" cy="79" rx="6.6" ry="7" fill="#2b1e16" />
          <circle cx="66.2" cy="76.6" r="2.3" fill="#ffffff" />
          <circle cx="71" cy="81.2" r="1.1" fill="#ffffff" fillOpacity="0.85" />
          <ellipse cx="111.5" cy="79" rx="6.6" ry="7" fill="#2b1e16" />
          <circle cx="109.2" cy="76.6" r="2.3" fill="#ffffff" />
          <circle cx="114" cy="81.2" r="1.1" fill="#ffffff" fillOpacity="0.85" />
        </g>
      )}

      {/* Tiny friendly eyebrows */}
      <g stroke="#9b724c" strokeWidth="1.8" strokeLinecap="round">
        <path d={isSleepy ? 'M62 70C65 69 69.5 69 72.5 70.5' : 'M62 67.5C65 65.5 69.5 65.5 72.5 67.5'} />
        <path d={isSleepy ? 'M107.5 70.5C110.5 69 115 69 118 70' : 'M107.5 67.5C110.5 65.5 115 65.5 118 67.5'} />
      </g>

      {/* Button nose */}
      <path
        d="M84.5 88.5C84.5 85.8 87 84.5 90 84.5C93 84.5 95.5 85.8 95.5 88.5C95.5 91.5 92.6 93.8 90 93.8C87.4 93.8 84.5 91.5 84.5 88.5Z"
        fill="#3a281e"
      />
      <ellipse cx="88.3" cy="87.2" rx="2.1" ry="1.1" fill="#7c6252" fillOpacity="0.6" />

      {/* Mouth / smile */}
      {isHappy && (
        <>
          <path d="M85.5 99.5C85.5 103.5 87.6 106 90 106C92.4 106 94.5 103.5 94.5 99.5" fill="#ee8e8a" />
          <path d="M90 99.5V103.5" stroke="#d96b67" strokeWidth="1" strokeLinecap="round" />
        </>
      )}
      <path
        d="M90 93.8V96.2M81 97C83.5 100.5 87.8 100.5 90 96.2C92.2 100.5 96.5 100.5 99 97"
        stroke="#3a281e"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
