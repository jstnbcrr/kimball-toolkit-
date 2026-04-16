import { useState } from 'react'
import { CheckCircle2, XCircle, ArrowRight, BookOpen, Code2, Database, Trophy } from 'lucide-react'
import type { App1Context } from '../utils/app1Bridge'

// ─── Prerequisites quiz ──────────────────────────────────────────────────────

const PREREQ_QUESTIONS = [
  {
    q: 'What does GROUP BY do in a SQL query?',
    options: [
      'A. Sorts result rows in ascending order',
      'B. Aggregates rows that share the same value in specified columns',
      'C. Filters rows before aggregation',
      'D. Joins two tables together',
    ],
    correct: 'B',
  },
  {
    q: 'Which SQL clause filters AFTER aggregation?',
    options: ['A. WHERE', 'B. LIMIT', 'C. HAVING', 'D. ORDER BY'],
    correct: 'C',
  },
  {
    q: 'An INNER JOIN returns:',
    options: [
      'A. All rows from both tables',
      'B. Only rows where the join condition matches in both tables',
      'C. All rows from the left table, nulls for unmatched right',
      'D. The Cartesian product of both tables',
    ],
    correct: 'B',
  },
  {
    q: 'What is a CTE (Common Table Expression)?',
    options: [
      'A. A permanent table stored in the database',
      'B. A type of index for faster queries',
      'C. A named temporary result set defined with WITH and reusable in the same query',
      'D. A stored procedure that takes parameters',
    ],
    correct: 'C',
  },
  {
    q: 'In Python pandas, what does df.groupby("category")["sales"].sum() return?',
    options: [
      'A. A single total sales number',
      'B. The sales column sorted by category',
      'C. Sum of sales for each unique category value',
      'D. A filtered DataFrame with only sales and category columns',
    ],
    correct: 'C',
  },
  {
    q: 'A window function like ROW_NUMBER() OVER (PARTITION BY ...) differs from GROUP BY because:',
    options: [
      'A. It runs faster than GROUP BY',
      'B. It adds a computed column without collapsing rows into groups',
      'C. It only works on numeric columns',
      'D. It cannot use PARTITION BY and ORDER BY together',
    ],
    correct: 'B',
  },
  {
    q: 'Which of these correctly uses a subquery?',
    options: [
      'A. SELECT * FROM WHERE > 100',
      'B. SELECT * FROM sales WHERE amount > (SELECT AVG(amount) FROM sales)',
      'C. SELECT SUBQUERY(amount) FROM sales',
      'D. GROUP BY (SELECT category FROM products)',
    ],
    correct: 'B',
  },
  {
    q: 'In a normalized relational database, a "foreign key" is:',
    options: [
      'A. A primary key imported from another database',
      'B. A column that references the primary key of another table to enforce referential integrity',
      'C. A unique identifier that spans multiple columns',
      'D. An index on a non-primary column',
    ],
    correct: 'B',
  },
  {
    q: 'What does pandas\' .merge() do?',
    options: [
      'A. Combines two DataFrames by stacking rows vertically',
      'B. Fills missing values in a DataFrame',
      'C. Joins two DataFrames on a key column, similar to SQL JOIN',
      'D. Sorts a DataFrame by multiple columns',
    ],
    correct: 'C',
  },
  {
    q: 'A star schema differs from a normalized (3NF) schema primarily because:',
    options: [
      'A. Star schemas use more tables and foreign keys',
      'B. Star schemas are intentionally denormalized for query performance and readability',
      'C. Star schemas cannot store historical data',
      'D. Star schemas only work with small datasets',
    ],
    correct: 'B',
  },
]

// ─── Welcome Back (has App 1 data) ───────────────────────────────────────────

