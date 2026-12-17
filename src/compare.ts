import { isDeepStrictEqual } from 'node:util'
import { domains, parseSnapshot, ValidationError } from './contract.ts'
import type { Domain, Grant, Run, Schedule, Sharing, Snapshot } from './contract.ts'

const fields = {
  grants: ['approval', 'operation'],
  schedules: ['state', 'owner', 'cadence'],
  sharing: ['audience'],
  memory: ['files', 'bytes']
} as const
export type Field = typeof fields[Domain][number] | 'presence'
type Value = string | number
export type Change = {
  domain: Domain
  key: string | null
  fields: Partial<Record<Field, [Value, Value]>>
}

type References = Partial<Record<Domain, string>>
type RunEvidence = Pick<Run, 'startedAt' | 'technical' | 'check' | 'delivery'>
export type Result = {
  mode: 'initial' | 'compared' | 'unverified' | 'replay' | 'reject'
  current?: Snapshot
  original?: Result
  comparedAgainst: References  // Eligible scan IDs
  lastComplete: References     // Prior timestamps, even when the current source failed
  gapSince: References         // First missed check between comparable endpoints
  compatibleDomainCount: number
  inventoryGaps: Domain[]
  flags: string[]
  changes: Change[]
  conditions: { persistentGrants: string[], pausedPersonal: string[] }
  latestBySchedule: Record<string, RunEvidence>
}

type Observation = Result & { current: Snapshot }
// A report may reference an older observation that expires before its own scan.
type HistoryEntry = Observation | { current: Snapshot }
export type State = ReadonlyMap<string, readonly HistoryEntry[]>
export function initialState(): State { return new Map() }

function empty(mode: Result['mode'], ...flags: string[]): Result {
  return {
    mode, flags, comparedAgainst: {}, lastComplete: {}, gapSince: {},
    compatibleDomainCount: 0, inventoryGaps: [], changes: [],
    conditions: { persistentGrants: [], pausedPersonal: [] }, latestBySchedule: {}
  }
}

function differences(
  domain: Domain, before: Record<string, Value>, after: Record<string, Value>, flags: Set<string>
): Change['fields'] {
  const pairs: Change['fields'] = {}
  for (const field of fields[domain]) {
    const a = before[field]
    const b = after[field]
    if (a === 'unknown' || b === 'unknown') flags.add(`${field}_unverified`)
    else if (a !== b) pairs[field] = [a, b]
  }
  return pairs
}

type Item = Schedule | Grant | Sharing
type Ranked = { priority: number, change: Change }
const audience = { private: 0, restricted: 1, link: 2 }

function priority(before?: Item, after?: Item): number {
  if (after && 'approval' in after && after.approval === 'persistent' && after.operation !== 'read'
      && !(before && 'approval' in before && before.approval === 'persistent')) return 0
  if (before && 'audience' in before && after && 'audience' in after
      && audience[after.audience] > audience[before.audience]) return 0
  const row = after ?? before
  if (row && 'owner' in row && row.owner === 'system'
      && !(before && 'owner' in before && before.owner === 'personal')) return 2
  return 1
}

function index(scan: Snapshot, domain: Exclude<Domain, 'memory'>): Map<string, Item> {
  const items = new Map<string, Item>()
  for (const row of scan.domains[domain].data ?? []) items.set(row.key, row)
  return items
}

// Called only for two exhaustive observations of the same inventory scope.
function compareInventory(domain: Domain, left: Snapshot, right: Snapshot, flags: Set<string>): Ranked[] {
  if (domain === 'memory') {
    const pairs = differences(domain, left.domains.memory.data!, right.domains.memory.data!, flags)
    if (!Object.keys(pairs).length) return []
    return [{ priority: 3, change: { domain, key: null, fields: pairs } }]
  }

  const previous = index(left, domain)
  const current = index(right, domain)
  const changes: Ranked[] = []
  for (const key of new Set([...previous.keys(), ...current.keys()])) {
    const a = previous.get(key)
    const b = current.get(key)
    let pairs: Change['fields']
    if (!a) pairs = { presence: ['not_observed', 'visible'] }
    else if (!b) pairs = { presence: ['visible', 'no_longer_visible'] }
    else pairs = differences(domain, a, b, flags)
    if (Object.keys(pairs).length) {
      changes.push({ priority: priority(a, b), change: { domain, key, fields: pairs } })
    }
  }
  return changes
}

// These are present observations, including conditions that have not changed.
// The demo adapter guarantees the run sample uses this schedule key namespace.
function observe(result: Observation, flags: Set<string>) {
  const { schedules, grants, runs } = result.current.domains
  if (grants.status === 'complete') {
    for (const grant of grants.data) {
      if (grant.approval === 'persistent') result.conditions.persistentGrants.push(grant.key)
    }
  }
  const observed = new Set<string>()
  for (const task of schedules.data ?? []) {
    observed.add(task.key)
    if (task.owner === 'unknown') flags.add('owner_unverified')
    if (task.cadence === 'unknown') flags.add('cadence_unverified')
    if (schedules.status === 'complete' && task.state === 'paused' && task.owner === 'personal') {
      result.conditions.pausedPersonal.push(task.key)
    }
  }
  for (const run of runs.data?.records ?? []) {
    if (!observed.has(run.scheduleKey)) continue
    const last = result.latestBySchedule[run.scheduleKey]
    if (!last || run.startedAt > last.startedAt) result.latestBySchedule[run.scheduleKey] = run
    else if (run.startedAt === last.startedAt) {
      // Timestamps have only second precision. An opaque key cannot establish
      // which attempt was last. Keep only the stages all tied attempts agree on.
      result.latestBySchedule[run.scheduleKey] = {
        startedAt: run.startedAt,
        technical: last.technical === run.technical ? run.technical : 'unknown',
        check: last.check === run.check ? run.check : 'unknown',
        delivery: last.delivery === run.delivery ? run.delivery : 'unknown'
      }
    }
  }
  if (Object.values(result.latestBySchedule).some(run => run.delivery === 'unknown')) {
    flags.add('delivery_unknown')
  }
}

