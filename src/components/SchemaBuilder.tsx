import { useState, useCallback, useRef } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type Connection,
  type NodeChange,
  type EdgeChange,
  Handle,
  Position,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Plus, Trash2, GraduationCap, Loader2, X, CheckCircle2,
  AlertTriangle, ChevronDown, ChevronUp, Database, Calendar,
  Download, Info, Snowflake,
} from 'lucide-react'
import { toPng } from 'html-to-image'
import type { TableType, ColumnType, SchemaTable, SchemaColumn, SchemaGradeResult } from '../types'
import { gradeSchema } from '../api/claude'

// ─── Color config ─────────────────────────────────────────────────────────────

const TABLE_COLORS: Record<TableType, { header: string; border: string; badge: string; dot: string }> = {
  fact: {
    header: 'bg-blue-950/80 border-blue-700/50',
    border: 'border-blue-600/50',
    badge: 'bg-blue-900/30 text-blue-300 border-blue-700/40',
    dot: 'bg-blue-500',
  },
  dimension: {
    header: 'bg-amber-950/80 border-amber-700/50',
    border: 'border-amber-600/50',
    badge: 'bg-amber-900/30 text-amber-300 border-amber-700/40',
    dot: 'bg-amber-500',
  },
  date_dimension: {
    header: 'bg-yellow-950/80 border-yellow-700/50',
    border: 'border-yellow-600/50',
    badge: 'bg-yellow-900/30 text-yellow-300 border-yellow-700/40',
    dot: 'bg-yellow-500',
  },
  degenerate: {
    header: 'bg-slate-800/80 border-slate-600/50',
    border: 'border-slate-600/50',
    badge: 'bg-slate-700/40 text-slate-400 border-slate-600/40',
    dot: 'bg-slate-500',
  },
}

const COL_TYPE_COLOR: Record<ColumnType, string> = {
  surrogate_key: 'text-yellow-300',
  natural_key: 'text-amber-300',
  foreign_key: 'text-cyan-400',
  measure: 'text-blue-400',
  attribute: 'text-slate-400',
  degenerate_key: 'text-slate-500',
}

// ─── Table node ───────────────────────────────────────────────────────────────

