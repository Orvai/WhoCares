import type { View } from '../present.ts'
import { describe } from './copy.ts'

export function markdown(v: View): string {
  const copy = describe(v)
  const { t, n, label, alias, area, stamp, day } = copy
  const lines = [
    '# ' + copy.title, '',
    [t('AI Doctor · Demo', 'הדגמה · AI Doctor'), copy.host, stamp(v.date)].join(' · '), '',
    `**${copy.headline}** · ${copy.coverage}`,
    ...copy.notices.map(text => '- ' + text), ''
  ]

  for (const [index, change] of v.changes.slice(0, 3).entries()) {
    const item = copy.decision(change)
    lines.push(
      `${index + 1}. **${item.heading}**  `,
      `   ${copy.previous} (${day(item.previous)}) — ${item.before} · ${copy.current} (${day(v.date)}) — ${item.after}  `,
      `   ${item.effect}  `,
      `   *${item.action}* — “${item.instruction}”`, ''
    )
  }
  if (v.changes.length > 3) {
    lines.push(t('The HTML report lists all changes.', 'כל השינויים מופיעים בדוח המלא.') + ' ' +
      t('Showing 3 of ', 'מוצגים 3 מתוך ') + n(v.changes.length) + '.', '')
  }

  lines.push('## ' + label('schedules'), '')
  const task = v.tasks.find(row => row.owner === 'personal') ?? v.tasks[0]
  if (area('schedules').status === 'complete') {
    const count = (owner: string) => n(v.tasks.filter(row => row.owner === owner).length)
    lines.push(task ? [
      t('Personal', 'אישיות') + ' ' + count('personal'),
      label('system') + ' ' + count('system'),
      t('Unknown owner', 'בעלות לא ידועה') + ' ' + count('unknown'),
      t('Paused', 'מושהות') + ' ' + n(v.tasks.filter(row => row.state === 'paused').length)
    ].join(' · ') : t('No schedules were visible in this complete list.', 'ברשימה המלאה לא הופיעו משימות מתוזמנות.'), '')
  } else {
    lines.push(label(area('schedules').status) + ' · ' + label(area('schedules').reason), '')
  }
  if (task) {
    lines.push(`- **${alias('schedules', task.alias)}** · ${label(task.owner)} · ${label(task.state)} · ${label(task.cadence)}`)
    if (task.attempt) {
      lines.push('- ' + t('Last observed attempt', 'ההרצה האחרונה שנצפתה') + ' · ' + stamp(task.attempt.startedAt) + '  ',
        '  ' + copy.stages(task.attempt).map(pair => pair.join(' — ')).join(' · '))
    } else {
      lines.push('- ' + t('No linked attempt was observed.', 'לא נצפתה הרצה מקושרת למשימה.'))
    }
  }
  lines.push('- ' + [t('Run history', 'יומן הרצות'), copy.sample, copy.window].filter(Boolean).join(' · '), '')

  if (v.mode !== 'unverified') {
    lines.push('## ' + copy.access, '')
    for (const domain of ['grants', 'sharing', 'memory'] as const) {
      const prefix = '- ' + label(domain) + ' · '
      if (area(domain).status !== 'complete') {
        lines.push(prefix + label('unknown') + ' · ' + label(area(domain).reason))
      } else if (domain === 'memory') {
        lines.push(prefix + copy.memory)
      } else if (!v[domain].length) {
        lines.push(prefix + t('No entries visible', 'אין פריטים גלויים'))
      } else if (domain === 'grants') {
        const grants = v.grants.map(g => {
          const operation = g.alias === 'sending' && g.operation === 'send' ? '' : ' (' + label(g.operation) + ')'
          return alias(domain, g.alias) + operation + ' — ' + label(g.approval)
        })
        lines.push(prefix + grants.join(', ') + ' · ' + t('Actual use unknown', 'השימוש בפועל לא ידוע'))
      } else {
        const items = v.sharing.map(s => alias(domain, s.alias) + ' — ' + label(s.audience))
        lines.push(prefix + items.join(', ') + ' · ' + t('Actual views unknown', 'לא ידוע מי צפה בפועל'))
      }
    }
    lines.push('')
  }

  // Group only matching references so a recovered source keeps its own date.
  const references = new Map<string, string[]>()
  for (const source of v.areas) {
    const ref = copy.reference(source.domain)
    const names = references.get(ref) ?? []
    names.push(label(source.domain))
    references.set(ref, names)
  }
  lines.push('## ' + t('What we checked', 'מה בדקנו'), '')
  for (const [ref, names] of references) lines.push('- ' + names.join(', ') + ' · ' + ref)
  lines.push('', copy.privacy, '')
  return lines.join('\n')
}
