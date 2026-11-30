'use client';
import { useState, useEffect } from 'react';
import { componentById } from '../../game/content/components';
import { GPU_STAGES } from '../../game/content/stages';
import { gpuSpriteUrl } from './gpu-artwork';
import { TRAINING_CONTENT } from '../../game/content/training-content';
import PracticeRound from './practice-round';
import trainingPhoto3 from './training-photo-3.jpg';
import ElectricalBackground from './electrical-background';

type TrainingSimulationProps = {
  onBack: () => void;
};

export default function TrainingSimulation({
  onBack,
}: TrainingSimulationProps) {
 const [mode, setMode] = useState<'learn' | 'practice'>('learn');
    const [stageIndex, setStageIndex] = useState(0);

  const [componentIndex, setComponentIndex] = useState(0);

  const stage = GPU_STAGES[stageIndex];
  const componentId = stage.componentIds[componentIndex];
  const component = componentById(componentId);
   const details = TRAINING_CONTENT[componentId];
  const [typedIntroduction, setTypedIntroduction] = useState('');

useEffect(() => {
  const text = stage.introduction;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTypedIntroduction(text);
    return;
  }

  setTypedIntroduction('');
  let index = 0;

  const timer = window.setInterval(() => {
    index++;
    setTypedIntroduction(text.slice(0, index));

    if (index >= text.length) {
      window.clearInterval(timer);
    }
  }, 25);

  return () => window.clearInterval(timer);
}, [stage.introduction]);

if (mode === 'practice') {
  return (
    <PracticeRound
      onBack={() => setMode('learn')}
    />
  );
}
  return (
 <div
  className="training-screen"
  style={{ backgroundImage: `url(${trainingPhoto3})` }}
>
<ElectricalBackground />
      <header className="training-header">
        <button onClick={onBack}>
          ← Return to Mission
        </button>

        <span>TRAINING PROTOCOL</span>
        <h1>GPU Training Simulation</h1>
        <p>Learn before you build.</p>
      </header>

<div className="training-mode-switch">

  <button
    className="training-mode-learn active"
    aria-pressed={true}
    onClick={() => setMode('learn')}
  >
    <span>01 / KNOWLEDGE MODULE</span>
    <strong>Learn Mode</strong>
    <small>Explore and understand GPU hardware</small>
  </button>

  <button
    className="training-mode-practice"
    aria-pressed={false}
    onClick={() => setMode('practice')}
  >
    <span>02 / INTERACTIVE MODULE</span>
    <strong>Practice Mode</strong>
    <small>Apply your knowledge without penalties</small>
  </button>

</div>
      <div className="training-stages">
        {GPU_STAGES.map((layer, index) => (
          <button
            key={layer.id}
            className={stageIndex === index ? 'active' : ''}
            onClick={() => {
              setStageIndex(index);
              setComponentIndex(0);
            }}
          >
            {layer.name}
          </button>
        ))}
      </div>

      <div className="training-introduction">
        <h2>{stage.name}</h2>
        <p className="training-typed-description">
  {typedIntroduction}

  {typedIntroduction.length < stage.introduction.length && (
    <span className="typing-caret">|</span>
  )}
</p>
      </div>

      <div className="training-component">

        <div className="training-artwork">
          <img
            src={gpuSpriteUrl(componentId)}
            alt={component.name}
          />
        </div>

        <div
  className="training-information"
  key={componentId}
>
          <span className="training-category">
            {component.category.replace(/_/g, ' ')}
          </span>

          <h2>{component.name}</h2>

         <h3>01 / COMPONENT FUNCTION</h3>
<p>{details.function}</p>

<h3>02 / WHY IT MATTERS</h3>
<p>{details.importance}</p>

<h3>03 / COMPONENT RELATIONSHIPS</h3>

<div className="training-relationships">
  {details.relationships.map(id => (
    <button
      key={id}
      className="training-relationship-tag"
      onClick={() => {
        const targetStage = GPU_STAGES.findIndex(
          layer => layer.componentIds.includes(id)
        );

        if (targetStage === -1) return;

        setStageIndex(targetStage);
        setComponentIndex(
          GPU_STAGES[targetStage].componentIds.indexOf(id)
        );
      }}
    >
      {componentById(id).name} ↗
    </button>
  ))}
</div>

          <h3>04 / IDENTIFICATION CLUE</h3>
          <p>{component.clue}</p>
        </div>

      </div>

      <div className="training-navigation">
        <button
          disabled={componentIndex === 0}
          onClick={() => setComponentIndex(i => i - 1)}
        >
          ← Previous
        </button>

        <span>
          {componentIndex + 1} / {stage.componentIds.length}
        </span>

        <button
          disabled={componentIndex === stage.componentIds.length - 1}
          onClick={() => setComponentIndex(i => i + 1)}
        >
          Next →
        </button>
      </div>

    </div>
  );
}