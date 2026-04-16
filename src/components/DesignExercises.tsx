import { useState } from 'react'
import {
  PenLine, ChevronDown, ChevronUp, Send, Loader2,
  CheckCircle2, AlertTriangle, Lightbulb, Trophy, X,
} from 'lucide-react'
import type { ExerciseResult } from '../types'
import { evaluateExercise } from '../api/claude'
import { useProgressStore } from '../store/progress'
import { DESIGN_EXERCISES } from '../data/kimballTerms'
import type { App1Context } from '../utils/app1Bridge'

function GradeBar({ score }: { score: number }) {
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F'
  const color =
    score >= 80 ? 'bg-emerald-500' :
    score >= 60 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-sm font-bold font-mono grade-${grade} px-2 py-0.5 rounded border`}>
        {grade} ({score}%)
      </span>
    </div>
  )
}

function FeedbackPanel({ result, onClose }: { result: ExerciseResult; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card w-full max-w-2xl shadow-2xl border border-slate-700 animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-slate-900/95 px-6 py-4 border-b border-slate-700 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy size={16} className="text-amber-400" />
              <span className="text-sm font-semibold text-slate-200">Exercise Feedback</span>
            </div>
            <button onClick={onClose} className="btn-ghost p-1.5"><X size={14} /></button>
          </div>
          <div className="mt-3">
            <GradeBar score={result.score} />
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* What you got right */}
          {result.what_you_got_right.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-300">What You Got Right</span>
              </div>
              <ul className="space-y-1.5">
                {result.what_you_got_right.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-emerald-500 flex-shrink-0 mt-0.5">✓</span>{s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* What to improve */}
          {result.what_to_improve.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={14} className="text-amber-400" />
                <span className="text-sm font-semibold text-amber-300">Areas to Improve</span>
              </div>
              <ul className="space-y-1.5">
                {result.what_to_improve.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-amber-500 flex-shrink-0 mt-0.5">→</span>{s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Ideal answer */}
          <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
            <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2">
              Ideal Answer Discussion
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{result.ideal_answer_discussion}</p>
          </div>

          {/* Kimball principles */}
          {result.kimball_principles_applied.length > 0 && (
            <div>
              <div className="text-xs text-slate-500 mb-2">Kimball Principles Applied</div>
              <div className="flex flex-wrap gap-2">
                {result.kimball_principles_applied.map((p) => (
                  <span key={p} className="kimball-term text-xs">{p}</span>
                ))}
              </div>
            </div>
          )}

          {/* Follow-up */}
          {result.follow_up_question && (
            <div className="p-3 bg-amber-900/10 border border-amber-800/30 rounded-lg">
              <div className="text-xs font-semibold text-amber-400 mb-1">Follow-up to Consider</div>
              <p className="text-sm text-slate-300">{result.follow_up_question}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function DesignExercises({ app1: _app1 }: { app1: App1Context }) {
  const [expandedId, setExpandedId] = useState<string | null>(DESIGN_EXERCISES[0].id)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState<string | null>(null)
  const [results, setResults] = useState<Record<string, ExerciseResult>>({})
  const [viewingResult, setViewingResult] = useState<ExerciseResult | null>(null)
  const [showHints, setShowHints] = useState<Record<string, boolean>>({})

  const markExerciseComplete = useProgressStore((s) => s.markExerciseComplete)
  const getChapterProgress = useProgressStore((s) => s.getChapterProgress)

  async function handleSubmit(exerciseId: string, chapterNumber: number, scenario: string) {
    const answer = answers[exerciseId]?.trim()
    if (!answer) return
    setSubmitting(exerciseId)
    try {
      const result = await evaluateExercise(scenario, answer, chapterNumber)
      setResults((prev) => ({ ...prev, [exerciseId]: result }))
      markExerciseComplete(chapterNumber, exerciseId)
      setViewingResult(result)
    } catch {
      alert('Evaluation failed. Make sure the backend is running.')
    } finally {
      setSubmitting(null)
    }
  }

  // Group by chapter
  const byChapter = DESIGN_EXERCISES.reduce<Record<number, typeof DESIGN_EXERCISES>>((acc, ex) => {
    acc[ex.chapterNumber] = [...(acc[ex.chapterNumber] ?? []), ex]
    return acc
  }, {})

  return (
    <div className="min-h-full p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-2 text-xs text-amber-500 font-mono uppercase tracking-wider mb-2">
          <PenLine size={12} />
          Draft Design Exercises
        </div>
        <h1 className="text-2xl font-bold text-slate-100">Design Exercises</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Hands-on practice from Kimball's industry chapters. Submit your answer for AI-powered feedback.
        </p>
      </div>

      {Object.entries(byChapter).map(([chNum, exercises]) => {
        const chapterProgress = getChapterProgress(Number(chNum))
        return (
          <div key={chNum} className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-mono bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-slate-400">
                Chapter {chNum}
              </span>
              <span className="text-sm text-slate-500">
                {chapterProgress.exercisesCompleted.length}/{exercises.length} completed
              </span>
            </div>

            <div className="space-y-3">
              {exercises.map((ex) => {
                const isExpanded = expandedId === ex.id
                const isCompleted = chapterProgress.exercisesCompleted.includes(ex.id)
                const hasResult = ex.id in results
                const isSubmitting = submitting === ex.id

                return (
                  <div
                    key={ex.id}
                    className={`card border transition-colors ${
                      isCompleted
                        ? 'border-emerald-700/30 bg-emerald-900/5'
                        : isExpanded
                        ? 'border-amber-500/20'
                        : 'border-slate-700/50 hover:border-slate-600'
                    }`}
                  >
                    {/* Exercise header */}
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                      className="w-full flex items-center justify-between p-4 text-left"
                    >
                      <div className="flex items-center gap-3">
                        {isCompleted ? (
                          <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-slate-600 flex-shrink-0" />
                        )}
                        <div>
                          <div className="text-sm font-semibold text-slate-200">{ex.title}</div>
                          {hasResult && results[ex.id] && (
                            <div className="text-[10px] text-emerald-500 font-mono mt-0.5">
                              Score: {results[ex.id].score}/100 — {results[ex.id].grade}
                            </div>
                          )}
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
                    </button>

                    {/* Expanded content */}
                    {isExpanded && (
                      <div className="px-4 pb-5 space-y-4 border-t border-slate-800 pt-4 animate-fade-in">
                        {/* Scenario */}
                        <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/50">
                          <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-2">Scenario</div>
                          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{ex.scenario}</p>
                        </div>

                        {/* Hints */}
                        {ex.hints && ex.hints.length > 0 && (
                          <div>
                            <button
                              onClick={() => setShowHints((h) => ({ ...h, [ex.id]: !h[ex.id] }))}
                              className="flex items-center gap-1.5 text-xs text-amber-500/70 hover:text-amber-400 transition-colors"
                            >
                              <Lightbulb size={11} />
                              {showHints[ex.id] ? 'Hide hints' : 'Show hints'}
                            </button>
                            {showHints[ex.id] && (
                              <ul className="mt-2 space-y-1 pl-4 border-l-2 border-amber-500/20">
                                {ex.hints.map((hint, i) => (
                                  <li key={i} className="text-xs text-amber-300/60 italic">{hint}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {/* Answer textarea */}
                        <div>
                          <label className="block text-xs text-slate-500 mb-2">Your Answer</label>
                          <textarea
                            value={answers[ex.id] ?? ''}
                            onChange={(e) => setAnswers((a) => ({ ...a, [ex.id]: e.target.value }))}
                            placeholder="Write your dimensional design answer here. Be specific about grain, dimensions, facts, and any modeling decisions you make..."
                            rows={8}
                            className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3
                                       text-sm text-slate-200 placeholder-slate-600 resize-y
                                       focus:outline-none focus:border-amber-500/40 transition-colors
                                       font-serif leading-relaxed"
                          />
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleSubmit(ex.id, ex.chapterNumber, ex.scenario)}
                            disabled={!answers[ex.id]?.trim() || isSubmitting}
                            className="btn-primary flex items-center gap-2 disabled:opacity-40"
                          >
                            {isSubmitting ? (
                              <><Loader2 size={13} className="animate-spin" /> Evaluating…</>
                            ) : (
                              <><Send size={13} /> Submit for Feedback</>
                            )}
                          </button>

                          {hasResult && (
                            <button
                              onClick={() => setViewingResult(results[ex.id])}
                              className="btn-secondary flex items-center gap-2"
                            >
                              <Trophy size={13} />
                              View Feedback (Score: {results[ex.id].score})
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {/* Result modal */}
      {viewingResult && (
        <FeedbackPanel result={viewingResult} onClose={() => setViewingResult(null)} />
      )}
    </div>
  )
}
