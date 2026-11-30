'use client';

import { useState } from 'react';

import processingBoard from './boards/processing-board-v2.png';
import hardwareBoard from './boards/hardware-board-v2.png';
import coolingBoard from './boards/cooling-board.png';

import { GPU_STAGES } from '../../game/content/stages';
import { gpuSpriteUrl } from './gpu-artwork';

export default function CompletedGPU() {
  const [exploded, setExploded] = useState(true);

  const boards = [
    processingBoard,
    hardwareBoard,
    coolingBoard,
  ];

  return (
    <div className="completed-gpu">
<div className="gpu-scroll-reminder">
  Scroll for results UwU↓
</div>
      <div className="completed-gpu-heading">
        <span>FINAL HARDWARE CONFIGURATION</span>
        <h2>Your GPU</h2>
        <p>All 21 components successfully integrated.</p>
      </div>

      <div
        className="completed-gpu-scene"
        data-exploded={exploded}
      >
        {GPU_STAGES.map((stage, index) => (
          <div
            key={stage.id}
            className={`completed-gpu-layer gpu-layer-${index + 1}`}
          >
            <img
              className="completed-board-texture"
              src={
                typeof boards[index] === 'string'
                  ? boards[index]
                  : boards[index].src
              }
              alt={stage.name}
            />

            <div
              className="completed-layer-components"
              data-layer={index + 1}
            >
              {stage.componentIds.map(id => (
                <img
                  key={id}
                  src={gpuSpriteUrl(id)}
                  alt={id.replace(/-/g, ' ')}
                />
              ))}
            </div>

            <div className="completed-layer-label">
              0{index + 1} / {stage.name}
            </div>
          </div>
        ))}
      </div>

      <div className="completed-gpu-controls">
        <button
          onClick={() => setExploded(true)}
          data-active={exploded}
        >
          Exploded View
        </button>

       <div className="gpu-assemble-wrapper">

  {exploded && (
    <div className="gpu-assemble-tooltip">
      Click to bring your GPU to life!
      <span>▼</span>
    </div>
  )}

  <button
    onClick={() => setExploded(false)}
    data-active={!exploded}
  >
    Assemble GPU
  </button>

</div>
      </div>

    </div>
  );
}