function TableNode({ data }: { data: {
  table: SchemaTable
  onEdit: (t: SchemaTable) => void
  onDelete: (id: string) => void
  isSnowflaked?: boolean
}}) {
  const { table, onEdit, onDelete, isSnowflaked } = data
  const colors = TABLE_COLORS[table.tableType]

  return (
    <div className={`min-w-52 rounded-xl border-2 shadow-xl overflow-hidden ${colors.border} ${
      isSnowflaked ? 'ring-2 ring-red-500/50' : ''
    }`} style={{ background: '#0A0F1E' }}>
      <Handle type="target" position={Position.Left} className="!bg-cyan-500 !border-cyan-400 !w-3 !h-3 !-left-1.5" />
      <Handle type="source" position={Position.Right} className="!bg-cyan-500 !border-cyan-400 !w-3 !h-3 !-right-1.5" />

      {/* Snowflake warning badge */}
      {isSnowflaked && (
        <div className="flex items-center gap-1 px-3 py-1 bg-red-950/80 border-b border-red-700/50 text-xs text-red-300">
          <Snowflake size={10} />
          Anti-pattern: snowflaked dimension
        </div>
      )}

      {/* Header */}
      <div className={`px-3 py-2 border-b ${colors.header} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5 min-w-0">
          {table.tableType === 'fact' && <Database size={11} className="text-blue-300 flex-shrink-0" />}
          {table.tableType === 'date_dimension' && <Calendar size={11} className="text-yellow-300 flex-shrink-0" />}
          <span className="font-bold text-xs text-slate-100 truncate font-mono">{table.name}</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
          <span className={`text-[9px] px-1.5 py-0.5 rounded border font-mono uppercase tracking-wider ${colors.badge}`}>
            {table.tableType.replace('_', ' ')}
          </span>
          <button onClick={() => onEdit(table)} className="text-slate-600 hover:text-slate-300 p-0.5 transition-colors">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button onClick={() => onDelete(table.id)} className="text-slate-600 hover:text-red-400 p-0.5 transition-colors">
            <Trash2 size={10} />
          </button>
        </div>
      </div>

      {/* Grain field (fact tables only) */}
      {table.tableType === 'fact' && (
        <div className={`px-3 py-1.5 border-b border-blue-900/40 ${
          table.grain ? 'bg-blue-950/20' : 'bg-red-950/20 border-red-900/30'
        }`}>
          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-600">Grain: </span>
          <span className={`text-[10px] font-mono ${
            table.grain ? 'text-blue-300' : 'text-red-400 italic'
          }`}>
            {table.grain || 'not declared ← required'}
          </span>
        </div>
      )}

      {/* Columns */}
      <div className="py-1">
        {table.columns.map((col) => (
          <div key={col.id} className="flex items-center gap-2 px-3 py-0.5 text-[11px] font-mono hover:bg-slate-800/30">
            <span className={`w-1.5 h-1.5 rounded-sm flex-shrink-0 ${
              col.type === 'surrogate_key' ? 'bg-yellow-400' :
              col.type === 'foreign_key' ? 'bg-cyan-400' :
              col.type === 'measure' ? 'bg-blue-400' :
              col.type === 'natural_key' ? 'bg-amber-300' : 'bg-slate-600'
            }`} />
            <span className={`${COL_TYPE_COLOR[col.type]} flex-1 truncate`}>{col.name}</span>
            {col.additivity && col.additivity !== 'n/a' && (
              <span className="text-[8px] text-slate-700 uppercase">{col.additivity.slice(0,4)}</span>
            )}
          </div>
        ))}
        {table.columns.length === 0 && (
          <div className="px-3 py-2 text-[10px] text-slate-700 italic font-mono">no columns</div>
        )}
      </div>
    </div>
  )
}

const nodeTypes = { tableNode: TableNode }

// ─── Column editor ────────────────────────────────────────────────────────────

function ColumnRow({ col, onChange, onDelete }: {
  col: SchemaColumn; onChange: (c: SchemaColumn) => void; onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-2 p-2 bg-slate-900/60 rounded-lg border border-slate-800">
      <input
        value={col.name}
        onChange={(e) => onChange({ ...col, name: e.target.value })}
        placeholder="column_name"
        className="flex-1 bg-transparent text-xs font-mono text-slate-300 placeholder-slate-700 outline-none"
      />
      <select
        value={col.type}
        onChange={(e) => onChange({ ...col, type: e.target.value as ColumnType })}
        className="bg-slate-800 border border-slate-700 rounded px-1 py-0.5 text-xs text-slate-300 outline-none"
      >
        <option value="surrogate_key">Surrogate Key</option>
        <option value="natural_key">Natural Key</option>
        <option value="foreign_key">Foreign Key</option>
        <option value="measure">Measure</option>
        <option value="attribute">Attribute</option>
        <option value="degenerate_key">Degenerate Key</option>
      </select>
      {col.type === 'measure' && (
        <select
          value={col.additivity ?? 'additive'}
          onChange={(e) => onChange({ ...col, additivity: e.target.value as SchemaColumn['additivity'] })}
          className="bg-slate-800 border border-slate-700 rounded px-1 py-0.5 text-xs text-slate-300 outline-none"
        >
          <option value="additive">Additive</option>
          <option value="semi_additive">Semi-Add</option>
          <option value="non_additive">Non-Add</option>
        </select>
      )}
      <button onClick={onDelete} className="text-slate-700 hover:text-red-400 transition-colors flex-shrink-0">
        <X size={12} />
      </button>
    </div>
  )
}

// ─── Table edit modal ─────────────────────────────────────────────────────────

function TableEditModal({ table, onSave, onCancel }: {
  table: SchemaTable; onSave: (t: SchemaTable) => void; onCancel: () => void
}) {
  const [draft, setDraft] = useState<SchemaTable>(JSON.parse(JSON.stringify(table)))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-700 shadow-2xl animate-fade-in" style={{ background: '#111827' }}>
        <div className="sticky top-0 px-5 py-4 border-b border-slate-800 z-10" style={{ background: '#111827' }}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-200 font-display">Edit Table</span>
            <button onClick={onCancel} className="btn-ghost p-1.5"><X size={14} /></button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-600 mb-1 font-mono uppercase">Name</label>
              <input
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2
                           text-sm text-slate-200 outline-none focus:border-cyan-500/40 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1 font-mono uppercase">Type</label>
              <select
                value={draft.tableType}
                onChange={(e) => setDraft((d) => ({ ...d, tableType: e.target.value as TableType }))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2
                           text-sm text-slate-200 outline-none focus:border-cyan-500/40"
              >
                <option value="fact">Fact Table</option>
                <option value="dimension">Dimension</option>
                <option value="date_dimension">Date Dimension</option>
                <option value="degenerate">Degenerate Dim.</option>
              </select>
            </div>
          </div>

          {/* Grain field for fact tables */}
          {draft.tableType === 'fact' && (
            <div>
              <label className="block text-xs text-slate-600 mb-1 font-mono uppercase flex items-center gap-1">
                Grain Declaration
                <span className="text-red-400">*</span>
                <span className="text-slate-700 normal-case font-sans">(required)</span>
              </label>
              <input
                value={draft.grain ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, grain: e.target.value }))}
                placeholder="One row per ___ (e.g. 'line item on a POS transaction')"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2
                           text-sm text-slate-200 outline-none focus:border-amber-500/40 font-serif"
              />
              <p className="text-[10px] text-slate-700 mt-1 italic">
                "The grain is the most critical decision in dimensional design." — Kimball
              </p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-slate-600 font-mono uppercase">Columns</label>
              <button
                onClick={() => setDraft((d) => ({
                  ...d,
                  columns: [...d.columns, { id: crypto.randomUUID(), name: '', type: 'attribute' }]
                }))}
                className="btn-ghost text-xs flex items-center gap-1 py-1"
              >
                <Plus size={11} /> Add
              </button>
            </div>
            <div className="space-y-1.5">
              {draft.columns.map((col, i) => (
                <ColumnRow
                  key={col.id}
                  col={col}
                  onChange={(c) => setDraft((d) => ({ ...d, columns: d.columns.map((cc, ci) => ci === i ? c : cc) }))}
                  onDelete={() => setDraft((d) => ({ ...d, columns: d.columns.filter((_, ci) => ci !== i) }))}
                />
              ))}
              {draft.columns.length === 0 && (
                <p className="text-xs text-slate-700 italic py-2">No columns yet.</p>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button onClick={() => onSave(draft)} className="btn-primary flex-1">Save</button>
            <button onClick={onCancel} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Grade result panel ───────────────────────────────────────────────────────

function GradePanel({ result, onClose }: { result: SchemaGradeResult; onClose: () => void }) {
  const [showIssues, setShowIssues] = useState(true)
  const gradeCls = `grade-${result.grade}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 shadow-2xl animate-fade-in" style={{ background: '#111827' }}>
        <div className="px-6 py-5 border-b border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <GraduationCap size={18} className="text-amber-400" />
              <div>
                <div className="text-base font-bold text-slate-100 font-display">Kimball Review</div>
                <div className={`inline-flex items-center gap-1.5 mt-1 px-3 py-0.5 rounded-full border text-sm font-bold font-mono ${gradeCls}`}>
                  {result.score}/100 — {result.grade}
                </div>
              </div>
            </div>
            <button onClick={onClose} className="btn-ghost p-1.5"><X size={14} /></button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/50">
            <div className="text-xs font-mono text-amber-400 uppercase tracking-wider mb-2">Overall Feedback</div>
            <p className="text-sm text-slate-300 leading-relaxed">{result.overall_feedback}</p>
          </div>

          {result.strengths.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 size={13} className="text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-300">Strengths</span>
              </div>
              <ul className="space-y-1.5">
                {result.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-emerald-500 flex-shrink-0 mt-0.5">✓</span>{s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.issues.length > 0 && (
            <div>
              <button onClick={() => setShowIssues((v) => !v)} className="flex items-center gap-2 mb-2 w-full text-left">
                <AlertTriangle size={13} className="text-amber-400" />
                <span className="text-sm font-semibold text-amber-300">Issues ({result.issues.length})</span>
                {showIssues ? <ChevronUp size={11} className="ml-auto text-slate-600" /> : <ChevronDown size={11} className="ml-auto text-slate-600" />}
              </button>
              {showIssues && (
                <div className="space-y-3">
                  {result.issues.map((issue, i) => (
                    <div key={i} className="p-3 rounded-xl border border-amber-900/30 bg-amber-950/10 text-sm">
                      <div className="font-semibold text-amber-200 mb-1">{issue.problem}</div>
                      <div className="text-slate-400 mb-1"><span className="text-slate-600">Fix: </span>{issue.fix}</div>
                      {'sql_analogy' in issue && (issue as { sql_analogy?: string }).sql_analogy && (
                        <div className="text-xs text-cyan-500/70 italic mt-1">
                          💡 {(issue as { sql_analogy?: string }).sql_analogy}
                        </div>
                      )}
                      <div className="text-xs text-slate-700 mt-1">
                        Principle: <span className="text-amber-600/70">{issue.kimball_principle}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Templates ────────────────────────────────────────────────────────────────

const TEMPLATES: Record<string, { tables: SchemaTable[]; context: string; label: string }> = {
  blank: { tables: [], context: '', label: 'Blank Canvas' },

  retail: {
    label: 'Retail Sales — Ch. 3',
    context: 'Retail point-of-sale transactions for a national grocery chain',
    tables: [
      {
        id: 't1', name: 'Retail_Sales_Fact', tableType: 'fact',
        grain: 'One row per line item scanned at a POS register',
        columns: [
          { id: 'c1', name: 'date_key', type: 'foreign_key' },
          { id: 'c2', name: 'product_key', type: 'foreign_key' },
          { id: 'c3', name: 'store_key', type: 'foreign_key' },
          { id: 'c4', name: 'promotion_key', type: 'foreign_key' },
          { id: 'c5', name: 'pos_transaction_num', type: 'degenerate_key' },
          { id: 'c6', name: 'sales_quantity', type: 'measure', additivity: 'additive' },
          { id: 'c7', name: 'extended_sales_amount', type: 'measure', additivity: 'additive' },
          { id: 'c8', name: 'extended_gross_profit', type: 'measure', additivity: 'additive' },
        ],
      },
      {
        id: 't2', name: 'Date_Dim', tableType: 'date_dimension', grain: undefined,
        columns: [
          { id: 'c20', name: 'date_key', type: 'surrogate_key' },
          { id: 'c21', name: 'full_date', type: 'attribute' },
          { id: 'c22', name: 'day_of_week', type: 'attribute' },
          { id: 'c23', name: 'month_name', type: 'attribute' },
          { id: 'c24', name: 'fiscal_week', type: 'attribute' },
          { id: 'c25', name: 'holiday_indicator', type: 'attribute' },
        ],
      },
      {
        id: 't3', name: 'Product_Dim', tableType: 'dimension', grain: undefined,
        columns: [
          { id: 'c30', name: 'product_key', type: 'surrogate_key' },
          { id: 'c31', name: 'sku', type: 'natural_key' },
          { id: 'c32', name: 'description', type: 'attribute' },
          { id: 'c33', name: 'brand', type: 'attribute' },
          { id: 'c34', name: 'category', type: 'attribute' },
        ],
      },
      {
        id: 't4', name: 'Store_Dim', tableType: 'dimension', grain: undefined,
        columns: [
          { id: 'c40', name: 'store_key', type: 'surrogate_key' },
          { id: 'c41', name: 'store_number', type: 'natural_key' },
          { id: 'c42', name: 'store_name', type: 'attribute' },
          { id: 'c43', name: 'city', type: 'attribute' },
          { id: 'c44', name: 'district', type: 'attribute' },
        ],
      },
    ],
  },

  suntran: {
    label: '🚌 SunTran Transit — Your Capstone',
    context: 'SunTran public transit system — ridership, routes, stops, and operations',
    tables: [
      {
        id: 'st1', name: 'Transit_Ridership_Fact', tableType: 'fact',
        grain: '', // intentionally empty — Justin must declare this
        columns: [
          { id: 'sc1', name: 'date_key', type: 'foreign_key' },
          { id: 'sc2', name: 'route_key', type: 'foreign_key' },
          { id: 'sc3', name: 'stop_key', type: 'foreign_key' },
          { id: 'sc4', name: 'vehicle_key', type: 'foreign_key' },
          { id: 'sc5', name: 'boardings', type: 'measure', additivity: 'additive' },
          { id: 'sc6', name: 'alightings', type: 'measure', additivity: 'additive' },
        ],
      },
      {
        id: 'st2', name: 'Date_Dim', tableType: 'date_dimension', grain: undefined,
        columns: [
          { id: 'sd1', name: 'date_key', type: 'surrogate_key' },
          { id: 'sd2', name: 'full_date', type: 'attribute' },
          { id: 'sd3', name: 'day_of_week', type: 'attribute' },
          { id: 'sd4', name: 'service_day_type', type: 'attribute' },
          { id: 'sd5', name: 'peak_indicator', type: 'attribute' },
        ],
      },
      {
        id: 'st3', name: 'Route_Dim', tableType: 'dimension', grain: undefined,
        columns: [
          { id: 'sr1', name: 'route_key', type: 'surrogate_key' },
          { id: 'sr2', name: 'route_number', type: 'natural_key' },
          { id: 'sr3', name: 'route_name', type: 'attribute' },
          { id: 'sr4', name: 'route_type', type: 'attribute' },
        ],
      },
      {
        id: 'st4', name: 'Stop_Dim', tableType: 'dimension', grain: undefined,
        columns: [
          { id: 'ss1', name: 'stop_key', type: 'surrogate_key' },
          { id: 'ss2', name: 'stop_id', type: 'natural_key' },
          { id: 'ss3', name: 'stop_name', type: 'attribute' },
          { id: 'ss4', name: 'latitude', type: 'attribute' },
          { id: 'ss5', name: 'longitude', type: 'attribute' },
        ],
      },
    ],
  },

  telecom: {
    label: 'Telecom Calls — Ch. 11',
    context: 'Telecommunications call detail records (CDRs)',
    tables: [
      {
        id: 'tc1', name: 'Call_Fact', tableType: 'fact',
        grain: 'One row per individual call detail record',
        columns: [
          { id: 'tcc1', name: 'date_key', type: 'foreign_key' },
          { id: 'tcc2', name: 'calling_number_key', type: 'foreign_key' },
          { id: 'tcc3', name: 'receiving_number_key', type: 'foreign_key' },
          { id: 'tcc4', name: 'call_type_key', type: 'foreign_key' },
          { id: 'tcc5', name: 'duration_seconds', type: 'measure', additivity: 'additive' },
          { id: 'tcc6', name: 'call_cost', type: 'measure', additivity: 'additive' },
        ],
      },
      {
        id: 'tc2', name: 'Phone_Dim', tableType: 'dimension', grain: undefined,
        columns: [
          { id: 'tcp1', name: 'phone_key', type: 'surrogate_key' },
          { id: 'tcp2', name: 'phone_number', type: 'natural_key' },
          { id: 'tcp3', name: 'account_type', type: 'attribute' },
          { id: 'tcp4', name: 'rate_plan', type: 'attribute' },
        ],
      },
    ],
  },
}

// ─── Inner canvas (needs ReactFlowProvider) ───────────────────────────────────

function SchemaCanvas() {
  const [tables, setTables] = useState<SchemaTable[]>(TEMPLATES.suntran.tables)
  const [context, setContext] = useState(TEMPLATES.suntran.context)
  const [edges, setEdges] = useState<Edge[]>([])
  const [editingTable, setEditingTable] = useState<SchemaTable | null>(null)
  const [gradeResult, setGradeResult] = useState<SchemaGradeResult | null>(null)
  const [grading, setGrading] = useState(false)
  const [snowflakeWarning, setSnowflakeWarning] = useState<string | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState('suntran')
  const canvasRef = useRef<HTMLDivElement>(null)
  const { fitView } = useReactFlow()

  const handlers = {
    onEdit: setEditingTable,
    onDelete: (id: string) => {
      setTables((t) => t.filter((t) => t.id !== id))
      setEdges((e) => e.filter((e) => e.source !== id && e.target !== id))
    },
  }

  // Detect snowflaking: dimension → dimension connections
  function detectSnowflake(sourceId: string, targetId: string): boolean {
    const source = tables.find((t) => t.id === sourceId)
    const target = tables.find((t) => t.id === targetId)
    if (!source || !target) return false
    const isDimSource = ['dimension', 'date_dimension', 'degenerate'].includes(source.tableType)
    const isDimTarget = ['dimension', 'date_dimension', 'degenerate'].includes(target.tableType)
    return isDimSource && isDimTarget
  }

  const onConnect = useCallback((connection: Connection) => {
    const isSnowflake = detectSnowflake(connection.source ?? '', connection.target ?? '')

    if (isSnowflake) {
      setSnowflakeWarning(
        "⚠️ Snowflake detected! You're connecting a dimension to another dimension. " +
        "Kimball calls this a snowflake schema — it's the #1 anti-pattern. " +
        "Dimensions should connect directly to the fact table, not to each other. " +
        "I've added the connection in red so you can see it, but consider restructuring."
      )
    }

    setEdges((eds) => addEdge({
      ...connection,
      markerEnd: { type: MarkerType.ArrowClosed, color: isSnowflake ? '#DC2626' : '#00D4FF' },
      style: {
        stroke: isSnowflake ? '#DC2626' : '#00D4FF',
        strokeWidth: 2,
        strokeDasharray: isSnowflake ? '5,3' : undefined,
      },
      data: { isSnowflake },
    }, eds))
  }, [tables])

  function handleNodesChange(changes: NodeChange[]) {
    changes.forEach((change) => {
      if (change.type === 'position' && 'position' in change && change.position) {
        const pos = change.position
        setTables((prev) => prev.map((t) => t.id === change.id ? { ...t, position: pos } : t))
      }
    })
  }

  function handleEdgesChange(changes: EdgeChange[]) {
    setEdges((eds) => applyEdgeChanges(changes, eds))
  }

  function addTable(type: TableType) {
    const count = tables.filter((t) => t.tableType === type).length
    const names: Record<TableType, string> = {
      fact: `Fact_Table_${count + 1}`,
      dimension: `Dim_${count + 1}`,
      date_dimension: 'Date_Dim',
      degenerate: `Degenerate_${count + 1}`,
    }
    setTables((prev) => [...prev, {
      id: crypto.randomUUID(),
      name: names[type],
      tableType: type,
      grain: type === 'fact' ? '' : undefined,
      columns: type === 'fact'
        ? [{ id: crypto.randomUUID(), name: 'date_key', type: 'foreign_key' }]
        : [{ id: crypto.randomUUID(), name: `${names[type].toLowerCase()}_key`, type: 'surrogate_key' }],
    }])
  }

  function loadTemplate(key: string) {
    const t = TEMPLATES[key]
    if (!t) return
    setTables(t.tables)
    setContext(t.context)
    setEdges([])
    setSelectedTemplate(key)
    setGradeResult(null)
    setTimeout(() => fitView({ padding: 0.2 }), 100)
  }

  async function handleGrade() {
    const factTables = tables.filter((t) => t.tableType === 'fact')
    const undeclaredGrains = factTables.filter((t) => !t.grain?.trim())
    if (undeclaredGrains.length > 0) {
      alert(`Declare the grain on: ${undeclaredGrains.map((t) => t.name).join(', ')}\n\nKimball requires the grain before anything else can be evaluated.`)
      return
    }
    setGrading(true)
    try {
      const schema = {
        id: 'schema-1', name: 'Schema', context,
        tables,
        connections: edges.map((e) => ({
          from: e.source, to: e.target,
          fromTable: e.source, toTable: e.target,
          isSnowflake: (e.data as { isSnowflake?: boolean })?.isSnowflake ?? false,
        })),
      }
      const result = await gradeSchema(schema, context)
      setGradeResult(result)
    } catch {
      alert('Grading failed. Make sure the backend server is running.')
    } finally {
      setGrading(false)
    }
  }

  async function exportPng() {
    const el = canvasRef.current?.querySelector('.react-flow') as HTMLElement | null
    if (!el) return
    try {
      const dataUrl = await toPng(el, { backgroundColor: '#0A0F1E', pixelRatio: 2 })
      const link = document.createElement('a')
      link.download = `schema-${selectedTemplate}-${Date.now()}.png`
      link.href = dataUrl
      link.click()
    } catch {
      alert('Export failed. Try again.')
    }
  }

  const currentNodes = tables.map((table, i) => ({
    id: table.id,
    type: 'tableNode',
    position: table.position ?? { x: (i % 3) * 300 + 40, y: Math.floor(i / 3) * 280 + 40 },
    data: { table, ...handlers },
  }))

  const hasUndeclaredGrains = tables.some((t) => t.tableType === 'fact' && !t.grain?.trim())

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="bg-[#0A0F1E] border-b border-slate-800 px-3 py-2 flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-cyan-400 mr-1">
          <Database size={15} />
          <span className="font-semibold text-sm font-display">Schema Builder</span>
        </div>

        {/* Add table buttons */}
        <div className="flex items-center gap-1 border-r border-slate-800 pr-2">
          {([
            { type: 'fact', label: '+ Fact', cls: 'hover:text-blue-300 hover:border-blue-700/50' },
            { type: 'dimension', label: '+ Dim', cls: 'hover:text-amber-300 hover:border-amber-700/50' },
            { type: 'date_dimension', label: '+ Date', cls: 'hover:text-yellow-300 hover:border-yellow-700/50' },
            { type: 'degenerate', label: '+ Deg.', cls: 'hover:text-slate-300 hover:border-slate-600' },
          ] as const).map(({ type, label, cls }) => (
            <button
              key={type}
              onClick={() => addTable(type)}
              className={`px-2 py-1 rounded-lg border border-slate-800 text-slate-500 text-xs font-mono transition-all ${cls}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Template selector */}
        <select
          value={selectedTemplate}
          onChange={(e) => loadTemplate(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-300 outline-none"
        >
          {Object.entries(TEMPLATES).map(([key, tmpl]) => (
            <option key={key} value={key}>{tmpl.label}</option>
          ))}
        </select>

        <input
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="Business context…"
          className="flex-1 min-w-36 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1
                     text-xs text-slate-300 placeholder-slate-700 outline-none focus:border-cyan-500/30"
        />

        <button
          onClick={exportPng}
          className="btn-ghost flex items-center gap-1.5 text-xs py-1.5 border border-slate-800"
          title="Export as PNG"
        >
          <Download size={12} /> Export PNG
        </button>

        <button
          onClick={handleGrade}
          disabled={grading || tables.length === 0}
          title={hasUndeclaredGrains ? 'Declare the grain on all fact tables first' : 'Grade with Kimball principles'}
          className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg font-medium transition-all
            ${hasUndeclaredGrains
              ? 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700'
              : 'btn-primary'
            } disabled:opacity-50`}
        >
          {grading ? <Loader2 size={13} className="animate-spin" /> : <GraduationCap size={13} />}
          Grade
        </button>
      </div>

      {/* Legend */}
      <div className="bg-[#0A0F1E] border-b border-slate-900 px-4 py-1.5 flex items-center gap-4 text-[10px] flex-wrap">
        {[
          { color: 'bg-blue-500', label: 'Fact' },
          { color: 'bg-amber-500', label: 'Dimension' },
          { color: 'bg-yellow-500', label: 'Date Dim' },
          { color: 'bg-slate-500', label: 'Degenerate' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1 text-slate-600">
            <div className={`w-1.5 h-1.5 rounded-sm ${color}`} />{label}
          </div>
        ))}
        <div className="ml-auto flex items-center gap-1 text-slate-700">
          <Info size={9} />
          Connect via handles (◉). Double-click to edit. Red = snowflake anti-pattern.
        </div>
      </div>

      {/* Snowflake warning */}
      {snowflakeWarning && (
        <div className="bg-red-950/40 border-b border-red-800/40 px-4 py-2.5 flex items-start gap-2 text-sm">
          <Snowflake size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1 text-red-300">{snowflakeWarning}</div>
          <button onClick={() => setSnowflakeWarning(null)} className="text-red-600 hover:text-red-400">
            <X size={12} />
          </button>
        </div>
      )}

      {/* Undeclared grain warning */}
      {hasUndeclaredGrains && (
        <div className="bg-amber-950/30 border-b border-amber-800/30 px-4 py-1.5 flex items-center gap-2 text-xs text-amber-400">
          <Info size={11} />
          Declare the grain on your fact table(s) before grading. Click the table → edit → Grain field.
        </div>
      )}

      {/* Canvas */}
      <div className="flex-1 blueprint-bg" ref={canvasRef}>
        <ReactFlow
          nodes={currentNodes}
          edges={edges}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          deleteKeyCode="Delete"
          onNodeDoubleClick={(_, node) => {
            const t = tables.find((t) => t.id === node.id)
            if (t) setEditingTable(t)
          }}
        >
          <Background color="rgba(0,212,255,0.06)" gap={20} />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              const t = tables.find((t) => t.id === n.id)
              if (!t) return '#1F2937'
              return t.tableType === 'fact' ? '#1D4ED8' :
                     t.tableType === 'dimension' ? '#D97706' :
                     t.tableType === 'date_dimension' ? '#B45309' : '#374151'
            }}
          />
        </ReactFlow>
      </div>

      {/* Edit modal */}
      {editingTable && (
        <TableEditModal
          table={editingTable}
          onSave={(updated) => {
            setTables((prev) => prev.map((t) => t.id === updated.id ? updated : t))
            setEditingTable(null)
          }}
          onCancel={() => setEditingTable(null)}
        />
      )}

      {gradeResult && <GradePanel result={gradeResult} onClose={() => setGradeResult(null)} />}
    </div>
  )
}

// Wrap in ReactFlowProvider so useReactFlow works
export default function SchemaBuilder() {
  return (
    <ReactFlowProvider>
      <SchemaCanvas />
    </ReactFlowProvider>
  )
}
