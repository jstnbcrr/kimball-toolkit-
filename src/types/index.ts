// ─── Chapter ────────────────────────────────────────────────────────────────

export interface Chapter {
  number: number
  title: string
  content: string
  pageStart: number
  pageEnd: number
}

// ─── Quiz ────────────────────────────────────────────────────────────────────

export type QuestionType = 'multiple_choice' | 'true_false' | 'short_answer'

export interface MultipleChoiceQuestion {
  type: 'multiple_choice'
  question: string
  options: string[]
  correct: string
  explanation: string
}

export interface TrueFalseQuestion {
  type: 'true_false'
  question: string
  correct: boolean
  explanation: string
}

export interface ShortAnswerQuestion {
  type: 'short_answer'
  question: string
  sample_answer: string
  key_concepts: string[]
}

export type Question = MultipleChoiceQuestion | TrueFalseQuestion | ShortAnswerQuestion

export interface QuizResult {
  chapterNumber: number
  score: number
  total: number
  completedAt: string
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp?: number
}

// ─── Schema Builder ──────────────────────────────────────────────────────────

export type TableType = 'fact' | 'dimension' | 'date_dimension' | 'degenerate'

export type ColumnType = 'surrogate_key' | 'natural_key' | 'measure' | 'attribute' | 'foreign_key' | 'degenerate_key'

export type Additivity = 'additive' | 'semi_additive' | 'non_additive' | 'n/a'

export interface SchemaColumn {
  id: string
  name: string
  type: ColumnType
  dataType?: string
  additivity?: Additivity
  notes?: string
}

export interface SchemaTable {
  id: string
  name: string
  tableType: TableType
  columns: SchemaColumn[]
  grain?: string
  position?: { x: number; y: number }
}

export interface SchemaDesign {
  id: string
  name: string
  context: string
  tables: SchemaTable[]
  connections: Array<{ from: string; to: string; fromTable: string; toTable: string }>
}

export interface SchemaGradeResult {
  score: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  strengths: string[]
  issues: Array<{ problem: string; fix: string; kimball_principle: string }>
  overall_feedback: string
}

// ─── Exercise ────────────────────────────────────────────────────────────────

export interface DesignExercise {
  id: string
  chapterNumber: number
  title: string
  scenario: string
  hints?: string[]
}

export interface ExerciseResult {
  score: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  what_you_got_right: string[]
  what_to_improve: string[]
  ideal_answer_discussion: string
  kimball_principles_applied: string[]
  follow_up_question: string
}

// ─── Progress ────────────────────────────────────────────────────────────────

export interface ChapterProgress {
  chapterNumber: number
  readingProgress: number   // 0-100 scroll %
  quizScores: QuizResult[]
  exercisesCompleted: string[]
  bookmarked: boolean
  lastVisited?: string
}

export interface AppProgress {
  chapters: Record<number, ChapterProgress>
  bookmarkedTerms: string[]
  studyStreak: number
  lastStudyDate?: string
  totalStudyMinutes: number
}
