/**
 * App 1 Bridge — reads localStorage keys written by the SQL + Python Learning App.
 * This is the ONLY connection between App 1 and App 2.
 * App 2 never writes to these keys — read-only.
 */

export interface App1Context {
  hasApp1Data: boolean
  xp: number
  level: number
  sqlMastery: number
  pythonMastery: number
  completedProjects: string[]
  seniorInsights: string[]
}

export function loadApp1Context(): App1Context {
  return {
    hasApp1Data: !!localStorage.getItem('app1_total_xp'),
    xp: parseInt(localStorage.getItem('app1_total_xp') || '0'),
    level: parseInt(localStorage.getItem('app1_level') || '0'),
    sqlMastery: parseInt(localStorage.getItem('app1_sql_mastery') || '0'),
    pythonMastery: parseInt(localStorage.getItem('app1_python_mastery') || '0'),
    completedProjects: JSON.parse(localStorage.getItem('app1_completed_projects') || '[]'),
    seniorInsights: JSON.parse(localStorage.getItem('app1_senior_insights') || '[]'),
  }
}

/** Inject App 1 context into a Kimball tutor system prompt template. */
export function injectApp1Context(template: string, ctx: App1Context): string {
  return template
    .replace('[APP1_COMPLETED_PROJECTS]', ctx.completedProjects.length
      ? ctx.completedProjects.join(', ')
      : 'none yet — treat Justin as new to applied projects')
    .replace('[SQL_MASTERY]', String(ctx.sqlMastery))
    .replace('[PYTHON_MASTERY]', String(ctx.pythonMastery))
}

/** Format App 1 stats for the welcome screen. */
export function formatApp1Stats(ctx: App1Context): string {
  if (!ctx.hasApp1Data) return ''
  const parts: string[] = []
  if (ctx.xp > 0) parts.push(`${ctx.xp.toLocaleString()} XP`)
  if (ctx.sqlMastery > 0) parts.push(`SQL ${ctx.sqlMastery}%`)
  if (ctx.pythonMastery > 0) parts.push(`Python ${ctx.pythonMastery}%`)
  if (ctx.completedProjects.length) parts.push(`${ctx.completedProjects.length} projects`)
  return parts.join(' · ')
}
