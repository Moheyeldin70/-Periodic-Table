import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Layers,
  CheckCircle2,
  XCircle,
  Shuffle,
  RotateCcw,
  Trophy,
  ArrowRight,
  Trash2,
  BookOpen,
  Timer,
  Flame,
  Award,
  Sparkles,
} from 'lucide-react';
import { useEffect } from 'react';
import { ElementData, Language } from '../types/element';
import { CATEGORY_META } from '../data/i18n';
import { getPlatformLabels } from '../data/platformText';
import { getScientificMeta } from '../data/scientificData';
import { getElementName } from '../utils/localization';
import {
  DifficultyLevel,
  LearningProgress,
  QuizMode,
} from '../hooks/useUserLibrary';

export interface QuizQuestion {
  prompt: string;
  subLabel?: string;
  correctElement: ElementData;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

const MODE_LABELS: Record<QuizMode, string> = {
  'multiple-choice': 'Element Knowledge',
  'symbol-id': 'Symbol Identification',
  'atomic-number': 'Atomic Number Challenge',
  classification: 'Classification & Block',
  'electron-config': 'Electron Configuration',
};

const DIFFICULTY_POOL = (elements: ElementData[], difficulty: DifficultyLevel): ElementData[] => {
  if (difficulty === 'beginner') return elements.filter((e) => e.number <= 20);
  if (difficulty === 'intermediate') return elements.filter((e) => e.number <= 54);
  return elements;
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateQuizQuestions(
  elements: ElementData[],
  mode: QuizMode,
  difficulty: DifficultyLevel,
  lang: Language,
  count = 8,
): QuizQuestion[] {
  const pool = DIFFICULTY_POOL(elements, difficulty);
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length));

  return picked.map((el) => {
    const name = getElementName(el, lang);
    const catName = CATEGORY_META[el.category].names[lang];
    const distractors = shuffle(pool.filter((x) => x.number !== el.number)).slice(0, 3);
    const meta = getScientificMeta(el.number);

    if (mode === 'symbol-id') {
      const options = shuffle([el.symbol, ...distractors.map((d) => d.symbol)]);
      return {
        prompt: `What is the chemical symbol for ${name}?`,
        subLabel: `Latin origin: ${el.latinName}`,
        correctElement: el,
        options,
        correctAnswer: el.symbol,
        explanation: `${name} has atomic number ${el.number} and symbol ${el.symbol} (from ${el.latinName}).`,
      };
    }

    if (mode === 'atomic-number') {
      const options = shuffle([String(el.number), ...distractors.map((d) => String(d.number))]);
      return {
        prompt: `What is the atomic number (Z) of ${name} (${el.symbol})?`,
        subLabel: `Electron shells: ${el.shells.join(' · ')}`,
        correctElement: el,
        options,
        correctAnswer: String(el.number),
        explanation: `${name} (${el.symbol}) contains ${el.number} protons in its nucleus, so Z = ${el.number}.`,
      };
    }

    if (mode === 'classification') {
      const allCats = Array.from(new Set(elements.map((e) => CATEGORY_META[e.category].names[lang])));
      const wrongCats = shuffle(allCats.filter((c) => c !== catName)).slice(0, 3);
      return {
        prompt: `Which family/category best classifies ${name} (${el.symbol}, Z=${el.number})?`,
        subLabel: `Period ${el.period} · Group ${el.group} · ${el.block}-block`,
        correctElement: el,
        options: shuffle([catName, ...wrongCats]),
        correctAnswer: catName,
        explanation: `${name} (${el.symbol}) is located at Period ${el.period}, Group ${el.group} (${el.block}-block) and is classified as a ${catName}.${meta.classificationNote ? ' ' + meta.classificationNote : ''}`,
      };
    }

    if (mode === 'electron-config') {
      const wrongConfigs = shuffle(
        pool.filter((x) => x.number !== el.number && x.electronConfig !== el.electronConfig),
      )
        .slice(0, 3)
        .map((d) => d.electronConfig);
      return {
        prompt: `Select the ground-state electron configuration for ${name} (${el.symbol}, Z=${el.number}).`,
        subLabel: `Shell totals: ${el.shells.join(' · ')}`,
        correctElement: el,
        options: shuffle([el.electronConfig, ...wrongConfigs]),
        correctAnswer: el.electronConfig,
        explanation: `${name} has ${el.number} electrons arranged across shells ${el.shells.join(' · ')} with configuration ${el.electronConfig}.`,
      };
    }

    // multiple-choice default
    const options = shuffle([name, ...distractors.map((d) => getElementName(d, lang))]);
    return {
      prompt: `Which element has symbol "${el.symbol}", atomic number ${el.number}, and is in Group ${el.group}?`,
      subLabel: `State at 25 °C: ${el.state}`,
      correctElement: el,
      options,
      correctAnswer: name,
      explanation: `${el.symbol} is ${name} (Latin: ${el.latinName}), Z = ${el.number}, ${catName}, atomic mass ${el.atomicMass} u.`,
    };
  });
}

