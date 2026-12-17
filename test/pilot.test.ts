import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import a from '../fixtures/space/sample-A.json' with { type: 'json' }
import b from '../fixtures/space/sample-B.json' with { type: 'json' }
import { parseSnapshot, ValidationError } from '../src/contract.ts'
import { example } from '../src/fixtures.ts'
import { present } from '../src/present.ts'
import { staticReport } from '../src/report/html.ts'

const root = new URL('../', import.meta.url)
function prompt(...args: string[]) {
  return spawnSync(process.execPath, [fileURLToPath(new URL('scripts/muse.ts', root)), ...args],
    { encoding: 'utf8' })
}

for (const locale of ['en', 'he'] as const) {
  test(locale + ' · first question works without a link or an answer key', () => {
    const result = prompt('first', locale)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, readFileSync(new URL(`docs/muse/first.${locale}.txt`, root), 'utf8'))
    assert.doesNotMatch(result.stdout, /https?:\/\/|Cedar 27|[a-f0-9]{40}/i)
  })

  test(locale + ' · committed standalone reports match the current renderer', () => {
    for (const id of ['hero', 'recover'] as const) {
      const actual = readFileSync(new URL(`examples/${id}.${locale}.html`, root), 'utf8')
      assert.ok(actual === staticReport(present(example(id), locale)), 'Run npm run examples and review the diff')
    }
  })
}

test('the question helper rejects paths, custom URLs and extra input', () => {
  for (const args of [['install'], ['first', '../en'], ['link', 'en', 'https://example.invalid']]) {
    const result = prompt(...args)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
  }
})

test('the paired Space examples isolate a count change and lost coverage from v1 history', () => {
  for (const sample of [a, b]) {
    assert.equal(sample.synthetic, true)
    assert.equal(sample.skillInvocation, 'unknown')
    assert.throws(() => parseSnapshot(JSON.stringify(sample)), ValidationError)
  }
  assert.ok(Date.parse(a.capturedAt) < Date.parse(b.capturedAt))
  assert.equal(a.personalScheduleDelta, null)
  assert.equal(b.personalScheduleDelta, b.personalSchedules - a.personalSchedules)
  assert.equal(b.personalScheduleDelta, 1)
  assert.equal(b.systemFeedSchedules, a.systemFeedSchedules)
  assert.deepEqual([a.connectorCoverage, a.confirmedLinks], ['complete', 2])
  assert.deepEqual([b.connectorCoverage, b.confirmedLinks], ['denied', null])
})
