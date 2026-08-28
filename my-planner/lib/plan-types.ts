export type Quadrant = 1 | 2 | 3 | 4
export type RepeatCycle = 'none' | 'daily' | 'weekly' | 'monthly'

export interface SubPlan {
  id: string
  title: string
  done: boolean
}

export interface FocusSession {
  id: string
  planId: string
  subPlanId?: string
  seconds: number
  /** yyyy-mm-dd */
  date: string
}

export interface Plan {
  id: string
  title: string
  note: string
  subPlans: SubPlan[]
  /** yyyy-mm-dd，空字符串表示未设定 */
  dueDate: string
  quadrant: Quadrant
  longTerm: boolean
  /** 目标专注时长，单位 h，仅长期计划使用 */
  targetHours: number
  repeat: RepeatCycle
  /** 每周重复时选中的星期：1=周一 … 7=周日 */
  weekdays: number[]
  /** 每月重复时选中的日期：1 … 31 */
  monthDays: number[]
  focusedSeconds: number
  focusCount: number
  done: boolean
  createdAt: string
  completedAt?: string
}

export const QUADRANTS: Record<
  Quadrant,
  { label: string; short: string; color: string; soft: string; weight: number }
> = {
  1: { label: '紧急且重要', short: '要事', color: 'var(--q1)', soft: 'var(--q1-soft)', weight: 1 },
  2: { label: '紧急不重要', short: '急事', color: 'var(--q2)', soft: 'var(--q2-soft)', weight: 0.75 },
  3: { label: '重要不紧急', short: '养成', color: 'var(--q3)', soft: 'var(--q3-soft)', weight: 0.55 },
  4: { label: '不重要不紧急', short: '琐事', color: 'var(--q4)', soft: 'var(--q4-soft)', weight: 0.35 },
}

export const REPEAT_LABELS: Record<RepeatCycle, string> = {
  none: '不重复',
  daily: '每日',
  weekly: '每周',
  monthly: '每月',
}

/** 1=周一 … 7=周日 */
export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']

export function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate()
}

/** 重复周期的完整描述，例如「每周 · 一/三/五」 */
export function repeatText(plan: Pick<Plan, 'repeat' | 'weekdays' | 'monthDays'>) {
  if (plan.repeat === 'weekly' && plan.weekdays.length > 0) {
    const days = [...plan.weekdays]
      .sort((a, b) => a - b)
      .map((d) => WEEKDAY_LABELS[d - 1])
      .join('/')
    return `每周 · ${days}`
  }
  if (plan.repeat === 'monthly' && plan.monthDays.length > 0) {
    const days = [...plan.monthDays].sort((a, b) => a - b)
    const shown = days.slice(0, 5).join('、')
    return `每月 · ${shown}${days.length > 5 ? ` 等 ${days.length} 天` : ' 号'}`
  }
  return REPEAT_LABELS[plan.repeat]
}

export function todayISO() {
  const d = new Date()
  return toISO(d)
}

export function toISO(d: Date) {
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function daysBetween(fromISO: string, toISODate: string) {
  const a = new Date(`${fromISO}T00:00:00`).getTime()
  const b = new Date(`${toISODate}T00:00:00`).getTime()
  return Math.round((b - a) / 86400000)
}

/** 逾期天数：>0 表示已延后 */
export function overdueDays(plan: Plan, base = todayISO()) {
  if (plan.done || !plan.dueDate || plan.repeat !== 'none') return 0
  const diff = daysBetween(plan.dueDate, base)
  return diff > 0 ? diff : 0
}

export function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = `${Math.floor(s / 3600)}`.padStart(2, '0')
  const m = `${Math.floor((s % 3600) / 60)}`.padStart(2, '0')
  const sec = `${s % 60}`.padStart(2, '0')
  return `${h}:${m}:${sec}`
}

export function formatHours(totalSeconds: number) {
  return (totalSeconds / 3600).toFixed(1)
}

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}
