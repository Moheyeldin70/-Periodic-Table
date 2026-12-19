import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Search,
  LayoutGrid,
  Table2,
  X,
  RotateCcw,
  ArrowLeftRight,
  Settings,
  TrendingUp,
  GraduationCap,
  Sparkles,
  SlidersHorizontal,
  Star,
  Clock,
  BookOpen,
  Trash2,
  Boxes,
  Calculator,
  MoreHorizontal,
} from 'lucide-react';
import { ALL_ELEMENTS } from './data/elements';
import { CATEGORY_META, STATE_META, UI_TEXT } from './data/i18n';
import { getPlatformLabels } from './data/platformText';
import {
  ElementCategory,
  ElementData,
  Language,
  MatterState,
  Theme,
} from './types/element';
import {
  elementMatchesQuery,
  getInitialLang,
  getLanguageDir,
} from './utils/localization';
import {
  EMPTY_ADVANCED_FILTERS,
  AdvancedFilterState,
  countActiveAdvancedFilters,
  matchesAdvancedFilters,
  matchesSearchConditions,
  parseSearchQuery,
} from './utils/chemistry';
import { useUserLibrary } from './hooks/useUserLibrary';
import {
  hideNativeSplash,
  isNativePlatform,
  registerNativeBackButton,
  syncNativeStatusBar,
} from './utils/nativeAndroid';
import { StateIcon } from './components/StateIcon';
import { PeriodicTableView } from './components/PeriodicTableView';
import { ElementModal } from './components/ElementModal';
import { CompareView } from './components/CompareView';
import { TrendsView } from './components/TrendsView';
import { LearningCenter } from './components/LearningCenter';
import { ChemistryAssistant } from './components/ChemistryAssistant';
import { MolecularExplorer } from './components/MolecularExplorer';
import { ToolkitView } from './components/ToolkitView';
import { TableColorMode, TileMetric } from './components/ElementTile';
import { SourcesModal } from './components/SourcesModal';
import { LaunchIntro } from './components/LaunchIntro';
import {
  NavBarPosition,
  SettingsModal,
  StartupDestination,
} from './components/SettingsModal';

const CATEGORY_ORDER: ElementCategory[] = [
  'alkali-metal',
  'alkaline-earth',
  'transition-metal',
  'post-transition',
  'metalloid',
  'reactive-nonmetal',
  'noble-gas',
  'lanthanide',
  'actinide',
];

const STATE_ORDER: MatterState[] = ['solid', 'liquid', 'gas'];

type ViewMode = 'table' | 'grid' | 'molecules' | 'toolkit' | 'compare' | 'trends' | 'learn' | 'assistant';

const VALID_VIEWS: ViewMode[] = ['table', 'grid', 'molecules', 'toolkit', 'compare', 'trends', 'learn', 'assistant'];

