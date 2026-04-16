import type { ChatMessage, Question, SchemaDesign, SchemaGradeResult, ExerciseResult } from '../types'
import type { App1Context } from '../utils/app1Bridge'
import type { Chapter } from '../types'

const BASE = '/api'

// ─── SSE reader helper ───────────────────────────────────────────────────────

async function readSSEStream(
  res: Response,
  onChunk: (text: string) => void,
  onDone: () => void,
): Promise<void> {
  if (!res.body) throw new Error('No response body')
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6)
      if (data === '[DONE]') { onDone(); return }
      try { const p = JSON.parse(data); if (p.text) onChunk(p.text) } catch { /* skip */ }
    }
  }
  onDone()
}

// ─── Kimball tutor chat (App 2) ──────────────────────────────────────────────

export async function streamKimballChat(
  params: {
    chapter: Chapter
    app1: App1Context
    history: ChatMessage[]
    message: string
  },
  onChunk: (text: string) => void,
  onDone: () => void,
): Promise<void> {
  const res = await fetch(`${BASE}/kimball/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  if (!res.ok) throw new Error(`Kimball chat error: ${await res.text()}`)
  await readSSEStream(res, onChunk, onDone)
}

// ─── Streaming chat (legacy / App 1) ─────────────────────────────────────────

export async function streamChat(
  params: {
    chapterNumber: number
    chapterTitle: string
    chapterExcerpt: string
    history: ChatMessage[]
    message: string
  },
  onChunk: (text: string) => void,
  onDone: () => void,
): Promise<void> {
  const res = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })

  if (!res.ok || !res.body) {
    const err = await res.text()
    throw new Error(`Chat API error: ${err}`)
  }

  await readSSEStream(res, onChunk, onDone)
}

// ─── Quiz generation ─────────────────────────────────────────────────────────

export async function generateQuiz(
  chapterNumber: number,
  chapterTitle: string,
  chapterText: string,
  count = 7,
): Promise<Question[]> {
  const res = await fetch(`${BASE}/quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chapterNumber, chapterTitle, chapterText, count }),
  })
  if (!res.ok) throw new Error(`Quiz API error: ${res.statusText}`)
  const data = await res.json()
  return data.questions as Question[]
}

// ─── Term definition ─────────────────────────────────────────────────────────

export async function defineTerm(term: string, chapterContext?: string): Promise<string> {
  const res = await fetch(`${BASE}/define`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ term, chapterContext }),
  })
  if (!res.ok) throw new Error(`Define API error: ${res.statusText}`)
  const data = await res.json()
  return data.definition as string
}

// ─── Schema grading ──────────────────────────────────────────────────────────

export async function gradeSchema(
  schema: SchemaDesign,
  context: string,
): Promise<SchemaGradeResult> {
  const res = await fetch(`${BASE}/grade-schema`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ schema, context }),
  })
  if (!res.ok) throw new Error(`Grade API error: ${res.statusText}`)
  return res.json()
}

// ─── Exercise evaluation ─────────────────────────────────────────────────────

export async function evaluateExercise(
  exercise: string,
  answer: string,
  chapterNumber: number,
): Promise<ExerciseResult> {
  const res = await fetch(`${BASE}/exercise`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ exercise, answer, chapterNumber }),
  })
  if (!res.ok) throw new Error(`Exercise API error: ${res.statusText}`)
  return res.json()
}

// ─── Glossary ────────────────────────────────────────────────────────────────

export async function fetchGlossary(
  terms: string[],
): Promise<Record<string, { short: string; detail: string; related: string[] }>> {
  const res = await fetch(`${BASE}/glossary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ terms }),
  })
  if (!res.ok) throw new Error(`Glossary API error: ${res.statusText}`)
  const data = await res.json()
  return data.definitions
}
