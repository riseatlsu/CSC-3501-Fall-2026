import type { PointerEvent as ReactPointerEvent } from 'react'
import { netOf, partKey, type PlacedPart, type Wire } from '../../game/circuit.ts'
import { getComponent } from '../../game/registry.ts'
import { HEAD_H, PART_W, PORT_HIT, ROW_H, partHeight, portsOf, rowCount } from './geometry.ts'
import PortDot from './PortDot.tsx'
import PartGlyph from './skins/PartGlyph.tsx'
import { accentClass, skinFor } from './skins/index.ts'

interface PartPortProps {
  portKey: string
  label: string
  kind: 'in' | 'out'
  lit: boolean
  traced: boolean
  net?: string
  onWire: (key: string, e: ReactPointerEvent) => void
  onTrace: (net: string | null) => void
}

function PartPort({ portKey, label, kind, lit, traced, net, onWire, onTrace }: PartPortProps) {
  return (
    <>
      <div
        data-port={portKey}
        title={`${label}: drag to wire`}
        onPointerDown={(e) => {
          e.stopPropagation()
          onWire(portKey, e)
        }}
        onPointerEnter={() => net && onTrace(net)}
        onPointerLeave={() => onTrace(null)}
        className="group absolute z-10 cursor-crosshair"
        style={{
          [kind === 'in' ? 'left' : 'right']: -PORT_HIT / 2,
          top: '50%',
          height: PORT_HIT,
          width: PORT_HIT,
          transform: 'translateY(-50%)',
        }}
      >
        <PortDot lit={lit} kind={kind} traced={traced} />
      </div>
      <span
        className={`part-port-label absolute top-1/2 -translate-y-1/2 ${kind === 'in' ? 'left-3' : 'right-3'}${lit ? ' is-high' : ''}`}
      >
        {label}
      </span>
    </>
  )
}

interface PartShapeProps {
  part: PlacedPart
  selected: boolean
  wires: Wire[]
  nets: Map<string, boolean>
  traceNet: string | null
  onTrace: (net: string | null) => void
  onMove: (uid: string, e: ReactPointerEvent) => void
  onWire: (key: string, e: ReactPointerEvent) => void
  onRemove: (uid: string) => void
}

export default function PartShape({
  part,
  selected,
  wires,
  nets,
  traceNet,
  onTrace,
  onMove,
  onWire,
  onRemove,
}: PartShapeProps) {
  const ports = portsOf(part.componentId)
  const rows = rowCount(part.componentId)
  const isHigh = (net: string) => nets.get(net) === true
  const skin = skinFor(part.componentId)
  const accent = accentClass(skin.accent)
  const live = ports?.outputs.some((output) => isHigh(netOf(partKey(part.uid, output)))) ?? false
  const name = getComponent(part.componentId)?.name ?? part.componentId

  const partNets = ports
    ? [
        ...ports.outputs.map((port) => netOf(partKey(part.uid, port))),
        ...ports.inputs
          .map((port) => wires.find((wire) => wire.to === partKey(part.uid, port)))
          .filter((wire): wire is Wire => Boolean(wire))
          .map((wire) => netOf(wire.from)),
      ]
    : []
  const traced = traceNet !== null && partNets.includes(traceNet)
  const traceableNet =
    partNets.find((net) =>
      wires.some((wire) => netOf(wire.from) === net || netOf(wire.to) === net),
    ) ?? null

  return (
    <div
      data-part={part.uid}
      role="group"
      aria-label={`${name} part`}
      onPointerDown={(e) => onMove(part.uid, e)}
      onPointerOver={(e) => {
        if ((e.target as HTMLElement).closest('[data-port]')) return
        onTrace(traceableNet)
      }}
      onPointerOut={(e) => {
        const next = e.relatedTarget as HTMLElement | null
        if (next?.closest('[data-part]') === e.currentTarget) return
        onTrace(null)
      }}
      className={`part-card absolute cursor-grab border surface active:cursor-grabbing ${accent} ${live ? 'is-live' : ''}${selected ? ' is-selected' : ''}${traced ? ' is-traced' : ''}`}
      style={{ left: part.x, top: part.y, width: PART_W, height: partHeight(part.componentId) }}
    >
      <i className="part-strip" aria-hidden="true" />

      <div className={`part-head flex items-center gap-1.5 border-b line px-1.5 ${accent}`} style={{ height: HEAD_H }}>
        <PartGlyph glyph={skin.glyph} image={skin.image} className={`part-glyph accent-ink shrink-0 ${accent}`} />
        <span className="truncate text-xs" title={name}>
          {name}
        </span>
        <i className={`part-lamp${live ? ' is-live' : ''}`} aria-hidden="true" />
        <button
          className="part-remove flex h-full w-6 shrink-0 items-center justify-center border-l line text-sm ink-faint hover-ink hover-sunk"
          aria-label={`Remove ${name}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onRemove(part.uid)}
          title="Remove this part (Delete)"
        >
          ×
        </button>
      </div>

      {Array.from({ length: rows }, (_, row) => {
        const input = ports?.inputs[row]
        const output = ports?.outputs[row]
        const driver = input ? wires.find((wire) => wire.to === partKey(part.uid, input)) : undefined
        const inputNet = driver ? netOf(driver.from) : undefined
        const outputNet = output ? netOf(partKey(part.uid, output)) : undefined

        return (
          <div key={row} className="part-row relative" style={{ height: ROW_H }}>
            {input && (
              <PartPort
                portKey={partKey(part.uid, input)}
                label={input}
                kind="in"
                lit={inputNet ? isHigh(inputNet) : false}
                traced={Boolean(inputNet && traceNet === inputNet)}
                net={inputNet}
                onWire={onWire}
                onTrace={onTrace}
              />
            )}
            {output && (
              <PartPort
                portKey={partKey(part.uid, output)}
                label={output}
                kind="out"
                lit={outputNet ? isHigh(outputNet) : false}
                traced={Boolean(outputNet && traceNet === outputNet)}
                net={outputNet}
                onWire={onWire}
                onTrace={onTrace}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
