import assert from 'node:assert/strict'
import test from 'node:test'
import snapshots from '../fixtures/snapshots.json' with { type: 'json' }
import scenarios from '../fixtures/scenarios.json' with { type: 'json' }
import { domains, parseSnapshot, type Snapshot } from '../src/contract.ts'
import { initialState, step, type State } from '../src/compare.ts'

const fixtures: Record<string, { scanId: string, capturedAt: string }> = snapshots
function byIdentity(a: { domain: string, key: string | null }, b: typeof a) {
  return (a.domain + a.key).localeCompare(b.domain + b.key)
}

for (const { id, sequence, expectedFinal: expected } of scenarios) {
  test(`scenario • ${id}`, () => {
    let state = initialState()
    const steps = sequence.map(name => {
      const next = step(state, JSON.stringify(fixtures[name]))
      if (next.result.mode === 'reject' || next.result.mode === 'replay') assert.equal(next.state, state)
      state = next.state
      return next.result
    })
    const result = steps.at(-1)!
    const references = Object.entries(expected.comparedAgainst)
    assert.equal(result.mode, expected.mode)
    assert.deepEqual(result.comparedAgainst, Object.fromEntries(
      references.map(([domain, name]) => [domain, fixtures[name].scanId])
    ))
    for (const [domain, name] of references) {
      assert.equal(result.lastComplete[domain as keyof typeof result.lastComplete], fixtures[name].capturedAt)
    }
    assert.equal(result.compatibleDomainCount, references.length)
    assert.deepEqual(result.changes.toSorted(byIdentity), expected.changes.toSorted(byIdentity))
    assert.deepEqual(result.inventoryGaps.toSorted(), expected.inventoryGaps.toSorted())
    for (const flag of expected.flags) assert.ok(result.flags.includes(flag), flag)
    if (expected.mode === 'replay') assert.deepEqual(result.original, steps.at(-2))
    if (expected.mode === 'reject' || expected.mode === 'replay') assert.equal(result.current, undefined)
    else assert.equal(result.current?.domains.runs.status, expected.mode === 'unverified' ? 'failed' : 'partial')
  })
}

function fixture(name: keyof typeof snapshots): Snapshot {
  return parseSnapshot(JSON.stringify(snapshots[name]))
}
function apply(state: State, scan: Snapshot) {
  return step(state, JSON.stringify(scan))
}
const first = apply(initialState(), fixture('base')).state

test('a later report and a caller mutation cannot change the result of a canonical replay', () => {
  const { result, state } = apply(first, fixture('changed'))
  const original = structuredClone(result)
  result.current!.domains.grants.data![0].approval = 'ask_each'
  result.changes.pop()
  const newer = apply(state, fixture('restored'))
  assert.deepEqual(newer.result.changes, [])
  const permuted = fixture('changed')
  permuted.domains.schedules.data!.reverse()
  const raw = JSON.stringify(Object.fromEntries(Object.entries(permuted).reverse()), null, 2)
  const replay = step(newer.state, raw)
  assert.equal(replay.state, newer.state)
  assert.deepEqual(replay.result.original, original)
})

test('discarding a failed render leaves every baseline and gap untouched', () => {
  const candidate = apply(first, fixture('changed'))
  assert.notEqual(candidate.state, first)
  const retry = apply(first, fixture('restored')).result
  assert.deepEqual(retry.gapSince, {})
  assert.equal(retry.changes.length, 2)
  assert.equal(retry.compatibleDomainCount, domains.length)
})

test('two missed checks keep the first gap date and the last complete endpoint per source', () => {
  const one = apply(first, fixture('changed'))
  assert.equal(one.result.lastComplete.sharing, snapshots.base.capturedAt)
  const outage = fixture('allFailed')
  outage.capturedAt = '2026-03-03T10:00:00Z'
  const two = apply(one.state, outage)
  const { gapSince, lastComplete, conditions, changes } = apply(two.state, fixture('restored')).result
  assert.equal(gapSince.sharing, snapshots.changed.capturedAt)
  assert.equal(gapSince.grants, outage.capturedAt)
  assert.equal(lastComplete.sharing, snapshots.base.capturedAt)
  assert.equal(lastComplete.grants, snapshots.changed.capturedAt)
  assert.deepEqual(changes, [])
  assert.deepEqual(conditions, one.result.conditions)
  assert.equal(conditions.persistentGrants.length, 1)
  assert.equal(conditions.pausedPersonal.length, 1)
})

