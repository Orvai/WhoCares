import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rmdir, unlink, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import axe from 'axe-core'
import { chromium, type Page } from 'playwright'
import { gallery } from '../src/fixtures.ts'
import type { View } from '../src/present.ts'

const instructions = {
  en: [
    'Show my current approval settings for sending email. Do not change them.',
    'Show which personal schedules are paused. Do not change them.',
  ],
  he: [
    'הצג את הגדרות האישור הנוכחיות לשליחת דואר בלי לשנות אותן.',
    'הצג אילו משימות אישיות מושהות בלי לשנות אותן.',
  ],
}
type Locale = keyof typeof instructions
const url = (name: string) => pathToFileURL(`dist/${name}.html`).href
const widths = [1440, 768, 390, 320] // 320 CSS pixels also exercises reflow at the equivalent of 1280 / 4.
const errors: string[] = []
let audits = 0

declare global {
  interface Window {
    testClipboard: { writes: string[], finish: (ok: boolean) => void }
  }
}

async function audit(page: Page, name: string) {
  // Inject the local test library through Playwright only after testing the original CSP.
  await page.evaluate(axe.source)
  const failures = await page.evaluate(async () => {
    const results = await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })
    return results.violations.map(v => [v.id, v.nodes.slice(0, 3).map(n => [n.target, n.failureSummary])])
  })
  assert.deepEqual(failures, [], `axe detected violations in ${name}\n${JSON.stringify(failures)}`)
  audits++
}

async function reflow(page: Page, name: string) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    if (root.scrollWidth <= root.clientWidth + 1) return []
    return Array.from(document.querySelectorAll('body *')).filter(node => {
      const box = node.getBoundingClientRect()
      return box.width && (box.right > root.clientWidth + 1 || box.left < -1)
    }).slice(0, 5).map(node => node.tagName + '.' + node.className)
      .concat(`width ${root.scrollWidth} at ${root.clientWidth}px`)
  })
  assert.deepEqual(overflow, [], `${name} overflowed · ${overflow.join(', ')}`)
}

async function inspect(page: Page, name: string, lang: Locale) {
  await page.goto(url(name))
  await page.locator('#coverage').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), lang, name)
  assert.equal(await page.locator('html').getAttribute('dir'), lang === 'he' ? 'rtl' : 'ltr', name)
  assert.equal(await page.locator('h1').count(), 1, name)
  for (const id of ['review', 'tasks', 'access']) {
    assert.equal(await page.locator(`nav a[href="#${id}"]`).count(), 1, name)
    assert.equal(await page.locator('#' + id).count(), 1, name)
  }
  if (!name.includes('.interactive.')) {
    assert.equal(await page.locator('script').count(), 0, name)
  } else {
    const data: View = JSON.parse(await page.locator('#payload').innerText())
    const hero = name.startsWith('hero.')
    assert.equal(data.compared, hero ? 3 : 4)
    assert.equal(data.changes.length, hero ? 2 : 0)
    const sharing = data.areas.find(area => area.domain === 'sharing')
    assert.equal(sharing?.previous, '2026-03-02T09:00:00Z')
    assert.equal(sharing?.status, hero ? 'unavailable' : 'complete')
    assert.equal(sharing?.gap, hero ? null : '2026-03-03T09:00:00Z')
  }
  if (name.startsWith('stress.')) {
    await page.locator('details').evaluateAll(nodes => nodes.forEach(node => node.setAttribute('open', '')))
    assert.equal(await page.locator('#changes article:visible').count(), 122)
  }
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0])
  if (name.startsWith('hero.')) {
    assert.equal(await page.locator('#changes article').count(), 2)
    assert.match(await page.locator('#coverage').innerText(), /3 of 4|3 מתוך 4/)
    assert.match(await page.locator('#tasks').innerText(), /Unconfirmed|אין אישור מסירה/)
  }
  if (name.startsWith('recover.')) {
    assert.match(await page.locator('h1').innerText(), /Sharing is visible again|אפשר לבדוק שוב את השיתוף/)
    assert.match(await page.locator('.notice').innerText(), /2 Mar.*3 Mar|2 במרץ.*3 במרץ/)
    assert.equal(await page.locator('#changes article').count(), 0)
  }
  for (const width of widths) {
    await page.setViewportSize({ width, height: width <= 390 ? 844 : 960 })
    await reflow(page, name)
    if (['hero.' + lang, 'first.' + lang, 'failure.' + lang].includes(name) && width === 1440) {
      await page.screenshot({ path: 'artifacts/' + name + '.full.png', fullPage: true })
    }
    if (/^(hero|recover)\./.test(name) && [1440, 390].includes(width)) {
      await page.screenshot({ path: `artifacts/${name}.${width}.png` })
    }
  }
}

