import { useState, useEffect } from 'react'
import {
  X, BrainCircuit, CheckCircle2, XCircle, Loader2,
  ChevronRight, RotateCcw, Trophy,
} from 'lucide-react'
import type { Chapter, Question, MultipleChoiceQuestion, TrueFalseQuestion, ShortAnswerQuestion } from '../types'
import { generateQuiz } from '../api/claude'
import { useProgressStore } from '../store/progress'

interface Props {
  chapter: Chapter
  onClose: () => void
}

type AnswerState = 'unanswered' | 'correct' | 'incorrect' | 'submitted'

function GradeDisplay({ score, total }: { score: number; total: number }) {
  const pct = Math.round((score / total) * 100)
  const grade = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F'
  const gradeCls = `grade-${grade}`

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-bold font-mono ${gradeCls}`}>
      <Trophy size={14} />
      {score}/{total} ({pct}%) — {grade}
    </div>
  )
}

function MultipleChoiceView({
  question,
  onAnswer,
  answered,
  selectedAnswer,
}: {
  question: MultipleChoiceQuestion
  onAnswer: (choice: string) => void
  answered: boolean
  selectedAnswer: string | null
}) {
  return (
    <div className="space-y-2">
      {question.options.map((opt) => {
        const letter = opt[0]
        const isSelected = selectedAnswer === letter
        const isCorrect = question.correct === letter
        let style = 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'

        if (answered) {
          if (isCorrect) style = 'bg-emerald-900/30 border-emerald-600/50 text-emerald-300'
          else if (isSelected) style = 'bg-red-900/30 border-red-600/50 text-red-300'
          else style = 'bg-slate-800/50 border-slate-800 text-slate-600'
        } else if (isSelected) {
          style = 'bg-amber-900/30 border-amber-500/50 text-amber-300'
        }

        return (
          <button
            key={letter}
            onClick={() => !answered && onAnswer(letter)}
            disabled={answered}
            className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all duration-150 ${style}`}
          >
            <span className="font-mono font-bold mr-2">{letter}.</span>
            {opt.slice(2).trim()}
            {answered && isCorrect && <CheckCircle2 size={14} className="inline ml-2 text-emerald-400" />}
            {answered && isSelected && !isCorrect && <XCircle size={14} className="inline ml-2 text-red-400" />}
          </button>
        )
      })}
    </div>
  )
}

function TrueFalseView({
  question,
  onAnswer,
  answered,
  selectedAnswer,
}: {
  question: TrueFalseQuestion
  onAnswer: (v: boolean) => void
  answered: boolean
  selectedAnswer: boolean | null
}) {
  return (
    <div className="flex gap-3">
      {[true, false].map((val) => {
        const isSelected = selectedAnswer === val
        const isCorrect = question.correct === val
        let style = 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'

        if (answered) {
          if (isCorrect) style = 'bg-emerald-900/30 border-emerald-600/50 text-emerald-300'
          else if (isSelected) style = 'bg-red-900/30 border-red-600/50 text-red-300'
          else style = 'bg-slate-800/50 border-slate-800 text-slate-600'
        } else if (isSelected) {
          style = 'bg-amber-900/30 border-amber-500/50 text-amber-300'
        }

        return (
          <button
            key={String(val)}
            onClick={() => !answered && onAnswer(val)}
            disabled={answered}
            className={`flex-1 px-4 py-3 rounded-lg border font-semibold text-sm transition-all ${style}`}
          >
            {val ? 'True' : 'False'}
          </button>
        )
      })}
    </div>
  )
}

