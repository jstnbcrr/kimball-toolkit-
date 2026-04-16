import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bus, CheckCircle2, Circle, ChevronRight, ChevronDown,
  Database, ArrowRight, Lightbulb, AlertTriangle, Trophy,
} from 'lucide-react'
import type { App1Context } from '../utils/app1Bridge'

interface Props {
  app1: App1Context
}

// ─── Kimball 4-step planning data ────────────────────────────────────────────

interface Step {
  id: number
  title: string
  kimballQuote: string
  question: string
  hint: string
  sampleAnswer: string
  sqlBridge?: string
}

const STEPS: Step[] = [
  {
    id: 1,
    title: 'Select the Business Process',
    kimballQuote: '"Choose a business process that is important to the organization, not an organizational department."',
    question: 'What is the core business process for the SunTran transit system? Think about the atomic event that generates data.',
    hint: 'SunTran operates buses across Tucson. The most granular event: a single rider boarding a vehicle on a route at a stop.',
    sampleAnswer: 'Transit ridership — specifically, individual fare payment/boarding events. This is the most granular, repeatedly occurring process that generates data and has business value (understanding ridership patterns, revenue, route performance).',
    sqlBridge: 'In your App 1 SQL work, this is the "transactional" table you queried — the one with the most rows and a timestamp column.',
  },
  {
    id: 2,
    title: 'Declare the Grain',
    kimballQuote: '"The grain establishes exactly what a single fact table row represents."',
    question: 'Define the grain for the SunTran ridership fact table. Be specific — one row equals what?',
    hint: 'Think about the most atomic event: who boarded, which bus, which stop, when, what did they pay?',
    sampleAnswer: 'One row = one passenger boarding event on a specific vehicle, at a specific stop, on a specific route, at a specific date/time, with a specific fare type paid.',
    sqlBridge: 'The grain determines your GROUP BY columns when aggregating. If your grain is one boarding per passenger, then SELECT COUNT(*) gives total boardings — not total routes or total passengers.',
  },
  {
    id: 3,
    title: 'Identify the Dimensions',
    kimballQuote: '"Dimensions provide the who, what, where, when, why, and how context surrounding a business process event."',
    question: 'List all dimension tables for the SunTran fact table. For each, name 3-4 key attributes.',
    hint: 'Think about every piece of context that describes a boarding event: the date, the route, the stop, the vehicle, the fare type, the passenger (if trackable).',
    sampleAnswer: `**Date_Dim**: date_key, full_date, day_of_week, is_weekday, month, quarter, season, is_holiday
**Route_Dim**: route_key, route_number, route_name, direction (inbound/outbound), service_type (local/express), corridor
**Stop_Dim**: stop_key, stop_id, stop_name, latitude, longitude, zone, is_transfer_point, ada_accessible
**Vehicle_Dim**: vehicle_key, vehicle_id, vehicle_type (bus/electric), capacity, year_of_service
**Fare_Dim**: fare_key, fare_type (cash/pass/reduced/free), payment_method, passenger_category (adult/senior/student)`,
    sqlBridge: 'Each dimension is a lookup table you\'d JOIN to the fact. In App 1, you used .merge() to join a product table to sales — same concept.',
  },
  {
    id: 4,
    title: 'Identify the Facts',
    kimballQuote: '"Facts are the measurements that result from a business process event."',
    question: 'List all fact (measure) columns for the Transit_Ridership_Fact table. Classify each as additive, semi-additive, or non-additive.',
    hint: 'What gets measured at each boarding? Revenue collected, load factor, any counts.',
    sampleAnswer: `**fare_amount** (decimal) — Additive: can sum across all dimensions
**boarding_count** (integer, always 1) — Additive: count boardings across routes, dates, stops
**load_factor_pct** (decimal, % of capacity used) — Non-additive: cannot sum across vehicles (it's a ratio)
**transfer_flag** (0/1) — Semi-additive: summing gives transfer volume, but averaging gives transfer rate`,
    sqlBridge: 'Additive facts are safe to SUM() in any GROUP BY. Non-additive facts (like percentages) must use AVG() or be recalculated — summing a load_factor_pct across 10 buses gives nonsense.',
  },
]

// ─── Final schema preview ─────────────────────────────────────────────────────

