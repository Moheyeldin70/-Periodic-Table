import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  X,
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
  PanelBottom,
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
  navBottom: string;
  navTop: string;
  navLeft: string;
  navRight: string;
}

const SETTINGS_COPY: Record<Language, SettingsCopy> = {
  en: {
    title: 'Settings',
    appearance: 'Appearance',
    startup: 'On App Launch',
    startupHint: 'Choose which screen opens when the app starts',
    resumeLast: 'Continue where I left off',
    resumeLastDesc: 'Automatically restores your last tab or element detail',
    navPos: 'Navigation Bar Position',
    navBottom: 'Bottom',
    navTop: 'Top',
    navLeft: 'Left',
    navRight: 'Right',
  },
  ar: {
    title: 'الإعدادات',
    appearance: 'المظهر',
    startup: 'الشاشة عند فتح التطبيق',
    startupHint: 'اختر الصفحة التي يبدأ بها التطبيق عند التشغيل',
    resumeLast: 'الاستمرار مكان ما توقفت آخر مرة',
    resumeLastDesc: 'يعود تلقائياً لآخر تبويب أو عنصر كنت تتصفحه',
    navPos: 'مكان شريط التنقل',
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
    resumeLastDesc: '最後に開いていたタブや元素を自動的に復元します',
    navPos: 'ナビゲーションバーの位置',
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
    resumeLastDesc: '自动恢复上次浏览的标签页或元素详情',
    navPos: '导航栏位置',
    navBottom: '底部',
    navTop: '顶部',
    navLeft: '左侧',
    navRight: '右侧',
  },
  fr: {
    title: 'Paramètres',
    appearance: 'Apparence',
    startup: 'Page de démarrage',
    startupHint: "Choisissez l'écran affiché à l'ouverture de l'application",
    resumeLast: 'Reprendre où vous vous êtes arrêté',
    resumeLastDesc: 'Rouvre le dernier onglet ou élément consulté',
    navPos: 'Position de la barre de navigation',
    navBottom: 'Bas',
    navTop: 'Haut',
    navLeft: 'Gauche',
    navRight: 'Droite',
  },
  es: {
    title: 'Configuración',
    appearance: 'Apariencia',
    startup: 'Pantalla de inicio',
    startupHint: 'Elige qué pantalla abrir al iniciar la aplicación',
    resumeLast: 'Continuar donde lo dejaste',
    resumeLastDesc: 'Restaura la última pestaña o elemento que estabas viendo',
    navPos: 'Posición de la barra de navegación',
    navBottom: 'Abajo',
    navTop: 'Arriba',
    navLeft: 'Izquierda',
    navRight: 'Derecha',
  },
  de: {
    title: 'Einstellungen',
    appearance: 'Erscheinungsbild',
    startup: 'Startseite',
    startupHint: 'Wählen Sie die Ansicht beim Öffnen der App',
    resumeLast: 'Dort fortsetzen, wo Sie aufgehört haben',
    resumeLastDesc: 'Stellt den zuletzt geöffneten Tab oder das Element wieder her',
    navPos: 'Position der Navigationsleiste',
    navBottom: 'Unten',
    navTop: 'Oben',
    navLeft: 'Links',
    navRight: 'Rechts',
  },
  ru: {
    title: 'Настройки',
    appearance: 'Оформление',
    startup: 'Стартовый экран',
    startupHint: 'Выберите, что открывать при запуске приложения',
    resumeLast: 'Продолжить с того места, где остановились',
    resumeLastDesc: 'Автоматически открывает последнюю вкладку или элемент',
    navPos: 'Положение панели навигации',
    navBottom: 'Снизу',
    navTop: 'Сверху',
    navLeft: 'Слева',
    navRight: 'Справа',
  },
  pt: {
    title: 'Configurações',
    appearance: 'Aparência',
    startup: 'Tela inicial',
    startupHint: 'Escolha qual tela abrir ao iniciar o aplicativo',
    resumeLast: 'Continuar de onde parou',
    resumeLastDesc: 'Restaura a última aba ou elemento visualizado',
    navPos: 'Posição da barra de navegação',
    navBottom: 'Inferior',
    navTop: 'Superior',
    navLeft: 'Esquerda',
    navRight: 'Direita',
  },
  ko: {
    title: '설정',
    appearance: '화면 테마',
    startup: '시작 화면',
    startupHint: '앱을 열 때 처음 표시할 화면을 선택하세요',
    resumeLast: '마지막으로 본 위치에서 계속하기',
    resumeLastDesc: '이전에 보던 탭이나 원소 화면으로 바로 이동합니다',
    navPos: '탐색 모음 위치',
    navBottom: '하단',
    navTop: '상단',
    navLeft: '왼쪽',
    navRight: '오른쪽',
  },
  it: {
    title: 'Impostazioni',
    appearance: 'Aspetto',
    startup: 'Schermata iniziale',
    startupHint: "Scegli cosa aprire all'avvio dell'app",
    resumeLast: 'Continua da dove avevi interrotto',
    resumeLastDesc: "Ripristina l'ultima scheda o elemento visualizzato",
    navPos: 'Posizione barra di navigazione',
    navBottom: 'In basso',
    navTop: 'In alto',
    navLeft: 'Sinistra',
    navRight: 'Destra',
  },
  hi: {
    title: 'सेटिंग्स',
    appearance: 'थीम मोड',
    startup: 'स्टार्टअप स्क्रीन',
    startupHint: 'ऐप खोलने पर कौन-सा पेज खुले, चुनें',
    resumeLast: 'जहाँ छोड़ा था वहीं से जारी रखें',
    resumeLastDesc: 'पिछली बार खोला गया टैब या तत्व अपने आप खुलता है',
    navPos: 'नेविगेशन बार की स्थिति',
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
}) => {
  const t = UI_TEXT[lang];
  const copy = SETTINGS_COPY[lang] ?? SETTINGS_COPY.en;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
    { id: 'bottom', label: copy.navBottom },
    { id: 'top', label: copy.navTop },
    { id: 'left', label: copy.navLeft },
    { id: 'right', label: copy.navRight },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-dvh sm:h-auto sm:max-w-2xl sm:max-h-[90vh] overflow-y-auto rounded-none sm:rounded-2xl bg-slate-50 dark:bg-slate-950 border-0 sm:border sm:border-slate-200 dark:sm:border-slate-800 shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {copy.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Appearance */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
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
                    className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-500 text-sky-800 dark:text-sky-200'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Startup Screen */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                <PlayCircle className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>{copy.startup}</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {copy.startupHint}
              </p>
            </div>
            <div className="space-y-2">
              {startupOptions.map(({ id, label, desc, Icon }) => {
                const active = startupDestination === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeStartupDestination(id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-900 dark:text-sky-100'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold">
                          {label}
                        </div>
                        {desc && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {desc}
                          </div>
                        )}
                      </div>
                    </div>
                    {active && (
                      <Check className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Navigation Bar Position */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <PanelBottom className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{copy.navPos}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {navPosOptions.map(({ id, label }) => {
                const active = navBarPosition === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeNavBarPosition(id)}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-500 text-sky-800 dark:text-sky-200'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`relative w-5 h-5 rounded border ${
                          active
                            ? 'border-sky-500 bg-white dark:bg-slate-900'
                            : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <span
                          className={`absolute rounded-sm ${
                            active
                              ? 'bg-sky-600 dark:bg-sky-400'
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
                      <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Language */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Languages className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{t.languageLabel}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = opt.code === lang;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onChangeLanguage(opt.code)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-500 text-sky-800 dark:text-sky-200 font-bold'
                        : 'bg-slate-50/70 dark:bg-slate-800/35 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700">
                        {opt.shortCode}
                      </span>
                      <span className="truncate">{opt.nativeName}</span>
                    </span>
                    {active && (
                      <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
};
