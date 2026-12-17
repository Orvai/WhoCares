import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Locale, View } from '../present.ts'
import { bootstrap, approved } from './interactive.ts'
import { describe } from './copy.ts'
import { reportTree, type Branch } from './tree.ts'

const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8')
export const digest = (s: string) => createHash('sha256').update(s).digest('base64')

export function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function html(node: Branch | string): string {
  if (typeof node === 'string') return escape(node)
  const attributes = Object.entries(node.attrs).map(([k, v]) => ' ' + k + '="' + escape(v) + '"').join('')
  return '<' + node.tag + attributes + '>' + node.children.map(html).join('') + '</' + node.tag + '>'
}

export function page(locale: Locale, title: string, body: string, script?: string) {
  const permission = script ? "'sha256-" + digest(script) + "'" : "'none'"
  const csp = "default-src 'none'; script-src " + permission + "; style-src 'unsafe-inline'; connect-src 'none'; img-src 'none'; font-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"
  return '<!doctype html>\n<html lang="' + locale + '" dir="' + (locale === 'he' ? 'rtl' : 'ltr') + '">' +
    '<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + csp + '">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>AI Doctor · ' + escape(title) +
    '</title><style>' + css + '</style></head>\n<body>' + body +
    (script ? '<script>' + script + '</script>' : '') + '</body></html>\n'
}

export function staticReport(view: View): string {
  const copy = describe(view)
  return page(view.locale, copy.title, reportTree(view, copy, false).map(html).join('\n'))
}

export function island(view: View) {
  return JSON.stringify(view).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')
}

export function interactiveReport(view: View): string {
  const data = island(view)
  if (!approved[view.locale].includes(digest(data))) throw new Error('Unapproved synthetic preview')
  const fallback = view.locale === 'he'
    ? 'התצוגה האינטראקטיבית לא זמינה. אפשר לפתוח את הדוח הרגיל בעברית בגלריה המקומית או לקרוא את קובץ ה־Markdown המתאים.'
    : 'Interactive preview unavailable. Open the corresponding script-free report in the local gallery or read its Markdown file.'
  return page(view.locale, 'Instinct · Demo',
    '<main id="fallback"><h1>AI Doctor</h1><p>' + fallback + '</p></main>' +
    '<script type="application/json" id="payload">' + data + '</script>', bootstrap(view.locale))
}