async function evidence(page: Page) {
  const changes = page.locator('#changes article')
  assert.equal(await changes.count(), 2)
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('a[href^="#"]:focus').count(), 1, 'Expected a keyboard skip link')
  await page.keyboard.press('Enter')
  for (const article of await changes.all()) {
    const summary = article.locator('details > summary').first()
    await summary.press('Enter')
    assert.ok(await article.locator('details[open]').isVisible())
    assert.ok(await summary.evaluate(el => el === document.activeElement))
    await reflow(page, 'Expanded evidence')
    await summary.press('Space')
    assert.equal(await article.locator('details[open]').count(), 0)
  }
  for (const id of ['tasks', 'access', 'review']) {
    await page.locator('nav a[href="#' + id + '"]').press('Enter')
    assert.equal(new URL(page.url()).hash, '#' + id)
    await reflow(page, 'Navigation to ' + id)
  }
}

async function selectAndCopy(page: Page, lang: Locale) {
  const checks = page.locator('#changes input[type=checkbox]')
  const preview = page.locator('#preview')
  const button = page.locator('#copy')
  const status = page.locator('#copy-status')
  const copied = /copied|הועתק/i
  const lines = instructions[lang]
  const both = lines.join('\n')
  assert.equal(await checks.count(), 2)
  assert.equal(await page.locator('input:checked').count(), 0)
  assert.equal(await preview.inputValue(), '')
  assert.ok(await preview.evaluate(el => (el as HTMLTextAreaElement).readOnly))
  await checks.nth(1).press('Space')
  assert.equal(await preview.inputValue(), lines[1])
  await checks.nth(0).press('Space')
  assert.equal(await preview.inputValue(), both)
  await checks.nth(1).press('Space')
  assert.equal(await preview.inputValue(), lines[0])
  await checks.nth(1).press('Space')
  assert.deepEqual(await page.evaluate(() => window.testClipboard.writes), [])
  await button.press('Enter')
  assert.doesNotMatch(await status.innerText(), copied)
  assert.deepEqual(await page.evaluate(() => window.testClipboard.writes), [both])
  await page.evaluate(() => window.testClipboard.finish(true))
  await status.filter({ hasText: copied }).waitFor()
  for (const denied of [true, false]) {
    if (!denied) await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await button.click()
    if (denied) await page.evaluate(() => window.testClipboard.finish(false))
    assert.doesNotMatch(await status.innerText(), copied)
    assert.ok((await status.innerText()).trim())
    assert.deepEqual(await preview.evaluate((el: HTMLTextAreaElement) => [
      document.activeElement === el, el.selectionStart, el.selectionEnd, el.value,
    ]), [true, 0, both.length, both])
  }
  assert.deepEqual(await page.evaluate(() => window.testClipboard.writes), [both, both])
  await page.reload()
  await preview.waitFor()
  assert.equal(await preview.inputValue(), '')
  assert.equal(await page.locator('input:checked').count(), 0)
  await checks.first().check() // Leave a selection before swapping reports.
}

async function filters(page: Page, empty: boolean) {
  const coverage = page.locator('#coverage')
  const initial = await coverage.innerText()
  const status = page.locator('#results[aria-live=polite]')
  const groups = new Set<string>()
  for (const filter of ['personal', 'access', 'all']) {
    await page.locator(`#filters button[data-filter="${filter}"]`).press('Enter')
    const visible = page.locator('#changes article:visible')
    const expected = empty ? 0 : filter === 'all' ? 2 : 1
    assert.equal(await visible.count(), expected)
    assert.match(await status.innerText(), new RegExp(`\\b${expected}\\b`))
    if (expected === 1) groups.add(await visible.innerText())
    assert.equal(await coverage.innerText(), initial)
    await reflow(page, filter)
  }
  assert.equal(groups.size, empty ? 0 : 2)
}