test('a failed attempt cannot extend the 30-day observation horizon', () => {
  const outage = fixture('allFailed')
  outage.capturedAt = '2026-04-01T08:59:59Z'
  const failed = apply(first, outage)
  assert.equal(failed.result.lastComplete.sharing, snapshots.base.capturedAt)
  const retry = fixture('restored')
  retry.capturedAt = '2026-04-01T09:00:00Z'
  const result = apply(failed.state, retry).result
  assert.equal(result.mode, 'initial')
  assert.ok(result.flags.includes('prior_expired'))
  assert.ok(!result.flags.some(flag => flag.endsWith('_new_baseline')))
  assert.deepEqual(result.lastComplete, {})
  assert.deepEqual(result.changes, [])
})

test('only the incomplete source expires when other inventories were rechecked', () => {
  const interrupted = apply(first, fixture('changed'))
  const retry = fixture('restored')
  retry.capturedAt = '2026-04-01T10:00:00Z'
  const result = apply(interrupted.state, retry).result
  assert.ok(result.flags.includes('prior_expired'))
  assert.equal(result.lastComplete.sharing, undefined)
  assert.equal(result.gapSince.sharing, undefined)
  assert.equal(result.compatibleDomainCount, 3)
})

test('a cached comparison cannot replay its expired baseline through a newer scan', () => {
  const changed = fixture('changed')
  const second = apply(first, changed)
  const failed = fixture('allFailed')
  failed.capturedAt = '2026-04-01T09:00:00Z'
  const { state } = apply(second.state, failed)
  const replay = apply(state, changed)
  assert.equal(replay.state, state)
  assert.equal(replay.result.mode, 'reject')
  assert.deepEqual(replay.result.flags, ['prior_expired'])
  assert.equal(replay.result.original, undefined)
  assert.ok(!JSON.stringify([...state.values()]).includes(snapshots.base.scanId))
  const recovery = fixture('restored')
  recovery.capturedAt = '2026-04-01T10:00:00Z'
  const result = apply(state, recovery).result
  assert.equal(result.comparedAgainst.grants, changed.scanId)
  assert.equal(result.comparedAgainst.sharing, undefined)
  assert.equal(result.gapSince.grants, failed.capturedAt)
})

test('a first complete list after a failed first scan establishes the same scope', () => {
  const initialFailure = apply(initialState(), fixture('allFailed'))
  const result = apply(initialFailure.state, fixture('restored')).result
  assert.equal(result.mode, 'initial')
  assert.ok(!result.flags.some(flag => flag.endsWith('_new_baseline')))
  assert.deepEqual(result.changes, [])
})

test('returning to a scope skips incompatible observations without exposing their values', () => {
  const other = apply(first, fixture('newScope'))
  assert.equal(other.result.lastComplete.grants, undefined)
  const restored = apply(other.state, fixture('unchangedNext')).result
  assert.equal(restored.comparedAgainst.grants, snapshots.base.scanId)
  assert.equal(restored.gapSince.grants, snapshots.newScope.capturedAt)
  assert.deepEqual(restored.changes, [])
})

test('a failed read cannot hide a scope or interpretation change on recovery', () => {
  const newScope = fixture('newScope')
  const outage = fixture('allFailed')
  outage.domains.grants.scopeKey = newScope.domains.grants.scopeKey
  outage.rulesVersion = newScope.rulesVersion = 2
  newScope.capturedAt = '2026-03-04T09:00:00Z'
  const result = apply(apply(first, outage).state, newScope).result
  assert.ok(result.flags.includes('grants_new_baseline'))
  assert.ok(result.flags.includes('rules_changed'))
  assert.equal(result.lastComplete.grants, undefined)
  assert.equal(result.comparedAgainst.sharing, snapshots.base.scanId)
  assert.deepEqual(result.changes, [])
})

test('scan IDs are partitioned by owner and platform before replay lookup', () => {
  for (const scan of [fixture('differentOwner'), fixture('differentHost')]) {
    scan.scanId = snapshots.base.scanId
    const other = apply(first, scan)
    assert.equal(other.result.mode, 'initial')
    assert.deepEqual(other.result.lastComplete, {})
    assert.equal(apply(other.state, fixture('changed')).result.changes.length, 2)
  }
})

test('unknowns on either endpoint suppress only the unverifiable fields', () => {
  for (const side of ['left', 'right', 'both']) {
    const left = fixture('base')
    const right = fixture('multiField')
    for (const scan of side === 'both' ? [left, right] : [side === 'left' ? left : right]) {
      Object.assign(scan.domains.schedules.data![0], { owner: 'unknown', cadence: 'unknown' })
    }
    const result = apply(apply(initialState(), left).state, right).result
    assert.ok(result.flags.includes('owner_unverified'))
    assert.ok(result.flags.includes('cadence_unverified'))
    assert.equal(result.compatibleDomainCount, 4)
    assert.deepEqual(result.changes.map(c => c.fields), [{ state: ['enabled', 'paused'] }])
  }
})

