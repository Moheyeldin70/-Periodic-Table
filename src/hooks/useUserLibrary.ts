import { useState, useEffect, useCallback } from 'react';

export interface ElementCollection {
  id: string;
  name: string;
  elementNumbers: number[];
  createdAt: number;
}

export type QuizMode =
  | 'multiple-choice'
  | 'symbol-id'
  | 'atomic-number'
  | 'classification'
  | 'electron-config';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface QuizAttempt {
  id: string;
  mode: QuizMode;
  difficulty: DifficultyLevel;
  score: number;
  total: number;
  percentage: number;
  timestamp: number;
}

export interface SrsEntry {
  intervalDays: number;
  ease: number;
  dueAt: number;
}

export interface LearningProgress {
  masteredFlashcards: number[];
  reviewFlashcards: number[];
  quizHistory: QuizAttempt[];
  bestStreak: number;
  currentStreak: number;
  srsMap: Record<number, SrsEntry>;
  completedLessons: string[];
  dailyChallengesDone: string[];
}

const STORAGE_KEYS = {
  favorites: 'pt_favorites_v1',
  recent: 'pt_recent_v1',
  collections: 'pt_collections_v1',
  learning: 'pt_learning_v1',
} as const;

const DEFAULT_LEARNING: LearningProgress = {
  masteredFlashcards: [],
  reviewFlashcards: [],
  quizHistory: [],
  bestStreak: 0,
  currentStreak: 0,
  srsMap: {},
  completedLessons: [],
  dailyChallengesDone: [],
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy mode errors cleanly
  }
}

