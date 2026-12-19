import React from 'react';
import { ElementData, Language } from '../types/element';
import { CATEGORY_META, STATE_META } from '../data/i18n';
import { getScientificMeta } from '../data/scientificData';
import { getElementName } from '../utils/localization';
import { StateIcon } from './StateIcon';

export type TileMetric = 'mass' | 'en' | 'radius' | 'ie' | 'ea' | 'block' | 'state';
export type TableColorMode = 'category' | 'block' | 'occurrence' | 'radioactive';

const BLOCK_CLASSES: Record<'s' | 'p' | 'd' | 'f', string> = {
  s: 'bg-sky-50 border-sky-200 text-sky-950 hover:border-sky-400 dark:bg-sky-950/45 dark:border-sky-800/70 dark:text-sky-100',
  p: 'bg-emerald-50 border-emerald-200 text-emerald-950 hover:border-emerald-400 dark:bg-emerald-950/45 dark:border-emerald-800/70 dark:text-emerald-100',
  d: 'bg-amber-50 border-amber-200 text-amber-950 hover:border-amber-400 dark:bg-amber-950/45 dark:border-amber-800/70 dark:text-amber-100',
  f: 'bg-violet-50 border-violet-200 text-violet-950 hover:border-violet-400 dark:bg-violet-950/45 dark:border-violet-800/70 dark:text-violet-100',
};

const OCCURRENCE_CLASSES: Record<string, string> = {
  primordial: 'bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/45 dark:border-emerald-800/70 dark:text-emerald-100',
  'trace-decay': 'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/45 dark:border-amber-800/70 dark:text-amber-100',
  synthetic: 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-950 dark:bg-fuchsia-950/45 dark:border-fuchsia-800/70 dark:text-fuchsia-100',
};

function getTileFooterValue(element: ElementData, metric: TileMetric, stateShort: string): string {
  const meta = getScientificMeta(element.number);
  switch (metric) {
    case 'en':
      return element.electronegativity && element.electronegativity !== '—' ? element.electronegativity : '—';
    case 'radius':
      return meta.atomicRadiusPm !== null ? `${meta.atomicRadiusPm} pm` : '—';
    case 'ie':
      return meta.firstIonizationKjMol !== null ? `${Math.round(meta.firstIonizationKjMol)} kJ` : '—';
    case 'ea':
      return meta.electronAffinityKjMol !== null
        ? `${Math.round(meta.electronAffinityKjMol)} kJ`
        : meta.electronAffinityStatus === 'unbound'
          ? '≤0'
          : '—';
    case 'block':
      return `${element.block}-block`;
    case 'state':
      return stateShort;
    case 'mass':
    default:
      return element.atomicMass;
  }
}

interface ElementTileProps {
  element: ElementData;
  lang: Language;
  isMatched: boolean;
  isSelected: boolean;
  onSelect: (element: ElementData) => void;
  compact?: boolean;
  animateEntrance?: boolean;
  enterDelayMs?: number;
  tileMetric?: TileMetric;
  colorMode?: TableColorMode;
}

