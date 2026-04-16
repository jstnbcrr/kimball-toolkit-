import { useState, useEffect, useRef } from 'react'
import {
  BookMarked, Search, Loader2, Star, RefreshCw, Network,
} from 'lucide-react'
import * as d3 from 'd3'
import { fetchGlossary } from '../api/claude'
import { useProgressStore } from '../store/progress'
import { KIMBALL_TERMS } from '../data/kimballTerms'

type GlossaryEntry = { short: string; detail: string; related: string[] }
type GlossaryData = Record<string, GlossaryEntry>

// ─── Concept Map (D3 force graph) ─────────────────────────────────────────────

function ConceptMap({ data }: { data: GlossaryData }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return
    const terms = Object.keys(data)
    if (terms.length === 0) return

    const width = containerRef.current.clientWidth
    const height = 500

    type GraphNode = d3.SimulationNodeDatum & { id: string; label: string }
    type GraphLink = d3.SimulationLinkDatum<GraphNode> & { source: string | GraphNode; target: string | GraphNode }

    const nodes: GraphNode[] = terms.map((id) => ({ id, label: id }))
    const links: GraphLink[] = []

    terms.forEach((term) => {
      const entry = data[term]
      entry.related.forEach((rel) => {
        const relLower = rel.toLowerCase()
        if (data[relLower] && term < relLower) {
          links.push({ source: term, target: relLower })
        }
      })
    })

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()
    svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`)

    const g = svg.append('g')

    svg.call(
      d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.3, 3]).on('zoom', (event) => {
        g.attr('transform', event.transform)
      }),
    )

    const sim = d3.forceSimulation<GraphNode>(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links).id((d) => d.id).distance(120).strength(0.5))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(55))

    const link = g.append('g').selectAll<SVGLineElement, GraphLink>('line')
      .data(links).join('line')
      .attr('stroke', '#334155').attr('stroke-width', 1.5).attr('stroke-opacity', 0.6)

    const node = g.append('g').selectAll<SVGGElement, GraphNode>('g')
      .data(nodes).join('g').attr('cursor', 'pointer')

    node.call(
      d3.drag<SVGGElement, GraphNode>()
        .on('start', (event, d) => {
          if (!event.active) sim.alphaTarget(0.3).restart()
          d.fx = d.x; d.fy = d.y
        })
        .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y })
        .on('end', (event, d) => {
          if (!event.active) sim.alphaTarget(0)
          d.fx = null; d.fy = null
        }),
    )

    node.append('circle')
      .attr('r', (d) => (data[d.id]?.related.length ?? 0) > 2 ? 36 : 28)
      .attr('fill', (d) => {
        const id = d.id
        if (id.includes('fact')) return '#1e3a5f'
        if (id.includes('dimension') || id.includes('dim')) return '#14532d'
        if (id.includes('SCD') || id.includes('slowly')) return '#713f12'
        if (id.includes('grain') || id.includes('schema')) return '#3b1f63'
        return '#1e293b'
      })
      .attr('stroke', (d) => {
        const id = d.id
        if (id.includes('fact')) return '#3b82f6'
        if (id.includes('dimension') || id.includes('dim')) return '#10b981'
        if (id.includes('SCD') || id.includes('slowly')) return '#f59e0b'
        return '#475569'
      })
      .attr('stroke-width', 1.5)

    node.append('text')
      .text((d) => d.label)
      .attr('text-anchor', 'middle').attr('dy', '0.35em')
      .attr('fill', '#CBD5E1').attr('font-size', '9px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .each(function (d) {
        const el = d3.select(this)
        const words = d.label.split(' ')
        if (words.length > 2) {
          el.text('')
          const half = Math.ceil(words.length / 2)
          el.append('tspan').attr('x', 0).attr('dy', '-0.6em').text(words.slice(0, half).join(' '))
          el.append('tspan').attr('x', 0).attr('dy', '1.2em').text(words.slice(half).join(' '))
        }
      })

    sim.on('tick', () => {
      link
        .attr('x1', (d) => (d.source as GraphNode).x ?? 0)
        .attr('y1', (d) => (d.source as GraphNode).y ?? 0)
        .attr('x2', (d) => (d.target as GraphNode).x ?? 0)
        .attr('y2', (d) => (d.target as GraphNode).y ?? 0)
      node.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`)
    })

    return () => { sim.stop() }
  }, [data])

  return (
    <div ref={containerRef} className="w-full">
      <svg ref={svgRef} className="w-full rounded-xl border border-slate-700/50" />
    </div>
  )
}

// ─── Term card ────────────────────────────────────────────────────────────────

