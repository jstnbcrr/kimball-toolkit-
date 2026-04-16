import { useState, useRef, useEffect } from 'react'
import { X, Send, Loader2, User, Bot, Database, ChevronDown } from 'lucide-react'
import type { Chapter, ChatMessage } from '../types'
import { streamKimballChat } from '../api/claude'
import type { App1Context } from '../utils/app1Bridge'

interface Props {
  chapter: Chapter
  app1: App1Context
  onClose: () => void
}

const QUICK_ACTIONS = [
  { label: 'Connect this to SQL I know', icon: '🔗' },
  { label: 'Show me the anti-pattern', icon: '⚠️' },
  { label: 'Why does this matter in production?', icon: '🏭' },
  { label: 'Open schema builder for this', icon: '🏗️' },
  { label: 'How does this apply to SunTran?', icon: '🚌' },
  { label: 'Quiz me on this chapter', icon: '🧠' },
  { label: "What would break without this?", icon: '💥' },
]

function renderMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>')
}

function ChatBubble({ msg, isLast }: { msg: ChatMessage; isLast: boolean }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-2 mb-4 ${isUser ? 'flex-row-reverse' : 'flex-row'} animate-fade-in`}>
      <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5 ${
        isUser
          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20'
          : 'bg-slate-800 text-cyan-400 border border-cyan-500/20'
      }`}>
        {isUser ? <User size={11} /> : <Bot size={11} />}
      </div>

      <div className={`max-w-[88%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
        isUser
          ? 'bg-amber-500/10 border border-amber-500/15 text-slate-200'
          : 'bg-slate-900/80 border border-slate-700/50 text-slate-300'
      } ${isLast && !isUser && !msg.content ? 'typing-cursor' : ''}`}>
        {isUser ? (
          <span>{msg.content}</span>
        ) : (
          <div
            className="chat-markdown"
            dangerouslySetInnerHTML={{ __html: msg.content ? renderMarkdown(msg.content) : '' }}
          />
        )}
      </div>
    </div>
  )
}

export default function KimballTutor({ chapter, app1, onClose }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: app1.hasApp1Data
        ? `Welcome back. You're reading **Chapter ${chapter.number}: ${chapter.title}**.\n\nYou've got ${app1.sqlMastery}% SQL mastery from App 1 — that's the foundation we're building on. I won't waste your time explaining what a JOIN is. We're here to think architecturally.\n\nWhat's on your mind?`
        : `Chapter ${chapter.number}: **${chapter.title}**.\n\nI'm Kimball. We're going to work through dimensional modeling together — and I'll be direct when you're about to make a mistake.\n\nAsk anything, or try one of the actions below.`,
      timestamp: Date.now(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showActions, setShowActions] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return

    setInput('')
    setShowActions(false)
    const userMsg: ChatMessage = { role: 'user', content, timestamp: Date.now() }
    const assistantMsg: ChatMessage = { role: 'assistant', content: '', timestamp: Date.now() }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setLoading(true)

    try {
      const history = messages.filter((m, i) => i > 0 && m.content)
      await streamKimballChat(
        { chapter, app1, history, message: content },
        (chunk) => {
          setMessages((prev) => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, content: last.content + chunk }
            }
            return updated
          })
        },
        () => setLoading(false),
      )
    } catch {
      setMessages((prev) => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: '⚠️ Connection error. Make sure the backend is running.',
        }
        return updated
      })
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <div className="flex flex-col h-full bg-[#0A0F1E]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center border border-cyan-500/20 animate-glow-pulse">
            <Database size={14} className="text-cyan-400" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-100 font-display">Kimball</div>
            <div className="text-[10px] text-slate-600 font-mono">
              Ch {chapter.number} · {chapter.title.slice(0, 22)}{chapter.title.length > 22 ? '…' : ''}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="btn-ghost p-1.5"><X size={14} /></button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((msg, i) => (
          <ChatBubble key={i} msg={msg} isLast={i === messages.length - 1} />
        ))}
        {loading && messages[messages.length - 1]?.content === '' && (
          <div className="flex items-center gap-2 text-slate-700 text-xs ml-10 mb-2">
            <Loader2 size={10} className="animate-spin" />
            Thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick actions */}
      {showActions && (
        <div className="px-4 pb-2">
          <button
            onClick={() => setShowActions(false)}
            className="flex items-center gap-1 text-[10px] text-slate-600 hover:text-slate-400 mb-2 transition-colors"
          >
            <ChevronDown size={10} />
            Quick actions
          </button>
          <div className="flex flex-col gap-1">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.label}
                onClick={() => sendMessage(action.label)}
                disabled={loading}
                className="text-left text-xs px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800
                           text-slate-400 hover:text-cyan-300 hover:border-cyan-500/30
                           transition-all disabled:opacity-50 flex items-center gap-2"
              >
                <span>{action.icon}</span>
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-slate-900">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Kimball anything…"
            rows={2}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2
                       text-sm text-slate-200 placeholder-slate-700 resize-none
                       focus:outline-none focus:border-cyan-500/30 transition-colors font-serif"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="w-9 h-9 self-end bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30
                       disabled:opacity-30 text-cyan-400 rounded-xl flex items-center justify-center
                       transition-all flex-shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </div>
        <div className="text-[9px] text-slate-800 mt-1 font-mono">Enter · Shift+Enter for newline</div>
      </div>
    </div>
  )
}