const SCHEMA_PREVIEW = {
  fact: {
    name: 'Transit_Ridership_Fact',
    columns: [
      { name: 'date_key', type: 'FK → Date_Dim' },
      { name: 'route_key', type: 'FK → Route_Dim' },
      { name: 'stop_key', type: 'FK → Stop_Dim' },
      { name: 'vehicle_key', type: 'FK → Vehicle_Dim' },
      { name: 'fare_key', type: 'FK → Fare_Dim' },
      { name: 'fare_amount', type: 'DECIMAL — Additive' },
      { name: 'boarding_count', type: 'INT — Additive' },
      { name: 'load_factor_pct', type: 'DECIMAL — Non-additive' },
      { name: 'transfer_flag', type: 'TINYINT — Semi-additive' },
    ],
  },
  dims: ['Date_Dim', 'Route_Dim', 'Stop_Dim', 'Vehicle_Dim', 'Fare_Dim'],
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SunTranCapstone({ app1 }: Props) {
  const navigate = useNavigate()
  const [stepAnswers, setStepAnswers] = useState<Record<number, string>>({})
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})
  const [expanded, setExpanded] = useState<number>(1)
  const [completed, setCompleted] = useState<Record<number, boolean>>({})
  const [showFinalSchema, setShowFinalSchema] = useState(false)

  const allDone = STEPS.every((s) => completed[s.id])

  function markDone(stepId: number) {
    setCompleted((prev) => ({ ...prev, [stepId]: true }))
    if (stepId < STEPS.length) setExpanded(stepId + 1)
    else setShowFinalSchema(true)
  }

  return (
    <div className="min-h-full p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-2 text-xs text-cyan-500 font-mono uppercase tracking-wider mb-2">
          <Bus size={12} />
          Final Capstone Project
        </div>
        <h1 className="text-3xl font-bold text-white font-display mb-2">
          SunTran Transit System
        </h1>
        <p className="text-slate-400 font-serif leading-relaxed">
          Design a complete star schema for Tucson's SunTran bus network using Kimball's four-step process.
          {app1.hasApp1Data && (
            <span className="text-cyan-400"> Every SQL concept from App 1 is about to click into place.</span>
          )}
        </p>

        {/* Progress bar */}
        <div className="mt-4 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-amber-500 rounded-full transition-all duration-700"
            style={{ width: `${(Object.keys(completed).length / STEPS.length) * 100}%` }}
          />
        </div>
        <div className="text-xs text-slate-600 font-mono mt-1">
          {Object.keys(completed).length} / {STEPS.length} steps complete
        </div>
      </div>

      {/* SunTran context card */}
      <div className="mb-6 p-4 bg-slate-900/60 border border-cyan-500/20 rounded-xl animate-fade-in">
        <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider mb-2">Business Context</div>
        <p className="text-sm text-slate-300 leading-relaxed">
          <strong className="text-white">SunTran</strong> is Tucson's public bus transit system.
          It operates <strong className="text-amber-300">~25 routes</strong>, hundreds of stops, and carries thousands of daily riders.
          Revenue comes from fares (cash, passes, reduced-fare programs). The operations team needs to understand
          ridership trends, route performance, peak times, and fare revenue by route and stop.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {['Routes', 'Stops', 'Vehicles', 'Riders', 'Fares', 'Schedules'].map((tag) => (
            <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 font-mono">
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Step-by-step cards */}
      <div className="space-y-3 mb-8">
        {STEPS.map((step) => {
          const isExpanded = expanded === step.id
          const isDone = completed[step.id]
          const isRevealed = revealed[step.id]

          return (
            <div
              key={step.id}
              className={`rounded-xl border transition-all duration-200 ${
                isDone
                  ? 'border-emerald-700/40 bg-emerald-900/10'
                  : isExpanded
                  ? 'border-cyan-500/30 bg-slate-900/60'
                  : 'border-slate-800 bg-slate-900/40'
              }`}
            >
              {/* Step header */}
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-left"
                onClick={() => setExpanded(isExpanded ? 0 : step.id)}
              >
                <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold font-mono ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isExpanded
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'bg-slate-800 text-slate-500'
                }`}>
                  {isDone ? <CheckCircle2 size={14} /> : step.id}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-semibold ${isDone ? 'text-emerald-300' : isExpanded ? 'text-white' : 'text-slate-400'}`}>
                    Step {step.id}: {step.title}
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronDown size={14} className="text-slate-500 flex-shrink-0" />
                ) : (
                  <ChevronRight size={14} className="text-slate-600 flex-shrink-0" />
                )}
              </button>

              {/* Step content */}
              {isExpanded && (
                <div className="px-4 pb-4 space-y-4 animate-fade-in">
                  {/* Kimball quote */}
                  <blockquote className="border-l-2 border-cyan-500/40 pl-3 text-sm text-slate-400 italic font-serif">
                    {step.kimballQuote}
                  </blockquote>

                  {/* Question */}
                  <div className="p-3 bg-amber-900/10 border border-amber-700/20 rounded-lg">
                    <div className="text-xs text-amber-400 font-mono uppercase tracking-wider mb-1">Your task</div>
                    <p className="text-sm text-slate-200">{step.question}</p>
                  </div>

                  {/* SQL Bridge (if App1 data) */}
                  {app1.hasApp1Data && step.sqlBridge && (
                    <div className="p-3 bg-cyan-900/10 border border-cyan-700/20 rounded-lg">
                      <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono uppercase tracking-wider mb-1">
                        <Circle size={8} className="fill-cyan-400" />
                        SQL Bridge
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{step.sqlBridge}</p>
                    </div>
                  )}

                  {/* Hint */}
                  <div className="p-3 bg-slate-800/50 border border-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Lightbulb size={11} className="text-amber-400" />
                      <span className="text-xs text-amber-400 font-mono uppercase tracking-wider">Hint</span>
                    </div>
                    <p className="text-xs text-slate-400">{step.hint}</p>
                  </div>

                  {/* Answer textarea */}
                  <textarea
                    value={stepAnswers[step.id] || ''}
                    onChange={(e) => setStepAnswers((prev) => ({ ...prev, [step.id]: e.target.value }))}
                    placeholder={`Write your answer for Step ${step.id}…`}
                    rows={4}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2
                               text-sm text-slate-200 placeholder-slate-700 resize-none
                               focus:outline-none focus:border-cyan-500/40 transition-colors font-serif"
                  />

                  {/* Sample answer (toggle) */}
                  {isRevealed && (
                    <div className="p-3 bg-slate-800/60 border border-slate-600/40 rounded-lg animate-fade-in">
                      <div className="text-xs text-slate-400 font-mono uppercase tracking-wider mb-2">Sample Answer</div>
                      <div
                        className="text-sm text-slate-300 leading-relaxed chat-markdown"
                        dangerouslySetInnerHTML={{
                          __html: step.sampleAnswer
                            .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>')
                            .replace(/\n/g, '<br/>'),
                        }}
                      />
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isRevealed && (
                      <button
                        onClick={() => setRevealed((prev) => ({ ...prev, [step.id]: true }))}
                        className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                      >
                        <Lightbulb size={11} />
                        Reveal sample answer
                      </button>
                    )}
                    <button
                      onClick={() => markDone(step.id)}
                      disabled={isDone}
                      className={`flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-lg font-semibold transition-all ${
                        isDone
                          ? 'bg-emerald-900/30 border border-emerald-700/40 text-emerald-400 cursor-default'
                          : 'btn-primary'
                      }`}
                    >
                      {isDone ? (
                        <><CheckCircle2 size={11} /> Completed</>
                      ) : (
                        <><CheckCircle2 size={11} /> Mark complete → Step {step.id + 1}</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Final schema reveal */}
      {showFinalSchema && (
        <div className="animate-fade-in">
          <div className="flex items-center gap-3 mb-4">
            <Trophy size={20} className="text-amber-400" />
            <h2 className="text-xl font-bold text-white font-display">Your Completed Star Schema</h2>
          </div>

          <div className="p-5 bg-slate-900/60 border border-amber-500/20 rounded-xl mb-6">
            <div className="text-xs text-amber-400 font-mono uppercase tracking-wider mb-4">
              Grain: One passenger boarding event, per vehicle, per stop, per route, per datetime
            </div>

            {/* Fact table */}
            <div className="mb-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-900/40 border border-blue-500/40 rounded-lg mb-3">
                <Database size={13} className="text-blue-400" />
                <span className="text-sm font-bold text-blue-300 font-mono">{SCHEMA_PREVIEW.fact.name}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 ml-2">
                {SCHEMA_PREVIEW.fact.columns.map((col) => (
                  <div key={col.name} className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-slate-300">{col.name}</span>
                    <span className="text-slate-600">—</span>
                    <span className={`text-[10px] ${
                      col.type.includes('FK') ? 'text-amber-400' :
                      col.type.includes('Additive') && !col.type.includes('Non') && !col.type.includes('Semi') ? 'text-emerald-400' :
                      col.type.includes('Non-additive') ? 'text-red-400' :
                      col.type.includes('Semi') ? 'text-cyan-400' : 'text-slate-500'
                    }`}>{col.type}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Dimension links */}
            <div className="flex flex-wrap gap-2">
              {SCHEMA_PREVIEW.dims.map((dim) => (
                <div key={dim} className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-900/20 border border-amber-700/30 rounded-lg">
                  <ArrowRight size={10} className="text-amber-500" />
                  <span className="text-xs font-mono text-amber-300">{dim}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Anti-pattern warning */}
          <div className="p-4 bg-red-900/10 border border-red-700/20 rounded-xl mb-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={14} className="text-red-400" />
              <span className="text-sm font-semibold text-red-300">Anti-pattern to avoid</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Don't normalize <code className="text-[12px] bg-slate-800 px-1 rounded text-amber-300">Route_Dim</code> into
              separate <code className="text-[12px] bg-slate-800 px-1 rounded text-amber-300">Corridor_Dim</code> →
              <code className="text-[12px] bg-slate-800 px-1 rounded text-amber-300">Route_Dim</code> tables.
              That's a <strong className="text-white">snowflake schema</strong> — it breaks query performance and
              forces analysts to write extra JOINs. Keep dimensions flat and denormalized.
            </p>
          </div>

          {/* CTA */}
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => navigate('/schema')}
              className="btn-primary flex items-center gap-2"
            >
              <Database size={14} />
              Build this in Schema Builder
              <ArrowRight size={14} />
            </button>
            <button
              onClick={() => navigate('/')}
              className="btn-secondary flex items-center gap-2"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Before completing — nav to schema builder */}
      {!showFinalSchema && !allDone && (
        <div className="text-center py-4">
          <button
            onClick={() => navigate('/schema')}
            className="btn-cyan text-sm"
          >
            Skip ahead → Build in Schema Builder
          </button>
        </div>
      )}
    </div>
  )
}
