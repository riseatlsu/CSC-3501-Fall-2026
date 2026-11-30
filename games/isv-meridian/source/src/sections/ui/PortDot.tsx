interface PortDotProps {
  lit: boolean
  kind?: 'in' | 'out'
  traced?: boolean
}

export default function PortDot({ lit, kind = 'in', traced = false }: PortDotProps) {
  return (
    <span
      className={`port-dot port-dot-${kind}${lit ? ' is-high' : ''}${traced ? ' is-traced' : ''}`}
      aria-hidden="true"
    >
      {lit ? '1' : ''}
    </span>
  )
}
