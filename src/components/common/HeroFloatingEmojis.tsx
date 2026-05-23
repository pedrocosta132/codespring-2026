import { motion, useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'
import { cn } from '~/lib/utils'

type Depth = 'near' | 'mid' | 'far'

/** Layout + animation for one anchored slot (no emoji). */
type FloatingEmojiSlot = {
  depth: Depth
  className: string
  duration?: string
  delay?: string
  motion?: 'default' | 'alt'
}

const depthStyles: Record<Depth, string> = {
  near: 'text-4xl blur-0 sm:text-5xl md:text-6xl',
  mid: 'text-2xl blur-[1.5px] sm:text-3xl md:text-4xl',
  far: 'text-xl blur-md sm:text-2xl md:blur-lg',
}

const depthOpacity: Record<Depth, number> = {
  near: 0.9,
  mid: 0.55,
  far: 0.3,
}

/** Base layout per emoji identity; shuffle permutes slots only. Keep length stable. */
const HERO_FLOAT_BASE: ReadonlyArray<FloatingEmojiSlot & { emoji: string }> = [
  {
    emoji: '💰',
    depth: 'near',
    className: 'top-[6%] left-[4%] md:left-[8%]',
    duration: '7s',
    delay: '0s',
  },
  {
    emoji: '🏷️',
    depth: 'near',
    className: 'top-[12%] right-[5%] md:right-[10%]',
    duration: '8.5s',
    delay: '-1.2s',
    motion: 'alt',
  },
  {
    emoji: '✅',
    depth: 'near',
    className: 'bottom-[28%] left-[6%] hidden sm:block md:left-[12%]',
    duration: '9s',
    delay: '-2s',
  },
  {
    emoji: '🛒',
    depth: 'mid',
    className: 'top-[22%] left-[18%] hidden md:block',
    duration: '10s',
    delay: '-3s',
    motion: 'alt',
  },
  {
    emoji: '🔍',
    depth: 'mid',
    className: 'top-[30%] right-[14%] hidden sm:block',
    duration: '8s',
    delay: '-1.5s',
  },
  {
    emoji: '📦',
    depth: 'mid',
    className: 'bottom-[18%] right-[8%] md:right-[14%]',
    duration: '11s',
    delay: '-4s',
    motion: 'alt',
  },
  {
    emoji: '⚖️',
    depth: 'mid',
    className: 'bottom-[38%] right-[22%] hidden lg:block',
    duration: '9.5s',
    delay: '-2.5s',
  },
  {
    emoji: '✨',
    depth: 'far',
    className: 'top-[4%] right-[28%] hidden md:block',
    duration: '12s',
    delay: '-5s',
  },
  {
    emoji: '💳',
    depth: 'far',
    className: 'top-[42%] left-[2%] hidden lg:block',
    duration: '13s',
    delay: '-6s',
    motion: 'alt',
  },
  {
    emoji: '📊',
    depth: 'far',
    className: 'bottom-[8%] left-[20%] hidden sm:block',
    duration: '14s',
    delay: '-7s',
  },
  {
    emoji: '🎯',
    depth: 'far',
    className: 'bottom-[12%] right-[30%] hidden md:block',
    duration: '11.5s',
    delay: '-3.5s',
    motion: 'alt',
  },
]

function layoutEmojis(layoutShuffle = 0) {
  const n = HERO_FLOAT_BASE.length
  const shuffle = ((layoutShuffle % n) + n) % n

  return HERO_FLOAT_BASE.map((row, emojiIndex) => {
    const pos = HERO_FLOAT_BASE[(emojiIndex + shuffle) % n]
    return {
      emoji: row.emoji,
      depth: pos.depth,
      className: pos.className,
      duration: pos.duration,
      delay: pos.delay,
      motion: pos.motion,
    }
  })
}

export type HeroFloatingEmojisProps = {
  /**
   * Cyclically swaps which anchored corner each emoji uses — they physically jump to
   * another ornament’s quadrant (same glyphs, rearranged placements).
   * `0` is the homepage layout.
   */
  layoutShuffle?: number
}

export function HeroFloatingEmojis({ layoutShuffle = 0 }: HeroFloatingEmojisProps) {
  const display = layoutEmojis(layoutShuffle)
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      className="pointer-events-none absolute inset-y-0 left-1/2 z-0 w-screen -translate-x-1/2"
      aria-hidden
    >
      {display.map((item, index) => (
        <motion.span
          key={`${layoutShuffle}-${index}`}
          className={cn(
            'absolute select-none will-change-transform',
            depthStyles[item.depth],
            item.motion === 'alt' ? 'hero-float-alt' : 'hero-float',
            item.className,
          )}
          style={
            {
              '--hero-duration': item.duration ?? '7s',
              '--hero-delay': item.delay ?? '0s',
            } as CSSProperties
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: depthOpacity[item.depth] }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.65,
            ease: [0.22, 1, 0.36, 1],
            delay: prefersReducedMotion ? 0 : index * 0.05,
          }}
        >
          {item.emoji}
        </motion.span>
      ))}
    </motion.div>
  )
}
