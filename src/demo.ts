import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { gallery, example, type Example } from './fixtures.ts'
import { present } from './present.ts'
import { interactiveReport, page, staticReport } from './report/html.ts'
import { markdown } from './report/markdown.ts'

const names: Record<Example, [string, string]> = {
  hero: ['Changes since last scan', 'מה השתנה מאז הסריקה הקודמת'],
  recover: ['Sharing restored', 'הגישה לשיתוף חזרה'],
  first: ['First visit', 'ביקור ראשון'],
  'same-facts': ['Unchanged', 'ללא שינוי'],
  cap: ['Partial task list', 'רשימת משימות חלקית'],
  'confirmed-empty': ['Complete empty list', 'רשימה מלאה וריקה'],
  failure: ['All checks failed', 'כל הבדיקות נכשלו'],
  'separate-scope': ['New permission scope', 'שינוי בהיקף ההרשאות'],
  'after-expiry': ['Expired baseline', 'פג תוקף הבדיקה הקודמת'],
  'unknown-owner': ['Unknown ownership', 'בעלות לא ידועה'],
  'shared-link': ['Wider audience', 'הרחבת קהל היעד'],
  'net-counts': ['Memory totals', 'סיכום הזיכרון'],
  'newly-visible': ['Newly visible item', 'פריט שהופיע ברשימה'],
  grouping: ['Two fields, one task', 'שני שדות במשימה אחת'],
  skip: ['Skipped memory check', 'דילוג על בדיקת הזיכרון'],
  'different-rules': ['Updated review rules', 'שינוי בכללי הבדיקה'],
  'failed-then-healthy': ['Recovery after failure', 'התאוששות אחרי כשל'],
  stress: ['Long list and aliases', 'רשימה ארוכה ושמות ארוכים']
}

const files = new Map<string, string>()
const rows = gallery.map(id => {
  const result = example(id)
  const cells = (['en', 'he'] as const).map(locale => {
    const view = present(result, locale)
    const he = locale === 'he'
    const title = names[id][he ? 1 : 0]
    const path = id + '.' + locale
    files.set(path + '.html', staticReport(view))
    files.set(path + '.md', markdown(view))
    const preview = id + '.interactive.' + locale + '.html'
    const enhanced = id === 'hero' || id === 'recover'
    if (enhanced) files.set(preview, interactiveReport(view))
    return '<div lang="' + locale + '" dir="' + (he ? 'rtl' : 'ltr') + '"><h2><a href="' + path +
      '.html">' + title + '</a></h2><a class="jump" href="' + path + '.md">Markdown</a>' +
      (enhanced ? '<a class="jump" href="' + preview + '">Instinct · ' + (he ? 'אינטראקטיבי' : 'Interactive') + '</a>' : '') + '</div>'
  })
  return '<section class="panel">' + cells.join('') + '</section>'
})

files.set('index.html', page('en', 'Demo gallery',
  '<main class="wrap"><div class="intro"><h1>AI Doctor · Demo gallery</h1>' +
  '<p class="lead">Synthetic examples only. Choose a title to open a standalone, script-free report.</p></div>' +
  '<style>section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem;margin-block-end:1rem}' +
  'section .jump{display:inline-flex;margin-inline-end:1rem}section h2 a{display:block;padding-block:.5rem}</style>' +
  rows.join('') + '</main>'))
const hash = (data: string) => createHash('sha256').update(data).digest('hex')
const checksums = [...files.entries()].map(([file, text]) => hash(text) + '  ' + file).sort()
files.set('SHA256SUMS', checksums.join('\n') + '\n')
mkdirSync('dist', { recursive: true })
for (const [file, text] of files) writeFileSync(join('dist', file), text)
console.log('Open dist/hero.en.html or dist/hero.he.html · Full gallery at dist/index.html')

if (process.argv.includes('--examples')) {
  mkdirSync('examples', { recursive: true })
  for (const [file, text] of files) {
    if (/^(hero|recover)\.(he|en)\.html$/.test(file)) writeFileSync(join('examples', file), text)
  }
}
