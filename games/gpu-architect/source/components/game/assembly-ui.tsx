import { useEffect, useRef, useState, useMemo, type ReactNode } from 'react';
import './assembly-ui.css';
import { gpuSpriteUrl } from './gpu-artwork';
import CompletedGPU from './completed-gpu';
import gameplayPhoto from './training-photo-3.jpg';

export type AssemblyChoice<Id extends string> = {
  id: Id;
  name: string;
  shortName: string;
  categoryLabel: string;
  color: string;
  disabled: boolean;
  rejected: boolean;
};

type AssemblyUIProps<Id extends string> = {
  stageIndex: number;
  stageCount: number;
  stageName: string;
  score: number;
accuracy: number;
playerRank: string;
  installedTotal: number;
  totalComponentCount: number;
  choices: readonly AssemblyChoice<Id>[];
  feedback: string;
  activeSocketLabel: string;
  clue: string;
  selectedComponentId: Id | null;
  selectedDefinition?: string;
  inputLocked: boolean;
  muted: boolean;
  reducedMotion: boolean;
  canvas: ReactNode;
  assistHint?: string;
  onReturnToMission: () => void;
  hint?: { title: string; message: string; actionLabel?: string; dismissible?: boolean };
  phaseAction?: { label: string; run: () => void; disabled?: boolean };
  canDropAt?: (clientX: number, clientY: number) => boolean;
  onSelectComponent: (id: Id) => void;
  onInstallSelected: () => void;
  onDropComponent: (id: Id) => void;
  onDismissHint: () => void;
  onToggleMute: () => void;
};

const pieceType = 'application/x-gpu-architect-component';

function PlacementHint({ title, message, actionLabel = 'Try again', dismissible = true, onDismiss }: {
  title: string;
  message: string;
  actionLabel?: string;
  dismissible?: boolean;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;

    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      className="assembly-hint"
      ref={dialog}
      aria-labelledby="assembly-hint-title"
      aria-describedby="assembly-hint-message"
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onDismiss();
      }}
    >
      <div className="system-error-symbol" aria-hidden="true">
  :(
</div>

<div className="system-error-label">
  <span className="system-error-light" />
  GPU SYSTEM INTERRUPTED
</div>
      <h2 id="assembly-hint-title">{title}</h2>
      <p id="assembly-hint-message">{message}</p>
      <div className="system-error-code">
  STOP CODE: {dismissible
    ? 'COMPONENT_MISMATCH'
    : 'SCORE_DEPLETED'}
</div>

<div className="system-recovery-track" aria-hidden="true">
  <div className="system-recovery-fill" />
</div>
      <button type="button" autoFocus onClick={onDismiss}>{actionLabel}</button>
    </dialog>
  );
}
export default function AssemblyUI<Id extends string>(props: AssemblyUIProps<Id>) {
  const [sideTray, setSideTray] = useState(false);
  const [showTrayHint, setShowTrayHint] = useState(true);
  const [showMissionTip, setShowMissionTip] = useState(true);
  const [showAssistHint, setShowAssistHint] = useState(false);

useEffect(() => {
  setShowAssistHint(false);
}, [props.assistHint, props.installedTotal]);
  const trayOrderKey = props.choices
  .map(choice => choice.id)
  .sort()
  .join('|');

const trayOrder = useMemo(() => {
  const ids = trayOrderKey.split('|');

  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }

  return ids;
}, [trayOrderKey]);

