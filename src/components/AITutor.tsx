import { useState, useRef, useEffect } from 'react'
import { X, Send, BrainCircuit, Loader2, User, Bot } from 'lucide-react'
import type { Chapter, ChatMessage } from '../types'
import { streamChat } from '../api/claude'

interface Props {
  chapter: Chapter
  onClose: () => void
}

const QUICK_PROMPTS = [
  'Explain this concept simply',
  'Give me a real-world example',
  'How does this relate to what I just read?',
  'Quiz me on this chapter',
  'What are common mistakes here?',
  'How does Kimball compare to Inmon?',
]

function ChatBubble({ msg, isLast }: { msg: ChatMessage; isLast: boolean }) {
  const isUser = msg.role === 'user'

  // Very simple markdown renderer for chat
  function renderContent(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h3>$1</h3>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br/>')
  }

  return (
    <div className={`flex gap-2 mb-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5 ${
          isUser ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-700 text-slate-400'
        }`}
      >
        {isUser ? <User size={10} /> : <Bot size={10} />}
      </div>

      {/* Bubble */}
      <div
        className={`max-w-[85%] px-3 py-2 rounded-xl text-sm leading-relaxed ${
          isUser
            ? 'bg-amber-500/15 border border-amber-500/20 text-slate-200'
            : 'bg-slate-800 border border-slate-700/50 text-slate-300'
        } ${isLast && !isUser && !msg.content ? 'typing-cursor' : ''}`}
      >
        {isUser ? (
          <span>{msg.content}</span>
        ) : (
          <div
            className="chat-markdown"
            dangerouslySetInnerHTML={{
              __html: msg.content
                ? renderContent(msg.content)
                : '',
            }}
          />
        )}
      </div>
    </div>
  )
}

export default function AITutor({ chapter, onClose }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hi Justin! I'm your Kimball DW/BI tutor. You're reading **Chapter ${chapter.number}: ${chapter.title}**.\n\nAsk me anything about this chapter, or try one of the quick prompts below!`,
      timestamp: Date.now(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return

    setInput('')
    const userMsg: ChatMessage = { role: 'user', content, timestamp: Date.now() }
    const assistantMsg: ChatMessage = { role: 'assistant', content: '', timestamp: Date.now() }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setLoading(true)

    try {
      const history = messages.filter(
        (m, i) => i > 0 && m.content, // skip welcome, skip empty
      )

      await streamChat(
        {
          chapterNumber: chapter.number,
          chapterTitle: chapter.title,
          chapterExcerpt: chapter.content,
          history,
          message: content,
        },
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
    } catch (err) {
      setMessages((prev) => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: '⚠️ Error connecting to AI tutor. Make sure the backend server is running (`node server/index.js`) and your `ANTHROPIC_API_KEY` is set in `.env`.',
        }
        return updated
      })
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-amber-500/15 rounded-lg flex items-center justify-center">
            <BrainCircuit size={14} className="text-amber-400" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-200">AI Tutor</div>
            <div className="text-[10px] text-slate-500">Ch {chapter.number}: {chapter.title.slice(0, 25)}</div>
          </div>
        </div>
        <button onClick={onClose} className="btn-ghost p-1.5">
          <X size={14} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((msg, i) => (
          <ChatBubble key={i} msg={msg} isLast={i === messages.length - 1} />
        ))}
        {loading && messages[messages.length - 1]?.content === '' && (
          <div className="flex items-center gap-2 text-slate-600 text-xs ml-8 mb-2">
            <Loader2 size={10} className="animate-spin" />
            Thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2">
          <div className="text-[10px] text-slate-600 uppercase tracking-wider mb-2">Quick prompts</div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => sendMessage(p)}
                disabled={loading}
                className="text-xs px-2 py-1 rounded-md bg-slate-800 border border-slate-700
                           text-slate-400 hover:text-amber-300 hover:border-amber-500/40
                           transition-colors disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-slate-800">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about this chapter…"
            rows={2}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2
                       text-sm text-slate-200 placeholder-slate-600 resize-none
                       focus:outline-none focus:border-amber-500/50 focus:bg-slate-800
                       transition-colors"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="w-9 h-9 self-end bg-amber-500 hover:bg-amber-400 disabled:opacity-40
                       text-slate-900 rounded-lg flex items-center justify-center
                       transition-colors flex-shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </div>
        <div className="text-[9px] text-slate-700 mt-1">Enter to send · Shift+Enter for newline</div>
      </div>
    </div>
  )
}
