import type { View, Decision } from '../present.ts'
import type { Domain } from '../contract.ts'
import type { describe } from './copy.ts'

export type Branch = { tag: string, attrs: Record<string, string>, children: (Branch | string)[] }
type Child = Branch | string | null | false | undefined
type Copy = ReturnType<typeof describe>

// Trusted element names, icons and attributes. Text always stays in text nodes.
// The same tree powers the script-free HTML serializer and the optional DOM renderer.
export function reportTree(v: View, c: Copy, enhanced: boolean): Branch[] {
  const { t, label, n, day, stamp, area, alias, reference } = c
  function h(selector: string, ...args: [Record<string, string>, ...Child[]] | Child[]): Branch {
    const [tag, ...classes] = selector.split('.')
    const first = args[0]
    const attrs = first && typeof first === 'object' && !('tag' in first) ? args.shift() as Record<string, string> : {}
    if (classes.length) attrs.class = classes.join(' ')
    const children = args.filter(Boolean) as (Branch | string)[]
    return { tag, attrs, children }
  }
  const paths = {
    logo: 'M2 12h5l3-8 4 16 3-8h5',
    review: 'M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3m8 0h3a1 1 0 0 0 1-1v-3M4 12h5l2-4 3 8 2-4h4',
    schedules: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    grants: 'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM9 12l2 2 4-4',
    mail: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M3 7l9 6 9-6',
    sunrise: 'M3 17h18M6 21h12m-12-4a6 6 0 1 1 12 0M12 3v3M4 7l2 2m12 0 2-2M2 13h1m18 0h1',
    sharing: 'M9 11l6-4m-6 6 6 4m-6-5a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    memory: 'M4 6a8 3 0 1 1 16 0 8 3 0 1 1-16 0m0 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 14v3',
    check: 'M5 12l5 5L19 7',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    down: 'M6 9l6 6 6-6',
    up: 'M12 20V4m-6 6 6-6 6 6',
    info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
    warn: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v6m0 4v-.5',
    date: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
    copy: 'M8 9h12v12H8zM15 5V3H3v12h2'
  }
  function icon(key: keyof typeof paths) {
    return h('svg.i.' + key, { viewBox: '0 0 24 24', 'aria-hidden': 'true', fill: 'none',
      stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      h('path', { d: paths[key] }))
  }
  const link = (id: string, text: string) => h('a.jump', { href: '#' + id }, text, icon('arrow'))
  const details = (summary: string, ...content: Child[]) => h('details', h('summary', summary, icon('down')), ...content)
  const time = (date: string) => h('time', { datetime: date }, day(date, true), ' · ', h('bdi', { dir: 'ltr' }, date.slice(11, 16) + ' UTC'))
  const skip = h('a.skip', { href: '#review' }, t('Skip to review', 'דילוג לסקירה'))
  const header = h('header', h('div.wrap.bar',
    h('div.brand', { dir: 'ltr' }, h('span.mark', icon('logo')), 'AI Doctor'),
    h('nav', { 'aria-label': t('Report', 'דוח') },
      h('a', { href: '#review' }, icon('review'), c.review),
      h('a', { href: '#tasks' }, icon('schedules'), label('schedules')),
      h('a', { href: '#access' }, icon('grants'), c.access)),
    h('span.demo', icon('lock'), t('Offline demo', 'הדגמה מקומית'))))
  const intro = h('div.intro',
    h('div.dateline', h('bdi.host', c.host), h('span.divider'), icon('date'), time(v.date)),
    h('h1', c.title), h('p.lead', c.headline))
  const warning = v.areas.some(a => a.status !== 'complete')
  const notices = h('div.notices',
    h('a.mobileCoverage', { href: '#coverage' }, c.coverage, icon('down')),
    ...c.notices.map(message => h('p.notice' + (warning ? '.warning' : ''),
      icon(warning ? 'warn' : 'info'), h('span', message))))
  function changeCard(change: Decision, index: number) {
    const { domain } = change
    const d = c.decision(change)
    const graphic = change.alias === 'sending' ? 'mail' : change.alias === 'brief' ? 'sunrise' : domain
    const source = domain === 'schedules' ? t('All schedule records', 'כל המשימות המתוזמנות')
      : domain === 'grants' ? t('Configured approvals', 'הגדרות אישור')
      : domain === 'sharing' ? t('Audience settings', 'הגדרות קהל') : t('Memory tree totals', 'סיכום תיקיית הזיכרון')
    const evidence = details(t('How we know', 'איך יודעים'),
      h('p', c.host + ' · ' + source + ' · ' + t('Rules v', 'גרסת כללים ') + n(v.rules)),
      h('p', t('Two complete checks of the same scope. ', 'שתי בדיקות מלאות באותו היקף. '),
        time(d.previous), ' – ', time(v.date), '.'),
      area(domain).gap && h('p', t('Gap from ', 'חסר מידע החל מ־') + stamp(area(domain).gap!)),
      h('p', t('The exact time and cause of the change are unknown.', 'המועד המדויק והסיבה לשינוי אינם ידועים.')),
      h('p', t('Text to review and copy manually', 'נוסח לבדיקה ולהעתקה ידנית')),
      h('blockquote', d.instruction))
    return h('article.change.' + domain, { 'data-kind': change.personal ? 'personal' : domain === 'schedules' ? 'system' : 'access' },
      h('div.cardTitle', h('span.tile', icon(graphic)),
        h('div', h('p.eyebrow', label(domain)), h('h2', d.heading))),
      h('div.pair',
        h('div', h('small', c.previous + ' · ' + day(d.previous)), h('strong', d.before)),
        icon('arrow'),
        h('div', h('small', c.current + ' · ' + day(v.date)), h('strong', d.after))),
      h('p.effect', d.effect),
      h('div.actions', link(domain === 'schedules' ? 'tasks' : domain, d.action), evidence),
      enhanced && h('label.choose', h('input', { type: 'checkbox', value: String(index), autocomplete: 'off' }),
        t('Add to review text', 'הוספה לנוסח הבדיקה'), h('span.sr', ' · ' + d.heading)))
  }
  const total = v.changes.length
  const filterBar = enhanced && h('div.filterBar',
    h('div', { id: 'filters', role: 'group', 'aria-label': t('Filter changes', 'סינון שינויים') },
      ...[['all', t('All', 'הכול')], ['personal', t('Personal tasks', 'משימות אישיות')], ['access', t('Access', 'הרשאות')]]
        .map(([code, text]) => h('button', { type: 'button', 'data-filter': code, 'aria-pressed': String(code === 'all') }, text))),
    h('span', { id: 'results', 'aria-live': 'polite' }, n(total) + ' / ' + n(total)))
  const failed = v.mode === 'unverified'
  const first = v.mode === 'initial'
  const grantName = (g: View['grants'][number]) => g.alias === 'sending' && g.operation === 'send'
    ? alias('grants', g.alias) : alias('grants', g.alias) + ' · ' + label(g.operation)
  const overview = () => {
    const standing = v.grants.filter(g => g.approval === 'persistent')
    const tasks = v.tasks.filter(task => task.owner === 'personal')
    return h('div.panel.overview',
      h('h2', failed ? t('What to check next', 'מה כדאי לבדוק בהמשך') : t('Current settings', 'הגדרות נוכחיות')),
      failed ? h('div', h('p', t('Check access to each source and repeat the review. Previous observations cannot tell us the current settings.',
        'כדאי לוודא שיש גישה למקורות ולחזור על הבדיקה. המידע הקודם לא מעיד על המצב הנוכחי.')),
          ...v.areas.map(a => h('p', h('strong', label(a.domain)), reference(a.domain))),
          link('tasks', t('Check a task manually', 'בדיקה ידנית של משימה')), link('access', c.access))
        : h('div',
          h('div.currentBlock',
            h('span.tile', icon('grants')),
            h('div', h('h3', label('grants')),
              area('grants').status === 'complete' ? h('div',
                h('p', t('Standing permissions', 'הרשאות קבועות') + ' · ' + n(standing.length)),
                ...[...standing, ...v.grants.filter(g => g.approval === 'ask_each')].slice(0, 3)
                  .map(g => h('strong', grantName(g) + ' · ' + label(g.approval))),
                h('p.hint', t('Check the limits in permission settings. Actual use is unknown.', 'כדאי לבדוק את מגבלות ההרשאה. השימוש בפועל לא ידוע.')))
                : h('p', reference('grants')),
              link('access', t('Review data & access', 'בדיקת מידע והרשאות')))),
          h('div.currentBlock.schedules',
            h('span.tile', icon('schedules')),
            h('div', h('h3', t('Personal tasks', 'משימות אישיות')),
              area('schedules').status === 'complete' ? h('div',
                h('p', t('Active', 'פעילות') + ' · ' + n(tasks.filter(s => s.state === 'enabled').length) +
                  t('   /   Paused', '   /   מושהות') + ' · ' + n(tasks.filter(s => s.state === 'paused').length)),
                ...tasks.slice(0, 3).map(s => h('strong', alias('schedules', s.alias) + ' · ' + label(s.state))),
                tasks.length > 0 && h('p.hint', t('Compare the last observed run with the notification you expected.', 'כדאי להשוות את ההרצה האחרונה שנצפתה להתראה שציפית לקבל.')))
                : h('p', reference('schedules')),
              link('tasks', t('Check a task', 'בדיקת משימה'))))),
      first && h('p.hint', t('The demo keeps a reference in memory only during this example. A private baseline would require your consent and a verified private store, with expiry after 30 days. Skip saving to keep a one-time report.',
        'בהדגמה נשמרת נקודת ייחוס בזיכרון רק בזמן יצירת הדוגמה. שמירה ל־30 יום תחייב הסכמה ואחסון פרטי מאומת. אפשר לוותר על שמירה ולקבל דוח חד־פעמי.')))
  }
  const changes = h('div', { id: 'changes' },
    total === 0 && overview(),
    total > 0 && h('div.panel.cards', ...v.changes.slice(0, 3).map(changeCard),
      total > 3 && details(t('Show all ', 'הצגת כל ') + n(total) + t(' changes', ' השינויים'),
        ...v.changes.slice(3).map((change, i) => changeCard(change, i + 3)))))
  const coverage = h('section.panel.coverage', { id: 'coverage' },
    h('h2', t('Scan coverage', 'כיסוי הסריקה')),
    h('p.coverCount', c.coverage),
    h('div.segments', { 'aria-hidden': 'true' }, ...v.areas.map(a => h('span.' + (a.compared ? 'done' : a.status)))),
    h('ul.areas', ...v.areas.map(a => {
      const known = a.status === 'complete'
      const message = a.compared ? t('Compared with ', 'השוואה מול ') + day(a.previous!)
        : known ? reference(a.domain) : label(a.reason)
      return h('li', h('span.status.' + a.status, icon(known ? 'check' : 'warn')),
        h('div', h('strong', label(a.domain)), h('small', message)))
    })),
    details(t('See what we checked', 'מה בדקנו ואיך'),
      h('p', t('Complete lists and totals in the same scope can be compared. Runs are separate.', 'משווים רשימות וסיכומים מלאים באותו היקף בלבד. הרצות נבדקות בנפרד.')),
      ...v.areas.map(a => h('p', label(a.domain) + ' · ' + label(a.status) + ' · ' + reference(a.domain))),
      h('p', t('Current check', 'בדיקה נוכחית') + ' · ', time(v.date))))
  const featured = v.tasks.find(task => task.owner === 'personal' && task.attempt)
  const activity = !failed && h('section.panel.activity',
    h('h2', t('Last observed run', 'הרצה אחרונה שנצפתה')),
    h('p.sampling', c.sample),
    featured?.attempt ? h('div',
      h('strong', alias('schedules', featured.alias)),
      h('small', time(featured.attempt.startedAt)),
      h('dl.trace', ...c.stages(featured.attempt).map(([stage, value]) => h('div', h('dt', stage), h('dd', value)))))
      : h('p', t('No linked personal run to show.', 'אין הרצה אישית מקושרת להצגה.')),
    link('tasks', t('View run details', 'פרטי ההרצה')))
  const builder = enhanced && total > 0 && h('section.panel.builder',
    h('h2', h('label', { for: 'preview' }, t('Review text', 'נוסח הבדיקה'))),
    h('p', t('Choose the checks to copy. Nothing is sent.', 'אפשר לבחור בדיקות להעתקה. דבר לא נשלח.')),
    h('textarea', { id: 'preview', readonly: '', rows: '5', autocomplete: 'off' }),
    h('button', { id: 'copy', type: 'button', disabled: '' }, icon('copy'), t('Copy review text', 'העתקת נוסח הבדיקה')),
    h('span', { id: 'copy-status', role: 'status' }))
  const layout = h('div.layout', h('div.primary', notices, filterBar, changes), h('aside', coverage, builder, activity))

  const taskRow = (task: View['tasks'][number]) => {
    const a = task.attempt
    return h('div.task',
      h('div', h('h4', alias('schedules', task.alias)),
        h('p', label(task.state) + ' · ' + label(task.cadence)),
        a && task.state === 'paused' && h('p.hint', t('The pause was observed after this run. Check its timing in the task history.', 'ההשהיה נצפתה לאחר ההרצה. כדאי לבדוק את המועד בהיסטוריית המשימה.'))),
      a ? h('div.traceBox', h('p.hint', t('Last observed in this sample', 'הרצה אחרונה שנצפתה במדגם') + ' · ', time(a.startedAt)),
        h('dl.trace', ...c.stages(a).map(([stage, value]) => h('div', h('dt', stage), h('dd', value)))),
        a.delivery === 'unknown' && h('p.hint', c.deliveryLimit))
        : h('p', t('No linked attempt was observed in this sample.', 'לא נצפתה הרצה מקושרת במדגם הזה.')))
  }
  const owners = ['personal', 'system', 'unknown'] as const
  const group = (owner: typeof owners[number]) => {
    const items = v.tasks.filter(task => task.owner === owner)
    const title = (owner === 'unknown' ? t('Unknown owner', 'בעלות לא ידועה') : label(owner)) + ' · ' + n(items.length)
    return owner === 'personal' ? h('div', h('h3', title), ...items.map(taskRow))
      : details(title, ...items.map(taskRow), !items.length && h('p', t('No records in this group.', 'לא נצפו פריטים בקבוצה הזאת.')))
  }
  const manual = (domain: Domain) => details(t('Text to copy', 'נוסח להעתקה'), h('blockquote', c.instructions[domain]))
  const tasks = h('section.section', { id: 'tasks' },
    h('h2', label('schedules')), h('p.sub', reference('schedules')),
    h('div.panel.sectionBody',
      h('div.log', h('strong', t('Run log', 'יומן הרצות') + ' · ' + c.sample),
        v.sample.from && v.sample.to && h('small', time(v.sample.from), ' – ', time(v.sample.to))),
      area('schedules').status !== 'complete' && h('p.caution', t('The schedule list is incomplete. Only observed records are shown.', 'רשימת המשימות אינה מלאה. מוצגות רק משימות שנצפו.')),
      v.tasks.length ? h('div',
        h('p', t('Paused', 'משימות מושהות') + ' · ' + n(v.tasks.filter(task => task.state === 'paused').length)),
        ...owners.map(group))
        : h('p', area('schedules').status === 'complete' ? t('No schedules were visible in this complete list.', 'ברשימה המלאה לא נראו משימות.') : t('No verified task records.', 'אין רשומות משימה מאומתות.')),
      h('p.hint', t('Check the task schedule and notification history separately. Silence alone cannot confirm a missed run.', 'כדאי לבדוק בנפרד את התזמון ואת היסטוריית ההתראות. היעדר התראה אינו מוכיח שהוחמצה הרצה.')), manual('schedules')))
  function records(domain: Domain, rows: Branch[], hint: string) {
    const a = area(domain)
    return h('div.records', { id: domain },
      h('h3', icon(domain), label(domain)),
      h('small', reference(domain)),
      a.status === 'partial' && h('p.caution', t('Partial records only', 'רשומות חלקיות בלבד')),
      ...rows,
      !rows.length && h('p', a.status === 'complete' ? t('No entries visible.', 'לא נראו רשומות.') : t('Unknown', 'לא ידוע')),
      h('p.hint', hint), manual(domain))
  }
  const access = h('section.section', { id: 'access' },
    h('h2', c.access), h('p.sub', t('What can my assistant do without asking?', 'מה העוזר יכול לעשות בלי לבקש אישור?')),
    h('div.panel.sectionBody.accessGrid',
      records('grants', v.grants.map(g => h('p', h('strong', grantName(g)), ' · ' + label(g.approval))),
        t('Check the approval limits in permission settings. Actual use, exceptions and purpose are unknown.', 'כדאי לבדוק את מגבלות האישור בהגדרות ההרשאה. השימוש בפועל, החריגים והמטרה אינם ידועים.')),
      records('sharing', v.sharing.map(s => h('p', h('strong', alias('sharing', s.alias)), ' · ' + label(s.audience))),
        area('sharing').status === 'complete'
        ? t('Check who can open the item. Actual views are unknown.', 'כדאי לבדוק למי יש גישה לפריט. לא ידוע מי צפה בו בפועל.')
        : t('Review sharing settings directly and repeat the check when access returns.', 'כדאי לבדוק את הגדרות השיתוף במקור ולחזור על הבדיקה כשהגישה תחזור.')),
      records('memory', v.memory ? [h('p', h('strong', c.memory))] : [],
        t('Review retained items in memory settings. Contents and retention periods are unknown.', 'כדאי לבדוק פריטים שנשמרו בהגדרות הזיכרון. התוכן ומשך השמירה אינם ידועים.'))))
  return [skip, header, h('main.wrap', { id: 'review', tabindex: '-1' }, intro, layout, tasks, access),
    h('footer.wrap', h('span', c.privacy), h('a.jump', { href: '#review' }, t('Back to review', 'חזרה לסקירה'), icon('up')))]
}
