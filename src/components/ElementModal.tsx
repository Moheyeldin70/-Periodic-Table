import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  History,
  Wrench,
  Atom,
  ArrowLeftRight,
  Star,
  FolderPlus,
  Play,
  Pause,
  Info,
  BookOpen,
  Plus,
  Check,
  AlertTriangle,
  Download,
  Copy,
} from 'lucide-react';
import { ElementData, Language } from '../types/element';
import { CATEGORY_META, STATE_META, UI_TEXT } from '../data/i18n';
import { getPlatformLabels } from '../data/platformText';
import {
  getScientificMeta,
  getDataStatusLabel,
  getOccurrenceLabel,
  SCIENTIFIC_REFERENCES,
} from '../data/scientificData';
import {
  SHELL_LABELS,
  getShellCapacity,
  tokenizeElectronConfig,
} from '../utils/chemistry';
import { getSymbolHighlightSegments } from '../utils/etymology';
import { getLocalizedElement } from '../utils/localization';
import { ElementCollection } from '../hooks/useUserLibrary';
import { StateIcon } from './StateIcon';
import { FormulaText } from './FormulaText';
import { BohrModelSvg } from './BohrModelSvg';
import { AtomicExplorer3D } from './AtomicExplorer3D';

interface ElementModalProps {
  element: ElementData;
  lang: Language;
  isFavorite?: boolean;
  onToggleFavorite?: (atomicNumber: number) => void;
  collections?: ElementCollection[];
  onToggleInCollection?: (collectionId: string, atomicNumber: number) => void;
  onCreateCollection?: (name: string, initialElements?: number[]) => ElementCollection | null;
  onOpenSources?: () => void;
  onClose: () => void;
  onNavigate: (atomicNumber: number) => void;
  onCompareElement: (element: ElementData) => void;
}

const SUBSHELL_STYLES: Record<'s' | 'p' | 'd' | 'f', string> = {
  s: 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800/70',
  p: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800/70',
  d: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800/70',
  f: 'bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200 border-violet-200 dark:border-violet-800/70',
};

function StatusTag({ status }: { status: ReturnType<typeof getScientificMeta>['atomicRadiusStatus'] }) {
  if (status === 'empirical') return null;
  const label = getDataStatusLabel(status);
  const colorClass =
    status === 'unavailable' || status === 'unbound'
      ? 'text-slate-500 dark:text-slate-400'
      : status === 'disputed' || status === 'predicted'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-sky-700 dark:text-sky-400';
  return (
    <span className={`text-[10px] font-medium ${colorClass}`}>
      {label}
    </span>
  );
}

