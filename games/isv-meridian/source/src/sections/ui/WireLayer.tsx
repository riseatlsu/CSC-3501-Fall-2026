import { useEffect, useRef, useState } from 'react'
import { netOf, type Circuit, type Wire } from '../../game/circuit.ts'
import { CANVAS_H, CANVAS_W, anchorOf, wirePath, type Point } from './geometry.ts'

interface WireLayerProps {
  circuit: Circuit
  nets: Map<string, boolean>
  selected: Wire | null
  ghost: { a: Point; b: Point } | null
  snapAt?: Point | null
  traceNet: string | null
  onTrace: (net: string | null) => void
  onSelect: (wire: Wire) => void
  onRemove: (wire: Wire) => void
  onEdit: (wire: Wire, end: 'from' | 'to', e: { pointerId: number; clientX: number; clientY: number }) => void
}

function shortPort(key: string): string {
  if (key.startsWith('in:')) return key.slice(3)
  if (key.startsWith('out:')) return key.slice(4)
  const [, uid, port] = key.split(':')
  return `${uid.toUpperCase()}.${port}`
}

export default function WireLayer({
  circuit,
  nets,
  selected,
  ghost,
  snapAt,
  traceNet,
  onTrace,
  onSelect,
  onRemove,
  onEdit,
}: WireLayerProps) {
  const isHigh = (net: string) => nets.get(net) === true
  const [hovered, setHovered] = useState<Wire | null>(null)
  const hoverTimer = useRef<number | null>(null)

  const holdHover = (wire: Wire) => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current)
    setHovered(wire)
  }

  const releaseHover = () => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => {
      setHovered(null)
      onTrace(null)
    }, 220)
  }

  useEffect(() => () => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current)
  }, [])

  const remove = (wire: Wire) => {
    if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current)
    setHovered(null)
    onRemove(wire)
  }

  const grip = (position: Point, end: 'from' | 'to', wire: Wire) => (
    <circle
      cx={position.x}
      cy={position.y}
      r={5}
      className="cursor-grab grip-core wire-live"
      strokeWidth={2}
      style={{ pointerEvents: 'all' }}
      onPointerDown={(e) => onEdit(wire, end, e)}
    />
  )

  const actionWire = selected ?? hovered

  return (
    <>
    <svg className="pointer-events-none absolute inset-0" width={CANVAS_W} height={CANVAS_H}>
      {circuit.wires.map((wire) => {
        const a = anchorOf(circuit, wire.from)
        const b = anchorOf(circuit, wire.to)
        if (!a || !b) return null

        const net = netOf(wire.from)
        const live = isHigh(net)
        const active = selected === wire
        const traced = traceNet === net
        const dimmed = traceNet !== null && !traced
        const path = wirePath(a, b)
        const lineClass = [
          'wire-line',
          active ? 'wire-active' : live ? 'wire-live' : 'wire-idle',
          traced ? 'is-traced' : '',
          dimmed ? 'is-dim' : '',
        ]
          .filter(Boolean)
          .join(' ')

        return (
          <g key={`${wire.from}->${wire.to}`} data-wire-from={wire.from} data-wire-to={wire.to}>
            {live && <path d={path} fill="none" strokeWidth={7} className="wire-glow" />}
            <path d={path} fill="none" strokeWidth={active ? 3 : 2} className={lineClass} />
            {live && <path d={path} fill="none" className="wire-flow" />}
            <path
              d={path}
              fill="none"
              strokeWidth={14}
              stroke="transparent"
              className="cursor-pointer"
              style={{ pointerEvents: 'stroke' }}
              onPointerDown={(e) => {
                e.stopPropagation()
                onSelect(wire)
              }}
              onPointerEnter={() => {
                holdHover(wire)
                onTrace(net)
              }}
              onPointerLeave={releaseHover}
            />
            {active && (
              <>
                {grip(a, 'from', wire)}
                {grip(b, 'to', wire)}
              </>
            )}
          </g>
        )
      })}

      {ghost && (
        <path d={wirePath(ghost.a, ghost.b)} fill="none" strokeWidth={2} strokeDasharray="5 4" className="wire-live" />
      )}

      {snapAt && <circle cx={snapAt.x} cy={snapAt.y} r={8} className="wire-snap-ring" />}
    </svg>
    {actionWire &&
      (() => {
        const wire = actionWire
        const a = anchorOf(circuit, wire.from)
        const b = anchorOf(circuit, wire.to)
        if (!a || !b) return null
        const live = isHigh(netOf(wire.from))
        const x = Math.max(62, Math.min(CANVAS_W - 76, a.x + (b.x - a.x) * 0.55))
        const y = Math.max(30, Math.min(CANVAS_H - 12, a.y + (b.y - a.y) * 0.55 - 18))

        return (
          <svg
            className="pointer-events-none absolute inset-0"
            width={CANVAS_W}
            height={CANVAS_H}
            style={{ zIndex: 20 }}
            aria-label="Wire actions"
          >
            <g className="wire-tag" transform={`translate(${x}, ${y})`} pointerEvents="none">
              <rect x={-56} y={-24} width={112} height={16} rx={2} />
              <text x={0} y={-12.5} textAnchor="middle">
                {shortPort(wire.from)} → {shortPort(wire.to)} · {live ? '1' : '0'}
              </text>
            </g>
            <g
              className="wire-delete"
              transform={`translate(${x + 66}, ${y - 16})`}
              role="button"
              tabIndex={0}
              data-wire-from={wire.from}
              data-wire-to={wire.to}
              aria-label={`Remove wire ${shortPort(wire.from)} to ${shortPort(wire.to)}`}
              onPointerEnter={() => holdHover(wire)}
              onPointerLeave={releaseHover}
              onPointerDown={(e) => {
                e.stopPropagation()
                remove(wire)
              }}
              onClick={() => remove(wire)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                e.stopPropagation()
                remove(wire)
              }}
            >
              <title>Remove this wire</title>
              <circle className="wire-delete-hit" r="13" />
              <circle className="wire-delete-face" r="8" />
              <text className="wire-delete-mark" y="0.5" textAnchor="middle" dominantBaseline="middle">
                ×
              </text>
            </g>
          </svg>
        )
      })()}
    </>
  )
}