interface LessonItem {
  id: string;
  title: string;
  level: 'Foundation' | 'Core' | 'Applied';
  duration: string;
  summary: string;
  keyPoints: string[];
  exampleElementZ: number;
}

const GUIDED_LESSONS: LessonItem[] = [
  {
    id: 'atomic-structure',
    title: 'Atomic Structure & Subatomic Particles',
    level: 'Foundation',
    duration: '4 min',
    summary: 'Protons define the element (Z), neutrons stabilize isotopes (A − Z), and electrons occupy quantized energy regions.',
    keyPoints: [
      'A neutral atom has equal numbers of protons and electrons.',
      'Isotopes share the same Z and chemistry, differing only in neutron count.',
      'Bohr shells summarize principal energy levels (K–Q); orbitals describe probability density.',
    ],
    exampleElementZ: 6,
  },
  {
    id: 'periodic-trends',
    title: 'Periodic Trends Explained',
    level: 'Core',
    duration: '5 min',
    summary: 'Effective nuclear charge (Zeff) and electron shielding govern radius, ionization energy, and electronegativity.',
    keyPoints: [
      'Across a period (left → right): Zeff rises, pulling shells closer and raising IE & EN.',
      'Down a group (top → bottom): extra shells increase radius and shielding, lowering IE.',
      'Exceptions occur at half-filled and fully filled subshells (e.g., N vs O, Be vs B).',
    ],
    exampleElementZ: 9,
  },
  {
    id: 'chemical-bonding',
    title: 'Chemical Bonding & Polarity',
    level: 'Core',
    duration: '5 min',
    summary: 'Atoms bond via ionic transfer, covalent sharing, or metallic electron seas depending on ΔEN and geometry.',
    keyPoints: [
      'Large ΔEN (typically > 1.7) favors ionic lattices such as NaCl.',
      'Molecular symmetry can cancel polar bonds (e.g., linear CO₂ is nonpolar).',
      'Lone pairs repel more strongly than bonding pairs, bending H₂O to 104.5°.',
    ],
    exampleElementZ: 8,
  },
  {
    id: 'stoichiometry-basics',
    title: 'Moles & Stoichiometry Fundamentals',
    level: 'Applied',
    duration: '6 min',
    summary: 'Balanced chemical equations encode molar ratios connecting mass, volume, and particle counts.',
    keyPoints: [
      '1 mole = 6.022 × 10²³ entities (Avogadro constant).',
      'Always convert grams → moles before comparing reactants to find the limiting reagent.',
      'Percent yield = (Actual yield ÷ Theoretical yield) × 100%.',
    ],
    exampleElementZ: 26,
  },
  {
    id: 'acids-bases',
    title: 'Acids, Bases & Oxidation States',
    level: 'Applied',
    duration: '4 min',
    summary: 'Brønsted–Lowry acids donate H⁺ ions, while redox reactions transfer electrons tracked via oxidation numbers.',
    keyPoints: [
      'pH = −log₁₀[H⁺]; every 1-unit drop means 10× higher H⁺ concentration.',
      'OIL RIG: Oxidation Is Loss (increase in oxidation state), Reduction Is Gain.',
      'Fluorine is always −1 in compounds; O is usually −2 (except peroxides and OF₂).',
    ],
    exampleElementZ: 17,
  },
];

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface LearningCenterProps {
  elements: ElementData[];
  lang: Language;
  favorites: number[];
  learning: LearningProgress;
  onMarkMastered: (z: number) => void;
  onMarkReview: (z: number) => void;
  onResetFlashcards: () => void;
  onRecordQuizAttempt: (mode: QuizMode, difficulty: DifficultyLevel, score: number, total: number) => void;
  onClearQuizHistory: () => void;
  onCompleteLesson?: (lessonId: string) => void;
  onCompleteDailyChallenge?: (dateKey: string) => void;
  onInspectElement: (el: ElementData) => void;
}

