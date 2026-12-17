import type { Domain } from '../contract.ts'
import type { Alias, Decision, View } from '../present.ts'

// This pure function is shared by all three formats and included in the offline bootstrap.
export function describe(v: View) {
  const he = v.locale === 'he'
  const t = (en: string, iw: string) => he ? iw : en
  const n = (value: number) => value.toLocaleString(he ? 'he-IL' : 'en-US')
  const day = (date: string, year = false) => new Date(date).toLocaleDateString(he ? 'he-IL' : 'en-GB', {
    day: 'numeric', month: he ? 'long' : 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC'
  })
  const stamp = (date: string) => day(date, true) + ' · ' + date.slice(11, 16) + ' UTC'
  const host = { muse: 'Muse', dot: 'Dot', duet: 'Duet', instinct: 'Instinct' }[v.platform]
  const labels: Record<string, string> = {
    grants: t('Permissions', 'הרשאות'), schedules: t('Background tasks', 'משימות רקע'),
    sharing: t('Sharing', 'שיתוף'), memory: t('Memory', 'זיכרון'),
    enabled: t('Active', 'פעיל'), paused: t('Paused', 'מושהה'),
    personal: t('Personal', 'אישי'), system: t('System', 'מערכת'), unknown: t('Unknown', 'לא ידוע'),
    daily: t('Daily', 'מדי יום'), weekly: t('Weekly', 'מדי שבוע'), hourly: t('Hourly', 'מדי שעה'),
    one_off: t('Once', 'חד־פעמי'), other: t('Other', 'אחר'),
    ask_each: t('Ask every time', 'אישור בכל פעם'), persistent: t('Standing permission', 'הרשאה קבועה'),
    read: t('Read', 'קריאה'), write: t('Write', 'כתיבה'), send: t('Send', 'שליחה'),
    restricted: t('Limited audience', 'קהל מוגבל'), private: t('Private', 'פרטי'),
    link: t('Anyone with the link', 'כל מי שיש לו קישור'),
    not_observed: t('Not observed', 'לא נצפה'), visible: t('Visible', 'מופיע ברשימה'),
    no_longer_visible: t('No longer visible', 'כבר לא מופיע ברשימה'),
    files: t('files', 'קבצים'), bytes: t('bytes', 'בתים'),
    succeeded: t('Succeeded', 'הסתיימה בהצלחה'), failed: t('Failed', 'נכשלה'),
    pending: t('Pending', 'בהמתנה'), completed: t('Completed', 'הושלמה'),
    no_action: t('No action needed', 'לא נדרשה פעולה'), blocked: t('Blocked', 'נחסמה'),
    confirmed: t('Confirmed', 'אושרה'), sent: t('Sent', 'נשלח'), not_required: t('Not required', 'לא נדרשה'),
    complete: t('Complete', 'מלא'), partial: t('Partial', 'חלקי'),
    not_tested: t('Not checked', 'לא נבדק'), unavailable: t('Unavailable', 'לא זמין'),
    none: '', denied: t('Access denied', 'הגישה נדחתה'), unsupported: t('Unsupported', 'אין תמיכה'),
    capped: t('Record limit reached', 'הגענו למגבלת הרשומות'), unstable: t('List changed during collection', 'הרשימה השתנתה בזמן הבדיקה'),
    missing_fields: t('Missing fields', 'חסרים שדות'), skipped: t('Skipped by choice', 'לא נבדק לפי בחירה'),
    timeout: t('Timed out', 'תם זמן ההמתנה'), read_error: t('Read error', 'שגיאת קריאה'),
    owner_unverified: t('Task ownership could not be compared for every task.', 'לא ניתן היה להשוות את הבעלות על כל המשימות.'),
    cadence_unverified: t('Some task frequencies could not be compared.', 'לא ניתן היה להשוות את התדירות של חלק מהמשימות.'),
    rules_changed: t('The review rules changed. This does not count as an account change.', 'כללי הבדיקה השתנו. הדבר אינו נספר כשינוי בחשבון.'),
    prior_expired: t('The previous check is too old to compare.', 'הבדיקה הקודמת ישנה מדי להשוואה.')
  }
  const label = (code: string) => labels[code]
  const area = (domain: Domain) => v.areas.find(a => a.domain === domain)!
  const alias = (domain: Domain, id: Alias) => {
    if (id === 'brief') return t('Morning brief', 'תקציר הבוקר')
    if (id === 'sending') return t('Mail sending', 'שליחת דואר')
    if (id === 'report') return t('Shared report', 'הדוח המשותף')
    if (id === 'long') return t('An unusually long example name for a recurring personal review of upcoming plans and weekly reminders', 'דוגמה ארוכה במיוחד לשם של משימה אישית חוזרת לבדיקת התוכניות הקרובות והתזכורות השבועיות')
    const name = {
      grants: t('Permission', 'הרשאה'), schedules: t('Task', 'משימה'),
      sharing: t('Item', 'פריט'), memory: t('Memory totals', 'סיכום הזיכרון')
    }[domain]
    return id ? name + ' ' + n(id) : name
  }
  const reference = (domain: Domain) => {
    const a = area(domain)
    if (a.compared) return t('Compared with ', 'השוואה מול ') + stamp(a.previous!)
    if (a.newScope) return t('New comparison scope', 'היקף השוואה חדש')
    if (a.status === 'complete') return v.limits.includes('prior_expired')
      ? t('New baseline', 'נקודת ייחוס חדשה') : t('First complete check', 'בדיקה מלאה ראשונה')
    return label(a.reason) + (a.previous ? t(' · Last complete check ', ' · בדיקה מלאה אחרונה ') + stamp(a.previous) : '')
  }
  const notices: string[] = []
  for (const a of v.areas) {
    const name = label(a.domain)
    if (a.gap) {
      const same = !v.changes.some(c => c.domain === a.domain)
      if (a.domain === 'sharing' && same && v.sharing.length === 1) {
        notices.push(t('The audience matches ', 'הקהל זהה לזה שנצפה ב־') + day(a.previous!) +
          t('. We couldn’t verify sharing on ', '. לא הצלחנו לבדוק את השיתוף ב־') + day(a.gap) + '.')
      } else {
        notices.push(t('Checks resumed for ', 'חזרנו לבדוק את תחום ה') + name.toLowerCase() + '. ' +
          (same ? t('Same result as ', 'אותה תוצאה כמו ב־') : t('Compared with ', 'השוואה מול ')) +
          day(a.previous!) + t('. Missing observations from ', '. חסרות תצפיות החל מ־') + day(a.gap) + '.')
      }
    } else if (a.newScope) {
      notices.push(t('New scope for ', 'היקף הבדיקה השתנה בתחום ') + name + t('. This starts a separate history.', '. ההשוואה מתחילה מכאן.'))
    } else if (a.status !== 'complete' && v.mode !== 'unverified') {
      const message = a.domain === 'sharing' && a.reason === 'denied'
        ? t('We couldn’t check sharing.', 'לא הצלחנו לבדוק את הגדרות השיתוף.')
        : name + ' · ' + label(a.status) + ' · ' + label(a.reason) + '.'
      notices.push(message + (a.previous ? t(' Last verified ', ' בדיקה מלאה אחרונה ב־') + day(a.previous) + '.' : ''))
    }
  }
  notices.push(...v.limits.map(label))
  const count = v.changes.length
  const initial = v.mode === 'initial'
  const failed = v.mode === 'unverified'
  const resumed = v.areas.filter(a => a.gap)
  const title = failed ? t('No areas could be verified', 'לא הצלחנו לאמת אף תחום')
    : resumed.length === 1 && resumed[0].domain === 'sharing' ? t('Sharing is visible again', 'אפשר לבדוק שוב את השיתוף')
    : resumed.length ? t('Checks have resumed', 'הבדיקות התחדשו')
    : initial && v.limits.includes('prior_expired') ? t('Starting a new comparison', 'מתחילים השוואה חדשה')
    : initial ? t('Your first check', 'הבדיקה הראשונה שלך')
    : t('Changes since last scan', 'מה השתנה מאז הסריקה הקודמת')
  const prior = new Set(v.areas.filter(a => a.compared).map(a => a.previous!))
  const [date] = prior
  const since = prior.size === 1 ? t(' since ', ' מאז ') + day(date) : ''
  const headline = failed ? t('Try again when the sources are available.', 'כדאי לבדוק שוב כשהמקורות יהיו זמינים.')
    : initial ? t('Check your approvals and choose a task to follow.', 'כדאי לבדוק את ההרשאות ולבחור משימה למעקב.')
    : count === 0 ? t('No changes detected in the areas compared.', 'לא נמצאו שינויים בתחומים שהושוו.')
    : (count === 1 ? t('1 change to review', 'שינוי אחד שכדאי לבדוק')
      : t(n(count) + ' changes to review', (count === 2 ? 'שני' : n(count)) + ' שינויים שכדאי לבדוק')) + since
  const coverage = failed ? t('No comparable areas this time', 'אין תחומים שניתן להשוות הפעם')
    : initial ? t('No comparison available', 'אין בדיקה קודמת להשוואה')
    : t(n(v.compared) + ' of 4 areas compared', 'השווינו ' + n(v.compared) + ' מתוך 4 תחומים')
  const sample = (v.sample.status === 'partial' ? t('Partial sample', 'מדגם חלקי') : label(v.sample.status)) +
    (v.sample.reason === 'none' ? '' : ' · ' + label(v.sample.reason))
  const window = v.sample.from && v.sample.to ? stamp(v.sample.from) + ' – ' + stamp(v.sample.to) : ''
  const stages = (a: NonNullable<View['tasks'][number]['attempt']>) => [
    [t('Run', 'הרצה'), label(a.technical)],
    [t('Source check', 'בדיקת המקור'), label(a.check)],
    [t('Delivery', 'מסירה'), a.delivery === 'unknown' ? t('Unconfirmed', 'אין אישור מסירה') : label(a.delivery)]
  ]
  const instructions = {
    mail: t('Show my current approval settings for sending email. Do not change them.', 'הצג את הגדרות האישור הנוכחיות לשליחת דואר בלי לשנות אותן.'),
    paused: t('Show which personal schedules are paused. Do not change them.', 'הצג אילו משימות אישיות מושהות בלי לשנות אותן.'),
    grants: t('Show my current permissions. Do not change them.', 'הצג את ההרשאות הנוכחיות בלי לשנות אותן.'),
    schedules: t('Show my schedule settings. Do not change them.', 'הצג את הגדרות המשימות בלי לשנות אותן.'),
    sharing: t('Show the current sharing settings. Do not change them.', 'הצג את הגדרות השיתוף בלי לשנות אותן.'),
    memory: t('Show only the memory storage totals. Do not change anything.', 'הצג רק את נפח האחסון של הזיכרון בלי לשנות דבר.')
  }
  const decision = (change: Decision) => {
    const { domain, fields, personal } = change
    const name = alias(domain, change.alias)
    const previous = area(domain).previous!
    const mail = change.alias === 'sending' && fields.approval?.[1] === 'persistent' &&
      v.grants.some(g => g.alias === 'sending' && g.operation === 'send')
    const pause = fields.state?.[1] === 'paused'
    const heading = mail ? t('Sending email now has standing approval', 'יש הרשאה קבועה לשליחת דואר')
      : pause && change.alias === 'brief' ? t('Morning brief is paused', 'תקציר הבוקר מושהה')
      : fields.presence ? name + ' · ' + label(String(fields.presence[1]))
      : name + t(' changed', ' · זוהה שינוי')
    const effect = fields.presence?.[1] === 'no_longer_visible'
      ? t('The item is absent from this list. Its removal is unconfirmed.', 'הפריט לא מופיע ברשימה הנוכחית. אין אישור שהוא הוסר.')
      : mail ? t('Check what this approval covers. We can’t tell whether any email was sent.', 'כדאי לבדוק על אילו הודעות חלה ההרשאה. לא ידוע אם נשלח דואר.')
      : pause ? t('Was that intentional? Check the schedule before the next brief is due.', 'האם ההשהיה מכוונת? כדאי לבדוק את התזמון לפני התקציר הבא.')
      : ({
        schedules: t('Review the schedule. A change does not establish a missed run.', 'כדאי לבדוק את התזמון. שינוי לא מעיד שהוחמצה הרצה.'),
        grants: t('Review the permission and its limits. Actual use is unknown.', 'כדאי לבדוק את ההרשאה ואת המגבלות שלה. לא ידוע אם נעשה בה שימוש.'),
        sharing: t('Confirm who has access. Actual views are unknown.', 'כדאי לוודא למי יש גישה. לא ידוע מי צפה בפועל.'),
        memory: t('These are net totals. The contents were not checked.', 'זהו שינוי נטו בכמויות. התוכן לא נבדק.')
      }[domain])
    const values = (index: number) => Object.entries(fields).map(([field, pair]) => {
      const value = pair[index]
      return typeof value === 'number' ? n(value) + ' ' + label(field) : label(value)
    }).join(' · ')
    const action = {
      schedules: t('Check task', 'בדיקת המשימה'), grants: t('Review permission', 'בדיקת ההרשאה'),
      sharing: t('Review audience', 'בדיקת הקהל'), memory: t('See totals', 'הצגת הסיכום')
    }[domain]
    return { heading, effect, previous, before: values(0), after: values(1), action,
      instruction: instructions[mail ? 'mail' : pause && personal ? 'paused' : domain] }
  }
  const previous = t('Previous', 'קודם')
  const current = t('Current', 'עכשיו')
  const deliveryLimit = t('We can’t confirm delivery.', 'אין לנו אישור שהתוצאה נמסרה.')
  const access = t('Data & access', 'מידע והרשאות')
  const review = t('Review', 'סקירה')
  const memory = v.memory ? n(v.memory.files) + ' ' + label('files') + ' · ' + n(v.memory.bytes) + ' ' + label('bytes') : label('unknown')
  const privacy = t('Synthetic data only. No account connected. No comparison history is saved.', 'נתוני הדגמה בלבד. אין חיבור לחשבון ולא נשמרת היסטוריית השוואות.')
  return { t, n, day, stamp, host, area, alias, label, reference, notices, title, headline, coverage,
    sample, window, stages, decision, instructions, previous, current, deliveryLimit, access, review, memory, privacy }
}
