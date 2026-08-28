'use client'

import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { BottomSheet } from './bottom-sheet'
import {
  QUADRANTS,
  REPEAT_LABELS,
  WEEKDAY_LABELS,
  daysInMonth,
  todayISO,
  uid,
  type Plan,
  type Quadrant,
  type RepeatCycle,
  type SubPlan,
} from '@/lib/plan-types'

const quadrantOrder: Quadrant[] = [1, 2, 3, 4]
const repeatOrder: RepeatCycle[] = ['none', 'daily', 'weekly', 'monthly']

const labelCls = 'text-xs font-medium tracking-wide text-muted-foreground'
const inputCls =
  'w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-ring/25'

export function PlanEditor({
  open,
  plan,
  defaultQuadrant,
  onClose,
  onSave,
}: {
  open: boolean
  plan: Plan | null
  defaultQuadrant: Quadrant
  onClose: () => void
  onSave: (plan: Plan) => void
}) {
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [subPlans, setSubPlans] = useState<SubPlan[]>([])
  const [dueDate, setDueDate] = useState('')
  const [quadrant, setQuadrant] = useState<Quadrant>(defaultQuadrant)
  const [longTerm, setLongTerm] = useState(false)
  const [targetHours, setTargetHours] = useState('20')
  const [repeat, setRepeat] = useState<RepeatCycle>('none')
  const [weekdays, setWeekdays] = useState<number[]>([])
  const [monthDays, setMonthDays] = useState<number[]>([])
  const [error, setError] = useState('')

  const now = new Date()
  const monthDayCount = daysInMonth(now.getFullYear(), now.getMonth())

  const toggleIn = (
    list: number[],
    setList: (next: number[]) => void,
    value: number,
  ) => {
    setList(
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
    )
  }

  useEffect(() => {
    if (!open) return
    setError('')
    if (plan) {
      setTitle(plan.title)
      setNote(plan.note)
      setSubPlans(plan.subPlans)
      setDueDate(plan.dueDate)
      setQuadrant(plan.quadrant)
      setLongTerm(plan.longTerm)
      setTargetHours(plan.targetHours ? String(plan.targetHours) : '20')
      setRepeat(plan.repeat)
      setWeekdays(plan.weekdays ?? [])
      setMonthDays(plan.monthDays ?? [])
    } else {
      setTitle('')
      setNote('')
      setSubPlans([])
      setDueDate('')
      setQuadrant(defaultQuadrant)
      setLongTerm(false)
      setTargetHours('20')
      setRepeat('none')
      setWeekdays([])
      setMonthDays([])
    }
  }, [open, plan, defaultQuadrant])

  const submit = () => {
    if (!title.trim()) {
      setError('计划名称为必填项')
      return
    }
    if (repeat === 'weekly' && weekdays.length === 0) {
      setError('每周重复请至少勾选一个重复日期')
      return
    }
    if (repeat === 'monthly' && monthDays.length === 0) {
      setError('每月重复请至少勾选一个日期')
      return
    }
    const cleanSubs = subPlans.filter((s) => s.title.trim())
    const base: Plan = {
      id: plan?.id ?? uid(),
      title: title.trim(),
      note: note.trim(),
      subPlans: cleanSubs,
      dueDate,
      quadrant,
      longTerm,
      targetHours: longTerm ? Math.max(1, Number(targetHours) || 1) : 0,
      repeat,
      weekdays: repeat === 'weekly' ? [...weekdays].sort((a, b) => a - b) : [],
      monthDays: repeat === 'monthly' ? [...monthDays].sort((a, b) => a - b) : [],
      focusedSeconds: plan?.focusedSeconds ?? 0,
      focusCount: plan?.focusCount ?? 0,
      done: plan?.done ?? false,
      createdAt: plan?.createdAt ?? todayISO(),
      completedAt: plan?.completedAt,
    }
    onSave(base)
    onClose()
  }

  return (
    <BottomSheet
      open={open}
      title={plan ? '编辑计划' : '添加计划'}
      subtitle={`将落在「${QUADRANTS[quadrant].label}」象限 · 长按卡片可拖到其他象限`}
      onClose={onClose}
    >
      <div className="flex flex-col gap-5 pb-2">
        <div className="flex flex-col gap-2">
          <label className={labelCls} htmlFor="plan-title">
            计划名称 <span className="text-destructive">*</span>
          </label>
          <input
            id="plan-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setError('')
            }}
            placeholder="例如：整理线性代数错题"
            className={inputCls}
          />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>

        <div className="flex flex-col gap-2">
          <label className={labelCls} htmlFor="plan-note">
            计划备注（选填）
          </label>
          <textarea
            id="plan-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="补充背景、地点或注意事项"
            className={`${inputCls} resize-none leading-relaxed`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className={labelCls}>子计划（按条添加）</span>
            <button
              type="button"
              onClick={() =>
                setSubPlans((prev) => [...prev, { id: uid(), title: '', done: false }])
              }
              className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground"
            >
              <Plus className="size-3.5" />
              添加一条
            </button>
          </div>
          {subPlans.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-3 py-3 text-xs leading-relaxed text-muted-foreground">
              暂无子计划。拆分成小步骤，专注时可单独选择其中一条。
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {subPlans.map((s, i) => (
                <li key={s.id} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center font-serif text-xs text-muted-foreground">
                    {i + 1}
                  </span>
                  <input
                    value={s.title}
                    onChange={(e) =>
                      setSubPlans((prev) =>
                        prev.map((item) =>
                          item.id === s.id ? { ...item, title: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder={`子计划 ${i + 1}`}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    aria-label={`删除子计划 ${i + 1}`}
                    onClick={() =>
                      setSubPlans((prev) => prev.filter((item) => item.id !== s.id))
                    }
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className={labelCls} htmlFor="plan-due">
            具体完成日期（选填）
          </label>
          <input
            id="plan-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className={labelCls}>所属象限</span>
          <div className="grid grid-cols-2 gap-2">
            {quadrantOrder.map((q) => {
              const active = quadrant === q
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuadrant(q)}
                  style={
                    active
                      ? { backgroundColor: QUADRANTS[q].color, borderColor: QUADRANTS[q].color }
                      : { borderColor: 'var(--border)' }
                  }
                  className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                    active ? 'text-primary-foreground' : 'bg-background text-foreground'
                  }`}
                >
                  {QUADRANTS[q].label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className={labelCls}>是否长期坚持计划</span>
          <div className="flex gap-2">
            {[
              { v: false, t: '否' },
              { v: true, t: '是' },
            ].map((o) => (
              <button
                key={o.t}
                type="button"
                onClick={() => setLongTerm(o.v)}
                className={`flex-1 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  longTerm === o.v
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground'
                }`}
              >
                {o.t}
              </button>
            ))}
          </div>
          {longTerm ? (
            <div className="mt-1 flex items-center gap-3 rounded-xl bg-secondary px-3 py-3">
              <label className="text-xs text-secondary-foreground" htmlFor="plan-target">
                目标专注时长
              </label>
              <input
                id="plan-target"
                type="number"
                min={1}
                value={targetHours}
                onChange={(e) => setTargetHours(e.target.value)}
                className="w-20 rounded-lg border border-border bg-card px-2 py-1.5 text-center text-sm text-foreground outline-none focus:border-primary"
              />
              <span className="text-xs text-secondary-foreground">h</span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <span className={labelCls}>重复周期</span>
          <div className="flex flex-wrap gap-2">
            {repeatOrder.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRepeat(r)
                  setError('')
                }}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  repeat === r
                    ? 'border-accent bg-accent text-accent-foreground'
                    : 'border-border bg-background text-muted-foreground'
                }`}
              >
                {REPEAT_LABELS[r]}
              </button>
            ))}
          </div>

          {repeat === 'weekly' ? (
            <div className="mt-1 flex flex-col gap-2 rounded-xl bg-secondary px-3 py-3">
              <span className="text-xs text-secondary-foreground">重复日期（周）</span>
              <div className="flex gap-1.5">
                {WEEKDAY_LABELS.map((label, i) => {
                  const value = i + 1
                  const active = weekdays.includes(value)
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleIn(weekdays, setWeekdays, value)}
                      className={`flex size-9 flex-1 items-center justify-center rounded-lg border text-xs font-medium transition ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {repeat === 'monthly' ? (
            <div className="mt-1 flex flex-col gap-2 rounded-xl bg-secondary px-3 py-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-secondary-foreground">
                  重复日期（{now.getMonth() + 1} 月）
                </span>
                <span className="text-[11px] text-muted-foreground">
                  已选 {monthDays.length} 天
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: monthDayCount }, (_, i) => i + 1).map((d) => {
                  const active = monthDays.includes(d)
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleIn(monthDays, setMonthDays, d)}
                      className={`flex h-8 items-center justify-center rounded-lg border text-[11px] tabular-nums transition ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground'
                      }`}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>

        {error ? (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-5 flex gap-3 border-t border-border bg-card px-5 pt-4 pb-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-border bg-background py-3 text-sm font-medium text-foreground"
          >
            取消
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-[2] rounded-xl bg-primary py-3 text-sm font-medium text-primary-foreground"
          >
            {plan ? '保存修改' : '种下这个计划'}
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}