function ShortAnswerView({
  question,
  onSubmit,
  answered,
}: {
  question: ShortAnswerQuestion
  onSubmit: (text: string) => void
  answered: boolean
}) {
  const [text, setText] = useState('')

  return (
    <div className="space-y-3">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={answered}
        placeholder="Type your answer here…"
        rows={4}
        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2
                   text-sm text-slate-200 placeholder-slate-600 resize-none
                   focus:outline-none focus:border-amber-500/50 transition-colors
                   disabled:opacity-60"
      />
      {!answered && (
        <button
          onClick={() => text.trim() && onSubmit(text)}
          disabled={!text.trim()}
          className="btn-primary disabled:opacity-40"
        >
          Submit Answer
        </button>
      )}
      {answered && (
        <div className="p-3 bg-slate-800/60 rounded-lg border border-slate-700">
          <div className="text-xs font-semibold text-amber-400 mb-1">Sample Answer</div>
          <div className="text-sm text-slate-300">{question.sample_answer}</div>
          {question.key_concepts.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {question.key_concepts.map((c) => (
                <span key={c} className="kimball-term text-xs">{c}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function QuizEngine({ chapter, onClose }: Props) {
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<number, AnswerState>>({})
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string | boolean>>({})
  const [showExplanation, setShowExplanation] = useState<Record<number, boolean>>({})
  const [quizDone, setQuizDone] = useState(false)

  const addQuizResult = useProgressStore((s) => s.addQuizResult)

  const CACHE_KEY = `kimball-quiz-ch${chapter.number}`

  useEffect(() => {
    // Check localStorage cache first
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) {
      try {
        setQuestions(JSON.parse(cached))
        setLoading(false)
        return
      } catch {
        localStorage.removeItem(CACHE_KEY)
      }
    }

    generateQuiz(chapter.number, chapter.title, chapter.content)
      .then((qs) => {
        setQuestions(qs)
        localStorage.setItem(CACHE_KEY, JSON.stringify(qs))
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [chapter.number])

  function handleAnswer(answer: string | boolean) {
    if (!questions) return
    const q = questions[currentIdx]
    let correct = false

    if (q.type === 'multiple_choice') {
      correct = (q as MultipleChoiceQuestion).correct === answer
    } else if (q.type === 'true_false') {
      correct = (q as TrueFalseQuestion).correct === answer
    } else {
      correct = true // short answer is always "submitted"
    }

    setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: answer }))
    setAnswers((prev) => ({ ...prev, [currentIdx]: correct ? 'correct' : 'incorrect' }))
    setShowExplanation((prev) => ({ ...prev, [currentIdx]: true }))
  }

  function next() {
    if (!questions) return
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1)
    } else {
      finishQuiz()
    }
  }

  function finishQuiz() {
    if (!questions) return
    const score = Object.values(answers).filter((a) => a === 'correct').length
    addQuizResult({
      chapterNumber: chapter.number,
      score,
      total: questions.length,
      completedAt: new Date().toISOString(),
    })
    setQuizDone(true)
  }

  function retake() {
    localStorage.removeItem(CACHE_KEY)
    setQuestions(null)
    setLoading(true)
    setCurrentIdx(0)
    setAnswers({})
    setSelectedAnswers({})
    setShowExplanation({})
    setQuizDone(false)
    generateQuiz(chapter.number, chapter.title, chapter.content)
      .then((qs) => {
        setQuestions(qs)
        localStorage.setItem(CACHE_KEY, JSON.stringify(qs))
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }

  const isAnswered = currentIdx in answers
  const q = questions?.[currentIdx]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative card w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-700/80 animate-fade-in">
        {/* Header */}
        <div className="sticky top-0 bg-slate-900/95 backdrop-blur px-6 py-4 border-b border-slate-700/50 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit size={16} className="text-amber-400" />
              <div>
                <div className="text-sm font-semibold text-slate-200">
                  Chapter {chapter.number} Quiz
                </div>
                {!loading && questions && !quizDone && (
                  <div className="text-xs text-slate-500">
                    Question {currentIdx + 1} of {questions.length}
                  </div>
                )}
              </div>
            </div>
            <button onClick={onClose} className="btn-ghost p-1.5">
              <X size={14} />
            </button>
          </div>

          {/* Progress bar */}
          {questions && !quizDone && (
            <div className="mt-3 h-1 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100}%` }}
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-6 py-6">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 size={32} className="animate-spin text-amber-400" />
              <div className="text-slate-400 text-sm">Generating questions with AI…</div>
              <div className="text-slate-600 text-xs">This takes ~15 seconds, questions are cached after</div>
            </div>
          )}

          {error && (
            <div className="py-8 text-center">
              <div className="text-red-400 mb-3">Failed to generate quiz: {error}</div>
              <div className="text-sm text-slate-500">Make sure the backend is running and ANTHROPIC_API_KEY is set.</div>
            </div>
          )}

          {/* Quiz results screen */}
          {quizDone && questions && (
            <div className="space-y-6 animate-fade-in">
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-100 mb-2">Quiz Complete!</div>
                <GradeDisplay
                  score={Object.values(answers).filter((a) => a === 'correct').length}
                  total={questions.length}
                />
              </div>

              <div className="space-y-3">
                {questions.map((q, i) => {
                  const wasCorrect = answers[i] === 'correct'
                  return (
                    <div
                      key={i}
                      className={`p-3 rounded-lg border text-sm ${
                        wasCorrect
                          ? 'bg-emerald-900/20 border-emerald-700/40'
                          : 'bg-red-900/20 border-red-700/40'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {wasCorrect
                          ? <CheckCircle2 size={14} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                          : <XCircle size={14} className="text-red-400 flex-shrink-0 mt-0.5" />}
                        <div>
                          <div className="text-slate-300 font-medium">{q.question}</div>
                          {'explanation' in q && (
                            <div className="text-slate-500 text-xs mt-1">{q.explanation}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={retake} className="btn-secondary flex items-center gap-2">
                  <RotateCcw size={14} />
                  New Questions
                </button>
                <button onClick={onClose} className="btn-primary">Done</button>
              </div>
            </div>
          )}

          {/* Active question */}
          {!loading && !error && !quizDone && q && (
            <div className="space-y-5 animate-fade-in">
              {/* Question type badge */}
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border ${
                  q.type === 'multiple_choice' ? 'text-blue-400 bg-blue-900/20 border-blue-800/40' :
                  q.type === 'true_false' ? 'text-violet-400 bg-violet-900/20 border-violet-800/40' :
                  'text-amber-400 bg-amber-900/20 border-amber-800/40'
                }`}>
                  {q.type.replace('_', ' ')}
                </span>
              </div>

              {/* Question text */}
              <div className="text-base text-slate-100 font-medium leading-relaxed">
                {q.question}
              </div>

              {/* Answer UI */}
              {q.type === 'multiple_choice' && (
                <MultipleChoiceView
                  question={q as MultipleChoiceQuestion}
                  onAnswer={handleAnswer}
                  answered={isAnswered}
                  selectedAnswer={(selectedAnswers[currentIdx] as string) ?? null}
                />
              )}

              {q.type === 'true_false' && (
                <TrueFalseView
                  question={q as TrueFalseQuestion}
                  onAnswer={handleAnswer}
                  answered={isAnswered}
                  selectedAnswer={(selectedAnswers[currentIdx] as boolean) ?? null}
                />
              )}

              {q.type === 'short_answer' && (
                <ShortAnswerView
                  question={q as ShortAnswerQuestion}
                  onSubmit={handleAnswer as (t: string) => void}
                  answered={isAnswered}
                />
              )}

              {/* Explanation */}
              {showExplanation[currentIdx] && 'explanation' in q && (
                <div className={`p-4 rounded-lg border text-sm ${
                  answers[currentIdx] === 'correct'
                    ? 'bg-emerald-900/20 border-emerald-700/40 text-emerald-200'
                    : 'bg-red-900/20 border-red-700/40 text-red-200'
                }`}>
                  <div className="flex items-center gap-2 mb-1 font-semibold text-xs uppercase tracking-wide">
                    {answers[currentIdx] === 'correct'
                      ? <><CheckCircle2 size={12} /> Correct!</>
                      : <><XCircle size={12} /> Not quite</>}
                  </div>
                  <div className="text-slate-300">{q.explanation}</div>
                </div>
              )}

              {/* Next button */}
              {isAnswered && (
                <button
                  onClick={next}
                  className="btn-primary flex items-center gap-2 w-full justify-center"
                >
                  {currentIdx < (questions?.length ?? 0) - 1 ? (
                    <>Next Question <ChevronRight size={14} /></>
                  ) : (
                    <>See Results <Trophy size={14} /></>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
