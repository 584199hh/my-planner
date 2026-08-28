'use client'

import { useEffect, useState } from 'react'
import {
  CircleCheck,
  Circle,
  Hourglass,
  Pencil,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { BottomSheet } from './bottom-sheet'
import {
  QUADRANTS,
  REPEAT_LABELS,
  formatHours,
  overdueDays,
  type Plan,
} from '@/lib/plan-types'

export interface FocusConfig {
  planId: string
  subPlanId?: string
  mode: 'up' | 'down'
  countdownMinutes: number
}

export function PlanSheet({
  plan,
  onClose,
  onEdit,
  onDelete,
  onToggleDone,
  onToggleSub,
  onStartFocus,
}: {
  plan: Plan | null
  onClose: () => void
  onEdit: (plan: Plan) => void
  onDelete: (id: string) => void
  onToggleDone: (id: string) => void
  onToggleSub: (planId: string, subId: string) => void
  onStartFocus: (config: FocusConfig) => void
}) {
  const [focusOpen, setFocusOpen] = useState(false)
  const [mode, setMode] = useState<'up' | 'down'>('up')
  const [minutes, setMinutes] = useState(25)
  const [subId, setSubId] = useState<string | undefined>(undefined)

  useEffect(() => {
    setFocusOpen(false)
    setMode('up')
    setMinutes(25)
    setSubId(undefined)
  }, [plan?.id])

  if (!plan) return null

  const meta = QUADRANTS[plan.quadrant]
  const late = overdueDays(plan)

  return (
    <BottomSheet open={!!plan} title={plan.title} subtitle={meta.label} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-2">
        {plan.note ? (
          <p className="rounded-xl bg-secondary px-3 py-3 text-xs leading-relaxed text-secondary-foreground">
            {plan.note}
          </p>
        ) : null}

        <dl className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl border border-border px-3 py-2">
            <dt className="text-muted-foreground">完成日期</dt>
            <dd className="mt-0.5 text-foreground">{plan.dueDate || '未设定'}</dd>
          </div>
          <div className="rounded-xl border border-border px-3 py-2">
            <dt className="text-muted-foreground">重复周期</dt>
            <dd className="mt-0.5 text-foreground">{REPEAT_LABELS[plan.repeat]}</dd>
          </div>
          <div className="rounded-xl border border-border px-3 py-2">
            <dt className="text-muted-foreground">累计专注</dt>
            <dd className="mt-0.5 text-foreground">
              {formatHours(plan.focusedSeconds)} h · {plan.focusCount} 次
            </dd>
          </div>
          <div className="rounded-xl border border-border px-3 py-2">
            <dt className="text-muted-foreground">长期坚持</dt>
            <dd className="mt-0.5 text-foreground">
              {plan.longTerm ? `目标 ${plan.targetHours} h` : '否'}
            </dd>
          </div>
        </dl>

        {late > 0 ? (
          <p
            className="rounded-xl px-3 py-2.5 text-[11px] leading-relaxed"
            style={{ backgroundColor: 'var(--q1-soft)', color: 'var(--q1)' }}
          >
            已延后 {late} 天。若是琐事，建议下调象限或直接拆小，别让它每天占用体力预算。
          </p>
        ) : null}

        {plan.subPlans.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">子计划</span>
            <ul className="flex flex-col gap-1.5">
              {plan.subPlans.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onToggleSub(plan.id, s.id)}
                    className="flex w-full items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-left text-xs"
                  >
                    {s.done ? (
                      <CircleCheck className="size-4 shrink-0 text-primary" />
                    ) : (
                      <Circle className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <span
                      className={
                        s.done ? 'text-muted-foreground line-through' : 'text-foreground'
                      }
                    >
                      {s.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {focusOpen ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/60 px-3 py-3">
            <span className="text-xs font-medium text-secondary-foreground">
              专注方式
            </span>
            <div className="flex gap-2">
              {[
                { v: 'up' as const, t: '正计时', icon: TrendingUp },
                { v: 'down' as const, t: '倒计时', icon: Timer },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setMode(o.v)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                    mode === o.v
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground'
                  }`}
                >
                  <o.icon className="size-3.5" />
                  {o.t}
                </button>
              ))}
            </div>

            {mode === 'down' ? (
              <div className="flex flex-wrap gap-2">
                {[15, 25, 45, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinutes(m)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] ${
                      minutes === m
                        ? 'border-accent bg-accent text-accent-foreground'
                        : 'border-border bg-card text-muted-foreground'
                    }`}
                  >
                    {m} 分钟
                  </button>
                ))}
              </div>
            ) : null}

            {plan.subPlans.length > 0 ? (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-secondary-foreground">
                  专注哪一条子计划
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSubId(undefined)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] ${
                      subId === undefined
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-muted-foreground'
                    }`}
                  >
                    整个计划
                  </button>
                  {plan.subPlans.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSubId(s.id)}
                      className={`rounded-full border px-3 py-1.5 text-[11px] ${
                        subId === s.id
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground'
                      }`}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() =>
                onStartFocus({
                  planId: plan.id,
                  subPlanId: subId,
                  mode,
                  countdownMinutes: minutes,
                })
              }
              className="rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground"
            >
              开始专注
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setFocusOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground"
          >
            <Hourglass className="size-4" />
            前往专注
          </button>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(plan)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-background py-2.5 text-xs text-foreground"
          >
            <Pencil className="size-3.5" />
            编辑
          </button>
          <button
            type="button"
            onClick={() => onToggleDone(plan.id)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-background py-2.5 text-xs text-foreground"
          >
            <CircleCheck className="size-3.5" />
            {plan.done ? '取消完成' : '标记完成'}
          </button>
          <button
            type="button"
            onClick={() => {
              onDelete(plan.id)
              onClose()
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2.5 text-xs"
            style={{ color: 'var(--destructive)' }}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}