test('priorities and ties are independent of array ordering, with all groups retained', () => {
  const scan = fixture('changed')
  scan.domains.sharing = fixture('widerAudience').domains.sharing
  scan.domains.memory = fixture('growth').domains.memory
  scan.domains.schedules.data![1].cadence = 'daily'
  const grants = scan.domains.grants.data!
  grants.push({ key: '0000000000000002', operation: 'write', approval: 'persistent' })
  const result = apply(first, scan).result
  grants.reverse()
  scan.domains.schedules.data!.reverse()
  assert.deepEqual(apply(first, scan).result, result)
  assert.deepEqual(result.changes.map(c => c.domain), [
    'grants', 'grants', 'sharing', 'schedules', 'schedules', 'memory'
  ])
  assert.equal(result.changes[0].key, grants[0].key)
  assert.equal(result.changes[3].key, scan.domains.schedules.data![1].key)
})

test('explicit field pairs reverse without collapsing an observed return to the original value', () => {
  const forward = apply(first, fixture('multiField'))
  const back = apply(forward.state, fixture('unchangedNext')).result
  assert.deepEqual(back.changes[0].fields, { state: ['paused', 'enabled'], cadence: ['weekly', 'daily'] })
  assert.deepEqual(apply(first, fixture('unchangedNext')).result.changes, [])
})

test('zero bytes, large integer counts and absent records stay distinct', () => {
  const scan = fixture('growth')
  scan.domains.memory.data = { bytes: 0, files: Number.MAX_SAFE_INTEGER }
  const result = apply(first, scan).result
  assert.deepEqual(result.changes[0].fields, { bytes: [196608, 0], files: [32, Number.MAX_SAFE_INTEGER] })
})

test('equivalent integer encodings replay the same counts', () => {
  const scan = fixture('base')
  scan.domains.memory.data = { bytes: 0, files: 1 }
  const raw = JSON.stringify(scan)
  const { state } = step(initialState(), raw)
  const replay = step(state, raw.replace('"bytes":0,"files":1', '"bytes":-0,"files":1.0'))
  assert.equal(replay.result.mode, 'replay')
})

test('sample evidence keeps each stage independent and selects by instant, ignoring orphans', () => {
  const scan = fixture('changed')
  const records = scan.domains.runs.data!.records
  const [run] = records
  records.push(
    { ...run, key: '0000000000000004', startedAt: '2026-03-02T08:10:00Z', check: 'blocked' },
    { ...run, key: '0000000000000005', startedAt: '2026-03-02T08:20:00Z', scheduleKey: '0000000000009999' },
    { ...run, key: '0000000000000006', check: 'no_action', delivery: 'not_required', startedAt: '2026-03-02T07:10:00Z' }
  )
  const result = apply(first, scan).result
  assert.deepEqual(Object.values(result.latestBySchedule), [records[1]])
  assert.equal(result.latestBySchedule[run.scheduleKey].technical, 'succeeded')
  assert.equal(result.latestBySchedule[run.scheduleKey].delivery, 'unknown')
  assert.equal(result.changes.length, 2)
  assert.deepEqual(apply(first, fixture('empty')).result.latestBySchedule, {})
})

test('simultaneous conflicting attempts cannot imply a confirmed outcome by key order', () => {
  const scan = fixture('changed')
  const records = scan.domains.runs.data!.records
  const [run] = records
  run.delivery = 'confirmed'
  records.push({ ...run, key: 'ffffffffffffffff', check: 'blocked', delivery: 'failed' })
  const result = apply(first, scan).result
  assert.deepEqual(result.latestBySchedule[run.scheduleKey], {
    startedAt: run.startedAt, technical: 'succeeded', check: 'unknown', delivery: 'unknown'
  })
  assert.ok(result.flags.includes('delivery_unknown'))
  assert.equal(result.current!.domains.runs.data!.records[0].delivery, 'confirmed')
  records.reverse()
  assert.deepEqual(apply(first, scan).result, result)
})

test('frequent system activity cannot stand in for an unobserved weekly personal task', () => {
  const scan = fixture('multiField')
  const [personal, system] = scan.domains.schedules.data!
  const sample = scan.domains.runs.data!
  sample.records = Array.from({ length: 50 }, (_, index) => ({
    ...sample.records[0], key: index.toString(16).padStart(16, '0'), scheduleKey: system.key,
    startedAt: `2026-03-02T08:${String(index).padStart(2, '0')}:00Z`,
    check: 'no_action', delivery: 'not_required'
  }))
  const result = apply(first, scan).result
  assert.equal(result.latestBySchedule[personal.key], undefined)
  assert.equal(result.latestBySchedule[system.key].check, 'no_action')
  assert.equal(result.latestBySchedule[system.key].delivery, 'not_required')
  assert.equal(result.latestBySchedule[system.key].startedAt, '2026-03-02T08:49:00Z')
  assert.ok(!result.flags.includes('delivery_unknown'))
})
