// TMs from the tools: the mon on show counts the main loop's calls of each tool in its record,
// and at TM_USES calls of one learns its move for good, as a TM teaches a move in the games.
// A record keeps the counts as tm, { move: calls }, and the moves learned as learned.

export const TM_USES = 50

// Each tool's move, its likeness to the tool's work: a search sends out sound to find its
// way, an agent splits off copies of the mon, and so on. A skill and an MCP tool go by kind.
const TOOL_MOVES = {
  Read: 'Psychic',
  Grep: 'Supersonic',
  Glob: 'Supersonic',
  Edit: 'Cut',
  MultiEdit: 'Cut',
  NotebookEdit: 'Cut',
  Write: 'Swift',
  Bash: 'Thunderbolt',
  PowerShell: 'Thunderbolt',
  Agent: 'Double Team',
  Task: 'Double Team',
  WebSearch: 'Fly',
  WebFetch: 'Fly',
  TodoWrite: 'Focus Energy',
  AskUserQuestion: 'Sing',
}
const SKILL_MOVE = 'Transform'
const MCP_MOVE = 'Tri Attack'

// The move a tool teaches, a skill as skill:<name>, or null
export function tmMoveOf(tool) {
  if (tool.startsWith('skill:')) return SKILL_MOVE
  if (tool.startsWith('mcp__')) return MCP_MOVE
  return TOOL_MOVES[tool] ?? null
}

// A record with calls, { tool: count }, counted toward the moves the tools teach, and the
// moves it learned by them: ones it reached TM_USES of and didn't know yet. known is the
// names of the moves it knows already.
export function withToolCalls(record, calls, known) {
  const tm = { ...record.tm }
  // A move its level taught it meanwhile counts no more
  for (const move of known) delete tm[move]
  for (const [tool, count] of Object.entries(calls)) {
    const move = tmMoveOf(tool)
    if (move && !known.includes(move)) tm[move] = Math.min(TM_USES, (tm[move] ?? 0) + count)
  }
  const learned = Object.keys(tm).filter((move) => tm[move] >= TM_USES)
  for (const move of learned) delete tm[move]
  const next = { ...record, tm, ...(learned.length > 0 ? { learned: [...(record.learned ?? []), ...learned] } : {}) }
  if (Object.keys(tm).length === 0) delete next.tm
  return { record: next, learned }
}

// The TM a mon is closest to learning, as { move, calls }, or null; known names the moves it
// knows already, by level meanwhile
export function nextTm(record, known = []) {
  const [best] = Object.entries(record?.tm ?? {}).filter(([move]) => !known.includes(move)).sort((a, b) => b[1] - a[1])
  return best ? { move: best[0], calls: best[1] } : null
}
