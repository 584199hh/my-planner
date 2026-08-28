'use client'

import { useMemo, useState } from 'react'
import { Leaf, Sprout } from 'lucide-react'
import {
  QUADRANTS,
  daysBetween,
  formatHours,
  overdueDays,
  toISO,
  todayISO,
  type FocusSession,
  type Plan,
  type Quadrant,
} from '@/lib/plan-types'

type PeriodKey = 'week' | 'month' | 'year' | 'last7' | 'last30' | 'custom'

const periodOptions: { key: PeriodKey; label: string }[] = [
  { key: 'week', label: '本周' },
  { key: 'month', label: '本月' },
  { key: 'year', label: '本年' },
  { key: 'last7', label: '近 7 天' },
  { key: 'last30', label: '近 30 天' },
  { key: 'custom', label: '自定义' },
]

function shiftISO(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toISO(d)
}

function rangeOf(key: PeriodKey, from: string, to: string) {
  const now = new Date()
  const end = todayISO()
  switch (key) {
    case 'week': {
      const day = now.getDay() === 0 ? 7 : now.getDay()
      return { start: shiftISO(-(day - 1)), end }
    }
    case 'month':
      return { start: toISO(new Date(now.getFullYear(), now.getMonth(), 1)), end }
    case 'year':
      return { start: toISO(new Date(now.getFullYear(), 0, 1)), end }
    case 'last7':
      return { start: shiftISO(-6), end }
    case 'last30':
      return { start: shiftISO(-29), end }
    case 'custom':
      return { start: from || shiftISO(-13), end: to || end }
  }
}

function inRange(date: string, start: string, end: string) {
  return !!date && date >= start && date <= end
}

export function StatsScreen({
  plans,
  sessions,
}: {
  plans: Plan[]
  sessions: FocusSession[]
}) {
  const [period, setPeriod] = useState<PeriodKey>('month')
  const [from, setFrom] = useState(shiftISO(-13))
  const [to, setTo] = useState(todayISO())

  const { start, end } = rangeOf(period, from, to)

  const longTermStats = useMemo(() => {
    return plans
      .filter((p) => p.longTerm)
      .map((p) => {
        const periodSeconds = sessions
          .filter((s) => s.planId === p.id && inRange(s.date, start, end))
          .reduce((acc, s) => acc + s.seconds, 0)
        return {
          plan: p,
          periodSeconds,
          ratio: Math.min(1, p.focusedSeconds / Math.max(1, p.targetHours * 3600)),
        }
      })
      .sort((a, b) => b.plan.focusedSeconds - a.plan.focusedSeconds)
  }, [plans, sessions, start, end])

  const collected = useMemo(
    () =>
      plans
        .filter((p) => p.done && inRange(p.completedAt ?? '', start, end))
        .sort((a, b) => (a.completedAt! < b.completedAt! ? 1 : -1)),
    [plans, start, end],
  )

  const pending = useMemo(
    () => plans.filter((p) => !p.done).sort((a, b) => overdueDays(b) - overdueDays(a)),
    [plans],
  )

  const periodFocusSeconds = sessions
    .filter((s) => inRange(s.date, start, end))
    .reduce((acc, s) => acc + s.seconds, 0)

  const byQuadrant = (q: Quadrant) => collected.filter((p) => p.quadrant === q).length

  const dayCount = Math.max(1, daysBetween(start, end) + 1)

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {periodOptions.map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => setPeriod(o.key)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                period === o.key
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {period === 'custom' ? (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              aria-label="开始日期"
              className="flex-1 rounded-xl border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary"
            />
            <span className="text-xs text-muted-foreground">至</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              aria-label="结束日期"
              className="flex-1 rounded-xl border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>
        ) : null}
        <p className="text-[11px] text-muted-foreground">
          {start} 至 {end} · 共 {dayCount} 天 · 专注{' '}
          <span className="font-serif text-foreground">
            {formatHours(periodFocusSeconds)} h
          </span>
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-1.5 font-serif text-base text-foreground">
          <Sprout className="size-4 text-primary" />
          长期计划专注时长
        </h2>
        {longTermStats.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-xs text-muted-foreground">
            还没有长期坚持的计划，去主界面创建一个吧。
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {longTermStats.map(({ plan, periodSeconds, ratio }) => (
              <li
                key={plan.id}
                className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3.5"
              >
                <div className="flex items-baseline gap-2">
                  <span className="flex-1 text-sm text-foreground">{plan.title}</span>
                  <span className="font-serif text-sm text-foreground">
                    {formatHours(plan.focusedSeconds)}
                    <span className="text-xs text-muted-foreground">
                      /{plan.targetHours} h
                    </span>
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${ratio * 100}%`,
                      backgroundColor: QUADRANTS[plan.quadrant].color,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>累计专注 {plan.focusCount} 次</span>
                  <span>本周期投入 {formatHours(periodSeconds)} h</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="flex items-center gap-1.5 font-serif text-base text-foreground">
            <Leaf className="size-4 text-primary" />
            计划手账
          </h2>
          <span className="text-[11px] text-muted-foreground">
            已收集 {collected.length} 片叶子
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {([1, 2, 3, 4] as Quadrant[]).map((q) => (
            <span
              key={q}
              className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[10px] text-muted-foreground"
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: QUADRANTS[q].color }}
                aria-hidden
              />
              {QUADRANTS[q].label} {byQuadrant(q)}
            </span>
          ))}
        </div>

        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          {collected.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              这个周期还没有收集到完成的计划，先去专注一小段时间。
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {collected.map((p) => {
                const meta = QUADRANTS[p.quadrant]
                return (
                  <li
                    key={p.id}
                    className="flex max-w-full flex-col gap-1 rounded-xl px-3 py-2"
                    style={{
                      backgroundColor: `color-mix(in oklab, ${meta.color} ${
                        40 + meta.weight * 60
                      }%, var(--card))`,
                    }}
                  >
                    <span className="text-[11px] leading-4 text-primary-foreground">
                      {p.title}
                    </span>
                    <span className="text-[10px] text-primary-foreground/80">
                      {p.completedAt} · {formatHours(p.focusedSeconds)} h
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-xs font-medium text-foreground">尚未收集（灰叶）</p>
          <ul className="flex flex-wrap gap-2">
            {pending.map((p) => {
              const late = overdueDays(p)
              return (
                <li
                  key={p.id}
                  className="flex flex-col gap-0.5 rounded-xl bg-muted px-3 py-2"
                >
                  <span className="text-[11px] leading-4 text-muted-foreground">
                    {p.title}
                  </span>
                  <span
                    className="text-[10px]"
                    style={{ color: late > 0 ? 'var(--q1)' : 'var(--muted-foreground)' }}
                  >
                    {late > 0 ? `已延后 ${late} 天` : p.dueDate || '未设定日期'}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            延后的计划每天都会重新计入。若某条琐事连续延后，说明创建时高估了体力预算，把它拆小或直接放进「不重要不紧急」。
          </p>
        </div>
      </section>
    </div>
  )
}
