import { useNavigate } from 'react-router-dom'
import {
  BookOpen, Trophy, Flame, Clock, Star, CheckCircle2,
  ArrowRight, BarChart3, TrendingUp,
} from 'lucide-react'
import type { Chapter } from '../types'
import { useProgressStore } from '../store/progress'
import type { App1Context } from '../utils/app1Bridge'

interface Props { chapters: Chapter[]; app1: App1Context }

function MasteryBar({ value }: { value: number }) {
  const color =
    value >= 80 ? 'bg-emerald-500' :
    value >= 50 ? 'bg-amber-500' :
    value >= 20 ? 'bg-blue-500' : 'bg-slate-600'

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs text-slate-500 w-7 text-right font-mono">{value}%</span>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, sub, color = 'amber' }: {
  icon: React.ElementType
  label: string
  value: string | number
  sub?: string
  color?: string
}) {
  const colors: Record<string, string> = {
    amber: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
    violet: 'bg-violet-500/10 border-violet-500/20 text-violet-400',
  }
  return (
    <div className={`card p-4 border ${colors[color]}`}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-2xl font-bold text-slate-100">{value}</div>
          <div className="text-xs text-slate-400 mt-0.5">{label}</div>
          {sub && <div className="text-[10px] text-slate-600 mt-1">{sub}</div>}
        </div>
        <Icon size={20} className="opacity-60" />
      </div>
    </div>
  )
}

