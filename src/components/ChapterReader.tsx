import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ChevronLeft, ChevronRight, BookOpen, Bookmark,
  MessageSquare, BrainCircuit, X, Star, Loader2,
} from 'lucide-react'
import type { Chapter } from '../types'
import { useProgressStore } from '../store/progress'
import { defineTerm } from '../api/claude'
import { KIMBALL_TERMS } from '../data/kimballTerms'
import KimballTutor from './KimballTutor'
import QuizEngine from './QuizEngine'
import type { App1Context } from '../utils/app1Bridge'

interface Props { chapters: Chapter[]; app1: App1Context }

// ─── Term highlight + popup ──────────────────────────────────────────────────

function renderContentWithTerms(
  text: string,
  onTermClick: (term: string) => void,
  bookmarkedTerms: string[],
): React.ReactNode[] {
  // Sort longest terms first to avoid partial matches
  const sortedTerms = [...KIMBALL_TERMS].sort((a, b) => b.length - a.length)
  const escapedTerms = sortedTerms.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  )
  const pattern = new RegExp(`(${escapedTerms.join('|')})`, 'gi')

  const paragraphs = text.split('\n').filter((l) => l.trim() !== '')

  return paragraphs.map((para, pi) => {
    // Detect headings
    if (/^(CHAPTER\s+\d+|Chapter \d+)[\s:]/i.test(para.trim())) {
      return (
        <h1 key={pi} className="text-2xl font-bold text-slate-100 mt-8 mb-4 font-sans">
          {para.trim()}
        </h1>
      )
    }
    if (/^[A-Z][A-Z\s'&/-]{5,}$/.test(para.trim()) && para.trim().length < 80) {
      return (
        <h2 key={pi} className="text-sm font-bold text-amber-400 uppercase tracking-wider mt-6 mb-2 font-sans">
          {para.trim()}
        </h2>
      )
    }
    if (/^\d+\.\s+[A-Z]/.test(para.trim()) || /^[A-Z][^.!?]*:$/.test(para.trim())) {
      return (
        <h3 key={pi} className="text-base font-semibold text-slate-300 mt-4 mb-1 font-sans">
          {para.trim()}
        </h3>
      )
    }

    // Regular paragraph with term highlights
    const parts = para.split(pattern)
    const rendered = parts.map((part, i) => {
      const isMatch = sortedTerms.some((t) => t.toLowerCase() === part.toLowerCase())
      if (isMatch) {
        const isBookmarked = bookmarkedTerms.includes(part.toLowerCase())
        return (
          <span
            key={i}
            className={`kimball-term ${isBookmarked ? 'ring-1 ring-amber-500/50' : ''}`}
            onClick={() => onTermClick(part)}
          >
            {part}
          </span>
        )
      }
      return <span key={i}>{part}</span>
    })

    return (
      <p key={pi} className="mb-4">
        {rendered}
      </p>
    )
  })
}

// ─── Term definition popup ───────────────────────────────────────────────────

function TermPopup({
  term,
  chapterTitle,
  onClose,
  onBookmark,
  isBookmarked,
}: {
  term: string
  chapterTitle: string
  onClose: () => void
  onBookmark: () => void
  isBookmarked: boolean
}) {
  const [definition, setDefinition] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    setDefinition('')
    defineTerm(term, chapterTitle)
      .then(setDefinition)
      .catch(() => setDefinition('Could not load definition. Check that the backend is running.'))
      .finally(() => setLoading(false))
  }, [term, chapterTitle])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card p-5 w-full max-w-md animate-fade-in shadow-2xl border border-amber-500/20">
        <div className="flex items-start justify-between mb-3">
          <div>
            <span className="kimball-term text-base">{term}</span>
            <div className="text-xs text-slate-500 mt-1">Kimball Definition</div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onBookmark}
              className={`p-1.5 rounded transition-colors ${
                isBookmarked ? 'text-amber-400' : 'text-slate-500 hover:text-amber-300'
              }`}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark term'}
            >
              <Star size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors">
              <X size={14} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-slate-500 text-sm py-4">
            <Loader2 size={14} className="animate-spin" />
            Looking up definition...
          </div>
        ) : (
          <div
            className="text-sm text-slate-300 leading-relaxed chat-markdown"
            dangerouslySetInnerHTML={{ __html: formatMarkdown(definition) }}
          />
        )}
      </div>
    </div>
  )
}