function TermCard({
  term,
  entry,
  bookmarked,
  onToggleBookmark,
}: {
  term: string
  entry: GlossaryEntry
  bookmarked: boolean
  onToggleBookmark: (t: string) => void
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="card border border-slate-700/50 hover:border-slate-600 transition-colors">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full p-4 text-left"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="kimball-term text-sm">{term}</span>
            </div>
            <p className="text-sm text-slate-400 mt-1 leading-relaxed">{entry.short}</p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={(e) => { e.stopPropagation(); onToggleBookmark(term) }}
              className={`p-1.5 rounded transition-colors ${
                bookmarked ? 'text-amber-400' : 'text-slate-600 hover:text-amber-400'
              }`}
            >
              <Star size={13} fill={bookmarked ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-800 pt-3 space-y-3 animate-fade-in">
          <p className="text-sm text-slate-300 leading-relaxed">{entry.detail}</p>
          {entry.related.length > 0 && (
            <div>
              <div className="text-xs text-slate-600 mb-1.5">Related terms</div>
              <div className="flex flex-wrap gap-1.5">
                {entry.related.map((r) => (
                  <span key={r} className="kimball-term text-xs">{r}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Glossary() {
  const [glossary, setGlossary] = useState<GlossaryData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'list' | 'map'>('list')

  const toggleTermBookmark = useProgressStore((s) => s.toggleTermBookmark)
  const bookmarkedTerms = useProgressStore((s) => s.bookmarkedTerms)

  const CACHE_KEY = 'kimball-glossary-v1'

  async function loadGlossary() {
    setLoading(true)
    setError(null)

    // Check cache
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) {
      try {
        setGlossary(JSON.parse(cached))
        setLoading(false)
        return
      } catch {
        localStorage.removeItem(CACHE_KEY)
      }
    }

    try {
      const data = await fetchGlossary(KIMBALL_TERMS)
      // Normalize keys to lowercase
      const normalized: GlossaryData = {}
      for (const [k, v] of Object.entries(data)) {
        normalized[k.toLowerCase()] = v
      }
      setGlossary(normalized)
      localStorage.setItem(CACHE_KEY, JSON.stringify(normalized))
    } catch (err: unknown) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const filtered = glossary
    ? Object.entries(glossary).filter(
        ([term]) => !search || term.toLowerCase().includes(search.toLowerCase()),
      )
    : []

  return (
    <div className="min-h-full p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-2 text-xs text-amber-500 font-mono uppercase tracking-wider mb-2">
          <BookMarked size={12} />
          Reference
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Glossary & Concept Map</h1>
            <p className="text-slate-400 mt-1 text-sm">
              All Kimball dimensional modeling terms with AI-powered definitions and relationships.
            </p>
          </div>
          <button
            onClick={loadGlossary}
            disabled={loading}
            className="btn-primary flex items-center gap-2 flex-shrink-0 disabled:opacity-50"
          >
            {loading ? (
              <><Loader2 size={13} className="animate-spin" /> Loading…</>
            ) : glossary ? (
              <><RefreshCw size={13} /> Refresh</>
            ) : (
              <><BookMarked size={13} /> Load Glossary</>
            )}
          </button>
        </div>
      </div>

      {/* Tabs */}
      {glossary && (
        <div className="flex gap-1 mb-6 p-1 bg-slate-800/50 rounded-lg w-fit">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'list' ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Term List ({Object.keys(glossary).length})
          </button>
          <button
            onClick={() => setActiveTab('map')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'map' ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <Network size={13} />
            Concept Map
          </button>
        </div>
      )}

      {/* Loading / error */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 size={32} className="animate-spin text-amber-400" />
          <div className="text-slate-400 text-sm">Generating glossary with AI…</div>
          <div className="text-slate-600 text-xs">This may take ~20 seconds and is cached after</div>
        </div>
      )}

      {error && (
        <div className="card p-6 text-center border-red-800/30">
          <div className="text-red-400 mb-2">{error}</div>
          <div className="text-sm text-slate-500">Make sure the backend is running and ANTHROPIC_API_KEY is set.</div>
          <button onClick={loadGlossary} className="btn-secondary mt-3">Try Again</button>
        </div>
      )}

      {!glossary && !loading && !error && (
        <div className="card p-12 text-center">
          <BookMarked size={40} className="text-slate-600 mx-auto mb-4" />
          <div className="text-slate-400 mb-2">Glossary not loaded yet</div>
          <p className="text-sm text-slate-600 mb-4">
            Click "Load Glossary" to generate AI-powered definitions for all {KIMBALL_TERMS.length} Kimball terms.
          </p>
          <button onClick={loadGlossary} className="btn-primary">
            Load Glossary
          </button>
        </div>
      )}

      {/* List view */}
      {glossary && activeTab === 'list' && (
        <div>
          <div className="relative mb-4">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search terms…"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5
                         text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-amber-500/40"
            />
          </div>

          <div className="grid gap-2">
            {filtered.map(([term, entry]) => (
              <TermCard
                key={term}
                term={term}
                entry={entry}
                bookmarked={bookmarkedTerms.includes(term)}
                onToggleBookmark={toggleTermBookmark}
              />
            ))}
            {filtered.length === 0 && search && (
              <div className="text-center py-8 text-slate-500 text-sm">
                No terms matching "{search}"
              </div>
            )}
          </div>
        </div>
      )}

      {/* Map view */}
      {glossary && activeTab === 'map' && (
        <div className="animate-fade-in">
          <div className="text-xs text-slate-600 mb-3">
            Drag nodes to explore. Connections show related terms. Scroll to zoom.
          </div>
          <ConceptMap data={glossary} />
        </div>
      )}
    </div>
  )
}
