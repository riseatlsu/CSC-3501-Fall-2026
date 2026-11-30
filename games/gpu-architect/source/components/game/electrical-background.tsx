export default function ElectricalBackground() {
  const pathways = [
    'M-100 80 H180 L300 200 H520 L650 330 H1100',
    'M-100 180 H100 L240 320 H480 L650 490 H1100',
    'M-100 650 H200 L350 500 H580 L750 330 H1100',
    'M-100 850 H150 L320 680 H650 L820 510 H1100',
    'M-100 400 H80 L220 540 H420 L580 700 H1100',
    'M-100 950 H300 L450 800 H700 L850 650 H1100',
  ];

  return (
    <div
      className="electrical-background"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        {pathways.map((path, index) => (
          <g key={index}>

            {/* Dim circuit pathways */}
            <path
              d={path}
              className="electrical-trace"
              fill="none"
            />

            {/* Traveling electrical energy */}
            <path
              d={path}
              pathLength={1000}
              className={`electrical-current current-${index + 1}`}
              fill="none"
              strokeLinecap="round"
            />

          </g>
        ))}
      </svg>

      <div className="electrical-bloom bloom-cyan" />
      <div className="electrical-bloom bloom-violet" />
      <div className="electrical-bloom bloom-pink" />
    </div>
  );
}