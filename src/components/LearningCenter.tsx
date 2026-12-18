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
} from 'lucide-react';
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
  onInspectElement,
}) => {
  const p = getPlatformLabels(lang);
  const [activeTab, setActiveTab] = useState<'flashcards' | 'quiz' | 'progress'>('flashcards');

  // Flashcard state
  const [cardFilter, setCardFilter] = useState<'all' | 'core' | 'review' | 'favorites'>('core');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Quiz state
  const [quizMode, setQuizMode] = useState<QuizMode>('multiple-choice');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const deck = useMemo(() => {
    let list: ElementData[];
    if (cardFilter === 'core') list = elements.filter((e) => e.number <= 36);
    else if (cardFilter === 'review') list = elements.filter((e) => learning.reviewFlashcards.includes(e.number));
    else if (cardFilter === 'favorites') list = elements.filter((e) => favorites.includes(e.number));
    else list = elements;

    return shuffleSeed > 0 ? shuffle(list) : list;
  }, [elements, cardFilter, learning.reviewFlashcards, favorites, shuffleSeed]);

  const currentCard = deck[cardIndex % Math.max(1, deck.length)] ?? null;

  const handleStartQuiz = () => {
    const qs = generateQuizQuestions(elements, quizMode, difficulty, lang, 8);
    setQuestions(qs);
    setQIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleSelectOption = (option: string) => {
    if (selectedOption !== null || !questions[qIndex]) return;
    setSelectedOption(option);
    if (option === questions[qIndex].correctAnswer) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizFinished(true);
      onRecordQuizAttempt(quizMode, difficulty, quizScore, questions.length);
    } else {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const avgQuizScore = useMemo(() => {
    if (learning.quizHistory.length === 0) return 0;
    const sum = learning.quizHistory.reduce((acc, a) => acc + a.percentage, 0);
    return Math.round(sum / learning.quizHistory.length);
  }, [learning.quizHistory]);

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

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 gap-1 self-start">
          {(
            [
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

      {/* FLASHCARDS */}
      {activeTab === 'flashcards' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'core', label: 'First 36 Elements' },
                  { id: 'all', label: 'All 118' },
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
              <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                <span>
                  {MODE_LABELS[quizMode]} · {difficulty}
                </span>
                <span>
                  Question {qIndex + 1}/{questions.length} · Score {quizScore}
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