function order(a: string, b: string) { return a < b ? -1 : a > b ? 1 : 0 }

function compare(history: readonly HistoryEntry[], current: Snapshot, cutoff: number): Observation {
  const result = { ...empty('initial'), current }
  const flags = new Set<string>()
  const ranked: Ranked[] = []
  const previous = history.at(-1)?.current
  if (previous && Date.parse(previous.capturedAt) > cutoff && previous.rulesVersion !== current.rulesVersion) {
    flags.add('rules_changed')
  }

  for (const domain of domains) {
    const source = current.domains[domain]
    const i = history.findLastIndex(({ current: scan }) => {
      const prior = scan.domains[domain]
      return prior.status === 'complete' && prior.scopeKey === source.scopeKey
    })
    const baseline = history[i]?.current
    const expired = baseline && Date.parse(baseline.capturedAt) <= cutoff
    if (expired) flags.add('prior_expired')
    else if (baseline) result.lastComplete[domain] = baseline.capturedAt
    if (source.status !== 'complete') {
      result.inventoryGaps.push(domain)
      continue
    }
    if (expired) continue
    if (!baseline) {
      // A failed read can be the first attempt in a replacement scope.
      if (history.some(({ current: scan }) => Date.parse(scan.capturedAt) > cutoff
          && scan.domains[domain].status === 'complete')) flags.add(`${domain}_new_baseline`)
      continue
    }
    if (baseline.rulesVersion !== current.rulesVersion) flags.add('rules_changed')
    result.comparedAgainst[domain] = baseline.scanId
    if (history[i + 1]) {
      result.gapSince[domain] = history[i + 1].current.capturedAt
      flags.add(`${domain}_resumed`)
    }
    ranked.push(...compareInventory(domain, baseline, current, flags))
  }
  if (Object.keys(result.gapSince).length === domains.length) flags.add('all_inventories_resumed')
  result.compatibleDomainCount = Object.keys(result.comparedAgainst).length
  if (result.compatibleDomainCount) result.mode = 'compared'
  else if (result.inventoryGaps.length === domains.length) result.mode = 'unverified'
  observe(result, flags)
  result.flags = [...flags]
  ranked.sort((a, b) => a.priority - b.priority || order(a.change.domain, b.change.domain)
    || order(a.change.key ?? '', b.change.key ?? ''))
  result.changes = ranked.map(row => row.change)
  return result
}

const lifetime = 30 * 24 * 60 * 60 * 1000

/**
 * Pure transition for trusted fixture sequences. The caller adopts the returned
 * state only after successfully rendering. No durable storage or authentication.
 * A real adapter must independently bind the platform, owner and scope.
 */
export function step(state: State, raw: string): { state: State, result: Result } {
  let current: Snapshot
  try {
    current = parseSnapshot(raw)
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error
    return { state, result: empty('reject', error.code) }
  }
  const { schedules, grants, sharing, runs } = current.domains
  for (const rows of [schedules.data, grants.data, sharing.data, runs.data?.records]) {
    rows?.sort((a, b) => order(a.key, b.key))
  }
  const profile = `${current.platform}:${current.profileKey}`
  const history = state.get(profile) ?? []
  const replay = history.find(item => item.current.scanId === current.scanId)
  if (replay) {
    if (!isDeepStrictEqual(replay.current, current)) return { state, result: empty('reject', 'id_conflict') }
    if (!('mode' in replay)) return { state, result: empty('reject', 'prior_expired') }
    return { state, result: { ...empty('replay', 'reuse_previous_result'), original: structuredClone(replay) } }
  }
  const last = history.at(-1)?.current
  if (last && current.capturedAt <= last.capturedAt) return { state, result: empty('reject', 'stale') }

  // Use each observation's own age. A newer failed attempt cannot extend a baseline.
  const cutoff = Date.parse(current.capturedAt) - lifetime
  const result = compare(history, current, cutoff)
  const fresh: HistoryEntry[] = []
  for (const item of history) {
    if (Date.parse(item.current.capturedAt) <= cutoff) continue
    // Never replay a cached comparison containing expired before-values.
    // Its current facts remain eligible as an independent, newer reference.
    const expired = 'mode' in item && Object.values(item.lastComplete).some(date => Date.parse(date) <= cutoff)
    fresh.push(expired ? { current: item.current } : item)
  }

  const next = new Map(state)
  next.set(profile, [...fresh, structuredClone(result)])
  return { state: next, result }
}
