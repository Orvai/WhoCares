// Named, synthetic examples only. There is deliberately no user-supplied path or URL.
import samples from '../fixtures/snapshots.json' with { type: 'json' }
import scenarios from '../fixtures/scenarios.json' with { type: 'json' }
import { initialState, step, type Result } from './compare.ts'

export const gallery = [
  'hero', 'recover', 'first', 'same-facts', 'cap', 'confirmed-empty', 'failure',
  'separate-scope', 'after-expiry', 'unknown-owner', 'shared-link', 'net-counts',
  'newly-visible', 'grouping', 'skip', 'different-rules', 'failed-then-healthy', 'stress'
] as const
export type Example = typeof gallery[number]

function stress() {
  const snapshot = structuredClone(samples.changed)
  for (let i = 0; i < 120; i++) {
    snapshot.domains.schedules.data.push({
      key: (4095 + i).toString(16).padStart(16, '0'),
      owner: 'personal', cadence: 'weekly', state: 'enabled'
    })
  }
  return snapshot
}

export function example(id: Example): Result {
  const sequence = id === 'stress' ? ['base', 'stress'] : scenarios.find(s => s.id === id)?.sequence
  if (!sequence?.length) throw new Error('Unknown example')
  let state = initialState()
  let report: Result | undefined
  for (const name of sequence) {
    const sample = name === 'stress' ? stress() : samples[name as keyof typeof samples]
    const transition = step(state, JSON.stringify(sample))
    state = transition.state
    report = transition.result
  }
  if (!report?.current) throw new Error('Demo input rejected')
  return report
}
