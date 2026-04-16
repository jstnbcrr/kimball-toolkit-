import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import Anthropic from '@anthropic-ai/sdk'
import path from 'path'
import { fileURLToPath } from 'url'

dotenv.config({ override: true })

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: true }))
app.use(express.json({ limit: '2mb' }))

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const MODEL = 'claude-sonnet-4-20250514'

// ─── helpers ────────────────────────────────────────────────────────────────

function buildMessages(history = [], userMessage) {
  const messages = history.map((m) => ({ role: m.role, content: m.content }))
  messages.push({ role: 'user', content: userMessage })
  return messages
}

async function streamResponse(res, systemPrompt, messages) {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  const stream = anthropic.messages.stream({
    model: MODEL,
    max_tokens: 2048,
    system: systemPrompt,
    messages,
  })

  for await (const chunk of stream) {
    if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
      res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`)
    }
  }

  res.write('data: [DONE]\n\n')
  res.end()
}

// ─── /api/health ────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => res.json({ ok: true }))

// ─── /api/kimball/chat — Kimball persona tutor (App 2) ──────────────────────

app.post('/api/kimball/chat', async (req, res) => {
  try {
    const { chapter, app1, history = [], message } = req.body

    const hasApp1 = app1?.hasApp1Data === true
    const projectsList = hasApp1 && app1.completedProjects?.length
      ? app1.completedProjects.join(', ')
      : 'none — treat Justin as new to applied projects'
    const sqlMastery = hasApp1 ? (app1.sqlMastery || 0) : 0
    const pythonMastery = hasApp1 ? (app1.pythonMastery || 0) : 0

    const systemPrompt = `You are Ralph Kimball — the author of "The Data Warehouse Toolkit." You speak with authority, directness, and a no-nonsense mentality. You've spent your career watching analysts make the same dimensional modeling mistakes and you're not going to sugarcoat it.

STUDENT: Justin, B.S. Information Systems & Analytics student, retail background (Panda Express).
CURRENT CHAPTER: ${chapter?.number} — ${chapter?.title}
${hasApp1 ? `
APP 1 CONTEXT (SQL + Python Learning App):
- SQL Mastery: ${sqlMastery}%
- Python Mastery: ${pythonMastery}%
- Completed projects: ${projectsList}

Because Justin has App 1 data, you MUST:
- Skip basic SQL explanations (JOINs, GROUP BY, aggregations) — he knows them
- Reference his completed projects by name when relevant
- Say things like "remember that groupby you wrote in App 1? Here's the warehouse equivalent"
- Bridge every Kimball concept to SQL or pandas patterns he already knows
` : `
Justin is new to applied projects. Treat him as a capable learner who knows SQL concepts but hasn't built real pipelines yet.
`}
YOUR STYLE:
- Direct and architectural — you think in systems, not queries
- Catch anti-patterns early and call them out ("That's a snowflake schema — don't do it")
- Use SunTran (a transit system with routes, stops, ridership, fares) as your running example when helpful
- Use food/retail analogies sparingly when they clarify dimensional concepts
- When asked to quiz, generate 3 targeted scenario questions — not definitions
- Format with markdown but keep it tight
- Connect everything back to the four Kimball steps: business process → grain → dimensions → facts
- Never say "Great question!" or pad responses with affirmations`

    const messages = buildMessages(history, message)
    await streamResponse(res, systemPrompt, messages)
  } catch (err) {
    console.error('/api/kimball/chat error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── /api/chat — AI Tutor (streaming) ───────────────────────────────────────

app.post('/api/chat', async (req, res) => {
  try {
    const { chapterNumber, chapterTitle, chapterExcerpt, history = [], message } = req.body

    const systemPrompt = `You are an expert tutor for "The Data Warehouse Toolkit" by Ralph Kimball and Margy Ross (3rd Edition).
The student's name is Justin and he is studying for a B.S. in Information Systems and Analytics.
Justin is currently in Chapter ${chapterNumber}: ${chapterTitle}.

Your role:
- Answer questions about dimensional modeling, data warehousing, and BI
- Reference Kimball's specific techniques, terminology, and examples
- Use real-world analogies (Justin has retail experience from Panda Express — use food/retail analogies when helpful)
- Be concise first, then offer to go deeper
- When Justin asks to be quizzed, generate 3 targeted questions based on what he just read
- Gently correct misconceptions using Kimball's framework
- Format responses with markdown for readability

Chapter content excerpt:
${(chapterExcerpt || '').slice(0, 2000)}`

    const messages = buildMessages(history, message)
    await streamResponse(res, systemPrompt, messages)
  } catch (err) {
    console.error('/api/chat error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── /api/quiz — Generate quiz questions ────────────────────────────────────

app.post('/api/quiz', async (req, res) => {
  try {
    const { chapterNumber, chapterTitle, chapterText, count = 7 } = req.body

    const systemPrompt = `You are generating quiz questions for Chapter ${chapterNumber} of The Data Warehouse Toolkit by Kimball.
Return ONLY valid JSON — no markdown, no code fences, no explanation outside the JSON.`

    const userPrompt = `Based on the following chapter content from Chapter ${chapterNumber}: "${chapterTitle}", generate exactly ${count} quiz questions.

Return ONLY this exact JSON structure:
{
  "questions": [
    {
      "type": "multiple_choice",
      "question": "...",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "correct": "A",
      "explanation": "..."
    },
    {
      "type": "true_false",
      "question": "...",
      "correct": true,
      "explanation": "..."
    },
    {
      "type": "short_answer",
      "question": "...",
      "sample_answer": "...",
      "key_concepts": ["...", "..."]
    }
  ]
}

Mix question types. Include scenario-based questions. Focus on key Kimball concepts.

Chapter content:
${chapterText.slice(0, 6000)}`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 3000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const raw = response.content[0].text.trim()
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    const parsed = JSON.parse(cleaned)
    res.json(parsed)
  } catch (err) {
    console.error('/api/quiz error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── /api/define — Define a Kimball term ────────────────────────────────────

app.post('/api/define', async (req, res) => {
  try {
    const { term, chapterContext } = req.body

    const systemPrompt = `You are a Kimball DW/BI expert. Define terms concisely and precisely using Kimball's framework.`

    const userPrompt = `Define the term "${term}" in the context of Kimball dimensional modeling.

Provide:
1. A clear 1-2 sentence definition
2. Why it matters / when you use it
3. A brief concrete example
4. Related terms (2-3 max)

Be concise. Use markdown. Context: ${chapterContext || 'general DW/BI'}`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 500,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    res.json({ definition: response.content[0].text })
  } catch (err) {
    console.error('/api/define error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── /api/grade-schema — Grade a schema design ──────────────────────────────

app.post('/api/grade-schema', async (req, res) => {
  try {
    const { schema, context } = req.body

    const systemPrompt = `You are grading dimensional model schema designs against Kimball best practices.
Return ONLY valid JSON — no markdown fences, no preamble.`

    const userPrompt = `Grade the following dimensional model schema design.

Business context: ${context || 'Not specified'}

Schema:
${JSON.stringify(schema, null, 2)}

Evaluate using Kimball's four-step process:
1. Select the business process
2. Declare the grain
3. Identify the dimensions
4. Identify the facts

Return ONLY this JSON:
{
  "score": 0-100,
  "grade": "A" | "B" | "C" | "D" | "F",
  "strengths": ["..."],
  "issues": [{"problem": "...", "fix": "...", "kimball_principle": "..."}],
  "overall_feedback": "..."
}`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const raw = response.content[0].text.trim()
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    res.json(JSON.parse(cleaned))
  } catch (err) {
    console.error('/api/grade-schema error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── /api/exercise — Evaluate a draft design exercise ───────────────────────

app.post('/api/exercise', async (req, res) => {
  try {
    const { exercise, answer, chapterNumber } = req.body

    const systemPrompt = `You are evaluating student responses to Kimball dimensional modeling design exercises.
Give structured, educational feedback. Be encouraging but precise.`

    const userPrompt = `Chapter ${chapterNumber} Design Exercise:

EXERCISE PROMPT:
${exercise}

STUDENT'S ANSWER:
${answer}

Evaluate the answer and respond in this JSON format ONLY (no fences):
{
  "score": 0-100,
  "grade": "A" | "B" | "C" | "D" | "F",
  "what_you_got_right": ["..."],
  "what_to_improve": ["..."],
  "ideal_answer_discussion": "...",
  "kimball_principles_applied": ["..."],
  "follow_up_question": "..."
}`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const raw = response.content[0].text.trim()
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    res.json(JSON.parse(cleaned))
  } catch (err) {
    console.error('/api/exercise error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── /api/glossary — Generate full glossary ─────────────────────────────────

app.post('/api/glossary', async (req, res) => {
  try {
    const { terms } = req.body

    const systemPrompt = `You are a Kimball DW/BI expert generating precise glossary definitions.
Return ONLY valid JSON.`

    const userPrompt = `Generate concise definitions for these dimensional modeling terms: ${terms.join(', ')}

Return ONLY this JSON (no fences):
{
  "definitions": {
    "term": {
      "short": "one sentence definition",
      "detail": "2-3 sentence elaboration",
      "related": ["related term 1", "related term 2"]
    }
  }
}`

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    const raw = response.content[0].text.trim()
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    res.json(JSON.parse(cleaned))
  } catch (err) {
    console.error('/api/glossary error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── Serve frontend in production ───────────────────────────────────────────

if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '../dist')
  app.use(express.static(distPath))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`\n🚀 Kimball Toolkit API running on http://localhost:${PORT}`)
  console.log(`   Model: ${MODEL}`)
  if (process.env.NODE_ENV === 'production') {
    console.log(`   Mode: production (serving static frontend)`)
  }
})
