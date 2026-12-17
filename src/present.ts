import samples from '../fixtures/snapshots.json' with { type: 'json' }
import { domains, type Domain, type Grant, type Memory, type Reason, type Run, type Schedule, type Sharing, type Snapshot, type Status } from './contract.ts'
import type { Change, Result } from './compare.ts'

export type Locale = 'en' | 'he'
export type Alias = 'brief' | 'sending' | 'report' | 'long' | number
type Area = {
  domain: Domain
  status: Status
  reason: Reason
  compared: boolean
  previous: string | null
  gap: string | null
  newScope: boolean
}
type Task = Omit<Schedule, 'key'> & {
  alias: Alias
  attempt: Omit<Run, 'key' | 'scheduleKey'> | null
}
export type Decision = Pick<Change, 'domain' | 'fields'> & { alias: Alias, personal: boolean }
export type View = {
  version: 1
  demo: true
  locale: Locale
  platform: Snapshot['platform']
  date: string
  rules: number
  mode: 'initial' | 'compared' | 'unverified'
  areas: Area[]
  compared: number
  changes: Decision[]
  limits: string[]
  tasks: Task[]
  grants: (Omit<Grant, 'key'> & { alias: Alias })[]
  sharing: (Omit<Sharing, 'key'> & { alias: Alias })[]
  memory: Memory | null
  sample: {
    status: Status, reason: Reason, from: string | null, to: string | null
  }
}

// Only this adapter knows the fictional names. Never infer identity from array order.
const aliases: Partial<Record<Domain, Record<string, Alias>>> = {
  schedules: { '0000000000000015': 'brief', '0000000000000fff': 'long' },
  grants: { '000000000000001f': 'sending' },
  sharing: { '0000000000000029': 'report' }
}

export function present(result: Result, locale: Locale): View {
  const { current, mode, comparedAgainst, lastComplete, gapSince, flags } = result
  if (!current || mode === 'reject' || mode === 'replay') throw new Error('No new report')
  const sources = current.domains
  const { runs } = sources
  const areas = domains.map(domain => ({
    domain, status: sources[domain].status, reason: sources[domain].reason,
    compared: Boolean(comparedAgainst[domain]),
    previous: lastComplete[domain] ?? null, gap: gapSince[domain] ?? null,
    newScope: flags.includes(domain + '_new_baseline')
  }))
  const names = new Map<string, Alias>()
  for (const domain of domains) {
    const data = sources[domain].data
    const keys = new Set(Array.isArray(data) ? data.map(item => item.key) : [])
    for (const change of result.changes) if (change.domain === domain && change.key) keys.add(change.key)
    let ordinal = 0
    for (const key of [...keys].sort()) {
      // A replacement scope may reuse a key for an entirely different resource.
      const base = samples.base
      const predefined = current.platform === base.platform && current.profileKey === base.profileKey &&
        sources[domain].scopeKey === base.domains[domain].scopeKey && aliases[domain]?.[key]
      names.set(domain + key, predefined || ++ordinal)
    }
  }
  const alias = (domain: Domain, key: string | null) => names.get(domain + key) ?? 0
  const personal = new Set(sources.schedules.data?.filter(s => s.owner === 'personal').map(s => s.key))
  return {
    version: 1, demo: true, locale, platform: current.platform, date: current.capturedAt,
    rules: current.rulesVersion, mode, areas, compared: result.compatibleDomainCount,
    changes: result.changes.map(({ domain, key, fields }) => ({
      domain, alias: alias(domain, key), fields,
      personal: domain === 'schedules' && key !== null && personal.has(key)
    })),
    limits: flags.filter(f => ['prior_expired', 'rules_changed', 'owner_unverified', 'cadence_unverified'].includes(f)),
    tasks: (sources.schedules.data ?? []).map(({ key, state, owner, cadence }) => {
      const run = result.latestBySchedule[key]
      const attempt = run ? {
        startedAt: run.startedAt, technical: run.technical, check: run.check, delivery: run.delivery
      } : null
      return { alias: alias('schedules', key), state, owner, cadence, attempt }
    }),
    grants: (sources.grants.data ?? []).map(({ key, approval, operation }) => ({
      alias: alias('grants', key), approval, operation
    })),
    sharing: (sources.sharing.data ?? []).map(({ key, audience }) => ({
      alias: alias('sharing', key), audience
    })),
    memory: sources.memory.data,
    sample: {
      status: runs.status, reason: runs.reason, from: runs.data?.from ?? null, to: runs.data?.to ?? null
    }
  }
}
