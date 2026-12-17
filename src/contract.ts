import schema from '../contract/snapshot.schema.json' with { type: 'json' }

export const domains = ['schedules', 'grants', 'sharing', 'memory'] as const
export type Domain = typeof domains[number]

export type Schedule = {
  key: string
  state: 'enabled' | 'paused'
  owner: 'personal' | 'system' | 'unknown'
  cadence: 'hourly' | 'daily' | 'weekly' | 'one_off' | 'other' | 'unknown'
}

export type Grant = {
  key: string
  operation: 'read' | 'write' | 'send'
  approval: 'ask_each' | 'persistent'
}

export type Sharing = { key: string, audience: 'private' | 'restricted' | 'link' }
export type Memory = { files: number, bytes: number }
export type Run = {
  key: string
  scheduleKey: string
  startedAt: string
  technical: 'succeeded' | 'failed' | 'pending' | 'unknown'
  check: 'completed' | 'no_action' | 'blocked' | 'unknown'
  delivery: 'confirmed' | 'sent' | 'failed' | 'not_required' | 'unknown'
}
export type RunSample = { from: string, to: string, records: Run[] }

export type Source<T> = { scopeKey: string } & (
  | { status: 'complete', reason: 'none', data: T }
  | { status: 'partial', reason: 'capped' | 'unstable' | 'missing_fields', data: T | null }
  | { status: 'unavailable', reason: 'denied' | 'unsupported', data: null }
  | { status: 'not_tested', reason: 'skipped', data: null }
  | { status: 'failed', reason: 'timeout' | 'read_error', data: null }
)
export type Status = Source<unknown>['status']
export type Reason = Source<unknown>['reason']
export type Snapshot = {
  schemaVersion: 1
  rulesVersion: number
  platform: 'muse' | 'dot' | 'duet' | 'instinct'
  profileKey: string
  scanId: string
  capturedAt: string
  domains: {
    schedules: Source<Schedule[]>
    grants: Source<Grant[]>
    sharing: Source<Sharing[]>
    memory: Source<Memory>
    runs: Source<RunSample>
  }
}

export class ValidationError extends Error {
  readonly code: 'schema' | 'duplicate_resource' | 'window'
  constructor(code: ValidationError['code'] = 'schema') {
    super('Snapshot rejected')
    this.name = 'ValidationError'
    this.code = code
  }
}

// JSON.parse discards duplicate names and may round fractional literals to integers.
// Inspect just those tokens and bound nesting before the native parser checks the
// complete grammar. A v1 snapshot with every array full has < 270k non-space tokens.
function readJson(raw: string): unknown {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 2 * 1024 * 1024) throw new ValidationError()
  const tokens = /[ \t\r\n]+|"(?:[^"\\]|\\.)*"(?:[ \t\r\n]*:)?|(-?\d+(?:\.(\d+))?)(?:[eE]([+-]?\d+))?|true|false|null|[{}[\],:]/gy
  const scopes: Set<string>[] = []
  let budget = 300_000
  while (tokens.lastIndex < raw.length) {
    const match = tokens.exec(raw)
    if (!match) throw new ValidationError()
    const [token, mantissa, fraction = '', exponent = '0'] = match
    if (/^\s/.test(token)) continue
    if (--budget < 0) throw new ValidationError()
    if (token === '{' || token === '[') {
      if (scopes.length >= 12) throw new ValidationError()
      scopes.push(new Set())
    } else if (token === '}' || token === ']') {
      scopes.pop()
    } else if (token.startsWith('"') && token.endsWith(':')) {
      const names = scopes.at(-1)
      const name: string = JSON.parse(token.slice(0, -1))
      if (!names || names.has(name)) throw new ValidationError()
      names.add(name)
    } else if (mantissa) {
      // Any nonzero digit after the shifted decimal point violates v1.
      const places = fraction.length - Number(exponent)
      if (!Number.isSafeInteger(Number(token)) ||
          (places > 0 && /[1-9]/.test(mantissa.replace('.', '').slice(-places)))) throw new ValidationError()
    }
  }
  return JSON.parse(raw)
}

