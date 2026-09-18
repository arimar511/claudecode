import type { StudyCard } from '@/types/study'

export type TermDelimiter = 'auto' | 'tab' | 'comma' | 'dash' | 'colon' | 'custom'
export type CardDelimiter = 'auto' | 'newline' | 'blank-line' | 'semicolon' | 'custom'

export interface ParseOptions {
  termDelimiter?: TermDelimiter
  cardDelimiter?: CardDelimiter
  customTerm?: string
  customCard?: string
}

export interface ParsedCard {
  term: string
  definition: string
  hint?: string
}

const DASHES = ['\t', ' — ', ' – ', ' - ', ' -- ']

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function toCards(parsed: ParsedCard[]): StudyCard[] {
  return parsed.map(card => ({ id: newId(), ...card }))
}

function stripNumbering(line: string): string {
  return line.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '')
}

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

/** Splits one CSV line, honoring double-quoted fields. */
function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      out.push(field)
      field = ''
    } else {
      field += char
    }
  }
  out.push(field)
  return out.map(value => value.trim())
}

/** `Q: ...` / `A: ...` blocks, optionally spanning several lines. */
function parseQaBlocks(raw: string): ParsedCard[] | null {
  if (!/^\s*(q|question)\s*[:.)-]/im.test(raw)) return null
  const cards: ParsedCard[] = []
  let term: string[] = []
  let definition: string[] = []
  let target: 'term' | 'definition' | null = null

  const push = () => {
    if (term.length && definition.length) {
      cards.push({ term: clean(term.join(' ')), definition: clean(definition.join(' ')) })
    }
    term = []
    definition = []
  }

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const question = line.match(/^(?:q|question)\s*\d*\s*[:.)-]\s*(.*)$/i)
    const answer = line.match(/^(?:a|ans|answer)\s*\d*\s*[:.)-]\s*(.*)$/i)
    if (question) {
      push()
      target = 'term'
      if (question[1]) term.push(question[1])
    } else if (answer) {
      target = 'definition'
      if (answer[1]) definition.push(answer[1])
    } else if (target === 'term') {
      term.push(line)
    } else if (target === 'definition') {
      definition.push(line)
    }
  }
  push()
  return cards.length ? cards : null
}

function parseJson(raw: string): ParsedCard[] | null {
  const text = raw.trim()
  if (!text.startsWith('[') && !text.startsWith('{')) return null
  try {
    const data = JSON.parse(text)
    const list: unknown[] = Array.isArray(data) ? data : (data as { cards?: unknown[] }).cards ?? []
    const cards: ParsedCard[] = []
    for (const entry of list) {
      const item = entry as Record<string, unknown>
      const term = item.term ?? item.question ?? item.front ?? item.q
      const definition = item.definition ?? item.answer ?? item.back ?? item.a
      if (typeof term !== 'string' || typeof definition !== 'string') continue
      const card: ParsedCard = { term: clean(term), definition: clean(definition) }
      if (typeof item.hint === 'string') card.hint = clean(item.hint)
      if (card.term && card.definition) cards.push(card)
    }
    return cards.length ? cards : null
  } catch {
    return null
  }
}

function detectTermDelimiter(rows: string[]): string {
  for (const candidate of DASHES) {
    const hits = rows.filter(row => row.includes(candidate)).length
    if (hits >= Math.max(1, Math.ceil(rows.length * 0.6))) return candidate
  }
  const colonHits = rows.filter(row => /[^:]:\s/.test(row)).length
  if (colonHits >= Math.max(1, Math.ceil(rows.length * 0.6))) return ': '
  const commaHits = rows.filter(row => row.includes(',')).length
  if (commaHits >= Math.max(1, Math.ceil(rows.length * 0.6))) return ','
  return '\t'
}

function resolveTermDelimiter(option: TermDelimiter, custom: string, rows: string[]): string {
  switch (option) {
    case 'tab': return '\t'
    case 'comma': return ','
    case 'dash': return ' - '
    case 'colon': return ': '
    case 'custom': return custom || '\t'
    default: return detectTermDelimiter(rows)
  }
}

function splitRows(raw: string, option: CardDelimiter, custom: string): string[] {
  switch (option) {
    case 'blank-line': return raw.split(/\r?\n\s*\r?\n/)
    case 'semicolon': return raw.split(';')
    case 'custom': return custom ? raw.split(custom) : raw.split(/\r?\n/)
    case 'newline': return raw.split(/\r?\n/)
    default: return /\r?\n\s*\r?\n/.test(raw) && raw.split(/\r?\n/).length > raw.split(/\r?\n\s*\r?\n/).length * 1.5
      ? raw.split(/\r?\n\s*\r?\n/)
      : raw.split(/\r?\n/)
  }
}

/**
 * Turns pasted text into cards. Handles tab/comma/dash/colon separated rows,
 * `Q:`/`A:` blocks, JSON exports, and CSV — auto-detecting unless told otherwise.
 */
export function parseCards(raw: string, options: ParseOptions = {}): ParsedCard[] {
  if (!raw.trim()) return []

  const {
    termDelimiter = 'auto',
    cardDelimiter = 'auto',
    customTerm = '',
    customCard = '',
  } = options

  if (termDelimiter === 'auto' && cardDelimiter === 'auto') {
    const json = parseJson(raw)
    if (json) return json
    const qa = parseQaBlocks(raw)
    if (qa) return qa
  }

  const rows = splitRows(raw, cardDelimiter, customCard)
    .map(row => stripNumbering(row.trim()))
    .filter(Boolean)
  if (!rows.length) return []

  const delimiter = resolveTermDelimiter(termDelimiter, customTerm, rows)
  const cards: ParsedCard[] = []

  for (const row of rows) {
    let term = ''
    let definition = ''

    if (delimiter === ',' && row.includes('"')) {
      const [first, ...rest] = splitCsvLine(row)
      term = first ?? ''
      definition = rest.join(', ')
    } else {
      const index = row.indexOf(delimiter)
      if (index === -1) {
        // Fall back to the first run of whitespace so a stray row isn't lost.
        const match = row.match(/^(.+?)\s{2,}(.+)$/)
        if (!match) continue
        term = match[1]
        definition = match[2]
      } else {
        term = row.slice(0, index)
        definition = row.slice(index + delimiter.length)
      }
    }

    term = clean(term)
    definition = clean(definition)
    if (term && definition) cards.push({ term, definition })
  }

  return cards
}

export function toCsv(cards: StudyCard[]): string {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  return cards.map(card => `${escape(card.term)},${escape(card.definition)}`).join('\n')
}