export const ElementTile: React.FC<ElementTileProps> = ({
  element,
  lang,
  isMatched,
  isSelected,
  onSelect,
  compact = true,
  animateEntrance = false,
  enterDelayMs = 0,
  tileMetric = 'mass',
  colorMode = 'category',
}) => {
  const catMeta = CATEGORY_META[element.category];
  const stateMeta = STATE_META[element.state];
  const sciMeta = getScientificMeta(element.number);
  const displayName = getElementName(element, lang);
  const stateName = stateMeta.names[lang];
  const stateShort = stateMeta.shorts[lang];
  const catName = catMeta.names[lang];
  const footerValue = getTileFooterValue(element, tileMetric, stateShort);

  const colorClasses =
    colorMode === 'block'
      ? BLOCK_CLASSES[element.block]
      : colorMode === 'occurrence'
        ? OCCURRENCE_CLASSES[sciMeta.naturalOccurrence] ?? catMeta.tileClasses
        : colorMode === 'radioactive'
          ? sciMeta.isRadioactive
            ? 'bg-amber-100/90 border-amber-400 text-amber-950 dark:bg-amber-950/60 dark:border-amber-600/80 dark:text-amber-100'
            : 'bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200'
          : catMeta.tileClasses;

  const tileTitle =
    lang === 'en'
      ? `${element.number}. ${element.enName} (${element.arName}) — ${element.latinName}`
      : `${element.number}. ${displayName} (${element.enName}) — ${element.latinName}`;

  if (!compact) {
    // Card style for Grid / Index View
    return (
      <button
        type="button"
        onClick={() => onSelect(element)}
        style={
          animateEntrance
            ? ({ '--enter-delay': `${enterDelayMs}ms` } as React.CSSProperties)
            : undefined
        }
        className={`group text-start flex flex-col justify-between p-4 rounded-xl border transition-all duration-150 cursor-pointer active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
          animateEntrance ? 'pt-tile-enter ' : ''
        }${colorClasses} ${
          isSelected
            ? 'ring-2 ring-sky-500 dark:ring-sky-400 shadow-sm'
            : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2 w-full">
          <span className="font-mono-tabular text-xs font-semibold opacity-75">
            {element.number}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium ${stateMeta.textClass}`}
            title={stateName}
          >
            <StateIcon state={element.state} className="w-3 h-3" />
            <span>{stateName}</span>
          </span>
        </div>

        <div className="my-2.5 flex items-baseline gap-2.5">
          <span dir="ltr" className="text-2xl font-bold tracking-tight">
            {element.symbol}
          </span>
          <span className="text-sm font-semibold truncate">{displayName}</span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] opacity-75 w-full pt-2 border-t border-current/10">
          <span className="truncate">{catName}</span>
          <span dir="ltr" className="font-mono-tabular shrink-0">
            {footerValue}
          </span>
        </div>
      </button>
    );
  }

  // Standard 18-column Periodic Table Cell
  return (
    <button
      type="button"
      onClick={() => onSelect(element)}
      title={tileTitle}
      style={
        {
          gridRowStart: element.gridRow,
          gridColumnStart: element.gridCol,
          ...(animateEntrance ? { '--enter-delay': `${enterDelayMs}ms` } : {}),
        } as React.CSSProperties
      }
      className={`relative flex flex-col justify-between p-1.5 rounded-lg border text-left transition-all duration-150 cursor-pointer select-none min-h-[68px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-500 ${
        animateEntrance ? 'pt-tile-enter ' : ''
      }${colorClasses} ${
        isMatched
          ? 'opacity-100 hover:-translate-y-0.5 hover:shadow-sm z-0 hover:z-10'
          : 'opacity-20 grayscale-[45%] hover:opacity-75'
      } ${isSelected ? 'ring-2 ring-sky-500 dark:ring-sky-400 z-10' : ''}`}
    >
      {/* Top Row: Atomic Number & State Badge */}
      <div className="flex items-center justify-between w-full leading-none">
        <span className="font-mono-tabular text-[10px] font-semibold opacity-85">
          {element.number}
        </span>
        <span
          className={`inline-flex items-center gap-0.5 text-[9px] font-bold ${stateMeta.textClass}`}
          aria-label={stateName}
        >
          <StateIcon state={element.state} className="w-2.5 h-2.5" />
          <span className="hidden xl:inline">{stateShort}</span>
        </span>
      </div>

      {/* Center: Chemical Symbol */}
      <div className="my-0.5 flex flex-col items-center justify-center text-center w-full">
        <span className="text-base xl:text-lg font-bold leading-tight tracking-tight">
          {element.symbol}
        </span>
        <span
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="text-[9px] xl:text-[10px] font-medium leading-tight w-full truncate opacity-90 text-center"
        >
          {displayName}
        </span>
      </div>

      {/* Bottom: Configurable Metric */}
      <div className="w-full text-center leading-none">
        <span className="font-mono-tabular text-[8.5px] opacity-65 block truncate">
          {footerValue}
        </span>
      </div>
    </button>
  );
};