const shuffledChoices = [...props.choices].sort(
  (a, b) => trayOrder.indexOf(a.id) - trayOrder.indexOf(b.id)
);
  const installButton = useRef<HTMLButtonElement>(null);
  const phaseButton = useRef<HTMLButtonElement>(null);
  const phaseLabel = props.phaseAction?.label;
  const phaseDisabled = props.phaseAction?.disabled;
  const tray = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const selected = props.choices.find((choice) => choice.id === props.selectedComponentId);
  const canInstall = !props.inputLocked && selected && !selected.disabled;

  useEffect(() => {
    if (props.hint) {
      restoreFocus.current = true;
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      (phaseButton.current ?? installButton.current)?.focus();
    }
  }, [props.hint]);

  useEffect(() => {
    if (phaseLabel && !phaseDisabled) phaseButton.current?.focus();
    if (!phaseLabel && !props.inputLocked && document.activeElement === document.body) {
      tray.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus();
    }
  }, [phaseDisabled, phaseLabel, props.inputLocked]);

  return (
    <div className="assembly-ui" data-reduced-motion={props.reducedMotion}
    style={{
  backgroundImage: `linear-gradient(
    rgba(3, 9, 18, .75),
    rgba(3, 9, 18, .85)
  ), url(${
    typeof gameplayPhoto === 'string'
      ? gameplayPhoto
      : gameplayPhoto.src
  })`,
}}>
      <header className="assembly-header">
            <span>GPU completion <strong>{Math.round(props.installedTotal / Math.max(1, props.totalComponentCount) * 100)}%</strong></span>
            <small>{props.installedTotal} / {props.totalComponentCount} installed</small>
          <div className="assembly-score">
  <span>SCORE</span>
  <strong>{props.score.toLocaleString()}</strong>
</div>
            <span
              className="neon-progress-track"
              role="progressbar"
              aria-label="GPU completion"
              aria-valuemin={0}
              aria-valuemax={props.totalComponentCount}
              aria-valuenow={props.installedTotal}
            >
              <span
                className="neon-progress-fill"
                style={{
                  width: `${props.installedTotal / Math.max(1, props.totalComponentCount) * 100}%`
                }}
              />
            </span>
      </header>

      <main
  className="assembly-layout"
  data-side-tray={sideTray}
>
        <div
          className="assembly-board"
          data-layer-complete={
  props.phaseAction?.label === 'Continue to next layer' ||
  props.phaseAction?.label === 'Finish GPU' ||
  props.phaseAction?.label === 'Rebuild GPU'
}
          onDragOver={(event) => {
            event.currentTarget.dataset.dragOver = 'true';
            if (!props.inputLocked && event.dataTransfer.types.includes(pieceType)
              && (props.canDropAt?.(event.clientX, event.clientY) ?? true)) {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            }
          }}
          onDragLeave={(event) => {
  const next = event.relatedTarget;

  if (next instanceof Node &&
      event.currentTarget.contains(next)) return;

  delete event.currentTarget.dataset.dragOver;
}}
          onDrop={(event) => {
            delete event.currentTarget.dataset.dragOver;
            if (props.inputLocked || !event.dataTransfer.types.includes(pieceType)
              || props.canDropAt?.(event.clientX, event.clientY) === false) return;
            event.preventDefault();
            const id = event.dataTransfer.getData(pieceType);
            const choice = props.choices.find((item) => item.id === id && !item.disabled);
            if (choice) props.onDropComponent(choice.id);
          }}
        >
          {props.canvas}
          {props.stageIndex > 0 && (
  <div
    key={props.stageIndex}
    className="assembly-layer-transition"
    aria-hidden="true"
  >
    <div className="layer-scan-beam" />

    <div className="layer-transition-content">
      <span>INITIALIZING HARDWARE</span>

      <h2>{props.stageName}</h2>

      <p>
        LAYER 0{props.stageIndex + 1} / 0{props.stageCount}
      </p>

      <div className="layer-loading-track">
        <div className="layer-loading-fill" />
      </div>

      <span>ESTABLISHING CONNECTION...</span>
    </div>
  </div>
)}
          {(
  props.phaseAction?.label === 'Continue to next layer' ||
  props.phaseAction?.label === 'Finish GPU' ||
  props.phaseAction?.label === 'Rebuild GPU'
) && (
 <div
  className="assembly-achievement"
  data-final={props.phaseAction?.label === 'Rebuild GPU'}
  role="status"
>
    <span className="achievement-symbol">◇</span>

    <span className="achievement-eyebrow">
      Achievement unlocked
    </span>

    <h2>
      {props.phaseAction?.label === 'Rebuild GPU'
        ? 'GPU COMPLETE'
        : 'LAYER COMPLETE'}
    </h2>

    <p>{props.stageName}</p>
{props.phaseAction?.label === 'Rebuild GPU' && (
  <div className="final-gpu-results">
    <CompletedGPU />

    <div className="final-score">
      <span>FINAL SCORE</span>
      <strong>{props.score.toLocaleString()}</strong>
    </div>

    <div className="final-statistics">
      <div>
        <strong>
          {props.installedTotal}/{props.totalComponentCount}
        </strong>
        <span>COMPONENTS</span>
      </div>

      <div>
        <strong>{props.stageCount}/{props.stageCount}</strong>
        <span>LAYERS</span>
      </div>
    </div>

    <div className="final-accuracy">
      <span>PLACEMENT ACCURACY</span>
      <strong>{props.accuracy}%</strong>
    </div>

    <div className="final-rank">
      <span>ARCHITECT RANK ACHIEVED</span>
      <h3>{props.playerRank}</h3>
    </div>

    <div className="final-system-status">
      <span>◆</span> GPU FULLY OPERATIONAL
    </div>

  </div>
)}
    <span className="achievement-status">
      ◆ SYSTEM ONLINE ◆
    </span>
  </div>
)}
        </div>

        <section className="assembly-info" aria-labelledby="assembly-socket-title"
        >
          {props.assistHint && (
  <div className="mission-hint-bubble">
    <button
      type="button"
      className="mission-hint-trigger"
      aria-label="Toggle gameplay hint"
      aria-expanded={showAssistHint}
      onClick={() => setShowAssistHint(value => !value)}
    >
      💡
    </button>

    {showAssistHint && (
      <div className="mission-hint-thought">
        {props.assistHint}
      </div>
    )}
  </div>
)}
          <span className="assembly-eyebrow">01 / MISSION CONTROL</span>
          <h2 id="assembly-socket-title">{props.activeSocketLabel}</h2>
          <p>{props.clue}</p>
          {showMissionTip && (
  <div className="mission-tutorial-bubble">
    <button
      type="button"
      className="mission-tutorial-close"
      aria-label="Dismiss mission tutorial"
      onClick={() => setShowMissionTip(false)}
    >
      ×
    </button>

    <strong>✦ Architect's Tip</strong>

    <p>
      Read through the mission clues carefully!
      Select components to explore their definitions
      and determine which one fits the active socket.
    </p>
  </div>
)}
          <label className="assembly-progress">
            <span>GPU completion <strong>{Math.round(props.installedTotal / Math.max(1, props.totalComponentCount) * 100)}%</strong></span>
            <small>{props.installedTotal} / {props.totalComponentCount} installed</small>
            <span
              className="neon-progress-track"
              role="progressbar"
              aria-label="GPU completion"
              aria-valuemin={0}
              aria-valuemax={props.totalComponentCount}
              aria-valuenow={props.installedTotal}
            >
              <span
                className="neon-progress-fill"
                style={{
                  width: `${props.installedTotal / Math.max(1, props.totalComponentCount) * 100}%`
                }}
              />
            </span>
          </label>
          {props.phaseAction && (
            <button type="button" className="assembly-phase-action" ref={phaseButton} disabled={phaseDisabled} onClick={props.phaseAction.run}>
              {props.phaseAction.label}
            </button>
          )}
        </section>

        <section className="assembly-tray-section" aria-labelledby="assembly-tray-title">
          <div className="assembly-tray-heading">
  <div>
    <span className="assembly-eyebrow">
      02 / INVENTORY
    </span>

    <h2 id="assembly-tray-title">
      Component tray
    </h2>
  </div>

  <button
    type="button"
    className="tray-dock-button"
    aria-pressed={sideTray}
   onClick={() => {
  setSideTray(value => !value);
  setShowTrayHint(true);
}}
  >
    {sideTray ? '↓ Dock to Bottom' : '← Dock to Side'}
  </button>
</div>
{showTrayHint && (
  <div className="tray-layout-hint" role="status">
    <button
      type="button"
      className="tray-hint-close"
      aria-label="Dismiss layout tip"
      onClick={() => setShowTrayHint(false)}
    >
      ×
    </button>

    <span>◆ LAYOUT TIP</span>

    <p>
      {sideTray
        ? 'Scroll through inventory and drag components onto the board UwU. (X out this tip for more space).'
        : 'Having trouble reaching components? UwU Try docking the tray to the side!'}
    </p>
  </div>
)}
          <div className="assembly-tray" ref={tray}>
           {shuffledChoices.map((choice) => (
              <button
              className="assembly-piece"
                data-rejected={choice.rejected}
                key={choice.id}
                type="button"
                aria-pressed={selected?.id === choice.id}
                disabled={props.inputLocked || choice.disabled}
                draggable={!props.inputLocked && !choice.disabled}
                onClick={() => props.onSelectComponent(choice.id)}
                onDragEnd={(event) => {
  const board = event.currentTarget
    .closest('.assembly-ui')
    ?.querySelector('.assembly-board');

  board?.removeAttribute('data-drag-over');
}}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData(pieceType, choice.id);
                  const sprite = event.currentTarget.querySelector('img');

if (sprite) {
  event.dataTransfer.setDragImage(
    sprite,
    sprite.clientWidth / 2,
    sprite.clientHeight / 2
  );
}
                }}
              >
                <img className="assembly-piece-art" src={gpuSpriteUrl(choice.id)} alt="" draggable={false} />
                <span className="assembly-piece-code" style={{ color: choice.color }}>{choice.shortName}</span>
                <strong>{choice.name}</strong>
                <span>{choice.categoryLabel}</span>
                {choice.disabled ? <span>Installed</span> : choice.rejected && <span>Rejected</span>}
              </button>
            ))}
          </div>
          {selected && (
            <div className="assembly-definition">
              <span className="assembly-eyebrow">COMPONENT INTEL</span>
              <h3>{selected.name}</h3>
              <p>{props.selectedDefinition}</p>
            </div>
          )}
          {!props.phaseAction && <button
            ref={installButton}
            className="assembly-install"
            type="button"
            aria-disabled={!canInstall}
            onClick={() => { if (canInstall) props.onInstallSelected(); }}
          >
            Install selected component
          </button>}
        </section>

        <section className="assembly-log" aria-labelledby="assembly-log-title">
          <span className="assembly-eyebrow">03 / SYSTEM TELEMETRY</span>
          <h2 id="assembly-log-title">Architect Log</h2>
          <p aria-live="polite" aria-atomic="true">{props.feedback}</p>
        </section>
      </main>
      {props.hint && <PlacementHint {...props.hint} onDismiss={props.onDismissHint} />}
    </div>
  );
}
  
