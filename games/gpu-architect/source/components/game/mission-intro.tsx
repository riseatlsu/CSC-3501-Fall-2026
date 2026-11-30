
import { useEffect, useState } from 'react';
import ElectricalBackground from './electrical-background';
type MissionIntroProps = {
  onStart: () => void;
  onTraining: () => void;
  onDatabase: () => void;
};

export default function MissionIntro({
  onStart,
  onTraining,
  onDatabase,
}: MissionIntroProps) {
    const introText =
  "Step into the role of a GPU architect. Discover the hardware behind parallel computing, master its components, and construct a fully operational graphics card across three assembly layers.";

const [typedIntro, setTypedIntro] = useState('');

useEffect(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTypedIntro(introText);
    return;
  }

  let index = 0;

  const timer = window.setInterval(() => {
    index++;
    setTypedIntro(introText.slice(0, index));

    if (index >= introText.length) {
      window.clearInterval(timer);
    }
  }, 25);

  return () => window.clearInterval(timer);
}, [introText]);
  return (
  <div className="mission-intro">
    <ElectricalBackground />

      <div className="mission-grid" />

      <div className="mission-content">

        <span className="mission-eyebrow">
          HARDWARE ENGINEERING SIMULATION
        </span>

        <h1 className="mission-title">
          GPU ARCHITECT
        </h1>

        <p className="mission-tagline">
          LEARN. CONSTRUCT. OPTIMIZE.
        </p>

        <p className="mission-description">
  {typedIntro}

  {typedIntro.length < introText.length && (
    <span className="typing-caret">|</span>
  )}
</p>

        <div className="mission-stats">
          <div>
            <strong>03</strong>
            <span>ASSEMBLY LAYERS</span>
          </div>

          <div>
            <strong>21</strong>
            <span>COMPONENTS</span>
          </div>

          <div>
            <strong>01</strong>
            <span>MISSION</span>
          </div>
        </div>

        <div className="mission-options">

          <button
            className="mission-option mission-training"
            onClick={onTraining}
          >
            <span className="mission-option-number">01</span>

            <div>
              <h2>Training Simulation</h2>
              <p>
                Learn and practice component placement
                without score penalties.
              </p>
            </div>

            <span className="mission-arrow">→</span>
          </button>

          <button
            className="mission-option mission-start"
            onClick={onStart}
          >
            <span className="mission-option-number">02</span>

            <div>
              <h2>Begin Assembly</h2>
              <p>
                Test your knowledge and earn your
                GPU architect ranking.
              </p>
            </div>

            <span className="mission-arrow">→</span>
          </button>

          <button
            className="mission-option mission-database"
            onClick={onDatabase}
          >
            <span className="mission-option-number">03</span>

            <div>
              <h2>Component Database</h2>
              <p>
                Explore GPU hardware, component functions,
                and their relationships.
              </p>
            </div>

            <span className="mission-arrow">→</span>
          </button>

        </div>

        <div className="mission-footer">
          <span className="mission-online-dot" />
          SYSTEM ONLINE — AWAITING ARCHITECT
        </div>

      </div>
    </div>
  );
}