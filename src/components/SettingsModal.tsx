import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Sun,
  Moon,
  Palette,
  Languages,
  PlayCircle,
  History,
  Table2,
  LayoutGrid,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  PanelBottom,
  BookOpen,
} from 'lucide-react';
import { Language, Theme } from '../types/element';
import { UI_TEXT } from '../data/i18n';
import { LANGUAGE_OPTIONS } from '../utils/localization';

export type StartupDestination = 'table' | 'grid' | 'compare' | 'resume_last';
export type NavBarPosition = 'bottom' | 'top' | 'left' | 'right';

interface SettingsCopy {
  title: string;
  appearance: string;
  startup: string;
  startupHint: string;
  resumeLast: string;
  resumeLastDesc: string;
  navPos: string;
  navPosHint: string;
  navBottom: string;
  navTop: string;
  navLeft: string;
  navRight: string;
}

const SETTINGS_COPY: Record<Language, SettingsCopy> = {
  en: {
    title: 'Settings',
    appearance: 'Appearance',
    startup: 'On Startup',
    startupHint: 'Choose what opens when the app launches',
    resumeLast: 'Continue where I left off',
    resumeLastDesc: 'Reopens your last tab or element',
    navPos: 'Navigation Bar Position',
    navPosHint: 'Place the navigation bar on any side of the screen',
    navBottom: 'Bottom',
    navTop: 'Top',
    navLeft: 'Left',
    navRight: 'Right',
  },
  ar: {
    title: 'الإعدادات',
    appearance: 'المظهر',
    startup: 'عند فتح التطبيق',
    startupHint: 'اختر الصفحة التي تفتح عند تشغيل التطبيق',
    resumeLast: 'الاستمرار مكان ما توقفت آخر مرة',
    resumeLastDesc: 'يعيد فتح آخر تبويب أو عنصر كنت تتصفحه',
    navPos: 'مكان شريط التنقل',
    navPosHint: 'ضع شريط التنقل في أي جانب من الشاشة',
    navBottom: 'الأسفل',
    navTop: 'الأعلى',
    navLeft: 'اليسار',
    navRight: 'اليمين',
  },
  ja: {
    title: '設定',
    appearance: '外観モード',
    startup: '起動時の画面',
    startupHint: 'アプリを開いたときに最初に表示する画面を選択',
    resumeLast: '前回の続きから再開',
    resumeLastDesc: '最後に開いていたタブや元素を復元します',
    navPos: 'ナビゲーションバーの位置',
    navPosHint: '画面の任意の端にナビゲーションバーを配置します',
    navBottom: '下',
    navTop: '上',
    navLeft: '左',
    navRight: '右',
  },
  zh: {
    title: '设置',
    appearance: '外观主题',
    startup: '启动页面',
    startupHint: '选择打开应用时默认显示的页面',
    resumeLast: '从上次离开的位置继续',
    resumeLastDesc: '重新打开上次浏览的标签页或元素',
    navPos: '导航栏位置',
    navPosHint: '将导航栏放置在屏幕的任意一侧',
    navBottom: '底部',
    navTop: '顶部',
    navLeft: '左侧',
    navRight: '右侧',
  },
  fr: {
    title: 'Paramètres',
    appearance: 'Apparence',
    startup: 'Au démarrage',
    startupHint: "Choisissez l'écran ouvert au lancement de l'application",
    resumeLast: 'Reprendre où vous vous êtes arrêté',
    resumeLastDesc: 'Rouvre votre dernier onglet ou élément',
    navPos: 'Position de la barre de navigation',
    navPosHint: "Placez la barre de navigation sur n'importe quel côté",
    navBottom: 'Bas',
    navTop: 'Haut',
    navLeft: 'Gauche',
    navRight: 'Droite',
  },
  es: {
    title: 'Configuración',
    appearance: 'Apariencia',
    startup: 'Al iniciar',
    startupHint: 'Elige qué pantalla se abre al iniciar la aplicación',
    resumeLast: 'Continuar donde lo dejaste',
    resumeLastDesc: 'Vuelve a abrir tu última pestaña o elemento',
    navPos: 'Posición de la barra de navegación',
    navPosHint: 'Coloca la barra de navegación en cualquier lado',
    navBottom: 'Abajo',
    navTop: 'Arriba',
    navLeft: 'Izquierda',
    navRight: 'Derecha',
  },
  de: {
    title: 'Einstellungen',
    appearance: 'Erscheinungsbild',
    startup: 'Beim Start',
    startupHint: 'Wählen Sie, was beim App-Start geöffnet wird',
    resumeLast: 'Dort fortsetzen, wo Sie aufgehört haben',
    resumeLastDesc: 'Öffnet Ihren letzten Tab oder Ihr letztes Element erneut',
    navPos: 'Position der Navigationsleiste',
    navPosHint: 'Platzieren Sie die Leiste an einer beliebigen Bildschirmseite',
    navBottom: 'Unten',
    navTop: 'Oben',
    navLeft: 'Links',
    navRight: 'Rechts',
  },
  ru: {
    title: 'Настройки',
    appearance: 'Оформление',
    startup: 'При запуске',
    startupHint: 'Выберите, что открывать при запуске приложения',
    resumeLast: 'Продолжить с того места, где остановились',
    resumeLastDesc: 'Повторно открывает последнюю вкладку или элемент',
    navPos: 'Положение панели навигации',
    navPosHint: 'Разместите панель навигации с любой стороны экрана',
    navBottom: 'Снизу',
    navTop: 'Сверху',
    navLeft: 'Слева',
    navRight: 'Справа',
  },
  pt: {
    title: 'Configurações',
    appearance: 'Aparência',
    startup: 'Ao iniciar',
    startupHint: 'Escolha o que abre quando o aplicativo inicia',
    resumeLast: 'Continuar de onde parou',
    resumeLastDesc: 'Reabre sua última aba ou elemento',
    navPos: 'Posição da barra de navegação',
    navPosHint: 'Coloque a barra de navegação em qualquer lado da tela',
    navBottom: 'Inferior',
    navTop: 'Superior',
    navLeft: 'Esquerda',
    navRight: 'Direita',
  },
  ko: {
    title: '설정',
    appearance: '테마',
    startup: '시작 시 열기',
    startupHint: '앱을 실행할 때 열릴 화면을 선택하세요',
    resumeLast: '마지막으로 본 위치에서 계속하기',
    resumeLastDesc: '마지막으로 열었던 탭 또는 원소를 다시 엽니다',
    navPos: '탐색 모음 위치',
    navPosHint: '화면의 원하는 쪽에 탐색 모음을 배치합니다',
    navBottom: '하단',
    navTop: '상단',
    navLeft: '왼쪽',
    navRight: '오른쪽',
  },
  it: {
    title: 'Impostazioni',
    appearance: 'Aspetto',
    startup: "All'avvio",
    startupHint: "Scegli cosa aprire quando si avvia l'app",
    resumeLast: 'Continua da dove avevi interrotto',
    resumeLastDesc: "Riapre l'ultima scheda o elemento",
    navPos: 'Posizione barra di navigazione',
    navPosHint: 'Posiziona la barra su qualsiasi lato dello schermo',
    navBottom: 'In basso',
    navTop: 'In alto',
    navLeft: 'Sinistra',
    navRight: 'Destra',
  },
  hi: {
    title: 'सेटिंग्स',
    appearance: 'थीम',
    startup: 'शुरू होने पर',
    startupHint: 'ऐप खुलने पर कौन-सा पेज खुले, चुनें',
    resumeLast: 'जहाँ छोड़ा था वहीं से जारी रखें',
    resumeLastDesc: 'आपका पिछला टैब या तत्व फिर से खोलता है',
    navPos: 'नेविगेशन बार की स्थिति',
    navPosHint: 'स्क्रीन के किसी भी तरफ़ नेविगेशन बार रखें',
    navBottom: 'नीचे',
    navTop: 'ऊपर',
    navLeft: 'बाएँ',
    navRight: 'दाएँ',
  },
};