type Test = (value: unknown) => boolean
type Rule = {
  type?: string, format?: string, const?: number | string, enum?: string[], pattern?: string
  minimum?: number, maximum?: number, maxItems?: number, items?: Rule
  properties?: Record<string, Rule>, required?: string[], additionalProperties?: boolean
  not?: Rule, oneOf?: Rule[], anyOf?: Rule[]
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function utc(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString().replace('.000Z', 'Z') === value
}

// Compile only the vocabulary in the bundled v1 schema. An unsupported new
// keyword must fail at startup instead of silently weakening validation.
function compile(rule: Rule): Test {
  const tests = Object.keys(rule).map((keyword): Test => {
    switch (keyword) {
      case '$schema':
      case 'title': return () => true
      case 'type':
        switch (rule.type) {
          case 'null': return value => value === null
          case 'object': return isObject
          case 'array': return Array.isArray
          case 'integer': return Number.isSafeInteger
          case 'string': return value => typeof value === 'string'
        }
        break
      case 'const': return value => value === rule.const
      case 'minimum': return value => typeof value === 'number' && value >= rule.minimum!
      case 'maximum': return value => typeof value === 'number' && value <= rule.maximum!
      case 'enum': return value => typeof value === 'string' && rule.enum!.includes(value)
      case 'pattern': {
        const pattern = new RegExp(rule.pattern!)
        return value => typeof value === 'string' && pattern.test(value)
      }
      case 'format':
        if (rule.format === 'date-time') return utc
        break
      case 'maxItems': return value => Array.isArray(value) && value.length <= rule.maxItems!
      case 'items': {
        const check = compile(rule.items!)
        return value => Array.isArray(value) && value.every(check)
      }
      case 'properties': {
        const fields = Object.entries(rule.properties!).map(([key, child]) => [key, compile(child)] as const)
        return value => isObject(value) && fields.every(([key, check]) => !Object.hasOwn(value, key) || check(value[key]))
      }
      case 'required': return value => isObject(value) && rule.required!.every(key => Object.hasOwn(value, key))
      case 'additionalProperties':
        if (rule.additionalProperties === false && rule.properties) {
          const allowed = new Set(Object.keys(rule.properties))
          return value => isObject(value) && Object.keys(value).every(key => allowed.has(key))
        }
        break
      case 'not': {
        const check = compile(rule.not!)
        return value => !check(value)
      }
      case 'oneOf': {
        const options = rule.oneOf!.map(compile)
        return value => options.filter(check => check(value)).length === 1
      }
      case 'anyOf': {
        const options = rule.anyOf!.map(compile)
        return value => options.some(check => check(value))
      }
    }
    throw new Error('Unsupported snapshot schema rule')
  })
  return value => tests.every(check => check(value))
}

const matchesSchema = compile(schema)

function unique(records: { key: string }[] | null) {
  if (records && new Set(records.map(record => record.key)).size !== records.length) {
    throw new ValidationError('duplicate_resource')
  }
}

export function parseSnapshot(raw: string): Snapshot {
  let parsed: unknown
  try {
    parsed = readJson(raw)
  } catch {
    // Syntax errors from the native parser can include private input.
    throw new ValidationError()
  }
  if (!matchesSchema(parsed)) throw new ValidationError()
  const snapshot = parsed as Snapshot
  const { schedules, grants, sharing, runs, memory } = snapshot.domains
  // Signed zero has no separate meaning for counts. Normalize it for every
  // consumer, including callers that validate snapshots without a comparison.
  if (memory.data?.files === 0) memory.data.files = 0
  if (memory.data?.bytes === 0) memory.data.bytes = 0
  unique(schedules.data)
  unique(grants.data)
  unique(sharing.data)
  if (runs.data) {
    const { from, to, records } = runs.data
    unique(records)
    // All times have already been checked as fixed-width UTC seconds.
    if (from >= to || to > snapshot.capturedAt || records.some(run => run.startedAt < from || run.startedAt >= to)) {
      throw new ValidationError('window')
    }
  }
  return snapshot
}
