import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const stories = [...readFileSync('e2e/STORIES.md', 'utf8').matchAll(/^\| `([A-Z]+-\d+)` +\| (.+?) +\|/gm)]
const flatten = suites => suites.flatMap(suite => [...suite.specs, ...flatten(suite.suites ?? [])])

const listTests = (layer, cwd, config) =>
  flatten(
    JSON.parse(execFileSync('npx', ['playwright', 'test', '-c', config, '--list', '--reporter=json'], { cwd })).suites
  )
    .filter(spec => !spec.tests.every(test => test.annotations.some(({ type }) => type === 'skip')))
    .map(spec => ({ layer, tags: spec.tags.map(tag => tag.replace(/^@/, '')) }))

const tests = [
  ...listTests('e2e', '.', 'playwright.config.ts'),
  ...listTests('component', 'services/frontend', 'playwright-components.config.ts'),
]

const ids = new Set(stories.map(([, id]) => id))
const unknown = [...new Set(tests.flatMap(test => test.tags))].filter(tag => /^[A-Z]+-\d+$/.test(tag) && !ids.has(tag))
const print = (...cells) => console.log(cells.map((cell, i) => String(cell).padEnd([7, 5, 11, 8][i])).join(''))
let failed = unknown.length > 0

print('Story', 'E2E', 'Component', 'Legacy', 'Description')
for (const [, id, description] of stories) {
  const covering = tests.filter(test => test.tags.includes(id))
  const count = layer => covering.filter(test => test.layer === layer).length
  if (covering.length === 0) failed = true
  print(id, count('e2e'), count('component'), covering.filter(test => test.tags.includes('legacy')).length, description)
}

if (unknown.length > 0) console.error(`Tags not in e2e/STORIES.md: ${unknown.join(', ')}`)
if (failed) process.exitCode = 1
