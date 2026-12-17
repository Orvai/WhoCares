import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import samples from '../fixtures/snapshots.json' with { type: 'json' }
import { initialState, step } from '../src/compare.ts'
import { example, gallery } from '../src/fixtures.ts'
import { present } from '../src/present.ts'
import { describe } from '../src/report/copy.ts'
import { digest, interactiveReport, island, staticReport } from '../src/report/html.ts'
import { markdown } from '../src/report/markdown.ts'

const rawFields = /(?:profileKey|scopeKey|scheduleKey|scanId|00000000000000[0-9a-f]{2})/
const unsafe = /(?:\son\w+=|<iframe|<form|<embed|<object|<img|<link|@import|url\(|\b(?:fetch|eval)\(|innerHTML|localStorage|sessionStorage)/i
const payload = /<script type="application\/json" id="payload">([^<]+)<\/script>/

for (const locale of ['en', 'he'] as const) {
  test(locale + ' · only display facts reach the page or summary, including hidden details', () => {
    for (const id of gallery) {
      const result = example(id)
      const view = present(result, locale)
      const copy = describe(view)
      const html = staticReport(view)
      const text = markdown(view)
      assert.equal(html, staticReport(present(example(id), locale)))
      assert.doesNotMatch(html + text + island(view), rawFields)
      assert.doesNotMatch(html, unsafe)
      assert.doesNotMatch(html, /<script|https?:|undefined|\bNaN\b/)
      assert.doesNotMatch(text, /https?:|undefined|\bNaN\b|<[^>]+>/)
      assert.match(html, /script-src 'none'/)
      assert.match(html, /connect-src 'none'/)
      assert.equal(html.match(/<h1>/g)?.length, 1)
      for (const target of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="' + target[1] + '"'))
      assert.equal((html.match(/<article /g) ?? []).length, result.changes.length)
      for (const message of [copy.title, copy.headline, copy.coverage, ...copy.notices]) {
        assert.ok(text.includes(message), id)
        assert.ok(html.includes(message), id)
      }
      for (const item of view.changes.slice(0, 3)) {
        const card = copy.decision(item)
        for (const message of [card.heading, card.before, card.after, card.effect, card.instruction]) {
          assert.ok(html.includes(message) && text.includes(message), id)
        }
      }
    }
  })
  test(locale + ' · interactive page uses the same reviewed script and changes only the presentation island', () => {
    const [hero, recovery] = (['hero', 'recover'] as const).map(id => {
      const view = present(example(id), locale)
      const html = interactiveReport(view)
      const data = html.match(payload)![1]
      assert.deepEqual(JSON.parse(data), view)
      assert.doesNotMatch(html, rawFields)
      assert.doesNotMatch(html, unsafe)
      assert.doesNotMatch(data, /[<>&]|Do not change|בלי לשנות/)
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
      assert.equal(scripts.length, 1)
      assert.ok(html.includes("script-src 'sha256-" + digest(scripts[0][1]) + "';"))
      assert.match(html, /connect-src 'none'/)
      return { data, masked: html.replace(payload, '[PAYLOAD]') }
    })
    assert.notEqual(hero.data, recovery.data)
    assert.equal(hero.masked, recovery.masked)
    for (const report of [hero, recovery]) {
      console.log(locale + ' · masked SHA-256 ' + createHash('sha256').update(report.masked).digest('hex'))
    }
    const changed = present(example('hero'), locale)
    changed.compared = 4
    assert.throws(() => interactiveReport(changed), /Unapproved/)
    assert.throws(() => interactiveReport(present(example('first'), locale)))
  })
}

test('permission, task and recovery copy preserve uncertainty across distinct observations', () => {
  const view = present(example('hero'), 'en')
  assert.equal(view.areas.find(a => a.domain === 'sharing')!.previous, samples.base.capturedAt)
  const report = markdown(view)
  assert.match(report, /3 of 4 areas compared/)
  assert.match(report, /couldn’t check sharing/)
  assert.match(report, /can’t tell whether any email was sent/)
  assert.match(report, /Partial sample/)
  assert.match(report, /Delivery — Unconfirmed/)
  const recovery = markdown(present(example('recover'), 'en'))
  assert.match(recovery, /Sharing is visible again/)
  assert.match(recovery, /couldn’t verify sharing on 3 Mar/)
  assert.match(recovery, /Sharing · Compared with 2 Mar/)
  assert.match(recovery, /Background tasks, Permissions, Memory · Compared with 3 Mar/)
  assert.match(recovery, /Standing permission/)
  assert.match(recovery, /Paused/)
})

test('a failed or incomparable scan never reports equality, and an empty inventory does not imply deletion', () => {
  for (const id of ['first', 'after-expiry', 'failure'] as const) {
    const view = present(example(id), 'en')
    assert.doesNotMatch(markdown(view) + staticReport(view), /No changes|0 changes/)
  }
  assert.doesNotMatch(markdown(present(example('after-expiry'), 'en')), /first check/i)
  const empty = markdown(present(example('confirmed-empty'), 'en'))
  assert.match(empty, /No longer visible/)
  assert.doesNotMatch(empty, /deleted|revoked/)
  const scope = markdown(present(example('separate-scope'), 'en'))
  assert.doesNotMatch(scope, /Ask every time|Mail sending/)
})

test('restricted aliases stay in the demo partition, including when keys are reused', () => {
  for (const sample of [samples.differentOwner, samples.differentHost]) {
    const { result } = step(initialState(), JSON.stringify(sample))
    const text = markdown(present(result, 'en'))
    assert.doesNotMatch(text, /Morning brief|Mail sending|Shared report/)
  }
  const rejected = step(initialState(), '{}')
  assert.throws(() => present(rejected.result, 'en'))
})

test('a script delimiter in a corrupted view cannot terminate its data island or execute', () => {
  const view = present(example('hero'), 'en')
  Object.assign(view, { injected: '</script><img src=x>&' })
  assert.doesNotMatch(island(view), /[<>&]/)
  assert.throws(() => interactiveReport(view))
  assert.doesNotMatch(staticReport(view), /<img|<\/script>/)
})

test('the 122-item gallery example reveals all decisions on demand in a stable order', () => {
  const html = staticReport(present(example('stress'), 'en'))
  assert.equal(html.split('Show all 122 changes')[0].match(/<article /g)?.length, 3)
  assert.equal(html.match(/<article /g)?.length, 122)
  assert.ok(html.includes('An unusually long example name'))
  assert.ok(html.indexOf('Sending email now') < html.indexOf('Morning brief is paused'))
})