export default function Dashboard({ chapters, app1 }: Props) {
  const navigate = useNavigate()
  const getMastery = useProgressStore((s) => s.getMasteryScore)
  const getChapterProgress = useProgressStore((s) => s.getChapterProgress)
  const getLastReadChapter = useProgressStore((s) => s.getLastReadChapter)
  const getTotalChaptersRead = useProgressStore((s) => s.getTotalChaptersRead)
  const { studyStreak, totalStudyMinutes, bookmarkedTerms } = useProgressStore()

  const lastChapter = getLastReadChapter()
  const totalRead = getTotalChaptersRead()

  // Best quiz scores
  const allQuizScores = chapters.flatMap((ch) =>
    getChapterProgress(ch.number).quizScores.map((q) => ({
      chapter: ch.number,
      pct: Math.round((q.score / q.total) * 100),
    }))
  )
  const avgQuizScore = allQuizScores.length
    ? Math.round(allQuizScores.reduce((a, b) => a + b.pct, 0) / allQuizScores.length)
    : 0

  const totalExercises = chapters.reduce(
    (acc, ch) => acc + getChapterProgress(ch.number).exercisesCompleted.length, 0
  )

  // Top mastery chapters
  const chapterMasteries = chapters.map((ch) => ({
    ...ch,
    mastery: getMastery(ch.number),
    progress: getChapterProgress(ch.number),
  }))
  const inProgress = chapterMasteries.filter((c) => c.mastery > 0 && c.mastery < 100)
  const completed = chapterMasteries.filter((c) => c.mastery >= 80)

  return (
    <div className="min-h-full p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-2 text-xs text-amber-500 font-mono uppercase tracking-wider mb-2">
          <BookOpen size={12} />
          Data Warehouse Toolkit — Architecture Studio
        </div>
        <h1 className="text-3xl font-bold text-slate-100 font-display">
          Welcome back, Justin
        </h1>
        <p className="text-slate-400 mt-1 font-serif">
          {totalRead === 0
            ? "Ready to start? Pick a chapter below."
            : `You've read ${totalRead} of ${chapters.length} chapters. Keep going!`}
        </p>
        {app1.hasApp1Data && (
          <div className="mt-3 inline-flex items-center gap-3 px-3 py-1.5 rounded-lg bg-cyan-900/20 border border-cyan-500/20 text-xs text-cyan-400 font-mono">
            <span>App 1 linked</span>
            <span className="text-slate-500">·</span>
            {app1.sqlMastery > 0 && <span>SQL {app1.sqlMastery}%</span>}
            {app1.pythonMastery > 0 && <span>· Python {app1.pythonMastery}%</span>}
            {app1.xp > 0 && <span>· {app1.xp.toLocaleString()} XP carried</span>}
          </div>
        )}
      </div>

      {/* Continue button */}
      <div className="mb-8 animate-fade-in">
        <button
          onClick={() => navigate(`/chapter/${lastChapter}`)}
          className="flex items-center gap-3 bg-amber-500 hover:bg-amber-400
                     text-slate-900 font-semibold px-6 py-3 rounded-xl
                     transition-all duration-150 group shadow-lg shadow-amber-500/10"
        >
          <BookOpen size={18} />
          Continue where you left off
          <span className="text-sm opacity-75">— Ch {lastChapter}</span>
          <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={BookOpen}
          label="Chapters Read"
          value={`${totalRead}/${chapters.length}`}
          sub="chapters started"
          color="blue"
        />
        <StatCard
          icon={Trophy}
          label="Avg Quiz Score"
          value={allQuizScores.length ? `${avgQuizScore}%` : '—'}
          sub={`${allQuizScores.length} quizzes taken`}
          color="amber"
        />
        <StatCard
          icon={Flame}
          label="Study Streak"
          value={studyStreak || '0'}
          sub="days in a row"
          color="emerald"
        />
        <StatCard
          icon={CheckCircle2}
          label="Exercises Done"
          value={totalExercises}
          sub="design exercises"
          color="violet"
        />
      </div>

      {/* Two-column lower section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Chapter mastery overview */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={16} className="text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-200">Chapter Mastery</h2>
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {chapterMasteries.map((ch) => (
              <button
                key={ch.number}
                onClick={() => navigate(`/chapter/${ch.number}`)}
                className="w-full flex items-center gap-3 group"
              >
                <span className="w-6 text-right text-[10px] font-mono text-slate-600 flex-shrink-0">
                  {ch.number}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs text-slate-400 truncate group-hover:text-amber-300 transition-colors">
                      {ch.title.slice(0, 35)}{ch.title.length > 35 ? '…' : ''}
                    </span>
                  </div>
                  <MasteryBar value={ch.mastery} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* In progress + completed */}
        <div className="space-y-4">
          {inProgress.length > 0 && (
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={14} className="text-blue-400" />
                <h2 className="text-sm font-semibold text-slate-200">In Progress</h2>
              </div>
              <div className="space-y-2">
                {inProgress.slice(0, 5).map((ch) => (
                  <button
                    key={ch.number}
                    onClick={() => navigate(`/chapter/${ch.number}`)}
                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-700/50 transition-colors text-left group"
                  >
                    <span className="w-6 h-6 bg-slate-700 rounded text-[10px] font-bold font-mono
                                     flex items-center justify-center text-slate-400 flex-shrink-0">
                      {ch.number}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-slate-300 truncate group-hover:text-amber-300 transition-colors">
                        {ch.title}
                      </div>
                      <MasteryBar value={ch.mastery} />
                    </div>
                    <ArrowRight size={12} className="text-slate-600 group-hover:text-amber-400 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {completed.length > 0 && (
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Star size={14} className="text-emerald-400" />
                <h2 className="text-sm font-semibold text-slate-200">Mastered</h2>
              </div>
              <div className="space-y-1">
                {completed.map((ch) => (
                  <button
                    key={ch.number}
                    onClick={() => navigate(`/chapter/${ch.number}`)}
                    className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-slate-700/40 transition-colors"
                  >
                    <CheckCircle2 size={12} className="text-emerald-400 flex-shrink-0" />
                    <span className="text-xs text-slate-400 truncate">
                      Ch {ch.number}: {ch.title}
                    </span>
                    <span className="ml-auto text-[10px] font-mono text-emerald-500">{ch.mastery}%</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bookmarked terms */}
          {bookmarkedTerms.length > 0 && (
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Star size={14} className="text-amber-400" />
                <h2 className="text-sm font-semibold text-slate-200">Bookmarked Terms</h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {bookmarkedTerms.slice(0, 12).map((term) => (
                  <span key={term} className="kimball-term text-xs">{term}</span>
                ))}
                {bookmarkedTerms.length > 12 && (
                  <span className="text-xs text-slate-500">+{bookmarkedTerms.length - 12} more</span>
                )}
              </div>
            </div>
          )}

          {/* Quick nav to tools */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { path: '/schema', label: 'Schema Builder', icon: '🏗️' },
              { path: '/exercises', label: 'Design Exercises', icon: '✏️' },
              { path: '/glossary', label: 'Glossary & Map', icon: '📚' },
              { path: '/capstone', label: 'SunTran Capstone', icon: '🚌' },
            ].map(({ path, label, icon }) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                className="card p-3 hover:border-amber-500/40 hover:bg-slate-800/80
                           transition-all duration-150 text-center group"
              >
                <div className="text-2xl mb-1">{icon}</div>
                <div className="text-[10px] text-slate-400 group-hover:text-slate-200 leading-tight">
                  {label}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