// minimal markdown → html (for popup)
function formatMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^#{1,3}\s+(.+)$/gm, '<h3>$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(.+)$(?!<\/?(h[123]|ul|li|p))/gm, '<p>$&</p>')
    .replace(/<p><\/p>/g, '')
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function ChapterReader({ chapters, app1 }: Props) {
  const { number } = useParams<{ number: string }>()
  const navigate = useNavigate()
  const contentRef = useRef<HTMLDivElement>(null)
  const startTimeRef = useRef(Date.now())

  const chapterNum = Number(number)
  const chapter = chapters.find((c) => c.number === chapterNum)

  const setReadingProgress = useProgressStore((s) => s.setReadingProgress)
  const setLastVisited = useProgressStore((s) => s.setLastVisited)
  const recordStudySession = useProgressStore((s) => s.recordStudySession)
  const toggleTermBookmark = useProgressStore((s) => s.toggleTermBookmark)
  const bookmarkedTerms = useProgressStore((s) => s.bookmarkedTerms)
  const toggleChapterBookmark = useProgressStore((s) => s.toggleChapterBookmark)
  const getChapterProgress = useProgressStore((s) => s.getChapterProgress)

  const [selectedTerm, setSelectedTerm] = useState<string | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [quizOpen, setQuizOpen] = useState(false)

  const progress = chapter ? getChapterProgress(chapter.number) : null

  // Track reading progress via scroll
  const handleScroll = useCallback(() => {
    if (!contentRef.current || !chapter) return
    const el = contentRef.current
    const scrolled = el.scrollTop
    const total = el.scrollHeight - el.clientHeight
    if (total <= 0) return
    const pct = Math.round((scrolled / total) * 100)
    setReadingProgress(chapter.number, pct)
  }, [chapter, setReadingProgress])

  useEffect(() => {
    if (!chapter) return
    setLastVisited(chapter.number)
    startTimeRef.current = Date.now()
    return () => {
      const minutes = Math.round((Date.now() - startTimeRef.current) / 60000)
      if (minutes > 0) recordStudySession(minutes)
    }
  }, [chapter?.number])

  const prevChapter = chapters.find((c) => c.number === chapterNum - 1)
  const nextChapter = chapters.find((c) => c.number === chapterNum + 1)

  if (!chapter) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500">
        Chapter {chapterNum} not found
      </div>
    )
  }

  const isBookmarked = progress?.bookmarked ?? false

  return (
    <div className="flex h-full overflow-hidden">
      {/* Reading panel */}
      <div
        ref={contentRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
      >
        <div className="max-w-3xl mx-auto px-6 py-8">
          {/* Chapter header */}
          <div className="mb-8 animate-fade-in">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mb-3">
              <BookOpen size={11} />
              Chapter {chapter.number}
              {progress && progress.readingProgress > 0 && (
                <>
                  <span>·</span>
                  <span>{Math.round(progress.readingProgress)}% read</span>
                </>
              )}
            </div>

            <div className="flex items-start justify-between gap-4">
              <h1 className="text-3xl font-bold text-slate-100 leading-tight">
                {chapter.title}
              </h1>
              <button
                onClick={() => toggleChapterBookmark(chapter.number)}
                className={`flex-shrink-0 p-2 rounded-lg transition-colors ${
                  isBookmarked
                    ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20'
                    : 'text-slate-600 hover:text-amber-400 hover:bg-amber-500/5'
                }`}
              >
                <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Reading progress bar */}
            {progress && progress.readingProgress > 0 && (
              <div className="mt-4 h-1 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500/60 rounded-full transition-all duration-300"
                  style={{ width: `${progress.readingProgress}%` }}
                />
              </div>
            )}
          </div>

          {/* Chapter content */}
          <div className="chapter-content prose-kimball animate-fade-in">
            {renderContentWithTerms(
              chapter.content,
              setSelectedTerm,
              bookmarkedTerms,
            )}
          </div>

          {/* Bottom navigation */}
          <div className="flex items-center justify-between mt-16 pt-8 border-t border-slate-800">
            {prevChapter ? (
              <button
                onClick={() => navigate(`/chapter/${prevChapter.number}`)}
                className="flex items-center gap-2 btn-secondary"
              >
                <ChevronLeft size={14} />
                <div className="text-left">
                  <div className="text-xs text-slate-500">Previous</div>
                  <div className="text-xs">Ch {prevChapter.number}: {prevChapter.title.slice(0, 30)}</div>
                </div>
              </button>
            ) : <div />}

            <button
              onClick={() => setQuizOpen(true)}
              className="btn-primary flex items-center gap-2"
            >
              <BrainCircuit size={14} />
              Quiz me on this chapter
            </button>

            {nextChapter ? (
              <button
                onClick={() => navigate(`/chapter/${nextChapter.number}`)}
                className="flex items-center gap-2 btn-secondary"
              >
                <div className="text-right">
                  <div className="text-xs text-slate-500">Next</div>
                  <div className="text-xs">Ch {nextChapter.number}: {nextChapter.title.slice(0, 30)}</div>
                </div>
                <ChevronRight size={14} />
              </button>
            ) : <div />}
          </div>

          <div className="h-24" />
        </div>
      </div>

      {/* Kimball Tutor panel (right) */}
      {chatOpen && (
        <div className="w-96 flex-shrink-0 border-l border-slate-700/50 animate-slide-in-right">
          <KimballTutor
            chapter={chapter}
            app1={app1}
            onClose={() => setChatOpen(false)}
          />
        </div>
      )}

      {/* Floating chat button */}
      {!chatOpen && (
        <button
          onClick={() => setChatOpen(true)}
          className="fixed bottom-6 right-6 w-12 h-12 bg-amber-500 hover:bg-amber-400
                     text-slate-900 rounded-full shadow-lg shadow-amber-500/30
                     flex items-center justify-center transition-all duration-150
                     hover:scale-110 animate-pulse-amber z-40"
          title="Ask AI Tutor"
        >
          <MessageSquare size={20} />
        </button>
      )}

      {/* Term definition popup */}
      {selectedTerm && (
        <TermPopup
          term={selectedTerm}
          chapterTitle={chapter.title}
          onClose={() => setSelectedTerm(null)}
          onBookmark={() => toggleTermBookmark(selectedTerm.toLowerCase())}
          isBookmarked={bookmarkedTerms.includes(selectedTerm.toLowerCase())}
        />
      )}

      {/* Quiz modal */}
      {quizOpen && (
        <QuizEngine
          chapter={chapter}
          onClose={() => setQuizOpen(false)}
        />
      )}
    </div>
  )
}
