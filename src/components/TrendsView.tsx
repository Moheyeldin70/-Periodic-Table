import React, { useMemo, useState } from 'react';
import { Info, TrendingUp } from 'lucide-react';
import { ElementData, Language } from '../types/element';
import { getPlatformLabels } from '../data/platformText';
import { getScientificMeta } from '../data/scientificData';
import {
  parseElectronegativity,
  getMetallicCharacterIndex,
  getReactivityTrendScore,
} from '../utils/chemistry';
import { getElementName } from '../utils/localization';

type TrendPropertyId =
  | 'radius'
  | 'ionization'
  | 'electronegativity'
  | 'electron-affinity'
  | 'metallic'
  | 'reactivity';

interface TrendConfig {
  id: TrendPropertyId;
  label: string;
  unit: string;
  isQualitative?: boolean;
  periodDirection: string;
  groupDirection: string;
  explanation: string;
  anomalies: string;
  colorLow: [number, number, number];
  colorHigh: [number, number, number];
  extract: (el: ElementData) => number | null;
  format: (el: ElementData, val: number | null) => string;
}

const TREND_CONFIGS: TrendConfig[] = [
  {
    id: 'radius',
    label: 'Atomic Radius',
    unit: 'pm (calc.)',
    periodDirection: 'Decreases left → right across a period',
    groupDirection: 'Increases top → bottom down a group',
    explanation:
      'Across a period, electrons enter the same principal shell while nuclear charge (Z) rises, pulling the electron cloud closer. Down a group, each new period adds an outer shell farther from the nucleus.',
    anomalies:
      'Lanthanide contraction: 4f electrons shield nuclear charge poorly, so Period 6 transition metals (Hf–Au) have nearly the same radii as Period 5 (Zr–Ag). Data shown uses consistent Clementi SCF calculated radii (Z=1–86); Z=87–118 are omitted rather than mixing definitions.',
    colorLow: [224, 242, 254],
    colorHigh: [3, 105, 161],
    extract: (el) => getScientificMeta(el.number).atomicRadiusPm,
    format: (_el, val) => (val !== null ? `${val} pm` : 'Unavailable'),
  },
  {
    id: 'ionization',
    label: '1st Ionization Energy',
    unit: 'kJ/mol',
    periodDirection: 'Increases left → right across a period',
    groupDirection: 'Decreases top → bottom down a group',
    explanation:
      'Higher effective nuclear charge and smaller radius make removing the outermost electron progressively harder across a period. Greater shielding and distance make it easier down a group.',
    anomalies:
      'Notable dips occur between Be → B (2p electron is higher in energy and shielded by 2s²) and N → O (electron-electron repulsion in a doubly occupied 2p orbital). Helium holds the highest IE₁ (2372 kJ/mol).',
    colorLow: [254, 243, 199],
    colorHigh: [180, 83, 9],
    extract: (el) => getScientificMeta(el.number).firstIonizationKjMol,
    format: (_el, val) => (val !== null ? `${val} kJ/mol` : 'Unavailable'),
  },
  {
    id: 'electronegativity',
    label: 'Electronegativity',
    unit: 'Pauling',
    periodDirection: 'Increases left → right across a period',
    groupDirection: 'Decreases top → bottom down a group',
    explanation:
      'Electronegativity measures an atom’s tendency to attract shared bonding electrons. Smaller atoms with higher effective nuclear charge attract bonding pairs more strongly, peaking at Fluorine (3.98).',
    anomalies:
      'Lighter noble gases (He, Ne, Ar) and short-lived superheavy elements (Rf–Og) lack standard Pauling values and are shown as unavailable.',
    colorLow: [236, 253, 245],
    colorHigh: [4, 120, 87],
    extract: (el) => parseElectronegativity(el.electronegativity).value,
    format: (_el, val) => (val !== null ? val.toFixed(2) : 'Unavailable'),
  },
  {
    id: 'electron-affinity',
    label: 'Electron Affinity',
    unit: 'kJ/mol (exo +)',
    periodDirection: 'Generally increases left → right (peaks at halogens)',
    groupDirection: 'Generally decreases down a group (with Cl > F exception)',
    explanation:
      'Exothermic-positive electron affinity measures energy released when a neutral gaseous atom accepts an electron. Halogens release the most energy because one electron completes their valence p subshell.',
    anomalies:
      'Chlorine (348.6 kJ/mol) exceeds Fluorine (328.0 kJ/mol) due to electron-electron repulsion inside F’s compact 2p shell. Elements with unbound negative ions (He, Be, N, Ne, Mg, Ar, Mn, Zn, Kr, Cd, Xe, Yb, Hg, Rn) are flagged Unbound (≤ 0).',
    colorLow: [243, 232, 255],
    colorHigh: [109, 40, 217],
    extract: (el) => getScientificMeta(el.number).electronAffinityKjMol,
    format: (el, val) => {
      if (val !== null) return `${val} kJ/mol`;
      return getScientificMeta(el.number).electronAffinityStatus === 'unbound'
        ? 'Unbound (≤ 0)'
        : 'Unavailable';
    },
  },
  {
    id: 'metallic',
    label: 'Metallic Character',
    unit: 'Educational index (0–100)',
    isQualitative: true,
    periodDirection: 'Decreases left → right across a period',
    groupDirection: 'Increases top → bottom down a group',
    explanation:
      'Metallic character reflects how readily an element loses electrons to form cations. Alkali metals at the bottom left exhibit the strongest metallic character; nonmetals at the top right exhibit the weakest.',
    anomalies:
      'This educational scale is derived from inverse Pauling electronegativity to visualize periodic trends — it is NOT a standalone SI physical constant.',
    colorLow: [241, 245, 249],
    colorHigh: [2, 132, 199],
    extract: getMetallicCharacterIndex,
    format: (_el, val) => (val !== null ? `${val} / 100 (trend)` : 'Unavailable'),
  },
  {
    id: 'reactivity',
    label: 'Reactivity Trend',
    unit: 'Qualitative index (0–100)',
    isQualitative: true,
    periodDirection: 'Metals decrease →; Nonmetals increase → (Noble gases inert)',
    groupDirection: 'Alkali metals increase ↓; Halogens decrease ↓',
    explanation:
      'Chemical reactivity follows two distinct mechanisms: metals react by losing electrons (lower IE₁ = more reactive, peaking at Cs/Fr), whereas nonmetals react by gaining electrons (higher EN/EA = more reactive, peaking at F).',
    anomalies:
      'Noble gases have filled valence shells and minimal reactivity under standard conditions. Index values illustrate comparative periodic patterns inside each behavior class rather than one universal constant.',
    colorLow: [254, 242, 242],
    colorHigh: [220, 38, 38],
    extract: (el) => getReactivityTrendScore(el).score,
    format: (el, val) => {
      if (val === null) return 'Unavailable';
      const mech = getReactivityTrendScore(el).mechanism;
      return `${val} / 100 (${mech})`;
    },
  },
];

