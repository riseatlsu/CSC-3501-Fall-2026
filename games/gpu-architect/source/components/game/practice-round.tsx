'use client';

import { useState, useMemo } from 'react';
import { GPU_STAGES } from '../../game/content/stages';
import { componentById } from '../../game/content/components';
import type { GpuComponentId } from '../../game/types';
import { gpuSpriteUrl } from './gpu-artwork';
import trainingPhoto3 from './training-photo-3.jpg';
import ElectricalBackground from './electrical-background';

type PracticeRoundProps = {
  onBack: () => void;
};

export default function PracticeRound({
  onBack,
}: PracticeRoundProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [socketIndex, setSocketIndex] = useState(0);
  const [showPracticeTip, setShowPracticeTip] = useState(true);

  const [installed, setInstalled] = useState<GpuComponentId[]>([]);
  const [selected, setSelected] = useState<GpuComponentId | null>(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<
  'neutral' | 'correct' | 'incorrect'
>('neutral');
  const [complete, setComplete] = useState(false);
  const [layerComplete, setLayerComplete] = useState(false)

  const stage = GPU_STAGES[stageIndex];
  const targetId = stage.componentIds[socketIndex];
  const target = componentById(targetId);
  const shuffledComponents = useMemo(() => {
  const pieces = [...stage.componentIds];

  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }

  return pieces;
}, [stage]);

  const totalComponents = GPU_STAGES.reduce(
    (total, layer) => total + layer.componentIds.length,
    0
  );

  const progress = Math.round(
    (installed.length / totalComponents) * 100
  );

  function installComponent(id: GpuComponentId) {
   if (complete || layerComplete || installed.includes(id)) return;

    setFeedbackType('correct');
    if (id !== targetId) {
        setFeedbackType('incorrect');
      setFeedback(
        `Not quite! ${componentById(id).explanation} Try another component.`
      );
      return;
    }

    setInstalled(previous => [...previous, id]);
    setSelected(null);

    setFeedback(
      `Correct! ${target.explanation}`
    );

  if (socketIndex + 1 < stage.componentIds.length) {
  setSocketIndex(socketIndex + 1);
} else {
  setLayerComplete(true);
}
  }

  function restartPractice() {
    setLayerComplete(false);
    setStageIndex(0);
    setSocketIndex(0);
    setInstalled([]);
    setSelected(null);
    setFeedback('');
    setFeedbackType('neutral');
    setComplete(false);
  }

  return (
  <div
  className="practice-screen"
  style={{ backgroundImage: `url(${trainingPhoto3})` }}
>
<ElectricalBackground />
      <header className="practice-header">
        <button onClick={onBack}>
          ← Return to Training
        </button>

        <span>GUIDED ASSEMBLY PROTOCOL</span>
        <h1>Practice Simulation</h1>
       <p className="system-typewriter">
  Unlimited attempts. No penalties.
</p>
      </header>

      <div className="practice-progress">
        <span>TRAINING PROGRESS</span>
        <strong>{progress}%</strong>

        <div className="practice-progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>

        <p>
          {installed.length} / {totalComponents} components installed
        </p>
      </div>

{layerComplete && !complete && (
  <div className="practice-milestone-overlay">
    <div className="practice-complete practice-milestone">

    <span>◆ TRAINING MILESTONE UNLOCKED ◆</span>

    <h2>{stage.name} Mastered</h2>

    <p>
      {stage.componentIds.length} / {stage.componentIds.length}
      {' '}COMPONENTS INSTALLED
    </p>

    <p>{stage.completionMessage}</p>

    <button
      onClick={() => {
        setLayerComplete(false);
        setSelected(null);
        setFeedback('');
        setFeedbackType('neutral');

        if (stageIndex + 1 < GPU_STAGES.length) {
          setStageIndex(stageIndex + 1);
          setSocketIndex(0);
        } else {
          setComplete(true);
        }
      }}
    >
      {stageIndex + 1 < GPU_STAGES.length
        ? 'Continue to Next Layer →'
        : 'Complete Training →'}
    </button>
    </div>
  </div>
)}
      {complete ? (
        <div className="practice-complete">
          <span>◆ TRAINING COMPLETE ◆</span>
          <h2>Architect Ready</h2>

          <p>
            You have successfully identified and installed
            every component across all three GPU layers.
          </p>

          <button onClick={restartPractice}>
            Practice Again
          </button>

          <button onClick={onBack}>
            Return to Learning
          </button>
        </div>
      ) : (
        <>
          <div className="practice-clue">
            <span>
              LAYER 0{stageIndex + 1} / {stage.name}
            </span>

            <h2>Identify the Component</h2>
            {showPracticeTip && (
  <div className="practice-tutorial-bubble">
    <button
      type="button"
      className="practice-tutorial-close"
      aria-label="Dismiss training tip"
      onClick={() => setShowPracticeTip(false)}
    >
      ×
    </button>

    <strong>✦ Training Tip</strong>

    <p>
      Read the clue carefully! Drag the matching
      component into the active socket or select
      it and press Install Selected.
      Don't worry, mistakes won't cost you points UwU!
    </p>
  </div>
)}
            <p>{target.clue}</p>
          </div>
<div className="practice-assembly-board">

  <div className="practice-board-header">
    <span>LIVE HARDWARE BLUEPRINT</span>
    <strong>◆ SYSTEM ACTIVE</strong>
  </div>

  <div className="practice-board-grid">

    {stage.componentIds.map((id, index) => {
      const isInstalled = installed.includes(id);
      const isActive = id === targetId;

      return (
        <div
          key={id}
          onDragOver={event => {
  if (isActive) event.preventDefault();
}}

onDrop={event => {
  if (!isActive) return;

  event.preventDefault();

  const droppedId = event.dataTransfer.getData(
    'text/plain'
  ) as GpuComponentId;

  if (stage.componentIds.includes(droppedId)) {
    installComponent(droppedId);
  }
}}
          className={`practice-board-slot ${
            isInstalled
              ? 'installed'
              : isActive
                ? 'active'
                : 'locked'
          }`}
        >
          <span className="practice-slot-number">
            {String(index + 1).padStart(2, '0')}
          </span>

          {isInstalled ? (
            <>
              <img
                src={gpuSpriteUrl(id)}
                alt={componentById(id).name}
              />

              <strong>{componentById(id).name}</strong>
              <small>✓ INSTALLED</small>
            </>
          ) : (
            <>
              <span className="practice-slot-symbol">
                {isActive ? '◇' : '⊕'}
              </span>

              <small>
                {isActive ? 'ACTIVE SOCKET' : 'STANDBY'}
              </small>
              {isActive && (
  <button
    disabled={!selected}
    onClick={() => {
      if (selected) installComponent(selected);
    }}
  >
    Install Selected
  </button>
)}
            </>
          )}
        </div>
      );
    })}

  </div>
</div>
         

          <div
           className={`practice-feedback ${feedbackType}`} 
            role="status"
            aria-live="polite"
          >
            {feedback || 'Select a component to begin.'}
          </div>

          <div className="practice-tray">
          {shuffledComponents
  .filter(id => !installed.includes(id))
              .map(id => (
                <button
                  key={id}
                  draggable
                  aria-pressed={selected === id}
                  className={
                    selected === id ? 'selected' : ''
                  }
                  onClick={() => setSelected(id)}
                  onDragStart={event => {
                    event.dataTransfer.setData(
                      'text/plain',
                      id
                    );
                    setSelected(id);
                  }}
                >
                  <img
                    src={gpuSpriteUrl(id)}
                    alt=""
                    draggable={false}
                  />

                  <span>{componentById(id).name}</span>
                </button>
              ))}
          </div>
        </>
      )}

    </div>
  );
}