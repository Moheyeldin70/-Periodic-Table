import React, { useState } from 'react';
import { SHELL_LABELS, getShellCapacity } from '../utils/chemistry';

interface BohrModelSvgProps {
  symbol: string;
  number: number;
  shells: number[];
  size?: number;
  interactive?: boolean;
  animate?: boolean;
  selectedShell?: number | null;
  onSelectShell?: (shellIndex: number | null) => void;
}

export const BohrModelSvg: React.FC<BohrModelSvgProps> = ({
  symbol,
  number,
  shells,
  size = 180,
  interactive = false,
  animate = false,
  selectedShell,
  onSelectShell,
}) => {
  const [hoveredShell, setHoveredShell] = useState<number | null>(null);
  const activeShell = selectedShell !== undefined ? selectedShell : hoveredShell;

  const center = size / 2;
  const maxRadius = size * 0.43;
  const minRadius = size * 0.19;
  const shellCount = shells.length;
  const step = shellCount > 1 ? (maxRadius - minRadius) / (shellCount - 1) : 0;

  const handleShellEnter = (idx: number) => {
    if (!interactive) return;
    setHoveredShell(idx);
  };

  const handleShellLeave = () => {
    if (!interactive) return;
    setHoveredShell(null);
  };

  const handleShellClick = (idx: number) => {
    if (!interactive || !onSelectShell) return;
    onSelectShell(selectedShell === idx ? null : idx);
  };

  return (
    <div className="inline-flex flex-col items-center shrink-0">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="select-none shrink-0"
        role="img"
        aria-label={`Bohr shell model for ${symbol} (Z=${number}): ${shells.join(', ')} electrons per shell`}
      >
        {/* Subtle optional CSS rotation via motion-safe only when animate is enabled */}
        <style>{`
          @media (prefers-reduced-motion: no-preference) {
            .bohr-spin-slow { animation: bohr-orbit 26s linear infinite; transform-origin: ${center}px ${center}px; }
            .bohr-spin-rev { animation: bohr-orbit-rev 38s linear infinite; transform-origin: ${center}px ${center}px; }
          }
          @keyframes bohr-orbit { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          @keyframes bohr-orbit-rev { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
        `}</style>

        {/* Orbit rings */}
        {shells.map((count, shellIdx) => {
          const r = shellCount === 1 ? maxRadius * 0.65 : minRadius + shellIdx * step;
          const isOuter = shellIdx === shellCount - 1;
          const isActive = activeShell === shellIdx;
          const shellLabel = SHELL_LABELS[shellIdx] ?? `n=${shellIdx + 1}`;
          return (
            <g key={`orbit-group-${shellIdx}`}>
              <circle
                cx={center}
                cy={center}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeOpacity={isActive ? 0.85 : isOuter ? 0.35 : 0.18}
                strokeWidth={isActive ? 2 : 1}
                className={`transition-all duration-150 ${
                  isActive ? 'text-sky-500 dark:text-sky-400' : 'text-slate-700 dark:text-slate-300'
                }`}
              />
              {interactive && (
                <circle
                  cx={center}
                  cy={center}
                  r={r}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={Math.max(10, step * 0.75)}
                  className="cursor-pointer"
                  onMouseEnter={() => handleShellEnter(shellIdx)}
                  onMouseLeave={handleShellLeave}
                  onClick={() => handleShellClick(shellIdx)}
                  aria-label={`${shellLabel} shell: ${count} electrons (max ${getShellCapacity(shellIdx + 1)})`}
                />
              )}
              {/* Small shell label along top arc when interactive */}
              {interactive && isActive && (
                <text
                  x={center}
                  y={center - r - 4}
                  textAnchor="middle"
                  className="fill-sky-600 dark:fill-sky-400 font-mono-tabular font-bold pointer-events-none"
                  style={{ fontSize: '9px' }}
                >
                  {shellLabel}: {count}/{getShellCapacity(shellIdx + 1)}
                </text>
              )}
            </g>
          );
        })}

        {/* Electrons */}
        {shells.map((electronCount, shellIdx) => {
          const r = shellCount === 1 ? maxRadius * 0.65 : minRadius + shellIdx * step;
          const angleOffset = (shellIdx * Math.PI) / 6;
          const isOuter = shellIdx === shellCount - 1;
          const isActive = activeShell === shellIdx;
          const isDimmed = activeShell !== null && !isActive;
          const spinClass = animate ? (shellIdx % 2 === 0 ? 'bohr-spin-slow' : 'bohr-spin-rev') : '';

          return (
            <g
              key={`electrons-${shellIdx}`}
              className={spinClass}
              style={{ opacity: isDimmed ? 0.25 : 1, transition: 'opacity 150ms ease' }}
            >
              {Array.from({ length: electronCount }).map((__, eIdx) => {
                const angle = angleOffset + (2 * Math.PI * eIdx) / electronCount;
                const cx = center + r * Math.cos(angle);
                const cy = center + r * Math.sin(angle);
                return (
                  <circle
                    key={`e-${shellIdx}-${eIdx}`}
                    cx={cx}
                    cy={cy}
                    r={isActive ? 4 : isOuter ? 3.2 : 2.3}
                    className={
                      isActive || isOuter
                        ? 'fill-sky-600 dark:fill-sky-400'
                        : 'fill-slate-600 dark:fill-slate-400'
                    }
                  />
                );
              })}
            </g>
          );
        })}

        {/* Nucleus */}
        <circle
          cx={center}
          cy={center}
          r={size * 0.108}
          className="fill-slate-900 dark:fill-slate-100"
        />
        <text
          x={center}
          y={center - 1.5}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-white dark:fill-slate-950 font-bold pointer-events-none"
          style={{ fontSize: `${Math.max(10, size * 0.085)}px` }}
        >
          {symbol}
        </text>
        <text
          x={center}
          y={center + size * 0.056}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-slate-300 dark:fill-slate-600 font-mono-tabular pointer-events-none"
          style={{ fontSize: `${Math.max(7, size * 0.048)}px` }}
        >
          +{number}
        </text>
      </svg>

      {interactive && activeShell !== null && shells[activeShell] !== undefined && (
        <div className="mt-1 text-[11px] font-mono-tabular text-sky-700 dark:text-sky-300 font-medium text-center">
          {SHELL_LABELS[activeShell] ?? `n=${activeShell + 1}`} (n={activeShell + 1}): {shells[activeShell]} /{' '}
          {getShellCapacity(activeShell + 1)} e⁻
          {activeShell === shellCount - 1 ? ' · Valence' : ' · Core'}
        </div>
      )}
    </div>
  );
};
