import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Search,
  Sun,
  Moon,
  Languages,
  LayoutGrid,
  Table2,
  X,
  RotateCcw,
  ArrowLeftRight,
  ChevronDown,
  Check,
  Settings,
} from 'lucide-react';
import { ALL_ELEMENTS } from './data/elements';
import { CATEGORY_META, STATE_META, UI_TEXT } from './data/i18n';
import {
  ElementCategory,
  ElementData,
  Language,
  MatterState,
  Theme,
} from './types/element';
import {
  LANGUAGE_OPTIONS,
  elementMatchesQuery,
  getInitialLang,
  getLanguageDir,
} from './utils/localization';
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

type ViewMode = 'table' | 'grid' | 'compare';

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
        viewMode:
          parsed.viewMode === 'grid' || parsed.viewMode === 'compare'
            ? parsed.viewMode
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
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const navStateRef = useRef({ settingsOpen, langMenuOpen, selectedElement, viewMode });
  navStateRef.current = { settingsOpen, langMenuOpen, selectedElement, viewMode };

  const t = UI_TEXT[lang];
  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0];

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
        const nextView: ViewMode =
          state.viewMode === 'grid' || state.viewMode === 'compare'
            ? state.viewMode
            : 'table';
        const nextModal =
          typeof state.modalNumber === 'number'
            ? ALL_ELEMENTS.find((el) => el.number === state.modalNumber) ?? null
            : null;

        setViewMode(nextView);
        setSelectedElement(nextModal);
        setLangMenuOpen(false);
        setEntranceActive(false);
      } else {
        setViewMode('table');
        setSelectedElement(null);
        setLangMenuOpen(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Native Android hardware Back button handler via @capacitor/app
  useEffect(() => {
    return registerNativeBackButton(() => {
      const cur = navStateRef.current;
      if (cur.settingsOpen) {
        setSettingsOpen(false);
        return true;
      }
      if (cur.langMenuOpen) {
        setLangMenuOpen(false);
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

  // Close language dropdown on outside click or Escape
  useEffect(() => {
    if (!langMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [langMenuOpen]);

  const handleSelectLanguage = (nextLang: Language) => {
    setLang(nextLang);
    setLangMenuOpen(false);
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

  // Filter logic
  const matchedNumbers = useMemo(() => {
    const matched = new Set<number>();

    for (const el of ALL_ELEMENTS) {
      if (stateFilter !== 'all' && el.state !== stateFilter) continue;
      if (categoryFilter !== 'all' && el.category !== categoryFilter) continue;
      if (!elementMatchesQuery(el, searchQuery, lang)) continue;

      matched.add(el.number);
    }

    return matched;
  }, [searchQuery, stateFilter, categoryFilter, lang]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || stateFilter !== 'all' || categoryFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStateFilter('all');
    setCategoryFilter('all');
  };

  const handleToggleCategory = (cat: ElementCategory) => {
    setEntranceActive(false);
    setCategoryFilter((prev) => (prev === cat ? 'all' : cat));
  };

  const handleChangeViewMode = useCallback(
    (nextMode: ViewMode) => {
      setLangMenuOpen(false);
      setEntranceActive(false);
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
      setLangMenuOpen(false);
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
      setSelectedElement(el);
    },
    [selectedElement, viewMode]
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
      setSelectedElement(found);
    },
    [viewMode]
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
            className={`${navBarPos === 'bottom' ? 'hidden sm:flex' : 'hidden'} items-center gap-6 text-sm font-medium`}
          >
            <button
              type="button"
              onClick={() => handleChangeViewMode('table')}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'table'
                  ? 'border-sky-600 dark:border-sky-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Table2 className="w-4 h-4" />
              <span>{t.tableView}</span>
            </button>
            <button
              type="button"
              onClick={() => handleChangeViewMode('grid')}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'grid'
                  ? 'border-sky-600 dark:border-sky-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>{t.gridView}</span>
            </button>
            <button
              type="button"
              onClick={() => handleChangeViewMode('compare')}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'compare'
                  ? 'border-sky-600 dark:border-sky-400 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>{t.compareView}</span>
            </button>
          </nav>

          {/* Right Controls: Language, Theme & Settings */}
          <div className="flex items-center gap-2 shrink-0">
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={t.languageLabel}
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
              >
                <Languages className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="hidden sm:inline">{currentLangOption.nativeName}</span>
                <span className="sm:hidden">{currentLangOption.shortCode}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {langMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: -4 }}
                    transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                    role="listbox"
                    aria-label={t.languageLabel}
                    className={`absolute top-full mt-2 w-52 max-h-80 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 z-40 ${
                      lang === 'ar' ? 'left-0' : 'right-0'
                    }`}
                  >
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = opt.code === lang;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelectLanguage(opt.code)}
                          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-xs transition-colors cursor-pointer text-start ${
                            active
                              ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <span className="truncate">{opt.nativeName}</span>
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            <span className="font-mono-tabular text-[10px] opacity-60">
                              {opt.shortCode}
                            </span>
                            {active && <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />}
                          </span>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={theme === 'dark' ? t.lightMode : t.darkMode}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-400" />
                  <span className="hidden md:inline">{t.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-600" />
                  <span className="hidden md:inline">{t.darkMode}</span>
                </>
              )}
            </button>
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
          <div className="max-w-[1520px] mx-auto px-3 sm:px-6 py-2 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'table', label: t.tableView, Icon: Table2 },
                { id: 'grid', label: t.gridView, Icon: LayoutGrid },
                { id: 'compare', label: t.compareView, Icon: ArrowLeftRight },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleChangeViewMode(id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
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
            {(
              [
                { id: 'table', label: t.tableView, Icon: Table2 },
                { id: 'grid', label: t.gridView, Icon: LayoutGrid },
                { id: 'compare', label: t.compareView, Icon: ArrowLeftRight },
              ] as const
            ).map(({ id, label, Icon }) => {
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
                </div>
              </div>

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

              {/* Quiet Status / Metadata Row */}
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
                </div>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.clearFilters}</span>
                  </button>
                )}
              </div>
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
            {(
              [
                { id: 'table', label: t.tableView, Icon: Table2 },
                { id: 'grid', label: t.gridView, Icon: LayoutGrid },
                { id: 'compare', label: t.compareView, Icon: ArrowLeftRight },
              ] as const
            ).map(({ id, label, Icon }) => {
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
          <span>{t.footerHint}</span>
        </div>
      </motion.footer>

      {/* Bottom Navigation Bar (shown when navBarPos === 'bottom') */}
      {navBarPos === 'bottom' && (
        <nav
          aria-label="Bottom navigation"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
        >
          <div className="grid grid-cols-3 h-16 items-center">
            {(
              [
                { id: 'table', label: t.tableView, Icon: Table2 },
                { id: 'grid', label: t.gridView, Icon: LayoutGrid },
                { id: 'compare', label: t.compareView, Icon: ArrowLeftRight },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleChangeViewMode(id)}
                  className="flex flex-col items-center justify-center gap-1 h-full min-h-[48px] px-2 cursor-pointer active:scale-[0.96] transition-transform"
                  aria-current={active ? 'page' : undefined}
                >
                  <span
                    className={`inline-flex items-center justify-center w-14 h-7 rounded-full transition-colors ${
                      active
                        ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span
                    className={`text-[11px] leading-none truncate max-w-full ${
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
          </div>
        </nav>
      )}

      {/* Element Details Modal */}
      <AnimatePresence>
        {selectedElement && (
          <ElementModal
            key="element-modal"
            element={selectedElement}
            lang={lang}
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
