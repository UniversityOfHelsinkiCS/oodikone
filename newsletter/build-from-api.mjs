#!/usr/bin/env node
// Usage: node newsletter/build-from-api.mjs KH50_005[,KH50_001] [backendUrl]
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs'
import path from 'node:path'

const [programmes, backendUrl = 'http://localhost:8080/api'] = process.argv.slice(2)
if (!programmes) {
  console.error('Usage: node newsletter/build-from-api.mjs <programme codes, comma separated> [backendUrl]')
  process.exit(1)
}

const newsletterDir = import.meta.dirname
const devAdminHeaders = {
  uid: 'mluukkai',
  'shib-session-id': 'mock-session',
  hygroupcn: 'grp-oodikone-users;grp-oodikone-basic-users;grp-toska',
  hypersonsisuid: 'hy-hlo-1441871',
}

const response = await fetch(`${backendUrl}/newsletter?programmes=${encodeURIComponent(programmes)}`, {
  headers: devAdminHeaders,
})
if (!response.ok) {
  console.error(`Request failed: ${response.status} ${await response.text()}`)
  process.exit(1)
}

const { tex, files } = await response.json()
writeFile(path.join(newsletterDir, 'newsletter.tex'), tex)
for (const [fileName, content] of Object.entries(files)) {
  writeFile(path.join(newsletterDir, fileName), content)
  execFileSync('./svg-to-png.sh', [path.basename(fileName, '.svg')], { cwd: newsletterDir, stdio: 'inherit' })
}

execFileSync('./build.sh', ['newsletter'], { cwd: newsletterDir, stdio: 'inherit' })
console.log(`Wrote ${path.join(newsletterDir, 'newsletter.pdf')}`)