function WelcomeBack({ ctx, onEnter }: { ctx: App1Context; onEnter: () => void }) {
  return (
    <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center p-6">
      <div className="max-w-2xl w-full animate-slide-in-up">
        {/* Blueprint corner accents */}
        <div className="relative card-glow p-8 rounded-2xl border border-cyan-500/20">
          <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-400/40 rounded-tl-xl" />
          <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-cyan-400/40 rounded-tr-xl" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-400/40 rounded-bl-xl" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-400/40 rounded-br-xl" />

          {/* Header */}
          <div className="text-center mb-8">
            <div className="text-xs font-mono text-cyan-500 uppercase tracking-[0.2em] mb-3">
              App 1 Complete · Continuing Journey
            </div>
            <h1 className="font-display text-3xl font-bold text-white mb-4">
              Welcome back, Justin.
            </h1>
            <p className="text-slate-400 text-base leading-relaxed font-serif">
              You've completed {ctx.completedProjects.length > 0 ? `${ctx.completedProjects.length} projects` : 'your SQL and Python fundamentals'} in App 1. You know how to query data, clean it, analyze it, and automate reporting.
            </p>
            <p className="text-slate-300 mt-3 font-serif leading-relaxed">
              Now it's time to learn how to <span className="text-amber-400 font-semibold">design the systems</span> that make all of that possible — dimensional modeling, star schemas, and the Kimball methodology used by data teams at every major company.
            </p>
            <p className="text-cyan-400 mt-3 font-serif italic">
              Everything you built in App 1 is about to make a lot more sense.
            </p>
          </div>

          {/* Stats carried over */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {[
              { label: 'XP Earned', value: ctx.xp.toLocaleString(), icon: Trophy, color: 'text-amber-400' },
              { label: 'SQL Mastery', value: `${ctx.sqlMastery}%`, icon: Database, color: 'text-cyan-400' },
              { label: 'Python Mastery', value: `${ctx.pythonMastery}%`, icon: Code2, color: 'text-emerald-400' },
              { label: 'Projects Built', value: ctx.completedProjects.length || '—', icon: BookOpen, color: 'text-violet-400' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 text-center">
                <Icon size={16} className={`${color} mx-auto mb-1.5`} />
                <div className={`text-lg font-bold font-mono ${color}`}>{value}</div>
                <div className="text-xs text-slate-600">{label}</div>
              </div>
            ))}
          </div>

          {ctx.completedProjects.length > 0 && (
            <div className="mb-8 p-4 bg-slate-900/60 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2 font-mono">Projects carried forward</div>
              <div className="flex flex-wrap gap-2">
                {ctx.completedProjects.map((p) => (
                  <span key={p} className="text-xs px-2.5 py-1 rounded-full bg-amber-900/20 border border-amber-700/30 text-amber-300 font-mono">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* What's next */}
          <div className="p-4 bg-amber-900/10 border border-amber-700/20 rounded-xl mb-8">
            <div className="text-sm text-amber-300 font-semibold mb-1">What changes in App 2</div>
            <div className="text-sm text-slate-400 leading-relaxed">
              Your tutor <strong className="text-white">Kimball</strong> will reference your App 1 projects by name, skip basic SQL explanations, and constantly bridge Kimball concepts to queries you've already written. The final project: design a complete star schema for the <strong className="text-cyan-400">SunTran transit system</strong>.
            </div>
          </div>

          <button
            onClick={onEnter}
            className="w-full btn-primary py-3 flex items-center justify-center gap-2 text-base"
          >
            Enter the Architecture Studio
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Prerequisites Gate (no App 1 data) ──────────────────────────────────────

function PrereqGate({ onPass, onFail }: { onPass: () => void; onFail: () => void }) {
  const [started, setStarted] = useState(false)
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [answered, setAnswered] = useState(false)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const [finalScore, setFinalScore] = useState(0)

  const PASS_THRESHOLD = 7

  function handleSelect(letter: string) {
    if (answered) return
    setSelected(letter)
    setAnswered(true)
    const correct = PREREQ_QUESTIONS[current].correct === letter
    if (correct) setScore((s) => s + 1)
  }

  function next() {
    if (current < PREREQ_QUESTIONS.length - 1) {
      setCurrent((c) => c + 1)
      setSelected(null)
      setAnswered(false)
    } else {
      const total = score + (PREREQ_QUESTIONS[current].correct === selected ? 1 : 0)
      setFinalScore(total)
      setDone(true)
    }
  }

  const q = PREREQ_QUESTIONS[current]

  if (!started) {
    return (
      <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center p-6">
        <div className="max-w-lg w-full animate-fade-in text-center">
          <div className="text-xs font-mono text-amber-500 uppercase tracking-[0.2em] mb-3">
            Prerequisites Check
          </div>
          <h1 className="font-display text-3xl font-bold text-white mb-4">
            Before we begin
          </h1>
          <p className="text-slate-400 font-serif leading-relaxed mb-6">
            This app assumes you're comfortable with SQL JOINs, GROUP BY, subqueries, window functions, and basic pandas.
            Answer 10 questions to confirm — you need <strong className="text-white">7 or more</strong> to continue.
          </p>
          <p className="text-sm text-slate-500 mb-8">
            If you haven't completed the SQL + Python Learning App (App 1), we recommend doing that first — it'll make everything here click much faster.
          </p>
          <button onClick={() => setStarted(true)} className="btn-primary px-8 py-3 text-base">
            Start the check →
          </button>
        </div>
      </div>
    )
  }

  if (done) {
    const passed = finalScore >= PASS_THRESHOLD
    return (
      <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center p-6">
        <div className="max-w-md w-full animate-fade-in text-center">
          {passed ? (
            <>
              <CheckCircle2 size={48} className="text-emerald-400 mx-auto mb-4" />
              <h2 className="font-display text-2xl font-bold text-white mb-2">
                {finalScore}/{PREREQ_QUESTIONS.length} — You're in!
              </h2>
              <p className="text-slate-400 font-serif mb-6">
                Solid SQL and Python foundation confirmed. Kimball will treat you as experienced but new to dimensional modeling — no hand-holding on the basics.
              </p>
              <button onClick={onPass} className="btn-primary px-8 py-3 text-base">
                Enter the Architecture Studio →
              </button>
            </>
          ) : (
            <>
              <XCircle size={48} className="text-red-400 mx-auto mb-4" />
              <h2 className="font-display text-2xl font-bold text-white mb-2">
                {finalScore}/{PREREQ_QUESTIONS.length} — Not quite yet
              </h2>
              <p className="text-slate-400 font-serif leading-relaxed mb-4">
                This app builds directly on SQL JOINs, CTEs, GROUP BY, and pandas DataFrames. Getting comfortable with those first will make dimensional modeling click much faster.
              </p>
              <p className="text-slate-500 text-sm mb-6">
                We recommend completing the <strong className="text-cyan-400">SQL + Python Learning App</strong> first.
              </p>
              <div className="flex gap-3 justify-center">
                <button onClick={onFail} className="btn-secondary px-6">
                  I understand — let me in anyway
                </button>
              </div>
              <p className="text-xs text-slate-700 mt-3">
                You can enter but the tutor won't be able to reference your prior work.
              </p>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0A0F1E] flex items-center justify-center p-6">
      <div className="max-w-xl w-full animate-fade-in">
        {/* Progress */}
        <div className="flex items-center justify-between mb-4 text-xs text-slate-600 font-mono">
          <span>Question {current + 1} of {PREREQ_QUESTIONS.length}</span>
          <span>{score} correct so far</span>
        </div>
        <div className="h-1 bg-slate-800 rounded-full mb-6 overflow-hidden">
          <div
            className="h-full bg-amber-500 rounded-full transition-all duration-300"
            style={{ width: `${((current + (answered ? 1 : 0)) / PREREQ_QUESTIONS.length) * 100}%` }}
          />
        </div>

        <div className="card-glow p-6 rounded-2xl border border-slate-700/50">
          <p className="text-slate-100 font-medium text-base mb-5 leading-relaxed">{q.q}</p>

          <div className="space-y-2.5">
            {q.options.map((opt) => {
              const letter = opt[0]
              const isSelected = selected === letter
              const isCorrect = q.correct === letter
              let cls = 'bg-slate-800/60 border-slate-700 text-slate-300 hover:border-slate-500'

              if (answered) {
                if (isCorrect) cls = 'bg-emerald-900/30 border-emerald-600/50 text-emerald-300'
                else if (isSelected) cls = 'bg-red-900/30 border-red-600/50 text-red-300'
                else cls = 'bg-slate-900/50 border-slate-800 text-slate-600'
              } else if (isSelected) {
                cls = 'bg-amber-900/30 border-amber-500/50 text-amber-300'
              }

              return (
                <button
                  key={letter}
                  onClick={() => handleSelect(letter)}
                  disabled={answered}
                  className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-all duration-150 ${cls}`}
                >
                  <span className="font-mono font-bold mr-2">{letter}.</span>
                  {opt.slice(2).trim()}
                </button>
              )
            })}
          </div>

          {answered && (
            <button
              onClick={next}
              className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
            >
              {current < PREREQ_QUESTIONS.length - 1 ? 'Next' : 'See Results'}
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main gate component ──────────────────────────────────────────────────────

interface Props {
  app1: App1Context
  onEnter: (passedGate: boolean) => void
}

export default function WelcomeGate({ app1, onEnter }: Props) {
  if (app1.hasApp1Data) {
    return <WelcomeBack ctx={app1} onEnter={() => onEnter(true)} />
  }

  return (
    <PrereqGate
      onPass={() => onEnter(true)}
      onFail={() => onEnter(false)}
    />
  )
}