export const ElementModal: React.FC<ElementModalProps> = ({
  element,
  lang,
  isFavorite = false,
  onToggleFavorite,
  collections = [],
  onToggleInCollection,
  onCreateCollection,
  onOpenSources,
  onClose,
  onNavigate,
  onCompareElement,
}) => {
  const t = UI_TEXT[lang];
  const p = getPlatformLabels(lang);
  const catMeta = CATEGORY_META[element.category];
  const stateMeta = STATE_META[element.state];
  const loc = getLocalizedElement(element, lang);
  const meta = getScientificMeta(element.number);
  const subshellTokens = tokenizeElectronConfig(element.electronConfig);

  const [selectedShell, setSelectedShell] = useState<number | null>(null);
  const [animateBohr, setAnimateBohr] = useState(false);
  const [atomicViewMode, setAtomicViewMode] = useState<'bohr' | '3d'>('bohr');
  const [exportCopied, setExportCopied] = useState(false);
  const [selectedIsoIdx, setSelectedIsoIdx] = useState(0);
  const [showCollectionMenu, setShowCollectionMenu] = useState(false);
  const [newColName, setNewColName] = useState('');

  // Reset interactive inspectors when navigating to another element
  useEffect(() => {
    setSelectedShell(null);
    setSelectedIsoIdx(0);
    setShowCollectionMenu(false);
    setExportCopied(false);
  }, [element.number]);

  const hasPrev = element.number > 1;
  const hasNext = element.number < 118;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        if (showCollectionMenu) setShowCollectionMenu(false);
        else onClose();
      } else if (e.key === 'ArrowLeft') {
        if (lang === 'ar' && hasNext) onNavigate(element.number + 1);
        else if (lang !== 'ar' && hasPrev) onNavigate(element.number - 1);
      } else if (e.key === 'ArrowRight') {
        if (lang === 'ar' && hasPrev) onNavigate(element.number - 1);
        else if (lang !== 'ar' && hasNext) onNavigate(element.number + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [element.number, hasNext, hasPrev, lang, onClose, onNavigate, showCollectionMenu]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const activeIsotope = meta.isotopes[selectedIsoIdx] ?? meta.isotopes[0];
  const protonCount = element.number;
  const electronCount = element.number;
  const neutronCount = Math.max(0, (activeIsotope?.massNumber ?? meta.referenceMassNumber) - element.number);

  const latinSegments = getSymbolHighlightSegments(element.latinName, element.symbol);
  const englishSegments = getSymbolHighlightSegments(element.enName, element.symbol);
  const englishDiffersFromLatin =
    element.enName.toLowerCase() !== element.latinName.toLowerCase();

  const PrevIcon = lang === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = lang === 'ar' ? ChevronLeft : ChevronRight;
  const BackArrowIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const citedReferences = SCIENTIFIC_REFERENCES.filter((r) => meta.sourceIds.includes(r.id));

  const handleQuickCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateCollection || !newColName.trim()) return;
    onCreateCollection(newColName, [element.number]);
    setNewColName('');
  };

  const triggerDownload = (filename: string, content: string, mimeType: string) => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Ignore download errors in restricted WebViews
    }
  };

  const handleExportJson = () => {
    const payload = {
      atomicNumber: element.number,
      symbol: element.symbol,
      name: element.enName,
      arabicName: element.arName,
      latinName: element.latinName,
      category: element.category,
      period: element.period,
      group: element.group,
      block: element.block,
      stateAt25C: element.state,
      atomicMass: element.atomicMass,
      hasStandardAtomicWeight: meta.hasStandardAtomicWeight,
      electronConfig: element.electronConfig,
      shells: element.shells,
      oxidationStates: element.oxidationStates,
      electronegativityPauling: element.electronegativity,
      atomicRadiusPm: meta.atomicRadiusPm,
      firstIonizationKjMol: meta.firstIonizationKjMol,
      electronAffinityKjMol: meta.electronAffinityKjMol,
      density: element.density,
      meltingPoint: element.meltingPoint,
      boilingPoint: element.boilingPoint,
      naturalOccurrence: meta.naturalOccurrence,
      isRadioactive: meta.isRadioactive,
      discoveredYear: element.yearDiscovered,
      discoveredBy: element.discoveredByEn,
      uses: element.usesEn,
      compounds: element.compounds.map((c) => ({ name: c.enName, formula: c.formula })),
      sources: citedReferences.map((r) => `${r.shortTitle} (${r.edition})`),
    };
    triggerDownload(
      `element-${element.number}-${element.symbol.toLowerCase()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
  };

  const handleExportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Z', 'Symbol', 'Name', 'ArabicName', 'LatinName', 'Category', 'Period', 'Group', 'Block',
      'State25C', 'AtomicMass_u', 'ElectronConfig', 'Shells', 'OxidationStates', 'Electronegativity',
      'AtomicRadius_pm', 'FirstIE_kJmol', 'ElectronAffinity_kJmol', 'Density', 'MeltingPoint',
      'BoilingPoint', 'Occurrence', 'Radioactive', 'DiscoveredYear',
    ];
    const values = [
      element.number, element.symbol, element.enName, element.arName, element.latinName,
      element.category, element.period, element.group, element.block, element.state,
      element.atomicMass, element.electronConfig, element.shells.join(';'),
      element.oxidationStates, element.electronegativity, meta.atomicRadiusPm ?? '',
      meta.firstIonizationKjMol ?? '', meta.electronAffinityKjMol ?? '',
      element.density, element.meltingPoint, element.boilingPoint,
      meta.naturalOccurrence, meta.isRadioactive ? 'Yes' : 'No', element.yearDiscovered,
    ];
    const csv = `${headers.map(esc).join(',')}\n${values.map(esc).join(',')}\n`;
    triggerDownload(
      `element-${element.number}-${element.symbol.toLowerCase()}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
  };

  const handleCopySummary = async () => {
    const text = [
      `${element.enName} (${element.symbol}, Z=${element.number})`,
      `Category: ${catMeta.names.en} | P${element.period} G${element.group} (${element.block}-block)`,
      `Mass: ${element.atomicMass} u | Config: ${element.electronConfig}`,
      `EN (Pauling): ${element.electronegativity} | Radius (calc.): ${meta.atomicRadiusPm ?? 'N/A'} pm`,
      `1st IE: ${meta.firstIonizationKjMol ?? 'N/A'} kJ/mol | EA: ${meta.electronAffinityKjMol ?? 'N/A'} kJ/mol`,
      `MP: ${element.meltingPoint} | BP: ${element.boilingPoint} | Density: ${element.density}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setExportCopied(true);
      window.setTimeout(() => setExportCopied(false), 1800);
    } catch {
      // Fallback: ignore if clipboard unavailable
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="element-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 14 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full h-dvh sm:h-auto sm:max-w-4xl sm:max-h-[92vh] overflow-y-auto rounded-none sm:rounded-2xl bg-white dark:bg-slate-900 border-0 sm:border sm:border-slate-200 dark:sm:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 pt-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 sm:gap-4 px-2 sm:px-5 h-14 sm:h-auto sm:py-3.5">
            <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-full text-slate-700 dark:text-slate-200 active:bg-slate-200/70 dark:active:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                aria-label={t.close}
              >
                <BackArrowIcon className="w-5 h-5" />
              </button>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                #{element.number}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate font-medium">
                {catMeta.names[lang]}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className={`hidden sm:inline-flex items-center gap-1 font-medium shrink-0 ${stateMeta.textClass}`}>
                <StateIcon state={element.state} className="w-3.5 h-3.5" />
                <span>{stateMeta.names[lang]}</span>
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(element.number)}
                  className={`inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg border transition-colors cursor-pointer ${
                    isFavorite
                      ? 'border-amber-400/70 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-amber-500'
                  }`}
                  aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  aria-pressed={isFavorite}
                >
                  <Star className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
              )}

              {onToggleInCollection && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowCollectionMenu((prev) => !prev)}
                    className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                    aria-label={p.collections}
                  >
                    <FolderPlus className="w-4 h-4" />
                  </button>
                  {showCollectionMenu && (
                    <div
                      className={`absolute top-full mt-2 z-40 w-60 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-2.5 space-y-2 ${
                        lang === 'ar' ? 'left-0' : 'right-0'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1">
                        {p.collections}
                      </div>
                      {collections.length === 0 ? (
                        <p className="text-xs text-slate-400 px-1">No custom collections yet.</p>
                      ) : (
                        <div className="max-h-40 overflow-y-auto space-y-1">
                          {collections.map((col) => {
                            const inside = col.elementNumbers.includes(element.number);
                            return (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() => onToggleInCollection(col.id, element.number)}
                                className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-start cursor-pointer"
                              >
                                <span className="truncate font-medium">{col.name}</span>
                                {inside && <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {onCreateCollection && (
                        <form onSubmit={handleQuickCreateCollection} className="flex gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                          <input
                            type="text"
                            value={newColName}
                            onChange={(e) => setNewColName(e.target.value)}
                            placeholder="New collection..."
                            maxLength={40}
                            className="flex-1 min-w-0 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-600 hover:bg-sky-700 text-white shrink-0 cursor-pointer"
                            aria-label="Create collection"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => onCompareElement(element)}
                className="inline-flex items-center justify-center gap-1.5 min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={t.compareButton}
              >
                <ArrowLeftRight className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-sky-600 dark:text-sky-400" />
                <span className="hidden sm:inline">{t.compareButton}</span>
              </button>
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => hasPrev && onNavigate(element.number - 1)}
                className="inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
                aria-label={t.previousElement}
              >
                <PrevIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">{t.previousElement}</span>
              </button>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => hasNext && onNavigate(element.number + 1)}
                className="inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
                aria-label={t.nextElement}
              >
                <span className="hidden sm:inline">{t.nextElement}</span>
                <NextIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-4 sm:p-8 pb-safe space-y-7 select-text">
          {/* Hero: Atomic Tile + Names + Quick Meta */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-5 min-w-0 flex-1">
              <div
                dir="ltr"
                className={`w-28 h-32 sm:w-32 sm:h-36 shrink-0 rounded-xl border p-3 flex flex-col justify-between ${catMeta.tileClasses}`}
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular font-semibold">
                  <span>{element.number}</span>
                  <span className={`inline-flex items-center gap-1 ${stateMeta.textClass}`}>
                    <StateIcon state={element.state} className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="text-center">
                  <div className="text-4xl sm:text-5xl font-bold tracking-tight leading-none">
                    {element.symbol}
                  </div>
                </div>
                <div className="text-center font-mono-tabular text-[11px] opacity-80">
                  {element.atomicMass} u
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <h2
                    id="element-modal-title"
                    className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
                  >
                    {loc.name}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {loc.secondaryName} · {getOccurrenceLabel(meta.naturalOccurrence)}
                    {meta.isRadioactive ? ' · Radioactive' : ''}
                  </p>
                </div>

                {/* 3-Language Name Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {lang === 'en' ? (
                    <>
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2">
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {t.englishName}
                        </div>
                        <div dir="ltr" className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 text-start">
                          {element.enName}
                        </div>
                      </div>
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2">
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Arabic (العربية)
                        </div>
                        <div dir="rtl" className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 text-start">
                          {element.arName}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2">
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {t.localNameLabel}
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {loc.name}
                        </div>
                      </div>
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-2">
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {t.englishName}
                        </div>
                        <div dir="ltr" className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 text-start">
                          {element.enName}
                        </div>
                      </div>
                    </>
                  )}
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {t.latinName}
                    </div>
                    <div dir="ltr" className="text-sm font-semibold italic text-slate-900 dark:text-slate-100 mt-0.5 text-start">
                      {element.latinName}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Atomic Structure & Isotopes */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Atom className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>{p.atomicStructure}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAtomicViewMode('bohr')}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                      atomicViewMode === 'bohr'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    2D Bohr
                  </button>
                  <button
                    type="button"
                    onClick={() => setAtomicViewMode('3d')}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                      atomicViewMode === '3d'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    3D Quantum
                  </button>
                </div>
                {atomicViewMode === 'bohr' && (
                  <button
                    type="button"
                    onClick={() => setAnimateBohr((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-slate-400 cursor-pointer"
                  >
                    {animateBohr ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{animateBohr ? 'Pause' : 'Animate'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 items-center">
              <div className="flex flex-col items-center">
                <BohrModelSvg
                  symbol={element.symbol}
                  number={element.number}
                  shells={element.shells}
                  size={184}
                  interactive
                  animate={animateBohr}
                  selectedShell={selectedShell}
                  onSelectShell={setSelectedShell}
                />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  Hover or tap a shell ring to inspect
                </span>
              </div>

              <div className="space-y-4 min-w-0">
                {/* K-Q Shell Distribution Bars */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t.electronShells} (click to highlight)
                  </div>
                  <div className="flex flex-wrap gap-1.5" dir="ltr">
                    {element.shells.map((count, idx) => {
                      const label = SHELL_LABELS[idx] ?? `n${idx + 1}`;
                      const cap = getShellCapacity(idx + 1);
                      const isSelected = selectedShell === idx;
                      const isValence = idx === element.shells.length - 1;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setSelectedShell(isSelected ? null : idx)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono-tabular transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-sky-500 bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100 font-bold'
                              : isValence
                                ? 'border-sky-300/70 dark:border-sky-700/70 bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="font-semibold">{label}</span>:{' '}
                          <span>{count}</span>
                          <span className="opacity-50">/{cap}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Subshell Electron Configuration Blocks */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t.electronConfig} (ground state)
                  </div>
                  <div className="flex flex-wrap gap-1.5" dir="ltr">
                    {subshellTokens.map((tok, i) => (
                      <span
                        key={`${tok.raw}-${i}`}
                        className={`px-2 py-1 rounded-md border text-xs font-mono-tabular font-semibold ${
                          tok.isCoreRef
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            : SUBSHELL_STYLES[tok.subshell]
                        }`}
                      >
                        {tok.raw}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Proton / Neutron / Electron Counts + Isotope Selector */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700/70 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {p.isotopesAndCounts}
                    </span>
                    {meta.isotopes.length > 1 && (
                      <div className="flex flex-wrap gap-1" dir="ltr">
                        {meta.isotopes.map((iso, idx) => (
                          <button
                            key={iso.massNumber}
                            type="button"
                            onClick={() => setSelectedIsoIdx(idx)}
                            className={`px-2 py-0.5 rounded border text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                              idx === selectedIsoIdx
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 font-semibold'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                            }`}
                          >
                            A={iso.massNumber}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2" dir="ltr">
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-center">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Protons (Z)</div>
                      <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                        {protonCount}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-center">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Neutrons (A−Z)</div>
                      <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-slate-100">
                        {neutronCount}
                      </div>
                    </div>
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-center">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Electrons</div>
                      <div className="text-base font-bold font-mono-tabular text-sky-700 dark:text-sky-400">
                        {electronCount}
                      </div>
                    </div>
                  </div>

                  {activeIsotope && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{activeIsotope.label}</span>
                      <span>·</span>
                      <span>{activeIsotope.abundance}</span>
                      <span>·</span>
                      <span className={activeIsotope.stability === 'radioactive' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}>
                        {activeIsotope.stability === 'radioactive'
                          ? `Radioactive${activeIsotope.halfLife ? ` (t½ ${activeIsotope.halfLife})` : ''}`
                          : 'Stable'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-600 dark:text-sky-400" />
              <span>{p.bohrCaveat}</span>
            </div>

            {atomicViewMode === '3d' && (
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                <AtomicExplorer3D
                  atomicNumber={element.number}
                  symbol={element.symbol}
                  protons={protonCount}
                  neutrons={neutronCount}
                  shells={element.shells}
                />
              </div>
            )}
          </section>

          {/* Scientific & Disputed Notes */}
          {(meta.classificationNote || meta.reactivityNote || meta.caveatNotes) && (
            <section className="rounded-xl border border-amber-300/60 dark:border-amber-700/40 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Scientific Notes & Caveats</span>
              </div>
              {meta.classificationNote && (
                <p className="leading-relaxed">
                  <strong>Classification:</strong> {meta.classificationNote}
                </p>
              )}
              {meta.reactivityNote && (
                <p className="leading-relaxed">
                  <strong>Reactivity:</strong> {meta.reactivityNote}
                </p>
              )}
              {meta.caveatNotes?.map((note, idx) => (
                <p key={idx} className="leading-relaxed text-amber-900/90 dark:text-amber-200/85">
                  {note}
                </p>
              ))}
            </section>
          )}

          {/* Atomic & Physical Properties Grid */}
          <section className="space-y-3.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.propertiesTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {[
                {
                  label: meta.hasStandardAtomicWeight ? t.atomicMass : 'Mass Number [A]',
                  value: `${element.atomicMass} u`,
                  status: meta.hasStandardAtomicWeight ? ('empirical' as const) : ('estimated' as const),
                  ltr: true,
                },
                {
                  label: 'Atomic Radius (calc.)',
                  value: meta.atomicRadiusPm !== null ? `${meta.atomicRadiusPm} pm` : 'Unavailable',
                  status: meta.atomicRadiusStatus,
                  ltr: true,
                },
                {
                  label: '1st Ionization Energy',
                  value: meta.firstIonizationKjMol !== null ? `${meta.firstIonizationKjMol} kJ/mol` : 'Unavailable',
                  status: meta.ionizationStatus,
                  ltr: true,
                },
                {
                  label: 'Electron Affinity',
                  value:
                    meta.electronAffinityKjMol !== null
                      ? `${meta.electronAffinityKjMol} kJ/mol`
                      : meta.electronAffinityStatus === 'unbound'
                        ? 'Unbound (≤ 0)'
                        : 'Unavailable',
                  status: meta.electronAffinityStatus,
                  ltr: true,
                },
                { label: t.electronegativity, value: element.electronegativity, ltr: true },
                { label: t.oxidationStates, value: element.oxidationStates, ltr: true },
                { label: t.meltingPoint, value: element.meltingPoint, ltr: true },
                { label: t.boilingPoint, value: element.boilingPoint, ltr: true },
                { label: t.density, value: element.density, ltr: true },
                {
                  label: 'Natural Occurrence',
                  value: getOccurrenceLabel(meta.naturalOccurrence),
                  ltr: true,
                },
                {
                  label: 'Radioactivity',
                  value: meta.isRadioactive ? 'Radioactive' : 'Stable isotopes',
                  ltr: true,
                },
                {
                  label: `${t.periodLabel} / ${t.groupLabel} / ${t.block}`,
                  value: `P${element.period} · G${element.group} · ${element.block}-block`,
                  ltr: true,
                },
              ].map((prop, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 p-3.5 flex flex-col justify-between gap-1"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {prop.label}
                    </span>
                    {prop.status && <StatusTag status={prop.status} />}
                  </div>
                  <span
                    dir={prop.ltr ? 'ltr' : undefined}
                    className={`text-sm font-semibold font-mono-tabular text-slate-900 dark:text-slate-100 break-words ${
                      lang === 'ar' && prop.ltr ? 'text-end' : ''
                    }`}
                  >
                    {prop.value}
                  </span>
                </div>
              ))}
            </div>
            {meta.electronAffinityNote && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                <strong>Electron Affinity note:</strong> {meta.electronAffinityNote}
              </p>
            )}
          </section>

          {/* Symbol Etymology Highlight Section */}
          <section className="rounded-xl bg-slate-50 dark:bg-slate-800/45 border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400 mb-2">
              <Atom className="w-4 h-4" />
              <span>{t.etymologyTitle}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              {t.symbolOriginPrefix}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <div
                dir="ltr"
                className="inline-flex items-baseline gap-2.5 px-4 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <span className="text-xl sm:text-2xl font-bold tracking-wide text-slate-800 dark:text-slate-200">
                  {latinSegments.map((seg, i) =>
                    seg.highlighted ? (
                      <mark
                        key={i}
                        className="bg-sky-100 dark:bg-sky-900/70 text-sky-700 dark:text-sky-300 px-0.5 rounded font-extrabold underline decoration-2 decoration-sky-500 underline-offset-4"
                      >
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={i} className="opacity-70">
                        {seg.text}
                      </span>
                    ),
                  )}
                </span>
                <span className="text-slate-400 dark:text-slate-500 font-mono-tabular text-sm">
                  →
                </span>
                <span className="text-xl font-bold font-mono-tabular text-sky-700 dark:text-sky-400">
                  {element.symbol}
                </span>
              </div>

              {englishDiffersFromLatin && (
                <div
                  dir="ltr"
                  className="inline-flex items-baseline gap-2 px-3.5 py-2 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/70 text-sm text-slate-600 dark:text-slate-300"
                >
                  <span className="text-xs text-slate-400 dark:text-slate-500">EN:</span>
                  <span className="font-semibold">
                    {englishSegments.some((s) => s.highlighted)
                      ? englishSegments.map((seg, i) =>
                          seg.highlighted ? (
                            <span
                              key={i}
                              className="text-sky-700 dark:text-sky-300 font-bold underline decoration-sky-500/70 underline-offset-2"
                            >
                              {seg.text}
                            </span>
                          ) : (
                            <span key={i}>{seg.text}</span>
                          ),
                        )
                      : element.enName}
                  </span>
                </div>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {loc.etymology}
            </p>
          </section>

          {/* Top 10 Compounds */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3.5">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.compoundsTitle}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.compoundsSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {loc.compounds.slice(0, 10).map((comp, index) => (
                <div
                  key={`${comp.formula}-${index}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular text-xs font-medium text-slate-400 dark:text-slate-500 w-5 shrink-0">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {comp.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {comp.secondaryName}
                      </div>
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-sky-700 dark:text-sky-300 shrink-0">
                    <FormulaText formula={comp.formula} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* History & Uses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.historyTitle}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {t.discoveredYear}:{' '}
                  <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                    {element.yearDiscovered}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.discoveredBy}:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {loc.discoveredBy}
                  </strong>
                </span>
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {loc.history}
              </p>
            </section>

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.usesTitle}
                </h3>
              </div>

              <ul className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {loc.uses.map((use, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-600 dark:bg-sky-400 shrink-0"
                    />
                    <span>{use}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Export & Data Sources Footer */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Export:</span>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-sky-400 cursor-pointer"
              >
                {exportCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>{exportCopied ? 'Copied' : 'Copy summary'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="font-medium">{p.dataProvenance}:</span>
                <span>{citedReferences.map((r) => r.shortTitle).join(' · ')}</span>
              </div>
              {onOpenSources && (
                <button
                  type="button"
                  onClick={onOpenSources}
                  className="text-sky-600 dark:text-sky-400 font-medium hover:underline cursor-pointer"
                >
                  View full sources & conventions
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
