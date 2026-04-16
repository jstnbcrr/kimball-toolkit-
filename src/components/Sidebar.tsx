import { NavLink, useLocation } from 'react-router-dom'
import {
  BookOpen, LayoutDashboard, Database, BookMarked,
  PenLine, ChevronLeft, ChevronRight, GraduationCap, MapPin,
} from 'lucide-react'
import type { Chapter } from '../types'
import { useProgressStore } from '../store/progress'

interface Props {
  chapters: Chapter[]
  open: boolean
  onToggle: () => void
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/schema', label: 'Schema Builder', icon: Database },
  { to: '/exercises', label: 'Design Exercises', icon: PenLine },
  { to: '/glossary', label: 'Glossary', icon: BookMarked },
  { to: '/capstone', label: 'SunTran Capstone 🚌', icon: MapPin },
]

export default function Sidebar({ chapters, open, onToggle }: Props) {
  const location = useLocation()
  const getMastery = useProgressStore((s) => s.getMasteryScore)
  const getChapterProgress = useProgressStore((s) => s.getChapterProgress)

  return (
    <aside
      className="relative flex-shrink-0 flex flex-col bg-slate-900 border-r border-slate-700/50 transition-all duration-300"
      style={{ width: open ? '260px' : '56px' }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-4 border-b border-slate-700/50">
        <div className="w-8 h-8 flex-shrink-0 bg-amber-500 rounded-lg flex items-center justify-center">
          <GraduationCap size={16} className="text-slate-900" />
        </div>
        {open && (
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-400 uppercase tracking-wider truncate">
              Kimball Toolkit
            </div>
            <div className="text-[10px] text-slate-500 truncate">3rd Edition</div>
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav className="px-2 pt-3 pb-2 space-y-0.5 border-b border-slate-700/50">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-colors duration-150 ${
                isActive
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`
            }
          >
            <Icon size={16} className="flex-shrink-0" />
            {open && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Chapter list */}
      {open && (
        <div className="flex-1 overflow-y-auto px-2 py-2">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2">
            Chapters
          </div>
          {chapters.map((ch) => {
            const progress = getChapterProgress(ch.number)
            const mastery = getMastery(ch.number)
            const isActive = location.pathname === `/chapter/${ch.number}`

            return (
              <NavLink
                key={ch.number}
                to={`/chapter/${ch.number}`}
                className={`flex items-start gap-2 px-2 py-2 rounded-lg mb-0.5 transition-colors duration-150 group ${
                  isActive
                    ? 'bg-amber-500/10 border border-amber-500/20'
                    : 'hover:bg-slate-800'
                }`}
              >
                {/* Chapter number badge */}
                <span
                  className={`flex-shrink-0 w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold font-mono mt-0.5 ${
                    isActive
                      ? 'bg-amber-500 text-slate-900'
                      : mastery > 70
                      ? 'bg-emerald-900/60 text-emerald-400 border border-emerald-700/50'
                      : mastery > 30
                      ? 'bg-slate-700 text-slate-300'
                      : 'bg-slate-800 text-slate-500 border border-slate-700'
                  }`}
                >
                  {ch.number}
                </span>

                {/* Title + progress bar */}
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-xs leading-tight truncate ${
                      isActive ? 'text-amber-300' : 'text-slate-300 group-hover:text-slate-100'
                    }`}
                  >
                    {ch.title}
                  </div>
                  {/* Mini progress bar */}
                  {mastery > 0 && (
                    <div className="mt-1 h-0.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500/60 rounded-full transition-all"
                        style={{ width: `${mastery}%` }}
                      />
                    </div>
                  )}
                  {progress.readingProgress > 0 && progress.readingProgress < 100 && (
                    <div className="text-[9px] text-slate-600 mt-0.5">
                      {Math.round(progress.readingProgress)}% read
                    </div>
                  )}
                </div>
              </NavLink>
            )
          })}
        </div>
      )}

      {!open && (
        <div className="flex-1 overflow-y-auto py-2 space-y-1 px-2">
          {chapters.map((ch) => {
            const mastery = getMastery(ch.number)
            const isActive = location.pathname === `/chapter/${ch.number}`
            return (
              <NavLink
                key={ch.number}
                to={`/chapter/${ch.number}`}
                title={`Ch ${ch.number}: ${ch.title}`}
                className={`flex items-center justify-center w-8 h-8 rounded text-[10px] font-bold font-mono mx-auto transition-colors ${
                  isActive
                    ? 'bg-amber-500 text-slate-900'
                    : mastery > 70
                    ? 'bg-emerald-900/50 text-emerald-400'
                    : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                }`}
              >
                {ch.number}
              </NavLink>
            )
          })}
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-14 w-6 h-6 bg-slate-700 border border-slate-600
                   rounded-full flex items-center justify-center text-slate-400
                   hover:text-slate-200 hover:bg-slate-600 transition-colors z-10"
      >
        {open ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>
    </aside>
  )
}
