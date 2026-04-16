import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppProgress, ChapterProgress, QuizResult } from '../types'

const DEFAULT_CHAPTER_PROGRESS = (n: number): ChapterProgress => ({
  chapterNumber: n,
  readingProgress: 0,
  quizScores: [],
  exercisesCompleted: [],
  bookmarked: false,
})

interface ProgressStore extends AppProgress {
  // Chapter progress
  setReadingProgress: (chapterNumber: number, progress: number) => void
  addQuizResult: (result: QuizResult) => void
  markExerciseComplete: (chapterNumber: number, exerciseId: string) => void
  toggleChapterBookmark: (chapterNumber: number) => void
  setLastVisited: (chapterNumber: number) => void

  // Terms
  toggleTermBookmark: (term: string) => void

  // Study tracking
  recordStudySession: (minutes: number) => void

  // Computed helpers
  getChapterProgress: (n: number) => ChapterProgress
  getLastReadChapter: () => number
  getMasteryScore: (n: number) => number
  getTotalChaptersRead: () => number
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      chapters: {},
      bookmarkedTerms: [],
      studyStreak: 0,
      lastStudyDate: undefined,
      totalStudyMinutes: 0,

      getChapterProgress(n) {
        return get().chapters[n] ?? DEFAULT_CHAPTER_PROGRESS(n)
      },

      setReadingProgress(chapterNumber, progress) {
        set((state) => ({
          chapters: {
            ...state.chapters,
            [chapterNumber]: {
              ...DEFAULT_CHAPTER_PROGRESS(chapterNumber),
              ...state.chapters[chapterNumber],
              readingProgress: Math.max(
                progress,
                state.chapters[chapterNumber]?.readingProgress ?? 0,
              ),
            },
          },
        }))
      },

      addQuizResult(result) {
        set((state) => {
          const existing = state.chapters[result.chapterNumber] ?? DEFAULT_CHAPTER_PROGRESS(result.chapterNumber)
          return {
            chapters: {
              ...state.chapters,
              [result.chapterNumber]: {
                ...existing,
                quizScores: [...existing.quizScores, result],
              },
            },
          }
        })
      },

      markExerciseComplete(chapterNumber, exerciseId) {
        set((state) => {
          const existing = state.chapters[chapterNumber] ?? DEFAULT_CHAPTER_PROGRESS(chapterNumber)
          if (existing.exercisesCompleted.includes(exerciseId)) return state
          return {
            chapters: {
              ...state.chapters,
              [chapterNumber]: {
                ...existing,
                exercisesCompleted: [...existing.exercisesCompleted, exerciseId],
              },
            },
          }
        })
      },

      toggleChapterBookmark(chapterNumber) {
        set((state) => {
          const existing = state.chapters[chapterNumber] ?? DEFAULT_CHAPTER_PROGRESS(chapterNumber)
          return {
            chapters: {
              ...state.chapters,
              [chapterNumber]: { ...existing, bookmarked: !existing.bookmarked },
            },
          }
        })
      },

      setLastVisited(chapterNumber) {
        set((state) => {
          const existing = state.chapters[chapterNumber] ?? DEFAULT_CHAPTER_PROGRESS(chapterNumber)
          return {
            chapters: {
              ...state.chapters,
              [chapterNumber]: { ...existing, lastVisited: new Date().toISOString() },
            },
          }
        })
      },

      toggleTermBookmark(term) {
        set((state) => ({
          bookmarkedTerms: state.bookmarkedTerms.includes(term)
            ? state.bookmarkedTerms.filter((t) => t !== term)
            : [...state.bookmarkedTerms, term],
        }))
      },

      recordStudySession(minutes) {
        set((state) => {
          const today = new Date().toDateString()
          const lastDate = state.lastStudyDate
          const streak = lastDate === new Date(Date.now() - 86400000).toDateString()
            ? state.studyStreak + 1
            : lastDate === today
            ? state.studyStreak
            : 1

          return {
            totalStudyMinutes: state.totalStudyMinutes + minutes,
            studyStreak: streak,
            lastStudyDate: today,
          }
        })
      },

      getLastReadChapter() {
        const chapters = get().chapters
        let latest = { n: 1, time: '' }
        for (const [n, ch] of Object.entries(chapters)) {
          if (ch.lastVisited && ch.lastVisited > latest.time) {
            latest = { n: Number(n), time: ch.lastVisited }
          }
        }
        return latest.n
      },

      getMasteryScore(n) {
        const ch = get().chapters[n]
        if (!ch) return 0
        const readScore = ch.readingProgress * 0.3
        const bestQuiz = ch.quizScores.length
          ? Math.max(...ch.quizScores.map((q) => (q.score / q.total) * 100))
          : 0
        const quizScore = bestQuiz * 0.5
        const exerciseScore = Math.min(ch.exercisesCompleted.length * 25, 20)
        return Math.min(100, Math.round(readScore + quizScore + exerciseScore))
      },

      getTotalChaptersRead() {
        return Object.values(get().chapters).filter((ch) => ch.readingProgress > 10).length
      },
    }),
    { name: 'kimball-progress-v1' },
  ),
)
