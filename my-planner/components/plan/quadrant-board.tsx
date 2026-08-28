'use client'

import { useEffect, useRef, useState } from 'react'
import { CircleCheck, Clock3, Infinity as InfinityIcon, Plus, Repeat } from 'lucide-react'
import {
  QUADRANTS,
  REPEAT_LABELS,
  formatHours,
  overdueDays,
  type Plan,
  type Quadrant,
} from '@/lib/plan-types'

const order: Quadrant[] = [1, 2, 3, 4]

interface DragState {
  planId: string
  title: string
  color: string
  x: number
  y: number
}

export function QuadrantBoard({
  plans,
  onAdd,
  onSelect,
  onMove,
}: {
  plans: Plan[]
  onAdd: (q: Quadrant) => void
  onSelect: (plan: Plan) => void
  onMove: (planId: string, q: Quadrant) => void
}) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const [hover, setHover] = useState<Quadrant | null>(null)
  const pressTimer = useRef<number | null>(null)
  const startPoint = useRef<{ x: number; y: number } | null>(null)

  const clearTimer = () => {
    if (pressTimer.current) {
      window.clearTimeout(pressTimer.current)
      pressTimer.current = null
    }
  }

  useEffect(() => {
    if (!drag) return
    const quadrantAt = (x: number, y: number): Quadrant | null => {
      const el = document.elementFromPoint(x, y)?.closest('[data-quadrant]')
      const value = el?.getAttribute('data-quadrant')
      return value ? (Number(value) as Quadrant) : null
    }
    const onMoveEvt = (e: PointerEvent) => {
      e.preventDefault()
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : d))
      setHover(quadrantAt(e.clientX, e.clientY))
    }
    const onUp = (e: PointerEvent) => {
      const target = quadrantAt(e.clientX, e.clientY)
      if (target) onMove(drag.planId, target)
      setDrag(null)
      setHover(null)
    }
    window.addEventListener('pointermove', onMoveEvt, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMoveEvt)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [drag, onMove])

  const handlePointerDown = (e: React.PointerEvent, plan: Plan) => {
    startPoint.current = { x: e.clientX, y: e.clientY }
    const { clientX, clientY } = e
    clearTimer()
    pressTimer.current = window.setTimeout(() => {
      if (navigator.vibrate) navigator.vibrate(12)
      setDrag({
        planId: plan.id,
        title: plan.title,
        color: QUADRANTS[plan.quadrant].color,
        x: clientX,
        y: clientY,
      })
    }, 350)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!startPoint.current || drag) return
    const dx = Math.abs(e.clientX - startPoint.current.x)
    const dy = Math.abs(e.clientY - startPoint.current.y)
    if (dx > 8 || dy > 8) clearTimer()
  }

  return (
    <div className="relative flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        {order.map((q) => {
          const meta = QUADRANTS[q]
          const list = plans.filter((p) => p.quadrant === q)
          const undone = list.filter((p) => !p.done).length
          const isHover = hover === q
          return (
            <section
              key={q}
              data-quadrant={q}
              aria-label={meta.label}
              style={{
                backgroundColor: isHover ? meta.soft : 'var(--card)',
                borderColor: isHover ? meta.color : 'var(--border)',
              }}
              className="flex min-h-[190px] flex-col rounded-2xl border transition-colors"
            >
              <header className="flex items-center gap-1.5 px-3 pt-3 pb-2">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden
                />
                <h3 className="font-serif text-[13px] leading-4 text-foreground">
                  {meta.label}
                </h3>
                <span className="ml-auto font-serif text-[11px] text-muted-foreground">
                  {undone}
                </span>
              </header>

              <ul className="flex flex-col gap-1.5 px-2">
                {list.map((plan) => {
                  const late = overdueDays(plan)
                  const subDone = plan.subPlans.filter((s) => s.done).length
                  const dragging = drag?.planId === plan.id
                  return (
                    <li key={plan.id}>
                      <button
                        type="button"
                        onPointerDown={(e) => handlePointerDown(e, plan)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={clearTimer}
                        onPointerLeave={clearTimer}
                        onClick={() => {
                          if (!drag) onSelect(plan)
                        }}
                        onContextMenu={(e) => e.preventDefault()}
                        style={{
                          backgroundColor: plan.done ? 'var(--muted)' : meta.soft,
                          borderLeftColor: plan.done ? 'var(--done)' : meta.color,
                          opacity: dragging ? 0.35 : 1,
                        }}
                        className="w-full touch-none rounded-lg border-l-[3px] px-2.5 py-2 text-left select-none"
                      >
                        <span
                          className={`flex items-start gap-1 text-[12px] leading-4 ${
                            plan.done
                              ? 'text-muted-foreground line-through'
                              : 'text-foreground'
                          }`}
                        >
                          {plan.done ? (
                            <CircleCheck className="mt-0.5 size-3 shrink-0" />
                          ) : null}
                          <span className="text-pretty">{plan.title}</span>
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted-foreground">
                          {plan.subPlans.length > 0 ? (
                            <span>
                              子 {subDone}/{plan.subPlans.length}
                            </span>
                          ) : null}
                          {plan.longTerm ? (
                            <span className="flex items-center gap-0.5">
                              <InfinityIcon className="size-2.5" />
                              {formatHours(plan.focusedSeconds)}/{plan.targetHours}h
                            </span>
                          ) : null}
                          {plan.repeat !== 'none' ? (
                            <span className="flex items-center gap-0.5">
                              <Repeat className="size-2.5" />
                              {REPEAT_LABELS[plan.repeat]}
                            </span>
                          ) : null}
                          {late > 0 ? (
                            <span
                              className="flex items-center gap-0.5 font-medium"
                              style={{ color: 'var(--q1)' }}
                            >
                              <Clock3 className="size-2.5" />
                              延后 {late} 天
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>

              <button
                type="button"
                onClick={() => onAdd(q)}
                aria-label={`在${meta.label}添加计划`}
                className="mt-1 flex min-h-14 flex-1 items-center justify-center gap-1 px-2 pb-2 text-[11px] text-muted-foreground"
              >
                <Plus className="size-3.5" />
                点空白处添加
              </button>
            </section>
          )
        })}
      </div>

      {drag ? (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border-l-[3px] bg-card px-3 py-2 text-[12px] text-foreground shadow-lg"
          style={{ left: drag.x, top: drag.y, borderLeftColor: drag.color }}
        >
          {drag.title}
        </div>
      ) : null}

      {drag ? (
        <p
          className="fixed inset-x-0 bottom-24 z-50 text-center text-xs text-muted-foreground"
          role="status"
        >
          拖到目标象限后松手，即可调整轻重缓急
        </p>
      ) : null}
    </div>
  )
}
