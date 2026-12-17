import type { View } from '../present.ts'
import { describe } from './copy.ts'
import { reportTree, type Branch } from './tree.ts'

// Reviewed v1 payload bytes, hero then recovery. A changed payload requires review.
// Checking the entire encoded string also rejects repeated keys before JSON.parse.
export const approved = {
  en: ['LRN/e//4TeOM4kA5UvZ1/cLVqCZt8azERKFTwIc9YNw=', 'WdhEt775RhtAFmnL4FT8+OMuc/m+ynMSLCqLQomZDQ0='],
  he: ['Aq/nSchBBxLWdGycIsfitc2WIourGM3pPGnZhHjezeQ=', 'M/ya3DtwspvVOKwU6Vvf40o20qSjo9NY2r+fuurYi9k=']
}

async function start(digests: string[]) {
  const raw = document.getElementById('payload')!.textContent!
  if (!raw || raw.length > 8192) return
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  if (!digests.includes(btoa(String.fromCharCode(...new Uint8Array(hash))))) return
  const v: View = JSON.parse(raw)
  if (v.version !== 1 || v.demo !== true || document.documentElement.lang !== v.locale) return
  const copy = describe(v)
  const { t } = copy
  function mount(item: Branch | string): Node {
    if (typeof item === 'string') return document.createTextNode(item)
    const el = item.tag === 'svg' || item.tag === 'path'
      ? document.createElementNS('http://www.w3.org/2000/svg', item.tag)
      : document.createElement(item.tag)
    for (const [k, value] of Object.entries(item.attrs)) el.setAttribute(k, value)
    el.append(...item.children.map(mount))
    return el
  }
  const fragment = document.createDocumentFragment()
  fragment.append(...reportTree(v, copy, true).map(mount))
  const filters = [...fragment.querySelectorAll<HTMLButtonElement>('#filters button')]
  const rows = [...fragment.querySelectorAll<HTMLElement>('#changes article')]
  const results = fragment.querySelector<HTMLElement>('#results')!
  for (const button of filters) button.addEventListener('click', () => {
    const filter = button.dataset.filter
    for (const other of filters) other.setAttribute('aria-pressed', String(button === other))
    for (const row of rows) row.hidden = filter !== 'all' && filter !== row.dataset.kind
    const count = rows.filter(row => !row.hidden).length
    results.textContent = count + ' / ' + rows.length + (count ? '' : t(' · No matches for these filters', ' · אין תוצאות לסינון הזה'))
  })
  const inputs = [...fragment.querySelectorAll<HTMLInputElement>('#changes input')]
  if (inputs.length) {
    const preview = fragment.querySelector<HTMLTextAreaElement>('#preview')!
    const copyButton = fragment.querySelector<HTMLButtonElement>('#copy')!
    const status = fragment.querySelector<HTMLElement>('#copy-status')!
    const instructions = v.changes.map(ch => copy.decision(ch).instruction)
    const selected = () => instructions.filter((_, i) => inputs[i].checked).join('\n')
    function update() {
      preview.value = selected()
      copyButton.disabled = !preview.value
      status.textContent = ''
    }
    for (const input of inputs) {
      input.checked = false
      input.addEventListener('change', update)
    }
    update()
    copyButton.addEventListener('click', async () => {
      const text = selected()
      if (!text) return
      status.textContent = ''
      try {
        await navigator.clipboard.writeText(text)
        if (selected() === text) status.textContent = t('Copied', 'הועתק')
      } catch {
        if (selected() !== text) return
        preview.value = text
        preview.focus()
        preview.select()
        status.textContent = t('Text selected. Copy it manually.', 'הטקסט נבחר. יש להעתיק אותו ידנית.')
      }
    })
  }
  document.getElementById('fallback')!.replaceWith(fragment)
}

// Native Node strips types before loading the module. Inline only these closed
// functions. No transpiler, external resources or template code from fixtures.
export function bootstrap(lang: View['locale']) {
  return ['"use strict"', describe.toString(), reportTree.toString(), start.toString(),
    'start(' + JSON.stringify(approved[lang]) + ').catch(() => {})'].join('\n')
}
