'use client';

import { useState } from 'react';
import { GPU_STAGES } from '../../game/content/stages';
import { componentById } from '../../game/content/components';
import { TRAINING_CONTENT } from '../../game/content/training-content';
import { gpuSpriteUrl } from './gpu-artwork';
import ElectricalBackground from './electrical-background';
import databasePhoto from './training-photo-3.jpg';

export default function HardwareDatabase({
  onBack,
}: {
  onBack: () => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(-1);
  const [showSourcesTip, setShowSourcesTip] = useState(true);

  const components = GPU_STAGES.flatMap((stage, index) =>
    stage.componentIds.map(id => ({
      id,
      category: index,
      categoryName: stage.name,
      component: componentById(id),
    }))
  );

  const filtered = components.filter(item =>
    (category === -1 || item.category === category) &&
    item.component.name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div
  className="database-screen"
  style={{
    backgroundImage: `url(${
      typeof databasePhoto === 'string'
        ? databasePhoto
        : databasePhoto.src
    })`,
  }}
>
      <ElectricalBackground />

      <header className="database-header">
        <button onClick={onBack}>
          ← Mission Control
        </button>

        <span>GPU ARCHITECT / KNOWLEDGE SYSTEM</span>

   <div className="database-sources-wrapper">
  <a
    href="#hardware-sources"
    className="database-sources-button"
    onClick={() => setShowSourcesTip(false)}
  >
    Sources ↗
  </a>

  {showSourcesTip && (
    <div className="database-sources-tip">
      <button
        type="button"
        className="sources-tip-close"
        aria-label="Dismiss sources tip"
        onClick={() => setShowSourcesTip(false)}
      >
        ×
      </button>

      <strong>✦ Beyond the simulation</strong>

      <p>
        Curious about real GPU architecture?
        Click Sources to explore official technical
        documentation!
      </p>
    </div>
  )}
</div>
      </header>

      <main className="database-main">
        <div className="database-title">
          <span>HARDWARE INTELLIGENCE ARCHIVE</span>
          <h1>Hardware Database</h1>
         <p className="system-typewriter">
  Explore the components, architecture and systems
  that power a graphics processing unit.
</p>
        </div>

        <div className="database-controls">
          <input
            type="search"
            placeholder="Search hardware components..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="database-filters">
            <button
              data-active={category === -1}
              onClick={() => setCategory(-1)}
            >
              All Components
            </button>

            {GPU_STAGES.map((stage, index) => (
              <button
                key={stage.id}
                data-active={category === index}
                onClick={() => setCategory(index)}
              >
                {stage.name}
              </button>
            ))}
          </div>
        </div>

        <div className="database-results">
          {filtered.length} components found
        </div>

        <div className="database-grid">
          {filtered.map(item => (
            <article
              className="database-card"
              key={item.id}
            >
              <span className="database-category">
                {item.categoryName}
              </span>

              <div className="database-sprite">
                <img
                  src={gpuSpriteUrl(item.id)}
                  alt={item.component.name}
                />
              </div>

              <h2>{item.component.name}</h2>
<h3>COMPONENT CLASSIFICATION</h3>
<p>{item.categoryName}</p>

<h3>PRIMARY FUNCTION</h3>
<p>{TRAINING_CONTENT[item.id].function}</p>

<h3>HARDWARE IDENTIFIER</h3>
<p className="database-identifier">
  {item.id.toUpperCase()}
</p>

<h3>CONNECTED SYSTEMS</h3>

<div className="database-relationships">
  {TRAINING_CONTENT[item.id].relationships.map(id => (
    <button
      key={id}
      onClick={() => {
        setCategory(-1);
        setSearch(componentById(id).name);
      }}
    >
      {componentById(id).name} ↗
    </button>
  ))}
</div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="database-empty">
            No matching hardware components found.
          </p>
        )}
        <section
  className="database-sources"
  id="hardware-sources"
  
>
  <span>TECHNICAL DOCUMENTATION</span>
  <h2>Sources & References</h2>

  <p>
    Explore the technical documentation behind
    GPU architecture and parallel computing.
  </p>

  <a
    href="https://docs.nvidia.com/cuda/cuda-programming-guide/"
    target="_blank"
    rel="noopener noreferrer"
  >
    NVIDIA CUDA Programming Guide ↗
  </a>

  <a
    href="https://developer.nvidia.com/blog/nvidia-turing-architecture-in-depth/"
    target="_blank"
    rel="noopener noreferrer"
  >
    NVIDIA GPU Architecture ↗
  </a>

  <a
    href="https://pcisig.com/pci-express-technology-overview"
    target="_blank"
    rel="noopener noreferrer"
  >
    PCI Express Technical Reference ↗
  </a>

  <p>
    Hardware illustrations and assembly layouts
    are simplified for educational purposes
    and are not to scale.
  </p>
  <p>
  Background photography by{' '}
  <a
    href="https://www.pexels.com/photo/16062772/"
    target="_blank"
    rel="noopener noreferrer"
  >
    Eathan Hood on Pexels
  </a>.
</p>
</section>
      </main>
    </div>
  );
}