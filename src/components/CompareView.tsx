import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  Search,
  ExternalLink,
  Plus,
  X,
  Info,
} from 'lucide-react';
import { ElementData, Language } from '../types/element';
import { CATEGORY_META, STATE_META, UI_TEXT } from '../data/i18n';
import { getPlatformLabels } from '../data/platformText';
import { getScientificMeta, getOccurrenceLabel, getDataStatusLabel } from '../data/scientificData';
import {
  parseAtomicMassValue,
  parseElectronegativity,
  parseDensityGcm3,
  parseKelvinTemperature,
} from '../utils/chemistry';
import { elementMatchesQuery, getElementName } from '../utils/localization';
import { StateIcon } from './StateIcon';
import { BohrModelSvg } from './BohrModelSvg';

interface CompareViewProps {
  elements: ElementData[];
  elementA: ElementData;
  elementB: ElementData;
  lang: Language;
  onChangeA: (el: ElementData) => void;
  onChangeB: (el: ElementData) => void;
  onSwap: () => void;
  onInspectElement: (el: ElementData) => void;
}

const SERIES_COLORS = [
  { name: 'sky', bar: 'bg-sky-500', dot: 'bg-sky-500', text: 'text-sky-700 dark:text-sky-300', stroke: '#0ea5e9', fill: 'rgba(14,165,233,0.16)' },
  { name: 'amber', bar: 'bg-amber-500', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300', stroke: '#f59e0b', fill: 'rgba(245,158,11,0.14)' },
  { name: 'emerald', bar: 'bg-emerald-500', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', stroke: '#10b981', fill: 'rgba(16,185,129,0.14)' },
  { name: 'violet', bar: 'bg-violet-500', dot: 'bg-violet-500', text: 'text-violet-700 dark:text-violet-300', stroke: '#8b5cf6', fill: 'rgba(139,92,246,0.14)' },
] as const;

interface ElementPickerProps {
  label: string;
  selected: ElementData;
  elements: ElementData[];
  lang: Language;
  colorIdx: number;
  onSelect: (el: ElementData) => void;
  onRemove?: () => void;
}

const ElementPicker: React.FC<ElementPickerProps> = ({
  label,
  selected,
  elements,
  lang,
  colorIdx,
  onSelect,
  onRemove,
}) => {
  const t = UI_TEXT[lang];
  const color = SERIES_COLORS[colorIdx % SERIES_COLORS.length];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(id);
    }
    setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    if (!query.trim()) return elements;
    return elements.filter((el) => elementMatchesQuery(el, query, lang));
  }, [elements, query, lang]);

  const catMeta = CATEGORY_META[selected.category];

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-slate-400 hover:text-rose-500 cursor-pointer"
            aria-label={`Remove ${selected.symbol}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-500 transition-colors cursor-pointer text-start"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            dir="ltr"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center font-bold text-xs shrink-0 ${catMeta.tileClasses}`}
          >
            {selected.symbol}
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {getElementName(selected, lang)}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
              #{selected.number} · {selected.atomicMass} u
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`w-2 h-2 rounded-full ${color.dot}`} aria-hidden="true" />
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full min-w-[230px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-200 dark:border-slate-800 relative">
            <Search
              className={`w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                lang === 'ar' ? 'right-4' : 'left-4'
              }`}
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.compareSelectPlaceholder}
              className={`w-full py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                lang === 'ar' ? 'pr-8 pl-3' : 'pl-8 pr-3'
              }`}
            />
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {t.noResults}
              </div>
            ) : (
              filtered.map((el) => {
                const isCurrent = el.number === selected.number;
                return (
                  <button
                    key={el.number}
                    type="button"
                    onClick={() => {
                      onSelect(el);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-start text-xs transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100 font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-[11px] text-slate-400 w-5 shrink-0">
                        {el.number}
                      </span>
                      <span dir="ltr" className="font-bold w-6 shrink-0 text-sky-700 dark:text-sky-300">
                        {el.symbol}
                      </span>
                      <span className="truncate">{getElementName(el, lang)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface MetricSpec {
  id: string;
  label: string;
  shortLabel: string;
  unit: string;
  decimals: number;
  maxHint: number;
  extract: (el: ElementData) => { value: number | null; raw: string; status?: string };
}

const METRICS: MetricSpec[] = [
  {
    id: 'radius',
    label: 'Atomic Radius (calculated)',
    shortLabel: 'Radius',
    unit: 'pm',
    decimals: 0,
    maxHint: 300,
    extract: (el) => {
      const m = getScientificMeta(el.number);
      return {
        value: m.atomicRadiusPm,
        raw: m.atomicRadiusPm !== null ? `${m.atomicRadiusPm} pm` : 'Unavailable',
        status: m.atomicRadiusStatus !== 'calculated' ? getDataStatusLabel(m.atomicRadiusStatus) : undefined,
      };
    },
  },
  {
    id: 'ie1',
    label: '1st Ionization Energy',
    shortLabel: 'IE₁',
    unit: 'kJ/mol',
    decimals: 0,
    maxHint: 2400,
    extract: (el) => {
      const m = getScientificMeta(el.number);
      return {
        value: m.firstIonizationKjMol,
        raw: m.firstIonizationKjMol !== null ? `${m.firstIonizationKjMol} kJ/mol` : 'Unavailable',
        status: m.ionizationStatus !== 'empirical' ? getDataStatusLabel(m.ionizationStatus) : undefined,
      };
    },
  },
  {
    id: 'en',
    label: 'Electronegativity (Pauling)',
    shortLabel: 'EN',
    unit: '',
    decimals: 2,
    maxHint: 4.0,
    extract: (el) => {
      const res = parseElectronegativity(el.electronegativity);
      return { value: res.value, raw: res.value !== null ? res.value.toFixed(2) : 'Unavailable' };
    },
  },
  {
    id: 'ea',
    label: 'Electron Affinity (exothermic +)',
    shortLabel: 'EA',
    unit: 'kJ/mol',
    decimals: 1,
    maxHint: 355,
    extract: (el) => {
      const m = getScientificMeta(el.number);
      return {
        value: m.electronAffinityKjMol,
        raw:
          m.electronAffinityKjMol !== null
            ? `${m.electronAffinityKjMol} kJ/mol`
            : m.electronAffinityStatus === 'unbound'
              ? 'Unbound (≤0)'
              : 'Unavailable',
        status: m.electronAffinityStatus !== 'empirical' ? getDataStatusLabel(m.electronAffinityStatus) : undefined,
      };
    },
  },
  {
    id: 'mass',
    label: 'Atomic Mass / [A]',
    shortLabel: 'Mass',
    unit: 'u',
    decimals: 2,
    maxHint: 295,
    extract: (el) => {
      const res = parseAtomicMassValue(el.atomicMass);
      return { value: res.value, raw: `${el.atomicMass} u` };
    },
  },
  {
    id: 'density',
    label: 'Density (normalized to g/cm³)',
    shortLabel: 'Density',
    unit: 'g/cm³',
    decimals: 3,
    maxHint: 23,
    extract: (el) => {
      const res = parseDensityGcm3(el.density);
      return {
        value: res.value,
        raw: res.value !== null ? `${res.value < 0.01 ? res.value.toFixed(5) : res.value.toFixed(3)} g/cm³` : 'Unavailable',
        status: res.status !== 'empirical' ? getDataStatusLabel(res.status) : undefined,
      };
    },
  },
  {
    id: 'mp',
    label: 'Melting Point',
    shortLabel: 'MP',
    unit: 'K',
    decimals: 1,
    maxHint: 3800,
    extract: (el) => {
      const res = parseKelvinTemperature(el.meltingPoint);
      return { value: res.value, raw: res.value !== null ? `${res.value.toFixed(1)} K` : 'Unavailable' };
    },
  },
  {
    id: 'bp',
    label: 'Boiling Point',
    shortLabel: 'BP',
    unit: 'K',
    decimals: 1,
    maxHint: 6000,
    extract: (el) => {
      const res = parseKelvinTemperature(el.boilingPoint);
      return { value: res.value, raw: res.value !== null ? `${res.value.toFixed(1)} K` : 'Unavailable' };
    },
  },
];

const RADAR_METRICS = METRICS.slice(0, 6); // Radius, IE1, EN, EA, Mass, Density

const PRESET_GROUPS: Array<{ label: string; nums: number[] }> = [
  { label: 'Cl vs Br vs I', nums: [17, 35, 53] },
  { label: 'Li vs Na vs K', nums: [3, 11, 19] },
  { label: 'Na vs Ne', nums: [11, 10] },
  { label: 'C vs Si vs Ge', nums: [6, 14, 32] },
  { label: 'Fe vs Cu vs Au', nums: [26, 29, 79] },
];

export const CompareView: React.FC<CompareViewProps> = ({
  elements,
  elementA,
  elementB,
  lang,
  onChangeA,
  onChangeB,
  onSwap,
  onInspectElement,
}) => {
  const t = UI_TEXT[lang];
  const p = getPlatformLabels(lang);
  const [extraNumbers, setExtraNumbers] = useState<number[]>([]);

  const selectedElements = useMemo(() => {
    const extras = extraNumbers
      .map((num) => elements.find((e) => e.number === num))
      .filter((e): e is ElementData => Boolean(e));
    return [elementA, elementB, ...extras].slice(0, 4);
  }, [elementA, elementB, extraNumbers, elements]);

  const handleAddElement = () => {
    if (selectedElements.length >= 4) return;
    const used = new Set(selectedElements.map((e) => e.number));
    const next = elements.find((e) => !used.has(e.number));
    if (next) setExtraNumbers((prev) => [...prev, next.number]);
  };

  const handleUpdateSlot = (slotIdx: number, el: ElementData) => {
    if (slotIdx === 0) onChangeA(el);
    else if (slotIdx === 1) onChangeB(el);
    else {
      setExtraNumbers((prev) => prev.map((n, i) => (i === slotIdx - 2 ? el.number : n)));
    }
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (slotIdx < 2) return;
    setExtraNumbers((prev) => prev.filter((_, i) => i !== slotIdx - 2));
  };

  const applyPreset = (nums: number[]) => {
    const found = nums
      .map((z) => elements.find((e) => e.number === z))
      .filter((e): e is ElementData => Boolean(e));
    if (found.length < 2) return;
    onChangeA(found[0]);
    onChangeB(found[1]);
    setExtraNumbers(found.slice(2, 4).map((e) => e.number));
  };

  // Meaningful quantitative highlights
  const highlights = useMemo(() => {
    const list: string[] = [];
    for (const metric of METRICS.slice(0, 4)) {
      const vals = selectedElements
        .map((el) => ({ el, val: metric.extract(el).value }))
        .filter((x): x is { el: ElementData; val: number } => x.val !== null);
      if (vals.length >= 2) {
        vals.sort((a, b) => b.val - a.val);
        const hi = vals[0];
        const lo = vals[vals.length - 1];
        if (hi.val !== lo.val) {
          const diff = (hi.val - lo.val).toFixed(metric.decimals);
          list.push(
            `Highest ${metric.shortLabel}: ${hi.el.symbol} (${hi.val.toFixed(metric.decimals)}${metric.unit ? ' ' + metric.unit : ''}), +${diff}${metric.unit ? ' ' + metric.unit : ''} vs ${lo.el.symbol}.`,
          );
        }
      }
    }
    return list;
  }, [selectedElements]);

  // SVG Radar Chart geometry (normalized 0–1 per compatible metric across reference max)
  const radarSize = 270;
  const cx = radarSize / 2;
  const cy = radarSize / 2;
  const radius = 92;
  const axisCount = RADAR_METRICS.length;

  const axisPoints = RADAR_METRICS.map((m, i) => {
    const angle = (Math.PI * 2 * i) / axisCount - Math.PI / 2;
    return {
      metric: m,
      angle,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
      lx: cx + Math.cos(angle) * (radius + 26),
      ly: cy + Math.sin(angle) * (radius + 20),
    };
  });

  return (
    <div className="space-y-6">
      {/* Header & Presets */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.compareTitle}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Compare 2 to 4 elements side-by-side with unit-normalized charts and provenance notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
            {t.comparePresets}:
          </span>
          {PRESET_GROUPS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.nums)}
              dir="ltr"
              className="px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Multi-Element Selectors */}
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3">
        {selectedElements.map((el, idx) => (
          <React.Fragment key={`slot-${idx}`}>
            <ElementPicker
              label={`Element ${String.fromCharCode(65 + idx)}`}
              selected={el}
              elements={elements}
              lang={lang}
              colorIdx={idx}
              onSelect={(next) => handleUpdateSlot(idx, next)}
              onRemove={idx >= 2 ? () => handleRemoveSlot(idx) : undefined}
            />
            {idx === 0 && (
              <button
                type="button"
                onClick={onSwap}
                className="inline-flex items-center justify-center h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer self-center sm:self-end"
                title={t.compareSwap}
                aria-label={t.compareSwap}
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            )}
          </React.Fragment>
        ))}

        {selectedElements.length < 4 && (
          <button
            type="button"
            onClick={handleAddElement}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors shrink-0 cursor-pointer self-stretch sm:self-end"
          >
            <Plus className="w-4 h-4" />
            <span>{p.compareAddElement}</span>
          </button>
        )}
      </div>

      {/* Hero Cards */}
      <div
        className={`grid gap-3 ${
          selectedElements.length <= 2
            ? 'grid-cols-1 md:grid-cols-2'
            : selectedElements.length === 3
              ? 'grid-cols-1 md:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {selectedElements.map((el, idx) => {
          const cat = CATEGORY_META[el.category];
          const state = STATE_META[el.state];
          const color = SERIES_COLORS[idx % SERIES_COLORS.length];
          return (
            <div
              key={`${el.number}-${idx}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onInspectElement(el)}
                  dir="ltr"
                  className={`w-14 h-16 rounded-lg border p-1.5 flex flex-col justify-between shrink-0 cursor-pointer ${cat.tileClasses}`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular font-semibold">
                    <span>{el.number}</span>
                    <StateIcon state={el.state} className={`w-2.5 h-2.5 ${state.textClass}`} />
                  </div>
                  <div className="text-center text-lg font-bold leading-none">{el.symbol}</div>
                  <div className="text-center text-[8px] font-mono-tabular opacity-75 truncate">
                    {el.atomicMass}
                  </div>
                </button>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${color.dot}`} />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                      {getElementName(el, lang)}
                    </h3>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {cat.names[lang]}
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectElement(el)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <span>Profile</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {selectedElements.length <= 2 && (
                <div className="hidden sm:flex shrink-0">
                  <BohrModelSvg symbol={el.symbol} number={el.number} shells={el.shells} size={86} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Radar Chart + Quantitative Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col items-center">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 self-start mb-1">
            {p.compareChartTitle}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 self-start mb-2">
            Each axis normalized independently to its dataset scale; unavailable values are omitted.
          </p>
          <svg
            width={radarSize}
            height={radarSize}
            viewBox={`0 0 ${radarSize} ${radarSize}`}
            className="max-w-full"
            role="img"
            aria-label="Normalized radar chart comparing selected elements"
          >
            {/* Concentric grid rings */}
            {[0.25, 0.5, 0.75, 1].map((level) => {
              const pts = axisPoints
                .map((ap) => `${cx + Math.cos(ap.angle) * radius * level},${cy + Math.sin(ap.angle) * radius * level}`)
                .join(' ');
              return (
                <polygon
                  key={level}
                  points={pts}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.14}
                  className="text-slate-500"
                />
              );
            })}
            {/* Axes */}
            {axisPoints.map((ap) => (
              <g key={ap.metric.id}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={ap.x}
                  y2={ap.y}
                  stroke="currentColor"
                  strokeOpacity={0.15}
                  className="text-slate-500"
                />
                <text
                  x={ap.lx}
                  y={ap.ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono-tabular font-semibold"
                >
                  {ap.metric.shortLabel}
                </text>
              </g>
            ))}
            {/* Polygons */}
            {selectedElements.map((el, sIdx) => {
              const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
              const coords = axisPoints.map((ap) => {
                const extracted = ap.metric.extract(el).value;
                if (extracted === null || extracted < 0) return null;
                const norm = Math.max(0.05, Math.min(1, extracted / ap.metric.maxHint));
                return {
                  x: cx + Math.cos(ap.angle) * radius * norm,
                  y: cy + Math.sin(ap.angle) * radius * norm,
                };
              });
              const validCoords = coords.filter((c): c is { x: number; y: number } => c !== null);
              if (validCoords.length < 3) return null;
              return (
                <g key={`radar-series-${sIdx}-${el.number}`}>
                  <polygon
                    points={validCoords.map((c) => `${c.x},${c.y}`).join(' ')}
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth={2}
                  />
                  {validCoords.map((c, idx) => (
                    <circle key={idx} cx={c.x} cy={c.y} r={3} fill={color.stroke} />
                  ))}
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-1 text-xs">
            {selectedElements.map((el, idx) => (
              <span key={`leg-${idx}-${el.number}`} className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold">
                <span className={`w-2.5 h-2.5 rounded-sm ${SERIES_COLORS[idx % SERIES_COLORS.length].dot}`} />
                <span>{el.symbol}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Highlights + Bar Charts */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          {highlights.length > 0 && (
            <div className="rounded-lg bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {p.compareDifferences}
              </div>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {highlights.map((item, i) => (
                  <li key={i} className="font-mono-tabular">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {METRICS.map((m) => {
              const extracted = selectedElements.map((el) => ({ el, data: m.extract(el) }));
              const maxVal = Math.max(
                ...extracted.map((x) => x.data.value ?? 0),
                0.0001,
              );
              return (
                <div key={m.id} className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    {m.label}
                  </div>
                  {extracted.map(({ el, data }, idx) => {
                    const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                    const pct = data.value !== null ? Math.min(100, Math.max(3, (data.value / maxVal) * 100)) : 0;
                    return (
                      <div key={`${m.id}-${idx}-${el.number}`} className="flex items-center gap-2">
                        <span dir="ltr" className={`w-7 text-[11px] font-mono-tabular font-bold shrink-0 ${color.text}`}>
                          {el.symbol}
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          {data.value !== null && (
                            <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${pct}%` }} />
                          )}
                        </div>
                        <span dir="ltr" className="w-28 text-end text-[10px] font-mono-tabular text-slate-600 dark:text-slate-300 truncate shrink-0">
                          {data.raw}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
            <span>
              All quantitative bars compare identical units and definitions: density normalized to g/cm³, temperatures in Kelvin (K), calculated SCF radius (pm), 1st IE (kJ/mol), and exothermic-positive EA (kJ/mol).
            </span>
          </div>
        </div>
      </div>

      {/* Full Property Matrix Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 text-start whitespace-nowrap">{t.compareProperty}</th>
                {selectedElements.map((el, idx) => (
                  <th key={`th-${idx}-${el.number}`} className="py-3 px-4 text-start whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${SERIES_COLORS[idx % SERIES_COLORS.length].dot}`} />
                      <span>
                        {getElementName(el, lang)} ({el.symbol})
                      </span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {[
                { label: t.atomicNumber, render: (el: ElementData) => <span className="font-mono-tabular">{el.number}</span> },
                { label: t.categoryLegendTitle, render: (el: ElementData) => CATEGORY_META[el.category].names[lang] },
                { label: t.stateAtRoomTemp, render: (el: ElementData) => STATE_META[el.state].names[lang] },
                { label: 'Natural Occurrence', render: (el: ElementData) => getOccurrenceLabel(getScientificMeta(el.number).naturalOccurrence) },
                { label: `${t.periodLabel} / ${t.groupLabel} / ${t.block}`, render: (el: ElementData) => <span dir="ltr" className="font-mono-tabular">P{el.period} · G{el.group} · {el.block}-block</span> },
                { label: t.electronConfig, render: (el: ElementData) => <span dir="ltr" className="font-mono-tabular">{el.electronConfig}</span> },
                { label: t.electronShells, render: (el: ElementData) => <span dir="ltr" className="font-mono-tabular">{el.shells.join(' · ')}</span> },
                { label: t.oxidationStates, render: (el: ElementData) => <span dir="ltr" className="font-mono-tabular">{el.oxidationStates}</span> },
                ...METRICS.map((m) => ({
                  label: m.label,
                  render: (el: ElementData) => {
                    const res = m.extract(el);
                    return (
                      <span dir="ltr" className="font-mono-tabular">
                        {res.raw}
                        {res.status ? <span className="text-[10px] text-amber-600 dark:text-amber-400 ms-1">({res.status})</span> : null}
                      </span>
                    );
                  },
                })),
                { label: t.discoveredYear, render: (el: ElementData) => <span className="font-mono-tabular">{el.yearDiscovered}</span> },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {row.label}
                  </td>
                  {selectedElements.map((el, idx) => (
                    <td key={`${row.label}-${idx}-${el.number}`} className="py-2.5 px-4 text-slate-900 dark:text-slate-100">
                      {row.render(el)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