async function rejectTampering(page: Page, lang: Locale) {
  const html = await readFile(`dist/hero.interactive.${lang}.html`, 'utf8')
  const payload = html.match(/<script[^>]*\bid=["']payload["'][^>]*>([\s\S]*?)<\/script>/)?.[1]
  assert.ok(payload)
  const data = JSON.parse(payload)
  const key = Object.keys(data)[0]
  const dir = await mkdtemp('artifacts/invalid-')
  const file = dir + '/test.html'
  try {
    for (const bad of [
      JSON.stringify({ ...data, unexpected: 'untrusted' }),
      payload.replace('{', `{${JSON.stringify(key)}:${JSON.stringify(data[key])},`),
      JSON.stringify({ ...data, version: 999 }),
      JSON.stringify({ ...data, platform: 'unknown' }),
    ]) {
      await writeFile(file, html.replace(payload, () => bad))
      await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' })
      assert.ok(await page.locator('#fallback').isVisible())
      assert.equal(await page.locator('#changes article, #copy').count(), 0)
    }
  } finally {
    await unlink(file)
    await rmdir(dir)
  }
}

async function exercise(page: Page, blocked: Page, lang: Locale) {
  const reference = new Map<string, string[]>()
  const text = (p: Page) => Promise.all(['#coverage', '#tasks'].map(id => p.locator(id).innerText()))
  for (const report of gallery) {
    const name = `${report}.${lang}`
    await inspect(blocked, name, lang)
    if (report === 'hero' || report === 'recover') {
      reference.set(report, await text(blocked))
      if (report === 'hero') await evidence(blocked)
      await blocked.goto(url(`${report}.interactive.${lang}`))
      assert.ok(await blocked.locator('#fallback').isVisible())
      assert.equal(await blocked.locator('#changes article').count(), 0)
    }
    await page.goto(url(name))
    if (report !== 'stress') await audit(page, name)
    if (report === 'hero') {
      await page.emulateMedia({ media: 'print' })
      assert.ok((await page.pdf({ format: 'A4' })).length > 1000)
      await page.emulateMedia({ media: 'screen' })
      await page.setViewportSize({ width: 768, height: 960 })
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      await reflow(page, '200% root text')
    }
  }
  for (const report of ['hero', 'recover']) {
    const name = `${report}.interactive.${lang}`
    await inspect(page, name, lang)
    assert.deepEqual(await text(page), reference.get(report), name)
    assert.ok(await page.locator('#fallback').isHidden())
    assert.equal(await page.locator('input:checked').count(), 0)
    assert.equal(await page.locator('#preview').count() ? await page.locator('#preview').inputValue() : '', '')
    await audit(page, name)
    if (report === 'hero') await evidence(page)
    await filters(page, report === 'recover')
    if (report === 'hero') await selectAndCopy(page, lang)
  }
  await rejectTampering(page, lang)
  console.log(`${lang} · ${gallery.length} static and 2 interactive reports at ${widths.join(', ')} px passed`)
}

await mkdir('artifacts', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const pages = []
  for (const javaScriptEnabled of [true, false]) {
    const context = await browser.newContext({ javaScriptEnabled, offline: true, serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: 'dark' })
    context.setDefaultTimeout(5000)
    context.on('request', request => {
      if (!request.url().startsWith('file:') || request.resourceType() !== 'document') errors.push(request.resourceType())
    })
    await context.addInitScript(() => {
      const stub = window.testClipboard = { writes: [] as string[], finish: (_ok: boolean) => {} }
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: (s: string) => new Promise<void>((resolve, reject) => {
          stub.writes.push(s)
          stub.finish = ok => ok ? resolve() : reject(new Error('Clipboard denied'))
        }) },
      })
    })
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(e.name))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    pages.push(page)
  }
  for (const lang of ['en', 'he'] as const) await exercise(pages[0], pages[1], lang)
  assert.deepEqual(errors, [])
  console.log(`Chromium ${browser.version()} · ${audits} axe audits · no subrequests, page or console errors`)

  // Photograph the two actual localized viewports together for visual review.
  const sheet = await browser.newPage({ offline: true, javaScriptEnabled: false })
  for (const width of [390, 1440]) {
    const height = width === 390 ? 844 : 960
    const frames = ['en', 'he'].map(lang =>
      '<iframe title="' + lang + '" width="' + width + '" height="' + height + '" src="../dist/hero.' + lang + '.html"></iframe>')
    const file = 'artifacts/pair.' + width + '.html'
    await writeFile(file, '<!doctype html><meta charset="utf-8"><style>body{margin:0;display:flex;gap:12px;background:#dce5e4}iframe{border:0}</style>' + frames.join(''))
    await sheet.setViewportSize({ width: width * 2 + 12, height })
    await sheet.goto(pathToFileURL(file).href)
    for (const lang of ['en', 'he']) await sheet.frameLocator('iframe[title=' + lang + ']').locator('h1').waitFor()
    await sheet.screenshot({ path: 'artifacts/pair.' + width + '.png' })
  }
} finally {
  await browser.close()
}