export const LearningCenter: React.FC<LearningCenterProps> = ({
  elements,
  lang,
  favorites,
  learning,
  onMarkMastered,
  onMarkReview,
  onResetFlashcards,
  onRecordQuizAttempt,
  onClearQuizHistory,
  onCompleteLesson,
  onCompleteDailyChallenge,
  onInspectElement,
}) => {
  const p = getPlatformLabels(lang);
  const [activeTab, setActiveTab] = useState<'lessons' | 'flashcards' | 'quiz' | 'progress'>('flashcards');

  // Flashcard state
  const [cardFilter, setCardFilter] = useState<'all' | 'core' | 'due' | 'review' | 'favorites'>('core');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Quiz state
  const [quizMode, setQuizMode] = useState<QuizMode>('multiple-choice');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [answerFormat, setAnswerFormat] = useState<'mcq' | 'blank'>('mcq');
  const [timedMode, setTimedMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(90);
  const [blankInput, setBlankInput] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Daily challenge
  const todayKey = getTodayKey();
  const dailyDone = learning.dailyChallengesDone.includes(todayKey);
  const dailyElement = useMemo(() => {
    const hash = todayKey.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
    return elements[Math.abs(hash) % 54] ?? elements[0];
  }, [elements, todayKey]);
  const [dailyAnswer, setDailyAnswer] = useState('');
  const [dailyResult, setDailyResult] = useState<'correct' | 'wrong' | null>(null);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return elements.filter((e) => {
      const srs = learning.srsMap[e.number];
      return srs && srs.dueAt <= now;
    }).length;
  }, [elements, learning.srsMap]);

  const deck = useMemo(() => {
    const now = Date.now();
    let list: ElementData[];
    if (cardFilter === 'core') list = elements.filter((e) => e.number <= 36);
    else if (cardFilter === 'due') list = elements.filter((e) => {
      const srs = learning.srsMap[e.number];
      return srs && srs.dueAt <= now;
    });
    else if (cardFilter === 'review') list = elements.filter((e) => learning.reviewFlashcards.includes(e.number));
    else if (cardFilter === 'favorites') list = elements.filter((e) => favorites.includes(e.number));
    else list = elements;

    return shuffleSeed > 0 ? shuffle(list) : list;
  }, [elements, cardFilter, learning.reviewFlashcards, learning.srsMap, favorites, shuffleSeed]);

  const currentCard = deck[cardIndex % Math.max(1, deck.length)] ?? null;

  useEffect(() => {
    if (!timedMode || questions.length === 0 || quizFinished) return;
    if (secondsLeft <= 0) {
      setQuizFinished(true);
      onRecordQuizAttempt(quizMode, difficulty, quizScore, questions.length);
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [timedMode, questions.length, quizFinished, secondsLeft, onRecordQuizAttempt, quizMode, difficulty, quizScore]);

  const handleStartQuiz = () => {
    const qs = generateQuizQuestions(elements, quizMode, difficulty, lang, 8);
    setQuestions(qs);
    setQIndex(0);
    setSelectedOption(null);
    setBlankInput('');
    setQuizScore(0);
    setSecondsLeft(90);
    setQuizFinished(false);
  };

  const handleSelectOption = (option: string) => {
    if (selectedOption !== null || !questions[qIndex]) return;
    setSelectedOption(option);
    if (option.trim().toLowerCase() === questions[qIndex].correctAnswer.trim().toLowerCase()) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleSubmitBlank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blankInput.trim()) return;
    handleSelectOption(blankInput.trim());
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizFinished(true);
      onRecordQuizAttempt(quizMode, difficulty, quizScore, questions.length);
    } else {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
      setBlankInput('');
    }
  };

  const avgQuizScore = useMemo(() => {
    if (learning.quizHistory.length === 0) return 0;
    const sum = learning.quizHistory.reduce((acc, a) => acc + a.percentage, 0);
    return Math.round(sum / learning.quizHistory.length);
  }, [learning.quizHistory]);

  const achievements = useMemo(() => {
    return [
      { id: 'first-quiz', title: 'First Quiz', desc: 'Complete 1 quiz', unlocked: learning.quizHistory.length >= 1 },
      { id: 'streak-3', title: 'Sharp Streak', desc: '3 quizzes ≥ 70%', unlocked: learning.bestStreak >= 3 },
      { id: 'cards-10', title: 'Memory Builder', desc: 'Master 10 flashcards', unlocked: learning.masteredFlashcards.length >= 10 },
      { id: 'lessons-all', title: 'Scholar', desc: 'Finish all 5 lessons', unlocked: learning.completedLessons.length >= GUIDED_LESSONS.length },
      { id: 'daily-1', title: 'Daily Learner', desc: 'Complete a daily challenge', unlocked: learning.dailyChallengesDone.length >= 1 },
      { id: 'perfect', title: 'Ace Score', desc: 'Score 100% on a quiz', unlocked: learning.quizHistory.some((q) => q.percentage === 100) },
    ];
  }, [learning]);

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {p.learnTitle}
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {p.learnSubtitle}
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 gap-1 self-start">
          {(
            [
              { id: 'lessons', label: 'Lessons', Icon: BookOpen },
              { id: 'flashcards', label: 'Flashcards', Icon: Layers },
              { id: 'quiz', label: 'Quizzes', Icon: CheckCircle2 },
              { id: 'progress', label: 'Progress', Icon: Trophy },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                activeTab === id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Daily Challenge Card */}
      <div className="rounded-2xl border border-sky-300/60 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300">
            <Flame className="w-3.5 h-3.5" />
            <span>Daily Challenge ({todayKey})</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300">
            Which chemical symbol belongs to <strong>{getElementName(dailyElement, lang)}</strong> (Z = {dailyElement.number})?
          </p>
        </div>
        {dailyDone || dailyResult === 'correct' ? (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            <span>Completed ({dailyElement.symbol})</span>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (dailyAnswer.trim().toLowerCase() === dailyElement.symbol.toLowerCase()) {
                setDailyResult('correct');
                onCompleteDailyChallenge?.(todayKey);
              } else {
                setDailyResult('wrong');
              }
            }}
            className="flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              dir="ltr"
              value={dailyAnswer}
              onChange={(e) => {
                setDailyAnswer(e.target.value);
                setDailyResult(null);
              }}
              placeholder="Symbol"
              maxLength={3}
              className={`w-20 px-2.5 py-1.5 rounded-lg border text-xs font-mono-tabular bg-white dark:bg-slate-900 ${
                dailyResult === 'wrong' ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
              }`}
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
            >
              Check
            </button>
          </form>
        )}
      </div>

      {/* GUIDED LESSONS */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GUIDED_LESSONS.map((lesson) => {
            const done = learning.completedLessons.includes(lesson.id);
            const exampleEl = elements.find((e) => e.number === lesson.exampleElementZ);
            return (
              <div
                key={lesson.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 bg-white dark:bg-slate-900 ${
                  done ? 'border-emerald-400/60 dark:border-emerald-700/60' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span>{lesson.level} · {lesson.duration}</span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">{lesson.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{lesson.summary}</p>
                  <ul className="space-y-1 pt-1 text-xs text-slate-600 dark:text-slate-400">
                    {lesson.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  {exampleEl && (
                    <button
                      type="button"
                      onClick={() => onInspectElement(exampleEl)}
                      className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Inspect {exampleEl.symbol} (#{exampleEl.number})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onCompleteLesson?.(lesson.id)}
                    disabled={done}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-emerald-600/80 text-white text-xs font-semibold cursor-pointer disabled:cursor-default"
                  >
                    {done ? 'Done' : 'Mark Complete'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FLASHCARDS */}
      {activeTab === 'flashcards' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'core', label: 'First 36 Elements' },
                  { id: 'all', label: 'All 118' },
                  { id: 'due', label: `Due SRS (${dueCount})` },
                  { id: 'review', label: `Needs Review (${learning.reviewFlashcards.length})` },
                  { id: 'favorites', label: `Favorites (${favorites.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setCardFilter(f.id);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                    cardFilter === f.id
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShuffleSeed((s) => s + 1);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle</span>
              </button>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                Mastered: {learning.masteredFlashcards.length}/118
              </span>
            </div>
          </div>

          {!currentCard ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No flashcards in this deck yet. Try another filter or favorite some elements.
            </div>
          ) : (
            <div className="max-w-xl mx-auto space-y-4">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className={`w-full min-h-[250px] rounded-2xl border p-6 flex flex-col justify-between text-start transition-all cursor-pointer shadow-sm ${
                  flipped
                    ? 'bg-slate-50 dark:bg-slate-800/80 border-sky-400/70'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  <span>
                    Card {(cardIndex % deck.length) + 1} / {deck.length}
                  </span>
                  <span>{flipped ? 'Back · Tap to hide' : 'Front · Tap to reveal'}</span>
                </div>

                {!flipped ? (
                  <div className="my-auto py-8 text-center space-y-2">
                    <div className="text-6xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                      {currentCard.symbol}
                    </div>
                    <div className="text-sm font-mono-tabular text-slate-500 dark:text-slate-400">
                      Z = {currentCard.number}
                    </div>
                  </div>
                ) : (
                  <div className="my-auto py-3 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                        {getElementName(currentCard, lang)}
                      </span>
                      <span className="text-xs italic text-slate-500 dark:text-slate-400">
                        {currentCard.latinName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
                      <div>
                        <span className="text-slate-500">Category:</span>{' '}
                        {CATEGORY_META[currentCard.category].names[lang]}
                      </div>
                      <div>
                        <span className="text-slate-500">Mass:</span> {currentCard.atomicMass} u
                      </div>
                      <div>
                        <span className="text-slate-500">Config:</span> {currentCard.electronConfig}
                      </div>
                      <div>
                        <span className="text-slate-500">Shells:</span> {currentCard.shells.join(' · ')}
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-[11px] text-slate-400 text-center">
                  {CATEGORY_META[currentCard.category].names[lang]} · P{currentCard.period} G{currentCard.group}
                </div>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onMarkReview(currentCard.number);
                    setFlipped(false);
                    setCardIndex((i) => i + 1);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Review again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMarkMastered(currentCard.number);
                    setFlipped(false);
                    setCardIndex((i) => i + 1);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-400/70 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Know it</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectElement(currentCard)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Profile
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QUIZZES */}
      {activeTab === 'quiz' && (
        <div className="max-w-2xl mx-auto space-y-5">
          {questions.length === 0 || quizFinished ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              {quizFinished && (
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-4 text-center space-y-1">
                  <div className="text-sm font-semibold text-sky-900 dark:text-sky-200">
                    Quiz Complete!
                  </div>
                  <div className="text-3xl font-bold font-mono-tabular text-sky-700 dark:text-sky-300">
                    {quizScore} / {questions.length} ({Math.round((quizScore / questions.length) * 100)}%)
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Exercise Mode
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(MODE_LABELS) as QuizMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setQuizMode(m)}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium text-start cursor-pointer ${
                        quizMode === m
                          ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-500 text-sky-900 dark:text-sky-100 font-semibold'
                          : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {MODE_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Difficulty
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'beginner', label: 'Beginner (Z 1–20)' },
                      { id: 'intermediate', label: 'Intermediate (Z 1–54)' },
                      { id: 'advanced', label: 'Advanced (All 118)' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                        difficulty === d.id
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 font-semibold'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setAnswerFormat('mcq')}
                    className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${answerFormat === 'mcq' ? 'bg-sky-600 text-white' : ''}`}
                  >
                    Multiple Choice
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswerFormat('blank')}
                    className={`px-3 py-1 rounded-lg font-medium cursor-pointer ${answerFormat === 'blank' ? 'bg-sky-600 text-white' : ''}`}
                  >
                    Fill in the Blank
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={timedMode}
                    onChange={(e) => setTimedMode(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <Timer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Timed mode (90s)</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleStartQuiz}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
              >
                {quizFinished ? 'Start Another Quiz' : 'Start 8-Question Quiz'}
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                <span>
                  {MODE_LABELS[quizMode]} · {difficulty}
                </span>
                <span className="inline-flex items-center gap-3">
                  {timedMode && (
                    <span className={`inline-flex items-center gap-1 font-bold ${secondsLeft <= 15 ? 'text-rose-600 dark:text-rose-400' : 'text-sky-600 dark:text-sky-400'}`}>
                      <Timer className="w-3.5 h-3.5" /> {secondsLeft}s
                    </span>
                  )}
                  <span>
                    Question {qIndex + 1}/{questions.length} · Score {quizScore}
                  </span>
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all"
                  style={{ width: `${((qIndex + (selectedOption ? 1 : 0)) / questions.length) * 100}%` }}
                />
              </div>

              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-50 leading-snug">
                  {questions[qIndex].prompt}
                </h3>
                {questions[qIndex].subLabel && (
                  <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    {questions[qIndex].subLabel}
                  </p>
                )}
              </div>

              {answerFormat === 'blank' ? (
                <form onSubmit={handleSubmitBlank} className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      disabled={selectedOption !== null}
                      value={blankInput}
                      onChange={(e) => setBlankInput(e.target.value)}
                      placeholder="Type your answer..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                    {selectedOption === null && (
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Submit
                      </button>
                    )}
                  </div>
                  {selectedOption !== null && (
                    <div
                      className={`text-xs font-semibold flex items-center gap-1.5 ${
                        selectedOption.trim().toLowerCase() === questions[qIndex].correctAnswer.trim().toLowerCase()
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Correct answer: {questions[qIndex].correctAnswer}</span>
                    </div>
                  )}
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {questions[qIndex].options.map((opt) => {
                    const isCorrect = opt === questions[qIndex].correctAnswer;
                    const isChosen = selectedOption === opt;
                    let cls =
                      'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-400 text-slate-800 dark:text-slate-100';
                    if (selectedOption !== null) {
                      if (isCorrect) {
                        cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                      } else if (isChosen) {
                        cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                      } else {
                        cls = 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-50';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => handleSelectOption(opt)}
                        className={`px-4 py-3 rounded-xl border text-sm text-start flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span dir="ltr" className={quizMode === 'electron-config' ? 'font-mono-tabular text-xs' : ''}>
                          {opt}
                        </span>
                        {selectedOption !== null && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                        {selectedOption !== null && isChosen && !isCorrect && (
                          <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedOption !== null && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {questions[qIndex].explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <span>{qIndex + 1 >= questions.length ? 'Finish' : 'Next'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PROGRESS */}
      {activeTab === 'progress' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Mastered Cards</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1">
                {learning.masteredFlashcards.length}
                <span className="text-xs text-slate-400 font-normal"> / 118</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Quizzes Taken</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1">
                {learning.quizHistory.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Average Score</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1 text-sky-600 dark:text-sky-400">
                {avgQuizScore}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak (≥70%)</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1 text-emerald-600 dark:text-emerald-400">
                {learning.bestStreak}
              </div>
            </div>
          </div>

          {/* Achievements */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Achievements ({achievements.filter((a) => a.unlocked).length}/{achievements.length})</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {achievements.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    badge.unlocked
                      ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300/70 dark:border-amber-700/60'
                      : 'bg-slate-50/60 dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-55'
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-slate-50">{badge.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{badge.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recent Quiz History</h3>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={onResetFlashcards}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Reset flashcards
                </button>
                {learning.quizHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearQuizHistory}
                    className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear history</span>
                  </button>
                )}
              </div>
            </div>
            {learning.quizHistory.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Complete a quiz to start recording your score history.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {learning.quizHistory.map((att) => (
                  <div key={att.id} className="px-4 py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {MODE_LABELS[att.mode]}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 ms-2">
                        · {att.difficulty} · {new Date(att.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-300">
                      {att.score}/{att.total} ({att.percentage}%)
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
