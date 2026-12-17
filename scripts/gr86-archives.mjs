// Assemble the two scientific downloads before Next copies public/.
// Only the assembled ZIPs belong in the deployed site.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, rename, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'

const source = 'data/gr86-downloads'
const files = JSON.parse(await readFile(join(source, 'archives.json'), 'utf8'))
for (const { name, sha256, parts } of files) {
  const target = join('public/gr86', name)
  const hash = createHash('sha256')
  const tmp = target + '.tmp-' + process.pid
  try {
    for (let i = 1; i <= parts; i++) {
      const suffix = String(i).padStart(3, '0')
      const bytes = await readFile(join(source, name + '.' + suffix))
      hash.update(bytes)
      await writeFile(tmp, bytes, { flag: i === 1 ? 'wx' : 'a' })
    }
    if (hash.digest('hex') !== sha256) throw new Error('GR86 archive checksum failed for ' + name)
    await rename(tmp, target)
  } finally {
    await rm(tmp, { force: true })
  }
}

const bundle = join(source, 'figures-and-report.tar.gz')
const expected = await readFile(join(source, 'figures-and-report.sha256'), 'utf8')
const actual = createHash('sha256').update(await readFile(bundle)).digest('hex')
if (actual !== expected.split(' ')[0]) throw new Error('GR86 asset checksum failed')
execFileSync('tar', ['-xzf', bundle, '-C', 'public/gr86'])