export function useUserLibrary() {
  const [favorites, setFavorites] = useState<number[]>(() => {
    const saved = safeReadJson<unknown>(STORAGE_KEYS.favorites, []);
    return Array.isArray(saved) ? saved.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 118) : [];
  });

  const [recentlyViewed, setRecentlyViewed] = useState<number[]>(() => {
    const saved = safeReadJson<unknown>(STORAGE_KEYS.recent, []);
    return Array.isArray(saved) ? saved.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 118) : [];
  });

  const [collections, setCollections] = useState<ElementCollection[]>(() => {
    const saved = safeReadJson<unknown>(STORAGE_KEYS.collections, []);
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (c): c is ElementCollection =>
        typeof c === 'object' && c !== null && typeof c.id === 'string' && typeof c.name === 'string' && Array.isArray(c.elementNumbers),
    );
  });

  const [learning, setLearning] = useState<LearningProgress>(() => {
    const saved = safeReadJson<Partial<LearningProgress>>(STORAGE_KEYS.learning, DEFAULT_LEARNING);
    return {
      masteredFlashcards: Array.isArray(saved.masteredFlashcards) ? saved.masteredFlashcards : [],
      reviewFlashcards: Array.isArray(saved.reviewFlashcards) ? saved.reviewFlashcards : [],
      quizHistory: Array.isArray(saved.quizHistory) ? saved.quizHistory.slice(0, 50) : [],
      bestStreak: typeof saved.bestStreak === 'number' ? saved.bestStreak : 0,
      currentStreak: typeof saved.currentStreak === 'number' ? saved.currentStreak : 0,
      srsMap: saved.srsMap && typeof saved.srsMap === 'object' ? saved.srsMap : {},
      completedLessons: Array.isArray(saved.completedLessons) ? saved.completedLessons : [],
      dailyChallengesDone: Array.isArray(saved.dailyChallengesDone) ? saved.dailyChallengesDone : [],
    };
  });

  useEffect(() => safeWriteJson(STORAGE_KEYS.favorites, favorites), [favorites]);
  useEffect(() => safeWriteJson(STORAGE_KEYS.recent, recentlyViewed), [recentlyViewed]);
  useEffect(() => safeWriteJson(STORAGE_KEYS.collections, collections), [collections]);
  useEffect(() => safeWriteJson(STORAGE_KEYS.learning, learning), [learning]);

  const toggleFavorite = useCallback((atomicNumber: number) => {
    setFavorites((prev) =>
      prev.includes(atomicNumber) ? prev.filter((z) => z !== atomicNumber) : [...prev, atomicNumber].sort((a, b) => a - b),
    );
  }, []);

  const isFavorite = useCallback((atomicNumber: number) => favorites.includes(atomicNumber), [favorites]);

  const recordView = useCallback((atomicNumber: number) => {
    if (atomicNumber < 1 || atomicNumber > 118) return;
    setRecentlyViewed((prev) => [atomicNumber, ...prev.filter((z) => z !== atomicNumber)].slice(0, 12));
  }, []);

  const clearRecent = useCallback(() => {
    setRecentlyViewed([]);
  }, []);

  const createCollection = useCallback((name: string, initialElements: number[] = []): ElementCollection | null => {
    const trimmed = name.trim().slice(0, 48);
    if (!trimmed) return null;
    const newCol: ElementCollection = {
      id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      elementNumbers: Array.from(new Set(initialElements)).filter((n) => n >= 1 && n <= 118).sort((a, b) => a - b),
      createdAt: Date.now(),
    };
    setCollections((prev) => [...prev, newCol]);
    return newCol;
  }, []);

  const deleteCollection = useCallback((id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const renameCollection = useCallback((id: string, name: string) => {
    const trimmed = name.trim().slice(0, 48);
    if (!trimmed) return;
    setCollections((prev) => prev.map((c) => (c.id === id ? { ...c, name: trimmed } : c)));
  }, []);

  const toggleElementInCollection = useCallback((collectionId: string, atomicNumber: number) => {
    setCollections((prev) =>
      prev.map((c) => {
        if (c.id !== collectionId) return c;
        const exists = c.elementNumbers.includes(atomicNumber);
        const next = exists
          ? c.elementNumbers.filter((z) => z !== atomicNumber)
          : [...c.elementNumbers, atomicNumber].sort((a, b) => a - b);
        return { ...c, elementNumbers: next };
      }),
    );
  }, []);

  const markFlashcardMastered = useCallback((atomicNumber: number) => {
    setLearning((prev) => {
      const cur = prev.srsMap[atomicNumber] ?? { intervalDays: 1, ease: 2.5, dueAt: 0 };
      const nextInterval = cur.intervalDays <= 1 ? 3 : Math.min(60, Math.round(cur.intervalDays * cur.ease));
      const nextEase = Math.min(3.0, Number((cur.ease + 0.1).toFixed(2)));
      return {
        ...prev,
        masteredFlashcards: Array.from(new Set([...prev.masteredFlashcards, atomicNumber])).sort((a, b) => a - b),
        reviewFlashcards: prev.reviewFlashcards.filter((z) => z !== atomicNumber),
        srsMap: {
          ...prev.srsMap,
          [atomicNumber]: {
            intervalDays: nextInterval,
            ease: nextEase,
            dueAt: Date.now() + nextInterval * 86_400_000,
          },
        },
      };
    });
  }, []);

  const markFlashcardReview = useCallback((atomicNumber: number) => {
    setLearning((prev) => {
      const cur = prev.srsMap[atomicNumber] ?? { intervalDays: 1, ease: 2.5, dueAt: 0 };
      return {
        ...prev,
        masteredFlashcards: prev.masteredFlashcards.filter((z) => z !== atomicNumber),
        reviewFlashcards: Array.from(new Set([...prev.reviewFlashcards, atomicNumber])).sort((a, b) => a - b),
        srsMap: {
          ...prev.srsMap,
          [atomicNumber]: {
            intervalDays: 1,
            ease: Math.max(1.3, Number((cur.ease - 0.2).toFixed(2))),
            dueAt: Date.now(),
          },
        },
      };
    });
  }, []);

  const resetFlashcardProgress = useCallback(() => {
    setLearning((prev) => ({
      ...prev,
      masteredFlashcards: [],
      reviewFlashcards: [],
      srsMap: {},
    }));
  }, []);

  const completeLesson = useCallback((lessonId: string) => {
    setLearning((prev) => ({
      ...prev,
      completedLessons: prev.completedLessons.includes(lessonId)
        ? prev.completedLessons
        : [...prev.completedLessons, lessonId],
    }));
  }, []);

  const completeDailyChallenge = useCallback((dateKey: string) => {
    setLearning((prev) => ({
      ...prev,
      dailyChallengesDone: prev.dailyChallengesDone.includes(dateKey)
        ? prev.dailyChallengesDone
        : [...prev.dailyChallengesDone, dateKey].slice(-90),
    }));
  }, []);

  const recordQuizAttempt = useCallback((mode: QuizMode, difficulty: DifficultyLevel, score: number, total: number) => {
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const attempt: QuizAttempt = {
      id: `quiz_${Date.now()}`,
      mode,
      difficulty,
      score,
      total,
      percentage,
      timestamp: Date.now(),
    };
    setLearning((prev) => {
      const nextStreak = percentage >= 70 ? prev.currentStreak + 1 : 0;
      return {
        ...prev,
        quizHistory: [attempt, ...prev.quizHistory].slice(0, 50),
        currentStreak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
    });
  }, []);

  const clearQuizHistory = useCallback(() => {
    setLearning((prev) => ({
      ...prev,
      quizHistory: [],
      currentStreak: 0,
    }));
  }, []);

  return {
    favorites,
    toggleFavorite,
    isFavorite,
    recentlyViewed,
    recordView,
    clearRecent,
    collections,
    createCollection,
    deleteCollection,
    renameCollection,
    toggleElementInCollection,
    learning,
    markFlashcardMastered,
    markFlashcardReview,
    resetFlashcardProgress,
    recordQuizAttempt,
    clearQuizHistory,
    completeLesson,
    completeDailyChallenge,
  };
}
