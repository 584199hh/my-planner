'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  toISO,
  todayISO,
  uid,
  type FocusSession,
  type Plan,
  type Quadrant,
} from '@/lib/plan-types'

function shift(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toISO(d)
}

function makePlan(p: Partial<Plan> & { title: string; quadrant: Quadrant }): Plan {
  return {
    id: uid(),
    note: '',
    subPlans: [],
    dueDate: '',
    longTerm: false,
    targetHours: 0,
    repeat: 'none',
    weekdays: [],
    monthDays: [],
    focusedSeconds: 0,
    focusCount: 0,
    done: false,
    createdAt: todayISO(),
    ...p,
  }
}

const seedPlans: Plan[] = [
  makePlan({
    title: '期末《数据结构》复习',
    quadrant: 1,
    note: '周四下午三点考试，重点在树与图',
    dueDate: shift(1),
    subPlans: [
      { id: uid(), title: '整理二叉树笔记', done: true },
      { id: uid(), title: '刷图论真题 20 道', done: false },
      { id: uid(), title: '默写常用排序复杂度', done: false },
    ],
    focusedSeconds: 5400,
    focusCount: 3,
  }),
  makePlan({
    title: '回复导师邮件与组会材料',
    quadrant: 2,
    dueDate: shift(-2),
    focusedSeconds: 1200,
    focusCount: 1,
  }),
  makePlan({
    title: '每日英语精读',
    quadrant: 3,
    longTerm: true,
    targetHours: 60,
    repeat: 'daily',
    focusedSeconds: 96000,
    focusCount: 42,
    subPlans: [
      { id: uid(), title: '外刊一篇', done: false },
      { id: uid(), title: '生词本复盘', done: false },
    ],
  }),
  makePlan({
    title: '晨间跑步与拉伸',
    quadrant: 3,
    longTerm: true,
    targetHours: 40,
    repeat: 'daily',
    focusedSeconds: 43200,
    focusCount: 25,
  }),
  makePlan({
    title: '整理书桌与旧笔记',
    quadrant: 4,
    dueDate: shift(-5),
  }),
  makePlan({
    title: '挑选宿舍绿植',
    quadrant: 4,
    repeat: 'monthly',
    monthDays: [1, 15],
  }),
  makePlan({
    title: '游泳与体能训练',
    quadrant: 3,
    longTerm: true,
    targetHours: 30,
    repeat: 'weekly',
    weekdays: [2, 4, 6],
    focusedSeconds: 21600,
    focusCount: 12,
  }),
  makePlan({
    title: '完成课程小组作业初稿',
    quadrant: 1,
    done: true,
    dueDate: shift(-3),
    completedAt: shift(-3),
    focusedSeconds: 7200,
    focusCount: 4,
  }),
  makePlan({
    title: '交实习申请表',
    quadrant: 2,
    done: true,
    completedAt: shift(-1),
    focusedSeconds: 1800,
    focusCount: 1,
  }),
  makePlan({
    title: '读完《瓦尔登湖》第三章',
    quadrant: 3,
    done: true,
    completedAt: shift(-6),
    focusedSeconds: 3600,
    focusCount: 2,
  }),
]

const seedSessions: FocusSession[] = Array.from({ length: 26 }, (_, i) => {
  const plan = seedPlans[i % 4]
  return {
    id: uid(),
    planId: plan.id,
    seconds: 900 + ((i * 37) % 40) * 60,
    date: shift(-((i * 3) % 28)),
  }
})

interface Store {
  plans: Plan[]
  sessions: FocusSession[]
  addPlan: (plan: Plan) => void
  updatePlan: (id: string, patch: Partial<Plan>) => void
  removePlan: (id: string) => void
  movePlan: (id: string, quadrant: Quadrant) => void
  togglePlanDone: (id: string) => void
  toggleSubPlan: (planId: string, subId: string) => void
  commitFocus: (planId: string, seconds: number, subPlanId?: string) => void
}

const StoreContext = createContext<Store | null>(null)

export function PlanStoreProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<Plan[]>(seedPlans)
  const [sessions, setSessions] = useState<FocusSession[]>(seedSessions)

  const addPlan = useCallback((plan: Plan) => {
    setPlans((prev) => [plan, ...prev])
  }, [])

  const updatePlan = useCallback((id: string, patch: Partial<Plan>) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }, [])

  const removePlan = useCallback((id: string) => {
    setPlans((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const movePlan = useCallback((id: string, quadrant: Quadrant) => {
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, quadrant } : p)))
  }, [])

  const togglePlanDone = useCallback((id: string) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, done: !p.done, completedAt: !p.done ? todayISO() : undefined }
          : p,
      ),
    )
  }, [])

  const toggleSubPlan = useCallback((planId: string, subId: string) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.id === planId
          ? {
              ...p,
              subPlans: p.subPlans.map((s) =>
                s.id === subId ? { ...s, done: !s.done } : s,
              ),
            }
          : p,
      ),
    )
  }, [])

  const commitFocus = useCallback(
    (planId: string, seconds: number, subPlanId?: string) => {
      if (seconds <= 0) return
      setPlans((prev) =>
        prev.map((p) =>
          p.id === planId
            ? {
                ...p,
                focusedSeconds: p.focusedSeconds + seconds,
                focusCount: p.focusCount + 1,
              }
            : p,
        ),
      )
      setSessions((prev) => [
        { id: uid(), planId, subPlanId, seconds, date: todayISO() },
        ...prev,
      ])
    },
    [],
  )

  const value = useMemo(
    () => ({
      plans,
      sessions,
      addPlan,
      updatePlan,
      removePlan,
      movePlan,
      togglePlanDone,
      toggleSubPlan,
      commitFocus,
    }),
    [
      plans,
      sessions,
      addPlan,
      updatePlan,
      removePlan,
      movePlan,
      togglePlanDone,
      toggleSubPlan,
      commitFocus,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function usePlanStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('usePlanStore 必须在 PlanStoreProvider 内使用')
  return ctx
}
