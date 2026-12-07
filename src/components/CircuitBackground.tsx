import React from 'react';

export function CircuitBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 12%, rgba(255, 107, 26, 0.11), transparent 36%), radial-gradient(circle at 84% 78%, rgba(244, 81, 11, 0.08), transparent 40%)',
        }}
      />
      <svg
        className="h-full w-full opacity-[0.14]"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        viewBox="0 0 1440 900"
      >
        <defs>
          <linearGradient id="circuitOrange" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#F4510B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <g fill="none" stroke="url(#circuitOrange)" strokeWidth="1.2">
          <path
            d="M0 140 H260 L310 190 H580 L630 140 H940"
            className="circuit-dash"
          />
          <path
            d="M1440 240 H1140 L1080 300 H820 L760 240 H520"
            className="circuit-dash"
          />
          <path
            d="M80 760 H360 L420 700 H720 L780 760 H1180"
            className="circuit-dash"
          />
          <path
            d="M1260 0 V180 L1200 240 V480"
            strokeOpacity="0.45"
          />
          <path
            d="M180 900 V680 L240 620 V420"
            strokeOpacity="0.45"
          />
        </g>

        <g fill="#FF6B1A" fillOpacity="0.65">
          <circle cx="260" cy="140" r="3" />
          <circle cx="580" cy="190" r="3" />
          <circle cx="1140" cy="240" r="3" />
          <circle cx="820" cy="300" r="3" />
          <circle cx="420" cy="700" r="3" />
          <circle cx="780" cy="760" r="3" />
        </g>
      </svg>
    </div>
  );
}
