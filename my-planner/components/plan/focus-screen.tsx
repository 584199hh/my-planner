'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, Pause, Play, Square, Volume2, VolumeX } from 'lucide-react'
import { formatClock, formatHours, QUADRANTS, type Plan } from '@/lib/plan-types'
import type { FocusConfig } from './plan-sheet'

function Hourglass({ progress, running }: { progress: number; running: boolean }) {
  const p = Math.min(1, Math.max(0, progress))
  const kTop = Math.sqrt(1 - p)
  const kBottom = Math.sqrt(p)
  const topSand = `${60 - kTop * 48},${100 - kTop * 80} ${60 + kTop * 48},${100 - kTop * 80} 60,100`
  const emptyRatio = Math.sqrt(1 - p)
  const bottomSand = `${60 - emptyRatio * 48},${100 + emptyRatio * 80} ${60 + emptyRatio * 48},${100 + emptyRatio * 80} 108,180 12,180`

  return (
    <svg
      viewBox="0 0 120 200"
      className="h-64 w-40"
      role="img"
      aria-label={`沙漏进度 ${(p * 100).toFixed(0)}%`}
    >
      <defs>
        <clipPath id="glass-top">
          <polygon points="12,20 108,20 60,100" />
        </clipPath>
        <clipPath id="glass-bottom">
          <polygon points="60,100 108,180 12,180" />
        </clipPath>
      </defs>

      <polygon points="12,20 108,20 60,100" fill="var(--card)" />
      <polygon points="60,100 108,180 12,180" fill="var(--card)" />

      <g clipPath="url(#glass-top)">
        <polygon points={topSand} fill="var(--sand)" />
      </g>
      <g clipPath="url(#glass-bottom)">
        <polygon points={bottomSand} fill="var(--sand)" />
      </g>

      {running && p < 1 ? (
        <rect x="58.8" y="100" width="2.4" height="72" fill="var(--sand)" opacity="0.75">
          <animate
            attributeName="opacity"
            values="0.25;0.85;0.25"
            dur="1.1s"
            repeatCount="indefinite"
          />
        </rect>
      ) : null}

      <polygon
        points="12,20 108,20 60,100"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <polygon
        points="60,100 108,180 12,180"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="4" y="10" width="112" height="10" rx="5" fill="var(--accent)" />
      <rect x="4" y="180" width="112" height="10" rx="5" fill="var(--accent)" />
    </svg>
  )
}

export function FocusScreen({
  plan,
  config,
  onExit,
  onCommit,
}: {
  plan: Plan
  config: FocusConfig
  onExit: () => void
  onCommit: (seconds: number) => void
}) {
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(true)
  const [sound, setSound] = useState(false)
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null)

  const countdownTotal = config.countdownMinutes * 60
  const isCountdown = config.mode === 'down'
  const remaining = Math.max(0, countdownTotal - elapsed)

  const accumulated = plan.focusedSeconds + elapsed
  const baseTarget = plan.longTerm
    ? plan.targetHours * 3600
    : isCountdown
      ? countdownTotal
      : 3600
  // 非长期计划没有目标沙量时，沙漏至少能装下已累计的时长
  const targetSeconds = Math.max(baseTarget, plan.longTerm ? 1 : accumulated)
  const progress = accumulated / Math.max(1, targetSeconds)
  const sub = plan.subPlans.find((s) => s.id === config.subPlanId)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => window.clearInterval(id)
  }, [running])

  useEffect(() => {
    if (isCountdown && remaining === 0 && running) setRunning(false)
  }, [isCountdown, remaining, running])

  useEffect(() => {
    if (!sound) {
      audioRef.current?.ctx.close()
      audioRef.current = null
      return
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      last = 0.96 * last + 0.04 * white
      data[i] = last * 3
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1400
    filter.Q.value = 0.6
    const gain = ctx.createGain()
    gain.gain.value = 0.16
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start()
    audioRef.current = { ctx, gain }
    return () => {
      ctx.close()
      audioRef.current = null
    }
  }, [sound])

  useEffect(() => {
    if (!audioRef.current) return
    audioRef.current.gain.gain.value = running ? 0.16 : 0
  }, [running])

  const meta = QUADRANTS[plan.quadrant]

  return (
    <div className="flex min-h-dvh flex-col px-5 pt-6 pb-10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onExit()}
          className="flex size-9 items-center justify-center rounded-full bg-card text-foreground"
          aria-label="返回计划"
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="text-xs text-muted-foreground">
          {isCountdown ? `倒计时 ${config.countdownMinutes} 分钟` : '正计时'}
        </span>
        <button
          type="button"
          onClick={() => setSound((s) => !s)}
          className="ml-auto flex items-center gap-1.5 rounded-full bg-card px-3 py-2 text-[11px] text-foreground"
        >
          {sound ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
          流沙音效{sound ? '开' : '关'}
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        <span
          className="w-fit rounded-full px-2.5 py-1 text-[10px]"
          style={{ backgroundColor: meta.soft, color: meta.color }}
        >
          {meta.label}
        </span>
        <h1 className="font-serif text-2xl leading-8 text-balance text-foreground">
          {plan.title}
        </h1>
        {sub ? (
          <p className="text-xs text-muted-foreground">正在专注子计划 · {sub.title}</p>
        ) : null}
      </div>

      <div className="my-auto flex items-center gap-4 py-8">
        <Hourglass progress={progress} running={running} />
        <div className="flex flex-1 flex-col gap-4">
          <div>
            <p className="text-[11px] text-muted-foreground">此次专注</p>
            <p className="font-serif text-2xl tabular-nums text-foreground">
              {formatClock(elapsed)}
            </p>
          </div>
          {isCountdown ? (
            <div>
              <p className="text-[11px] text-muted-foreground">剩余</p>
              <p className="font-serif text-lg tabular-nums text-foreground">
                {formatClock(remaining)}
              </p>
            </div>
          ) : null}
          <div className="rounded-xl bg-card px-3 py-3">
            <p className="text-[11px] text-muted-foreground">累计已专注</p>
            <p className="font-serif text-base text-foreground">
              {formatHours(accumulated)} h
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
              总沙量 {(targetSeconds / 3600).toFixed(1)} h
              {plan.longTerm ? '（目标专注时长）' : ''} ·{' '}
              {(Math.min(1, progress) * 100).toFixed(0)}%
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="flex flex-[2] items-center justify-center gap-2 rounded-2xl bg-primary py-4 text-sm font-medium text-primary-foreground"
        >
          {running ? <Pause className="size-4" /> : <Play className="size-4" />}
          {running ? '暂停' : '继续'}
        </button>
        <button
          type="button"
          onClick={() => {
            onCommit(elapsed)
            onExit()
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-card py-4 text-sm font-medium text-foreground"
        >
          <Square className="size-4" />
          结束
        </button>
      </div>
    </div>
  )
}
