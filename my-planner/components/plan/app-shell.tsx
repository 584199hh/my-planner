'use client'

import { useState } from 'react'
import { BarChart3, Hourglass, LayoutGrid, Plus } from 'lucide-react'
import { usePlanStore } from './store'
import { QuadrantBoard } from './quadrant-board'
import { PlanEditor } from './plan-editor'
import { PlanSheet, type FocusConfig } from './plan-sheet'
import { FocusScreen } from './focus-screen'
import { StatsScreen } from './stats-screen'
import { formatHours, todayISO, type Plan, type Quadrant } from '@/lib/plan-types'

type Tab = 'board' | 'focus' | 'stats'

export function AppShell() {
  const store = usePlanStore()
  const [tab, setTab] = useState<Tab>('board')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)
  const [defaultQuadrant, setDefaultQuadrant] = useState<Quadrant>(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focus, setFocus] = useState<FocusConfig | null>(null)

  const selected = store.plans.find((p) => p.id === selectedId) ?? null
  const focusPlan = store.plans.find((p) => p.id === focus?.planId) ?? null

  const todayFocus = store.sessions
    .filter((s) => s.date === todayISO())
    .reduce((acc, s) => acc + s.seconds, 0)
  const undoneCount = store.plans.filter((p) => !p.done).length

  const openAdd = (q: Quadrant) => {
    setDefaultQuadrant(q)
    setEditing(null)
    setEditorOpen(true)
  }

  if (tab === 'focus' && focus && focusPlan) {
    return (
      <main className="mx-auto min-h-dvh w-full max-w-md">
        <FocusScreen
          plan={focusPlan}
          config={focus}
          onExit={() => {
            setFocus(null)
            setTab('board')
          }}
          onCommit={(seconds) =>
            store.commitFocus(focus.planId, seconds, focus.subPlanId)
          }
        />
      </main>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="flex items-end justify-between px-5 pt-7 pb-4">
        <div className="flex flex-col gap-1">
          <p className="text-[11px] tracking-[0.2em] text-muted-foreground">
            FOREST PLANNER
          </p>
          <h1 className="font-serif text-2xl leading-8 text-foreground">林间计划</h1>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-muted-foreground">今日专注</p>
          <p className="font-serif text-lg text-foreground">{formatHours(todayFocus)} h</p>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28">
        {tab === 'board' ? (
          <div className="flex flex-col gap-3">
            <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
              待完成 {undoneCount} 项 · 点击象限空白处添加计划，长按计划卡片可拖到其他象限
            </p>
            <QuadrantBoard
              plans={store.plans}
              onAdd={openAdd}
              onSelect={(p) => setSelectedId(p.id)}
              onMove={store.movePlan}
            />
          </div>
        ) : null}

        {tab === 'focus' ? (
          <div className="flex flex-col gap-3">
            <h2 className="px-1 font-serif text-base text-foreground">选择要专注的计划</h2>
            <ul className="flex flex-col gap-2">
              {store.plans
                .filter((p) => !p.done)
                .map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 text-left"
                    >
                      <Hourglass className="size-4 shrink-0 text-primary" />
                      <span className="flex-1 text-sm text-foreground">{p.title}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatHours(p.focusedSeconds)} h
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}

        {tab === 'stats' ? (
          <StatsScreen plans={store.plans} sessions={store.sessions} />
        ) : null}
      </main>

      {tab === 'board' ? (
        <button
          type="button"
          onClick={() => openAdd(1)}
          aria-label="快速添加计划"
          className="fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-lg"
        >
          <Plus className="size-4" />
          新计划
        </button>
      ) : null}

      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-md items-center gap-1 border-t border-border bg-card px-4 pt-2 pb-4">
        {(
          [
            { key: 'board' as Tab, label: '计划', icon: LayoutGrid },
            { key: 'focus' as Tab, label: '专注', icon: Hourglass },
            { key: 'stats' as Tab, label: '统计', icon: BarChart3 },
          ]
        ).map((item) => {
          const active = tab === item.key
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] ${
                active ? 'text-primary' : 'text-muted-foreground'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <item.icon className="size-5" />
              {item.label}
            </button>
          )
        })}
      </nav>

      <PlanSheet
        plan={selected}
        onClose={() => setSelectedId(null)}
        onEdit={(p) => {
          setEditing(p)
          setDefaultQuadrant(p.quadrant)
          setSelectedId(null)
          setEditorOpen(true)
        }}
        onDelete={store.removePlan}
        onToggleDone={store.togglePlanDone}
        onToggleSub={store.toggleSubPlan}
        onStartFocus={(config) => {
          setFocus(config)
          setSelectedId(null)
          setTab('focus')
        }}
      />

      <PlanEditor
        open={editorOpen}
        plan={editing}
        defaultQuadrant={defaultQuadrant}
        onClose={() => {
          setEditorOpen(false)
          setEditing(null)
        }}
        onSave={(plan) => {
          if (editing) store.updatePlan(plan.id, plan)
          else store.addPlan(plan)
        }}
      />
    </div>
  )
}