interface NavHistoryState {
  ptNav: true;
  viewMode: ViewMode;
  modalNumber: number | null;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem('pt_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function getInitialStartupDest(): StartupDestination {
  try {
    const saved = localStorage.getItem('pt_startup_dest');
    if (
      saved === 'table' ||
      saved === 'grid' ||
      saved === 'compare' ||
      saved === 'resume_last'
    ) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'table';
}

function getInitialNavBarPos(): NavBarPosition {
  try {
    const saved = localStorage.getItem('pt_nav_pos');
    if (saved === 'bottom' || saved === 'top' || saved === 'left' || saved === 'right') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'bottom';
}

interface SavedSession {
  viewMode: ViewMode;
  modalNumber: number | null;
  compareA: number;
  compareB: number;
}

function readSavedSession(): SavedSession {
  try {
    const raw = localStorage.getItem('pt_last_session');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedSession>;
      return {
        viewMode: VALID_VIEWS.includes(parsed.viewMode as ViewMode)
          ? (parsed.viewMode as ViewMode)
          : 'table',
        modalNumber:
          typeof parsed.modalNumber === 'number' &&
          parsed.modalNumber >= 1 &&
          parsed.modalNumber <= 118
            ? parsed.modalNumber
            : null,
        compareA:
          typeof parsed.compareA === 'number' &&
          parsed.compareA >= 1 &&
          parsed.compareA <= 118
            ? parsed.compareA
            : 11,
        compareB:
          typeof parsed.compareB === 'number' &&
          parsed.compareB >= 1 &&
          parsed.compareB <= 118
            ? parsed.compareB
            : 19,
      };
    }
  } catch {
    // ignore
  }
  return { viewMode: 'table', modalNumber: null, compareA: 11, compareB: 19 };
}

export default function App() {
  const [startupDest, setStartupDest] = useState<StartupDestination>(getInitialStartupDest);
  const [navBarPos, setNavBarPos] = useState<NavBarPosition>(getInitialNavBarPos);
  const initialSession = useMemo(() => readSavedSession(), []);
  const initialViewMode: ViewMode =
    startupDest === 'resume_last' ? initialSession.viewMode : startupDest;
  const initialSelectedElement =
    startupDest === 'resume_last' && initialSession.modalNumber != null
      ? ALL_ELEMENTS.find((el) => el.number === initialSession.modalNumber) ?? null
      : null;

  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [lang, setLang] = useState<Language>(getInitialLang);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [tileMetric, setTileMetric] = useState<TileMetric>('mass');
  const [colorMode, setColorMode] = useState<TableColorMode>('category');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilterState>(EMPTY_ADVANCED_FILTERS);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showLaunchIntro, setShowLaunchIntro] = useState(true);
  const [entranceActive, setEntranceActive] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<MatterState | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<ElementCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [selectedElement, setSelectedElement] = useState<ElementData | null>(initialSelectedElement);
  const [compareElementA, setCompareElementA] = useState<ElementData>(
    ALL_ELEMENTS.find((e) => e.number === initialSession.compareA) ?? ALL_ELEMENTS[10]
  );
  const [compareElementB, setCompareElementB] = useState<ElementData>(
    ALL_ELEMENTS.find((e) => e.number === initialSession.compareB) ?? ALL_ELEMENTS[18]
  );
  const library = useUserLibrary();
  const navStateRef = useRef({ sourcesOpen, settingsOpen, selectedElement, viewMode });
  navStateRef.current = { sourcesOpen, settingsOpen, selectedElement, viewMode };

  const t = UI_TEXT[lang];
  const p = getPlatformLabels(lang);

  const navItems: Array<{ id: ViewMode; label: string; Icon: typeof Table2 }> = useMemo(
    () => [
      { id: 'table', label: t.tableView, Icon: Table2 },
      { id: 'grid', label: t.gridView, Icon: LayoutGrid },
      { id: 'molecules', label: p.navMolecules, Icon: Boxes },
      { id: 'toolkit', label: p.navToolkit, Icon: Calculator },
      { id: 'compare', label: t.compareView, Icon: ArrowLeftRight },
      { id: 'trends', label: p.navTrends, Icon: TrendingUp },
      { id: 'learn', label: p.navLearn, Icon: GraduationCap },
      { id: 'assistant', label: p.navAssistant, Icon: Sparkles },
    ],
    [t, p],
  );

  const mobilePrimaryItems = useMemo(() => navItems.slice(0, 4), [navItems]);
  const mobileMoreItems = useMemo(() => navItems.slice(4), [navItems]);
  const isMoreActive = mobileMoreItems.some((item) => item.id === viewMode);

  useEffect(() => {
    void hideNativeSplash();
  }, []);

  useEffect(() => {
    if (showLaunchIntro) return;
    const timer = window.setTimeout(() => {
      setEntranceActive(false);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [showLaunchIntro]);

  // Persist last session for "Continue where I left off"
  useEffect(() => {
    try {
      const payload: SavedSession = {
        viewMode,
        modalNumber: selectedElement?.number ?? null,
        compareA: compareElementA.number,
        compareB: compareElementB.number,
      };
      localStorage.setItem('pt_last_session', JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [viewMode, selectedElement, compareElementA, compareElementB]);

  // Initialize root history entry for browsers (native Android uses @capacitor/app backButton)
  useEffect(() => {
    if (isNativePlatform()) return;

    const rootState: NavHistoryState = {
      ptNav: true,
      viewMode: 'table',
      modalNumber: null,
    };
    try {
      window.history.replaceState(rootState, '');
    } catch {
      // ignore history errors in restricted environments
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as Partial<NavHistoryState> | null;
      if (state && state.ptNav) {
        const nextView: ViewMode = VALID_VIEWS.includes(state.viewMode as ViewMode)
          ? (state.viewMode as ViewMode)
          : 'table';
        const nextModal =
          typeof state.modalNumber === 'number'
            ? ALL_ELEMENTS.find((el) => el.number === state.modalNumber) ?? null
            : null;

        setViewMode(nextView);
        setSelectedElement(nextModal);
        setEntranceActive(false);
      } else {
        setViewMode('table');
        setSelectedElement(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Native Android hardware Back button handler via @capacitor/app
  useEffect(() => {
    return registerNativeBackButton(() => {
      const cur = navStateRef.current;
      if (cur.sourcesOpen) {
        setSourcesOpen(false);
        return true;
      }
      if (cur.settingsOpen) {
        setSettingsOpen(false);
        return true;
      }
      if (cur.selectedElement) {
        setSelectedElement(null);
        return true;
      }
      if (cur.viewMode !== 'table') {
        setViewMode('table');
        return true;
      }
      return false;
    });
  }, []);

  // Sync dark mode class on <html> and native Android StatusBar
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('pt_theme', theme);
    } catch {
      // ignore
    }
    void syncNativeStatusBar(theme);
  }, [theme]);

  // Sync language & direction on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = getLanguageDir(lang);
  }, [lang]);

  const handleSelectLanguage = (nextLang: Language) => {
    setLang(nextLang);
    try {
      localStorage.setItem('pt_lang', nextLang);
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectStartupDest = (next: StartupDestination) => {
    setStartupDest(next);
    try {
      localStorage.setItem('pt_startup_dest', next);
    } catch {
      // ignore
    }
  };

  const handleSelectNavBarPos = (next: NavBarPosition) => {
    setNavBarPos(next);
    try {
      localStorage.setItem('pt_nav_pos', next);
    } catch {
      // ignore
    }
  };

  // Precompute counts per state and category
  const stateCounts = useMemo(() => {
    const counts: Record<MatterState, number> = { solid: 0, liquid: 0, gas: 0 };
    for (const el of ALL_ELEMENTS) {
      counts[el.state]++;
    }
    return counts;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = {} as Record<ElementCategory, number>;
    for (const cat of CATEGORY_ORDER) counts[cat] = 0;
    for (const el of ALL_ELEMENTS) {
      counts[el.category]++;
    }
    return counts;
  }, []);

  const collectionMap = useMemo(() => {
    const map = new Map<string, Set<number>>();
    for (const c of library.collections) {
      map.set(c.id, new Set(c.elementNumbers));
    }
    return map;
  }, [library.collections]);

  // Filter logic (supports inline property queries like `mass<20`, `en>=2.5`, `block:f`, `group:17`)
  const matchedNumbers = useMemo(() => {
    const matched = new Set<number>();
    const parsedQuery = parseSearchQuery(searchQuery);

    for (const el of ALL_ELEMENTS) {
      if (stateFilter !== 'all' && el.state !== stateFilter) continue;
      if (categoryFilter !== 'all' && el.category !== categoryFilter) continue;
      if (parsedQuery.text && !elementMatchesQuery(el, parsedQuery.text, lang)) continue;
      if (!matchesSearchConditions(el, parsedQuery.conditions)) continue;
      if (!matchesAdvancedFilters(el, advancedFilters, library.favorites, collectionMap)) continue;

      matched.add(el.number);
    }

    return matched;
  }, [searchQuery, stateFilter, categoryFilter, lang, advancedFilters, library.favorites, collectionMap]);

  const activeAdvancedCount = countActiveAdvancedFilters(advancedFilters);
  const hasActiveFilter =
    searchQuery.trim() !== '' || stateFilter !== 'all' || categoryFilter !== 'all' || activeAdvancedCount > 0;

  const handleResetFilters = () => {
    setSearchQuery('');
    setStateFilter('all');
    setCategoryFilter('all');
    setAdvancedFilters(EMPTY_ADVANCED_FILTERS);
  };

  const handleToggleCategory = (cat: ElementCategory) => {
    setEntranceActive(false);
    setCategoryFilter((prev) => (prev === cat ? 'all' : cat));
  };

  const handleChangeViewMode = useCallback(
    (nextMode: ViewMode) => {
      setEntranceActive(false);
      setMobileMoreOpen(false);
      if (nextMode === viewMode) return;

      if (isNativePlatform()) {
        setViewMode(nextMode);
        return;
      }

      if (nextMode === 'table') {
        const curState = window.history.state as Partial<NavHistoryState> | null;
        if (curState?.ptNav && curState.viewMode !== 'table' && curState.modalNumber == null) {
          window.history.back();
          return;
        }
        try {
          window.history.replaceState(
            { ptNav: true, viewMode: 'table', modalNumber: null } satisfies NavHistoryState,
            ''
          );
        } catch {
          // ignore
        }
        setViewMode('table');
        return;
      }

      const nextState: NavHistoryState = {
        ptNav: true,
        viewMode: nextMode,
        modalNumber: null,
      };
      try {
        if (viewMode === 'table') {
          window.history.pushState(nextState, '');
        } else {
          window.history.replaceState(nextState, '');
        }
      } catch {
        // ignore
      }
      setViewMode(nextMode);
    },
    [viewMode]
  );

  const handleOpenElement = useCallback(
    (el: ElementData) => {
      setEntranceActive(false);
      if (!isNativePlatform()) {
        const nextState: NavHistoryState = {
          ptNav: true,
          viewMode,
          modalNumber: el.number,
        };
        try {
          if (selectedElement) {
            window.history.replaceState(nextState, '');
          } else {
            window.history.pushState(nextState, '');
          }
        } catch {
          // ignore
        }
      }
      library.recordView(el.number);
      setSelectedElement(el);
    },
    [selectedElement, viewMode, library]
  );

  const handleCloseModal = useCallback(() => {
    if (!isNativePlatform()) {
      const curState = window.history.state as Partial<NavHistoryState> | null;
      if (curState?.ptNav && curState.modalNumber != null) {
        window.history.back();
        return;
      }
    }
    setSelectedElement(null);
  }, []);

  const handleNavigateElement = useCallback(
    (atomicNumber: number) => {
      const found = ALL_ELEMENTS.find((el) => el.number === atomicNumber);
      if (!found) return;
      if (!isNativePlatform()) {
        try {
          window.history.replaceState(
            { ptNav: true, viewMode, modalNumber: found.number } satisfies NavHistoryState,
            ''
          );
        } catch {
          // ignore
        }
      }
      library.recordView(found.number);
      setSelectedElement(found);
    },
    [viewMode, library]
  );

  const handleSwapCompare = () => {
    setCompareElementA(compareElementB);
    setCompareElementB(compareElementA);
  };

  const handleSendToCompare = useCallback(
    (el: ElementData) => {
      if (el.number !== compareElementA.number) {
        setCompareElementB(compareElementA);
        setCompareElementA(el);
      }

      if (viewMode === 'compare') {
        handleCloseModal();
        return;
      }

      if (!isNativePlatform()) {
        try {
          window.history.replaceState(
            { ptNav: true, viewMode: 'compare', modalNumber: null } satisfies NavHistoryState,
            ''
          );
        } catch {
          // ignore
        }
      }
      setSelectedElement(null);
      setViewMode('compare');
    },
    [compareElementA, handleCloseModal, viewMode]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-[#070b12] text-slate-900 dark:text-slate-100 transition-colors select-none">
        {/* Sticky Android Top App Bar */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          className="sticky top-0 z-30 pt-safe border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md"
        >
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8">
          {/* Brand Title */}
          <h1 className="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            {t.appTitle}
          </h1>

          {/* Center View Switcher (Desktop when bottom mode is active) */}
          <nav
            aria-label="View mode"
            className={`${navBarPos === 'bottom' ? 'hidden md:flex' : 'hidden'} items-center gap-4 lg:gap-5 text-xs lg:text-sm font-medium overflow-x-auto`}
          >
            {navItems.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleChangeViewMode(id)}
                className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === id
                    ? 'border-sky-600 dark:border-sky-400 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Right Controls: Settings */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-2.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-[0.97] transition-all shrink-0 cursor-pointer"
              aria-label="Settings"
              title="Settings"
            >
              <Settings className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* Top Navigation Bar Mode */}
      {navBarPos === 'top' && (
        <nav
          aria-label="Top navigation"
          className="sticky top-14 sm:top-16 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800"
        >
          <div className="max-w-[1520px] mx-auto px-3 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
            {navItems.map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleChangeViewMode(id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <div
        dir="ltr"
        className="flex-1 flex min-w-0 w-full"
      >
        {/* Physical Left Navigation Rail */}
        {navBarPos === 'left' && (
          <nav
            dir={getLanguageDir(lang)}
            aria-label="Left navigation"
            className="w-16 sm:w-20 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 py-4 flex flex-col items-center gap-3 sticky top-14 sm:top-16 h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)]"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleChangeViewMode(id)}
                  className="flex flex-col items-center gap-1 w-full px-1 py-1.5 cursor-pointer"
                  title={label}
                >
                  <span
                    className={`w-11 h-7 rounded-full flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-medium truncate max-w-full text-slate-600 dark:text-slate-300">
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}

      {/* Main Content */}
      <main
        dir={getLanguageDir(lang)}
        className={`flex-1 min-w-0 max-w-[1520px] w-full mx-auto px-3 sm:px-6 pt-4 sm:py-6 space-y-4 sm:space-y-5 ${
          navBarPos === 'bottom' ? 'pb-24' : 'pb-8'
        }`}
      >

        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'compare' ? (
            <motion.section
              key="compare"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              aria-label={t.compareTitle}
            >
              <CompareView
                elements={ALL_ELEMENTS}
                elementA={compareElementA}
                elementB={compareElementB}
                lang={lang}
                onChangeA={setCompareElementA}
                onChangeB={setCompareElementB}
                onSwap={handleSwapCompare}
                onInspectElement={handleOpenElement}
              />
            </motion.section>
          ) : viewMode === 'trends' ? (
            <motion.section
              key="trends"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              aria-label={p.trendsTitle}
            >
              <TrendsView
                elements={ALL_ELEMENTS}
                lang={lang}
                onSelectElement={handleOpenElement}
              />
            </motion.section>
          ) : viewMode === 'molecules' ? (
            <motion.section
              key="molecules"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              aria-label={p.navMolecules}
            >
              <MolecularExplorer lang={lang} />
            </motion.section>
          ) : viewMode === 'toolkit' ? (
            <motion.section
              key="toolkit"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              aria-label={p.navToolkit}
            >
              <ToolkitView
                lang={lang}
                onOpenTrends={() => handleChangeViewMode('trends')}
                onInspectElement={handleOpenElement}
              />
            </motion.section>
          ) : viewMode === 'learn' ? (
            <motion.section
              key="learn"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              aria-label={p.learnTitle}
            >
              <LearningCenter
                elements={ALL_ELEMENTS}
                lang={lang}
                favorites={library.favorites}
                learning={library.learning}
                onMarkMastered={library.markFlashcardMastered}
                onMarkReview={library.markFlashcardReview}
                onResetFlashcards={library.resetFlashcardProgress}
                onRecordQuizAttempt={library.recordQuizAttempt}
                onClearQuizHistory={library.clearQuizHistory}
                onCompleteLesson={library.completeLesson}
                onCompleteDailyChallenge={library.completeDailyChallenge}
                onInspectElement={handleOpenElement}
              />
            </motion.section>
          ) : viewMode === 'assistant' ? (
            <motion.section
              key="assistant"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              aria-label={p.assistantTitle}
            >
              <ChemistryAssistant
                elements={ALL_ELEMENTS}
                lang={lang}
                onInspectElement={handleOpenElement}
                onOpenSources={() => setSourcesOpen(true)}
              />
            </motion.section>
          ) : (
            <motion.div
              key="explorer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              className="space-y-5"
            >
              {/* Workspace Toolbar: Search + State Filter */}
              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.06, ease: EASE_OUT_EXPO }}
                className="space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Search Input */}
                  <div className="relative flex-1 max-w-xl">
                    <Search
                      className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                        lang === 'ar' ? 'right-3.5' : 'left-3.5'
                      }`}
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setEntranceActive(false);
                        setSearchQuery(e.target.value);
                      }}
                      placeholder={t.searchPlaceholder}
                    className={`w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors ${
                      lang === 'ar' ? 'pr-10 pl-9' : 'pl-10 pr-9'
                    }`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className={`absolute top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer ${
                        lang === 'ar' ? 'left-2.5' : 'right-2.5'
                      }`}
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* State of Matter Segmented Control */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    role="group"
                    aria-label={t.stateLegendTitle}
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEntranceActive(false);
                        setStateFilter('all');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        stateFilter === 'all'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {t.allStates}
                    </button>
                    {STATE_ORDER.map((st) => {
                      const meta = STATE_META[st];
                      const active = stateFilter === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setEntranceActive(false);
                            setStateFilter((prev) => (prev === st ? 'all' : st));
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          <StateIcon state={st} className={`w-3.5 h-3.5 ${meta.textClass}`} />
                          <span>{meta.names[lang]}</span>
                          <span className="font-mono-tabular text-[11px] opacity-60">
                            {stateCounts[st]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdvancedFilters((prev) => ({ ...prev, favoritesOnly: !prev.favoritesOnly }))}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      advancedFilters.favoritesOnly
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400/70 text-amber-800 dark:text-amber-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${advancedFilters.favoritesOnly ? 'fill-current' : ''}`} />
                    <span>{p.favorites}</span>
                    <span className="font-mono-tabular text-[11px] opacity-60">{library.favorites.length}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showAdvancedFilters || activeAdvancedCount > 0
                        ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500/70 text-sky-800 dark:text-sky-200'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                    aria-expanded={showAdvancedFilters}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{p.filters}</span>
                    {activeAdvancedCount > 0 && (
                      <span className="font-mono-tabular font-bold">({activeAdvancedCount})</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Collapsible Advanced Filters & Collections Panel */}
              {showAdvancedFilters && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Block</span>
                      <select
                        value={advancedFilters.block}
                        onChange={(e) => setAdvancedFilters((f) => ({ ...f, block: e.target.value as AdvancedFilterState['block'] }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      >
                        <option value="all">All blocks</option>
                        <option value="s">s-block</option>
                        <option value="p">p-block</option>
                        <option value="d">d-block</option>
                        <option value="f">f-block</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Occurrence</span>
                      <select
                        value={advancedFilters.occurrence}
                        onChange={(e) => setAdvancedFilters((f) => ({ ...f, occurrence: e.target.value as AdvancedFilterState['occurrence'] }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      >
                        <option value="all">All origins</option>
                        <option value="primordial">Primordial</option>
                        <option value="trace-decay">Trace decay</option>
                        <option value="synthetic">Synthetic</option>
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Period</span>
                      <select
                        value={advancedFilters.period}
                        onChange={(e) => setAdvancedFilters((f) => ({ ...f, period: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      >
                        <option value="all">All</option>
                        {[1, 2, 3, 4, 5, 6, 7].map((pr) => (
                          <option key={pr} value={String(pr)}>Period {pr}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Group</span>
                      <select
                        value={advancedFilters.group}
                        onChange={(e) => setAdvancedFilters((f) => ({ ...f, group: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      >
                        <option value="all">All</option>
                        {Array.from({ length: 18 }, (_, i) => i + 1).map((gr) => (
                          <option key={gr} value={String(gr)}>Group {gr}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{p.collections}</span>
                      <select
                        value={advancedFilters.collectionId}
                        onChange={(e) => setAdvancedFilters((f) => ({ ...f, collectionId: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      >
                        <option value="all">All elements</option>
                        {library.collections.map((c) => (
                          <option key={c.id} value={c.id}>{c.name} ({c.elementNumbers.length})</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-end pb-1.5 gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={advancedFilters.radioactiveOnly}
                        onChange={(e) => setAdvancedFilters((f) => ({ ...f, radioactiveOnly: e.target.checked }))}
                        className="rounded border-slate-300"
                      />
                      <span className="font-medium text-slate-700 dark:text-slate-200">Radioactive only</span>
                    </label>
                  </div>

                  {/* Property Range Filters */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {(
                      [
                        { label: 'Atomic Mass (u)', minKey: 'massMin', maxKey: 'massMax' },
                        { label: 'Electronegativity', minKey: 'enMin', maxKey: 'enMax' },
                        { label: 'Atomic Radius (pm)', minKey: 'radiusMin', maxKey: 'radiusMax' },
                        { label: '1st IE (kJ/mol)', minKey: 'ieMin', maxKey: 'ieMax' },
                      ] as const
                    ).map(({ label, minKey, maxKey }) => (
                      <div key={label} className="space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            placeholder="Min"
                            value={advancedFilters[minKey]}
                            onChange={(e) => setAdvancedFilters((f) => ({ ...f, [minKey]: e.target.value }))}
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                          />
                          <span className="text-slate-400">–</span>
                          <input
                            type="number"
                            placeholder="Max"
                            value={advancedFilters[maxKey]}
                            onChange={(e) => setAdvancedFilters((f) => ({ ...f, [maxKey]: e.target.value }))}
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-tabular"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Collections Manager */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (newCollectionName.trim()) {
                          library.createCollection(newCollectionName);
                          setNewCollectionName('');
                        }
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={newCollectionName}
                        onChange={(e) => setNewCollectionName(e.target.value)}
                        placeholder="Create custom collection..."
                        maxLength={40}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs cursor-pointer"
                      >
                        Create
                      </button>
                    </form>

                    {library.collections.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {library.collections.map((c) => (
                          <span
                            key={c.id}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                          >
                            <button
                              type="button"
                              onClick={() => setAdvancedFilters((f) => ({ ...f, collectionId: f.collectionId === c.id ? 'all' : c.id }))}
                              className="hover:underline cursor-pointer"
                            >
                              {c.name} ({c.elementNumbers.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                library.deleteCollection(c.id);
                                if (advancedFilters.collectionId === c.id) {
                                  setAdvancedFilters((f) => ({ ...f, collectionId: 'all' }));
                                }
                              }}
                              className="text-slate-400 hover:text-rose-500 cursor-pointer"
                              aria-label={`Delete ${c.name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Query tip: combine search terms with property filters such as{' '}
                    <code className="font-mono-tabular">mass&lt;20</code>,{' '}
                    <code className="font-mono-tabular">en&gt;=2.5</code>,{' '}
                    <code className="font-mono-tabular">radius&gt;150</code>,{' '}
                    <code className="font-mono-tabular">group:17</code>, or{' '}
                    <code className="font-mono-tabular">block:f</code>.
                  </p>
                </div>
              )}

              {/* Interactive Category Legend & Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEntranceActive(false);
                    setCategoryFilter('all');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === 'all'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  {t.allCategories}
                </button>

                {CATEGORY_ORDER.map((catId) => {
                  const meta = CATEGORY_META[catId];
                  const isActive = categoryFilter === catId;
                  return (
                    <button
                      key={catId}
                      type="button"
                      onClick={() => handleToggleCategory(catId)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? meta.badgeClasses
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-sm shrink-0 ${meta.swatchClass}`}
                        aria-hidden="true"
                      />
                      <span>{meta.names[lang]}</span>
                      <span className="font-mono-tabular text-[11px] opacity-60">
                        {categoryCounts[catId]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Quiet Status / Metadata Row + Display Mode Selectors */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {t.showingCount}{' '}
                    <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                      {matchedNumbers.size}
                    </strong>{' '}
                    {t.ofElements}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t.roomTempNote}</span>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer ms-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{t.clearFilters}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-[11px]">
                    <span>Tile:</span>
                    <select
                      value={tileMetric}
                      onChange={(e) => setTileMetric(e.target.value as TileMetric)}
                      aria-label="Tile display metric"
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] font-medium"
                    >
                      <option value="mass">Atomic Mass</option>
                      <option value="en">Electronegativity</option>
                      <option value="radius">Atomic Radius</option>
                      <option value="ie">1st Ionization</option>
                      <option value="ea">Electron Affinity</option>
                      <option value="block">Block (s/p/d/f)</option>
                      <option value="state">State (25°C)</option>
                    </select>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px]">
                    <span>Color:</span>
                    <select
                      value={colorMode}
                      onChange={(e) => setColorMode(e.target.value as TableColorMode)}
                      aria-label="Table color mode"
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] font-medium"
                    >
                      <option value="category">Category</option>
                      <option value="block">Block (s/p/d/f)</option>
                      <option value="occurrence">Occurrence</option>
                      <option value="radioactive">Radioactivity</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Recently Viewed Quick Strip */}
              {library.recentlyViewed.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>{p.recent}:</span>
                  </span>
                  {library.recentlyViewed.slice(0, 8).map((z) => {
                    const el = ALL_ELEMENTS.find((e) => e.number === z);
                    if (!el) return null;
                    return (
                      <button
                        key={z}
                        type="button"
                        onClick={() => handleOpenElement(el)}
                        className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-400 font-mono-tabular text-[11px] font-semibold text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                      >
                        {el.symbol} <span className="opacity-50">{el.number}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={library.clearRecent}
                    className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
              </motion.section>

              {/* Periodic Table or Index Grid */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.section
                  key={viewMode}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  aria-label={t.appTitle}
                >
                  <PeriodicTableView
                    elements={ALL_ELEMENTS}
                    matchedNumbers={matchedNumbers}
                    selectedElement={selectedElement}
                    lang={lang}
                    viewMode={viewMode}
                    animateEntrance={entranceActive}
                    tileMetric={tileMetric}
                    colorMode={colorMode}
                    onSelectElement={handleOpenElement}
                    onSelectCategory={handleToggleCategory}
                  />
                </motion.section>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

        {/* Physical Right Navigation Rail */}
        {navBarPos === 'right' && (
          <nav
            dir={getLanguageDir(lang)}
            aria-label="Right navigation"
            className="w-16 sm:w-20 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 py-4 flex flex-col items-center gap-3 sticky top-14 sm:top-16 h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)]"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleChangeViewMode(id)}
                  className="flex flex-col items-center gap-1 w-full px-1 py-1.5 cursor-pointer"
                  title={label}
                >
                  <span
                    className={`w-11 h-7 rounded-full flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-medium truncate max-w-full text-slate-600 dark:text-slate-300">
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Desktop Footer (hidden on mobile Android app view) */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: 0.16 }}
        className="hidden sm:block border-t border-slate-200 dark:border-slate-800/80 py-4 mt-6"
      >
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{t.appSubtitle}</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSourcesOpen(true)}
              className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{p.sources}</span>
            </button>
            <span>{t.footerHint}</span>
          </div>
        </div>
      </motion.footer>

      {/* Bottom Navigation Bar (5 spacious items + More sheet on mobile) */}
      {navBarPos === 'bottom' && (
        <>
          <AnimatePresence>
            {mobileMoreOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setMobileMoreOpen(false)}
                className="md:hidden fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-[1px]"
              >
                <motion.div
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  onClick={(e) => e.stopPropagation()}
                  className="fixed bottom-16 inset-x-3 pb-safe rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-2 grid grid-cols-2 gap-1.5"
                >
                  {mobileMoreItems.map(({ id, label, Icon }) => {
                    const active = viewMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleChangeViewMode(id)}
                        className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-semibold min-h-[48px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <nav
            aria-label="Bottom navigation"
            className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
          >
            <div className="grid grid-cols-5 h-16 items-center">
              {mobilePrimaryItems.map(({ id, label, Icon }) => {
                const active = viewMode === id && !mobileMoreOpen;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleChangeViewMode(id)}
                    className="flex flex-col items-center justify-center gap-1 h-full min-h-[48px] px-0.5 cursor-pointer active:scale-[0.96] transition-transform"
                    aria-current={active ? 'page' : undefined}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-10 h-7 rounded-full transition-colors ${
                        active
                          ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span
                      className={`text-[10px] leading-none truncate max-w-full ${
                        active
                          ? 'font-bold text-slate-900 dark:text-white'
                          : 'font-medium text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMobileMoreOpen((v) => !v)}
                className="flex flex-col items-center justify-center gap-1 h-full min-h-[48px] px-0.5 cursor-pointer active:scale-[0.96] transition-transform"
                aria-expanded={mobileMoreOpen}
              >
                <span
                  className={`inline-flex items-center justify-center w-10 h-7 rounded-full transition-colors ${
                    mobileMoreOpen || isMoreActive
                      ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </span>
                <span
                  className={`text-[10px] leading-none truncate max-w-full ${
                    mobileMoreOpen || isMoreActive
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {p.navMore}
                </span>
              </button>
            </div>
          </nav>
        </>
      )}

      {/* Element Details Modal */}
      <AnimatePresence>
        {selectedElement && (
          <ElementModal
            key="element-modal"
            element={selectedElement}
            lang={lang}
            isFavorite={library.isFavorite(selectedElement.number)}
            onToggleFavorite={library.toggleFavorite}
            collections={library.collections}
            onToggleInCollection={library.toggleElementInCollection}
            onCreateCollection={library.createCollection}
            onOpenSources={() => setSourcesOpen(true)}
            onClose={handleCloseModal}
            onNavigate={handleNavigateElement}
            onCompareElement={handleSendToCompare}
          />
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {settingsOpen && (
          <SettingsModal
            key="settings-modal"
            lang={lang}
            theme={theme}
            startupDestination={startupDest}
            navBarPosition={navBarPos}
            onClose={() => setSettingsOpen(false)}
            onChangeTheme={setTheme}
            onChangeLanguage={handleSelectLanguage}
            onChangeStartupDestination={handleSelectStartupDest}
            onChangeNavBarPosition={handleSelectNavBarPos}
            onOpenSources={() => {
              setSettingsOpen(false);
              setSourcesOpen(true);
            }}
          />
        )}
      </AnimatePresence>

      {/* Scientific Sources Modal */}
      <AnimatePresence>
        {sourcesOpen && (
          <SourcesModal
            key="sources-modal"
            lang={lang}
            onClose={() => setSourcesOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Atomic Orbital Launch Intro Animation */}
      <AnimatePresence>
        {showLaunchIntro && (
          <LaunchIntro
            key="launch-intro"
            title={t.appTitle}
            subtitle={t.appSubtitle}
            onFinished={() => setShowLaunchIntro(false)}
          />
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
