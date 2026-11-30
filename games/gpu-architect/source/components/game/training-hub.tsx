'use client';

import { useState } from 'react';
import KnowledgeQuiz from './knowledge-quiz';
import PracticeRound from './practice-round';
import ElectricalBackground from './electrical-background';
import trainingPhoto from './training-photo-3.jpg';

export default function TrainingHub({
  onBack,
}: {
  onBack: () => void;
}) {
  const [mode, setMode] = useState<
    'menu' | 'quiz' | 'practice'
  >('menu');
  const [showTrainingTip, setShowTrainingTip] = useState(true);

  if (mode === 'practice') {
    return (
      <PracticeRound onBack={() => setMode('menu')} />
    );
  }

  return (
    <div
      className="training-screen"
      style={{
        backgroundImage: `url(${
          typeof trainingPhoto === 'string'
            ? trainingPhoto
            : trainingPhoto.src
        })`,
      }}
    >
      <ElectricalBackground />

      {mode === 'quiz' ? (
        <KnowledgeQuiz
          onBack={() => setMode('menu')}
        />
      ) : (
        <main className="knowledge-quiz">

          <button className="quiz-back" onClick={onBack}>
            ← Mission Control
          </button>

          <header className="quiz-heading">
            <span>GPU ARCHITECT / TRAINING SYSTEM</span>
            <h1>Training Simulation</h1>
            <p className="training-typewriter">
  Choose your training exercise.
</p>
          </header>
{showTrainingTip && (
  <div className="training-selection-tip">
    <button
      type="button"
      className="training-tip-close"
      aria-label="Dismiss training tip"
      onClick={() => setShowTrainingTip(false)}
    >
      ×
    </button>

    <strong>✦ Training Tip</strong>

    <p>
      Pick between testing your knowledge in the
      Knowledge Quiz or practicing your assembly
      skills in Practice Mode. Choose whichever
      suits you best UwU!
    </p>
  </div>
)}
          <div className="training-mode-grid">

            <button onClick={() => setMode('quiz')}>
              <span>01 / KNOWLEDGE ASSESSMENT</span>
              <h2>Knowledge Quiz</h2>
              <p>
                Test your hardware knowledge with
                randomized multiple-choice questions.
              </p>
            </button>

            <button onClick={() => setMode('practice')}>
              <span>02 / HANDS-ON TRAINING</span>
              <h2>Practice Mode</h2>
              <p>
                Practice assembling GPU components
                without score penalties.
              </p>
            </button>

          </div>
        </main>
      )}
    </div>
  );
}