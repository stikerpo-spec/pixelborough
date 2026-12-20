const fs = require('node:fs')
const path = require('node:path')
const { gzipSync } = require('node:zlib')
const { createHash } = require('node:crypto')

const version = process.argv[2]
if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw new Error('Versionsnummer fehlt, z. B. 1.2.1')
const root = path.resolve(__dirname, '..')
const dist = path.join(root, 'dist')
const notes = JSON.parse(fs.readFileSync(path.join(root, 'updates', 'notes-' + version + '.json'), 'utf8'))
const names = ['index.html']
for (const dir of ['assets', 'portraits']) {
  for (const entry of fs.readdirSync(path.join(dist, dir), { withFileTypes: true })) {
    if (entry.isFile()) names.push(dir + '/' + entry.name)
  }
}
const files = names.sort().map(name => ({ name, data: fs.readFileSync(path.join(dist, name)).toString('base64') }))
const bytes = gzipSync(JSON.stringify({ version, files }), { level: 9 })
const file = 'prism-content-' + version + '.json.gz'
const out = path.join(root, 'updates')
fs.writeFileSync(path.join(out, file), bytes)
fs.writeFileSync(path.join(out, 'latest.json'), JSON.stringify({
  version, file, sha256: createHash('sha256').update(bytes).digest('hex'), notes,
}, null, 2) + '\n')
process.stdout.write('Erstellt: ' + file + ' (' + bytes.length + ' Bytes)\n')