interface SettingsModalProps {
  lang: Language;
  theme: Theme;
  startupDestination: StartupDestination;
  navBarPosition: NavBarPosition;
  onClose: () => void;
  onChangeTheme: (next: Theme) => void;
  onChangeLanguage: (next: Language) => void;
  onChangeStartupDestination: (next: StartupDestination) => void;
  onChangeNavBarPosition: (next: NavBarPosition) => void;
  onOpenSources?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  lang,
  theme,
  startupDestination,
  navBarPosition,
  onClose,
  onChangeTheme,
  onChangeLanguage,
  onChangeStartupDestination,
  onChangeNavBarPosition,
  onOpenSources,
}) => {
  const t = UI_TEXT[lang];
  const copy = SETTINGS_COPY[lang] ?? SETTINGS_COPY.en;
  const isRtl = lang === 'ar';
  const [langPickerOpen, setLangPickerOpen] = useState(false);

  const currentLangOpt =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (langPickerOpen) setLangPickerOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [langPickerOpen, onClose]);

  const startupOptions: Array<{
    id: StartupDestination;
    label: string;
    desc?: string;
    Icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'table', label: t.tableView, Icon: Table2 },
    { id: 'grid', label: t.gridView, Icon: LayoutGrid },
    { id: 'compare', label: t.compareView, Icon: ArrowLeftRight },
    {
      id: 'resume_last',
      label: copy.resumeLast,
      desc: copy.resumeLastDesc,
      Icon: History,
    },
  ];

  const navPosOptions: Array<{ id: NavBarPosition; label: string }> = [
    { id: 'top', label: copy.navTop },
    { id: 'bottom', label: copy.navBottom },
    { id: 'right', label: copy.navRight },
    { id: 'left', label: copy.navLeft },
  ];

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-[#070b12] text-slate-900 dark:text-slate-100 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 pt-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="px-4 sm:px-6 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={t.close}
          >
            <BackIcon className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            {copy.title}
          </h2>
        </div>
      </header>

      {/* Centered Single-Column Content */}
      <div className="w-full max-w-xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-safe">
        {/* Appearance */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Palette className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>{copy.appearance}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: 'light', label: t.lightMode, Icon: Sun },
                { id: 'dark', label: t.darkMode, Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTheme(id)}
                  className={`flex items-center justify-between gap-2 px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 dark:bg-[#0a2238] border-sky-500 text-sky-900 dark:text-slate-50'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        active
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-slate-400'
                      }`}
                    />
                    <span>{label}</span>
                  </span>
                  {active && (
                    <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Language (single compact row opening modal picker) */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
            <Languages className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>{t.languageLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => setLangPickerOpen(true)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <span className="px-2 py-1 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 font-mono-tabular text-xs font-bold">
                {currentLangOpt.shortCode}
              </span>
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {currentLangOpt.nativeName}
              </span>
            </span>
            <ChevronIcon className="w-4 h-4 text-slate-400" />
          </button>
        </section>

        {/* On Startup */}
        <section className="space-y-2.5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <PlayCircle className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{copy.startup}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {copy.startupHint}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            {startupOptions.map(({ id, label, desc, Icon }) => {
              const active = startupDestination === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeStartupDestination(id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50/70 dark:bg-[#0a2238]/60'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {label}
                      </div>
                      {desc && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {desc}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      active
                        ? 'border-sky-500 dark:border-sky-400'
                        : 'border-slate-400 dark:border-slate-600'
                    }`}
                  >
                    {active && (
                      <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Navigation Bar Position */}
        <section className="space-y-2.5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <PanelBottom className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{copy.navPos}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {copy.navPosHint}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {navPosOptions.map(({ id, label }) => {
              const active = navBarPosition === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeNavBarPosition(id)}
                  className={`flex items-center justify-between gap-2.5 px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 dark:bg-[#0a2238] border-sky-500 text-sky-900 dark:text-slate-50'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`relative w-6 h-6 rounded border ${
                        active
                          ? 'border-sky-500/80 bg-white dark:bg-slate-950'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                      }`}
                    >
                      <span
                        className={`absolute rounded-sm ${
                          active
                            ? 'bg-sky-500 dark:bg-sky-400'
                            : 'bg-slate-400 dark:bg-slate-500'
                        } ${
                          id === 'bottom'
                            ? 'bottom-0.5 inset-x-0.5 h-1'
                            : id === 'top'
                            ? 'top-0.5 inset-x-0.5 h-1'
                            : id === 'left'
                            ? 'left-0.5 inset-y-0.5 w-1'
                            : 'right-0.5 inset-y-0.5 w-1'
                        }`}
                      />
                    </span>
                    <span>{label}</span>
                  </span>
                  {active && (
                    <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {onOpenSources && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{lang === 'ar' ? 'المصادر العلمية ومعايير البيانات' : 'Scientific Sources & Standards'}</span>
            </div>
            <button
              type="button"
              onClick={onOpenSources}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 transition-colors cursor-pointer"
            >
              <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? 'عرض المراجع العلمية والوحدات' : 'IUPAC, NIST, RSC references & unit notes'}
              </span>
              <ChevronIcon className="w-4 h-4 text-slate-400" />
            </button>
          </section>
        )}
      </div>

      {/* Language Picker Dialog */}
      <AnimatePresence>
        {langPickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLangPickerOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                {t.languageLabel}
              </div>
              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        onChangeLanguage(opt.code);
                        setLangPickerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer ${
                        active
                          ? 'bg-sky-50 dark:bg-[#0a2238] text-sky-700 dark:text-sky-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono-tabular text-xs font-bold text-sky-600 dark:text-sky-400">
                          {opt.shortCode}
                        </span>
                        <span>{opt.nativeName}</span>
                      </span>
                      {active && <Check className="w-4 h-4 text-sky-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