function lerpColor(low: [number, number, number], high: [number, number, number], t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(low[0] + (high[0] - low[0]) * clamped);
  const g = Math.round(low[1] + (high[1] - low[1]) * clamped);
  const b = Math.round(low[2] + (high[2] - low[2]) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

interface TrendsViewProps {
  elements: ElementData[];
  lang: Language;
  onSelectElement: (el: ElementData) => void;
}

export const TrendsView: React.FC<TrendsViewProps> = ({ elements, lang, onSelectElement }) => {
  const p = getPlatformLabels(lang);
  const [trendId, setTrendId] = useState<TrendPropertyId>('radius');
  const [sliceMode, setSliceMode] = useState<'all' | 'period' | 'group'>('all');
  const [selectedPeriod, setSelectedPeriod] = useState(2);
  const [selectedGroup, setSelectedGroup] = useState(17);
  const [hoveredEl, setHoveredEl] = useState<ElementData | null>(null);

  const config = TREND_CONFIGS.find((c) => c.id === trendId) ?? TREND_CONFIGS[0];

  const { minVal, maxVal } = useMemo(() => {
    const vals = elements
      .map((el) => config.extract(el))
      .filter((v): v is number => v !== null);
    if (vals.length === 0) return { minVal: 0, maxVal: 1 };
    return { minVal: Math.min(...vals), maxVal: Math.max(...vals) };
  }, [elements, config]);

  const seriesElements = useMemo(() => {
    if (sliceMode === 'period') {
      return elements.filter((el) => el.period === selectedPeriod).sort((a, b) => a.number - b.number);
    }
    if (sliceMode === 'group') {
      return elements.filter((el) => el.group === selectedGroup).sort((a, b) => a.period - b.period);
    }
    return elements;
  }, [elements, sliceMode, selectedPeriod, selectedGroup]);

  const chartPoints = useMemo(() => {
    const valid = seriesElements
      .map((el, idx) => ({ el, idx, val: config.extract(el) }))
      .filter((pt): pt is { el: ElementData; idx: number; val: number } => pt.val !== null);
    return valid;
  }, [seriesElements, config]);

  // SVG chart dimensions
  const W = 760;
  const H = 240;
  const padL = 52;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const yMin = chartPoints.length > 0 ? Math.min(0, ...chartPoints.map((c) => c.val)) : 0;
  const yMax = chartPoints.length > 0 ? Math.max(...chartPoints.map((c) => c.val)) * 1.08 : 1;
  const xCount = Math.max(1, seriesElements.length - 1);

  const toX = (idx: number) => padL + (seriesElements.length === 1 ? innerW / 2 : (idx / xCount) * innerW);
  const toY = (val: number) => padT + innerH - ((val - yMin) / Math.max(0.0001, yMax - yMin)) * innerH;

  const polylinePath = chartPoints.map((pt) => `${toX(pt.idx)},${toY(pt.val)}`).join(' ');

  const gridMap = useMemo(() => {
    const map = new Map<string, ElementData>();
    for (const el of elements) {
      map.set(`${el.gridRow}-${el.gridCol}`, el);
    }
    return map;
  }, [elements]);

  const activeEl = hoveredEl ?? chartPoints[0]?.el ?? elements[0];
  const activeVal = activeEl ? config.extract(activeEl) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {p.trendsTitle}
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {p.trendsSubtitle}
          </p>
        </div>

        {/* Property selector */}
        <div className="flex flex-wrap gap-1.5">
          {TREND_CONFIGS.map((tr) => {
            const active = tr.id === trendId;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => setTrendId(tr.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 font-semibold'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                {tr.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scientific Explanation Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {config.label}
            </h3>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              · {config.unit}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {config.explanation}
          </p>
        </div>
        <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 border-t lg:border-t-0 lg:border-s border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:ps-4">
          <div>
            <strong className="text-slate-900 dark:text-slate-100">Across periods:</strong>{' '}
            {config.periodDirection}
          </div>
          <div>
            <strong className="text-slate-900 dark:text-slate-100">Down groups:</strong>{' '}
            {config.groupDirection}
          </div>
          <div className="flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300/90 pt-1">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>{config.anomalies}</span>
          </div>
        </div>
      </div>

      {/* 18-Column Heatmap */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Periodic Heatmap (click any element for full profile)
          </span>
          <div className="flex items-center gap-2 font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
            <span>{minVal.toFixed(minVal < 10 ? 1 : 0)}</span>
            <span
              className="w-24 h-2.5 rounded-sm border border-slate-300 dark:border-slate-700"
              style={{
                background: `linear-gradient(to right, ${lerpColor(config.colorLow, config.colorHigh, 0)}, ${lerpColor(config.colorLow, config.colorHigh, 1)})`,
              }}
            />
            <span>{maxVal.toFixed(maxVal < 10 ? 1 : 0)}</span>
            <span className="ms-2">· Gray = N/A</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div
            dir="ltr"
            className="grid gap-1 min-w-[780px]"
            style={{
              gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
              gridTemplateRows: 'repeat(7, minmax(40px, auto)) 10px repeat(2, minmax(40px, auto))',
            }}
          >
            {Array.from({ length: 10 }, (_, rIdx) => {
              const row = rIdx + 1;
              if (row === 8) return null;
              return Array.from({ length: 18 }, (_, cIdx) => {
                const col = cIdx + 1;
                const el = gridMap.get(`${row}-${col}`);
                if (!el) return null;
                const val = config.extract(el);
                const t = val !== null ? (val - minVal) / Math.max(0.0001, maxVal - minVal) : 0;
                const isSelectedSlice =
                  (sliceMode === 'period' && el.period === selectedPeriod) ||
                  (sliceMode === 'group' && el.group === selectedGroup);
                const isDimmed = sliceMode !== 'all' && !isSelectedSlice;
                const textLight = val !== null && t > 0.56;

                return (
                  <button
                    key={el.number}
                    type="button"
                    onMouseEnter={() => setHoveredEl(el)}
                    onClick={() => onSelectElement(el)}
                    style={{
                      gridRow: row,
                      gridColumn: col,
                      backgroundColor: val !== null ? lerpColor(config.colorLow, config.colorHigh, t) : undefined,
                    }}
                    className={`rounded-md p-1 flex flex-col items-center justify-center border transition-all cursor-pointer ${
                      val === null
                        ? 'bg-slate-100 dark:bg-slate-800/70 border-dashed border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                        : textLight
                          ? 'border-black/15 text-white'
                          : 'border-slate-300/70 text-slate-900'
                    } ${isDimmed ? 'opacity-25' : 'opacity-100 hover:scale-105 hover:z-10'} ${
                      hoveredEl?.number === el.number ? 'ring-2 ring-sky-400 z-10' : ''
                    }`}
                    title={`${el.symbol} (${el.number}): ${config.format(el, val)}`}
                  >
                    <span className="text-[8px] font-mono-tabular opacity-75 leading-none">{el.number}</span>
                    <span className="text-[11px] font-bold leading-tight">{el.symbol}</span>
                  </button>
                );
              });
            })}
          </div>
        </div>
      </div>

      {/* Period / Group Slice Line Plot */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'period', 'group'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSliceMode(mode)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                  sliceMode === mode
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {mode === 'all' ? 'All 118 Elements' : mode === 'period' ? 'Across Period' : 'Down Group'}
              </button>
            ))}

            {sliceMode === 'period' && (
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(Number(e.target.value))}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((pr) => (
                  <option key={pr} value={pr}>Period {pr}</option>
                ))}
              </select>
            )}

            {sliceMode === 'group' && (
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(Number(e.target.value))}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular"
              >
                {Array.from({ length: 18 }, (_, i) => i + 1).map((gr) => (
                  <option key={gr} value={gr}>Group {gr}</option>
                ))}
              </select>
            )}
          </div>

          {activeEl && (
            <div className="text-xs font-mono-tabular text-slate-700 dark:text-slate-200">
              <strong className="text-sky-600 dark:text-sky-400">
                #{activeEl.number} {activeEl.symbol}
              </strong>{' '}
              ({getElementName(activeEl, lang)}): {config.format(activeEl, activeVal)}
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full min-w-[520px] h-auto"
            role="img"
            aria-label={`${config.label} chart`}
          >
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = yMin + frac * (yMax - yMin);
              const y = toY(val);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    className="text-slate-500"
                  />
                  <text
                    x={padL - 8}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="central"
                    className="fill-slate-400 text-[10px] font-mono-tabular"
                  >
                    {val >= 100 ? Math.round(val) : val.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Connecting line */}
            {chartPoints.length > 1 && (
              <polyline
                fill="none"
                stroke="#0ea5e9"
                strokeWidth={sliceMode === 'all' ? 1.5 : 2.25}
                points={polylinePath}
              />
            )}

            {/* Data points */}
            {chartPoints.map((pt) => {
              const isHov = hoveredEl?.number === pt.el.number;
              return (
                <g key={pt.el.number}>
                  <circle
                    cx={toX(pt.idx)}
                    cy={toY(pt.val)}
                    r={isHov ? 5.5 : sliceMode === 'all' ? 2.8 : 4.2}
                    className="fill-sky-500 stroke-white dark:stroke-slate-900 cursor-pointer"
                    strokeWidth={1.2}
                    onMouseEnter={() => setHoveredEl(pt.el)}
                    onClick={() => onSelectElement(pt.el)}
                  />
                  {sliceMode !== 'all' && (
                    <text
                      x={toX(pt.idx)}
                      y={H - 12}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono-tabular"
                    >
                      {pt.el.symbol}
                    </text>
                  )}
                </g>
              );
            })}

            {sliceMode === 'all' && (
              <text
                x={W / 2}
                y={H - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-mono-tabular"
              >
                Atomic Number (Z = 1 → 118)
              </text>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
