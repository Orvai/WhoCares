// Print a copyable question. Never contact GitHub or an assistant.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const resources = ['skill/ai-doctor/SKILL.md', 'skill/ai-doctor/references/example.md']

function git(...args: string[]) {
  return execFileSync('git', args, {
    cwd: fileURLToPath(root), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']
  })
}

// A user reviewing edited local content must not be handed links to different bytes.
function committedLinks() {
  const commit = git('rev-parse', '--verify', 'HEAD^{commit}').trim()
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Invalid revision')
  return resources.map(path => {
    const local = readFileSync(new URL(path, root), 'utf8')
    if (git('show', `${commit}:${path}`) !== local) throw new Error('Uncommitted skill')
    return `https://raw.githubusercontent.com/Orvai/WhoCares/${commit}/${path}`
  })
}

const [mode = 'first', language = 'en', ...extra] = process.argv.slice(2)
if (extra.length || !['en', 'he'].includes(language) || !['first', 'link'].includes(mode)) {
  console.error('Usage: npm run --silent muse -- [first|link] [en|he]')
  process.exitCode = 1
} else {
  const template = readFileSync(new URL(`docs/muse/${mode}.${language}.txt`, root), 'utf8')
  try {
    const links = mode === 'link' ? committedLinks() : []
    console.log([template.trimEnd(), ...links].join('\n\n'))
  } catch {
    console.error('The link exercise requires a Git checkout with both skill files committed and unchanged.')
    process.exitCode = 1
  }
}
