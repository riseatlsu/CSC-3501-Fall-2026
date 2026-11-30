import type { Objective } from '../../game/campaign.ts'
import { SHIP_SYSTEMS, type ShipSystem } from '../../game/ship.ts'

interface RepairHudStatus {
  system: ShipSystem
  completed: number
  total: number
  unlocked: boolean
}

interface RepairAuthorityCardProps {
  objective: Objective | null
  statuses: readonly RepairHudStatus[]
  onOpenObjective: (stageId: string) => void
  onJumpToDeck: (index: number) => void
}

const RANKS = [
  { at: 0, title: 'PROVISIONAL' },
  { at: 3, title: 'FIELD TECH' },
  { at: 8, title: 'SYSTEMS TECH' },
  { at: 15, title: 'ENGINEER' },
  { at: 23, title: 'CHIEF ENGINEER' },
  { at: 31, title: 'REPAIR CHIEF' },
  { at: 37, title: 'MERIDIAN' },
] as const

const pad = (value: number) => String(value).padStart(2, '0')

function rankFor(completed: number) {
  const index = Math.max(
    0,
    RANKS.reduce((best, rank, rankIndex) => (completed >= rank.at ? rankIndex : best), 0),
  )
  return { level: index + 1, title: RANKS[index].title }
}

function phaseLabel(phase: Objective['phase']): string {
  return phase === 'firmware' ? 'Firmware' : 'Circuit'
}

export default function RepairAuthorityCard({
  objective,
  statuses,
  onOpenObjective,
  onJumpToDeck,
}: RepairAuthorityCardProps) {
  const completed = statuses.reduce((total, status) => total + status.completed, 0)
  const total = statuses.reduce((count, status) => count + status.total, 0)
  const onlineSystems = statuses.filter((status) => status.completed === status.total).length
  const integrity = total > 0 ? Math.round((completed / total) * 100) : 0
  const rank = rankFor(completed)

  return (
    <aside className="repair-hud" aria-label="Repair authority and next objective">
      <div className="repair-hud-head">
        <div>
          <p className="repair-hud-kicker">
            <i aria-hidden="true" />
            Repair authority
          </p>
          <p className="repair-hud-rank">{rank.title}</p>
        </div>
        <span className="repair-hud-level" aria-label={`Level ${rank.level}`}>
          <small>LV</small>
          <b>{pad(rank.level)}</b>
        </span>
      </div>

      <div className="repair-hud-divider" aria-hidden="true" />

      {objective ? (
        <button
          type="button"
          className="repair-hud-objective"
          onClick={() => onOpenObjective(objective.stage.id)}
          aria-label={`Open next objective: ${objective.stage.code}, ${objective.stage.name}`}
        >
          <span className="repair-hud-objective-label">Next objective</span>
          <span className="repair-hud-objective-top">
            <span className="repair-hud-code">{objective.stage.code}</span>
            <span className="repair-hud-phase">{phaseLabel(objective.phase)}</span>
          </span>
          <span className="repair-hud-name">{objective.stage.name}</span>
          <span className="repair-hud-deck">
            {objective.system.name}
            <em>{objective.system.deck}</em>
          </span>
          <span className="repair-hud-route" aria-hidden="true">
            {objective.system.stages.map((stage, index) => (
              <i
                key={stage.id}
                className={
                  index < objective.stageIndex
                    ? 'is-done'
                    : index === objective.stageIndex
                      ? 'is-current'
                      : ''
                }
              />
            ))}
          </span>
          <span className="repair-hud-cta">
            Open relay
            <b aria-hidden="true">→</b>
          </span>
        </button>
      ) : (
        <div className="repair-hud-objective is-complete">
          <span className="repair-hud-objective-label">Operation complete</span>
          <span className="repair-hud-name">All relays online</span>
          <span className="repair-hud-deck">The Meridian is whole. The channel is waiting.</span>
        </div>
      )}

      <div className="repair-hud-integrity">
        <div className="repair-hud-integrity-head">
          <span>Hull integrity</span>
          <strong>{integrity}%</strong>
        </div>
        <span className="repair-hud-meter" aria-hidden="true">
          <i style={{ width: `${integrity}%` }} />
        </span>
        <div className="repair-hud-meta">
          <span>
            {completed} / {total} relays
          </span>
          <span>
            {onlineSystems} / {SHIP_SYSTEMS.length} systems online
          </span>
        </div>
      </div>

      <div className="repair-hud-system-row" aria-label={`${onlineSystems} of ${SHIP_SYSTEMS.length} systems online`}>
        {statuses.map((status, index) => {
          const online = status.completed === status.total
          const priority = objective?.system.id === status.system.id
          return (
            <button
              key={status.system.id}
              type="button"
              className={online ? 'is-online' : priority ? 'is-priority' : status.unlocked ? 'is-open' : 'is-sealed'}
              onClick={() => onJumpToDeck(index)}
              aria-label={`Jump to ${status.system.name}, ${status.completed} of ${status.total} relays`}
              title={`${status.system.name} // ${status.completed} of ${status.total} relays`}
            >
              <i aria-hidden="true" />
              {status.system.code}
            </button>
          )
        })}
      </div>
    </aside>
  )
}
