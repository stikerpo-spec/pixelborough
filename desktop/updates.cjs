const fs = require('node:fs/promises')
const path = require('node:path')
const { gunzipSync } = require('node:zlib')
const { createHash } = require('node:crypto')

const FEED = 'https://raw.githubusercontent.com/stikerpo-spec/pixelborough/main/updates/latest.json'
const BASE = 'https://raw.githubusercontent.com/stikerpo-spec/pixelborough/main/updates/'
const initialNotes = [
  'Update-Protokoll direkt beim Spielstart.',
  'Stikerpo und Elipopeli 256 lassen sich mit gesammelten Prismen freischalten.',
]
const contentNotes = [
  'Neue Hinweise zeigen nach einer Runde, welche Spezial-Skins du freigeschaltet hast.',
  'Die Lobby zeigt deinen Fortschritt zur nächsten Freischaltung.',
]
const tagNotes = [
  'Halte F oder die TAG-Taste auf Touch-Geräten gedrückt, um nahe Gegner abzuklatschen.',
  'Abgeklatschte Spieler sammeln 2,5 Sekunden lang keine Prismen. Bots können dich ebenfalls abklatschen.',
  'Im Mehrspielermodus funktioniert das Abklatschen auch zwischen Spielern.',
]
const seasonNotes = [
  'Season Pass mit 20 kostenlosen Stufen und abholbaren Belohnungen.',
  'Elipopeli 256 gibt es auf Stufe 8. Stikerpo ist die finale Belohnung auf Stufe 20.',
]
const skylineNotes = [
  'Neue Himmels-Rallye mit acht großen Blender-Portalen und einem eigenen Zeitrennen.',
  'Auf der Karte stehen detaillierte Blender-Power-ups. Turbo und Sprungschub halten je sieben Sekunden.',
  'Eine neue, im Spiel erzeugte Lobby-Musik lässt sich über den Lautsprecherknopf ein- und ausschalten.',
]
const rallyNotes = [
  'Neuer Spielmodus: Die Himmels-Rallye führt durch acht große Portaltore im Zeitrennen.',
  'Turbo- und Sprungschub-Power-ups warten auf leuchtenden Blender-Sockeln und wirken je sieben Sekunden.',
  'Die Lobby hat jetzt eigens erzeugte Synth-Musik, die du ein- und ausschalten kannst.',
  'Vier detaillierte Torbögen, Rallye-Portale und Power-ups erweitern die 3D-Arena.',
]
const campaignNotes = [
  'Emerald Bay bringt eine große Stadtinsel mit mehreren Vierteln und Sammelrouten ins Spiel.',
  'Die sechs Kapitel der Solo-Kampagne verbinden Sammelmissionen, Rallye-Checkpoints und Bot-Kämpfe. Fortschritt und Bestwerte bleiben auf dem Gerät gespeichert.',
  'Der Prism-Blaster bietet drei Waffen, Munition, Nachladen, Trefferpunkte und Bot-Gegner.',
  'Im letzten Kampagnenkapitel wartet Stikerpo als Boss mit eigener Lebensanzeige.',
  'Account- und Clan-Funktionen mit Einladungen per Spielname, Clan-Rangliste und 50-Smaragd-Gründung werden nach Einrichtung eines kostenlosen Supabase-Projekts aktiv.',
  'Shooter und Kampagne sind Solo-Modi. PeerJS-Räume bleiben auf Sammel- und Rallye-Runden mit bis zu acht Spielern begrenzt; eine dauerhaft gemeinsame offene Online-Welt ist nicht enthalten.',
]
const mapFixNotes = [
  'Flimmern auf Emerald Bay ist behoben: Straßenkreuzungen und Plaza überlagern sich nicht mehr.',
  'Straßenmarkierungen liegen jetzt sauber über der Fahrbahn.',
]
const spawnFixNotes = [
  'BUG FIXES — Emerald Bay: Prismen erscheinen nicht mehr in Gebäuden oder auf Plattformen.',
  'BUG FIXES — Der südliche Rallye-Checkpoint liegt jetzt frei neben dem Observatorium.',
  'BUG FIXES — Das östliche Sprung-Power-up liegt jetzt außerhalb des Marktgebäudes.',
]
const facadeFixNotes = [
  'BUG FIXES — Emerald Bay: Fenster bleiben jetzt innerhalb der Gebäudefassaden.',
]
const skinNotes = [
  'SKIN-UPDATE — Stikerpo trägt jetzt den hellen Kegelhut mit schwarzem Geweih, dunkler Kleidung und Zahn-Gitter.',
  'SKIN-UPDATE — EliPopeli256 hat jetzt die dunkle gepolsterte Einsatzjacke mit schwarzer Kappe und Gesichtsmaske.',
]
function versionParts(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(value || ''))
  return match ? match.slice(1).map(Number) : null
}
function isNewer(candidate, current) {
  const a = versionParts(candidate), b = versionParts(current)
  if (!a || !b) return false
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return false
}
function validManifest(m) {
  return !!m && !!versionParts(m.version) && m.file === 'prism-content-' + m.version + '.json.gz'
    && typeof m.sha256 === 'string' && /^[a-f0-9]{64}$/.test(m.sha256)
    && Array.isArray(m.notes) && m.notes.length > 0 && m.notes.length <= 20
    && m.notes.every(n => typeof n === 'string' && n.length <= 500)
}
async function checkUpdate(current, fetcher = fetch) {
  const response = await fetcher(FEED + '?t=' + Date.now(), { signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error('Update-Dienst nicht erreichbar.')
  const manifest = await response.json()
  if (!validManifest(manifest)) throw new Error('Update-Informationen sind ungültig.')
  return isNewer(manifest.version, current) ? manifest : null
}
function allowedFile(name) {
  return name === 'index.html' || /^(assets|portraits)\/[a-zA-Z0-9_.-]+$/.test(name) && !name.includes('..')
}
async function installUpdate(root, manifest, fetcher = fetch, report = () => {}) {
  if (!validManifest(manifest)) throw new Error('Ungültiges Update.')
  const response = await fetcher(BASE + manifest.file, { signal: AbortSignal.timeout(180000) })
  if (!response.ok) throw new Error('Download fehlgeschlagen.')
  const total = Number(response.headers?.get('content-length')) || 0
  const chunks = []
  let received = 0
  for await (const chunk of response.body) {
    received += chunk.length
    if (received > 95000000) throw new Error('Update ist zu groß.')
    chunks.push(Buffer.from(chunk))
    report({ state: 'progress', received, total })
  }
  const bytes = Buffer.concat(chunks)
  if (createHash('sha256').update(bytes).digest('hex') !== manifest.sha256) throw new Error('Download ist unvollständig.')
  const pack = JSON.parse(gunzipSync(bytes, { maxOutputLength: 180000000 }).toString('utf8'))
  if (pack.version !== manifest.version || !Array.isArray(pack.files) || !pack.files.length
    || !pack.files.some(f => f.name === 'index.html')
    || pack.files.some(f => typeof f.name !== 'string' || !allowedFile(f.name) || typeof f.data !== 'string')
    || new Set(pack.files.map(f => f.name)).size !== pack.files.length) throw new Error('Update-Paket ist ungültig.')
  const target = path.join(root, 'content-versions', manifest.version)
  await fs.mkdir(target, { recursive: true })
  for (const file of pack.files) {
    const destination = path.join(target, file.name)
    await fs.mkdir(path.dirname(destination), { recursive: true })
    await fs.writeFile(destination, Buffer.from(file.data, 'base64'))
  }
  const active = { version: manifest.version, notes: manifest.notes }
  await fs.writeFile(path.join(root, 'active.tmp'), JSON.stringify(active))
  await fs.rename(path.join(root, 'active.tmp'), path.join(root, 'active.json'))
  return active
}
async function readState(root, bundledVersion) {
  const notes = bundledVersion === '1.3.4' ? skinNotes
    : bundledVersion === '1.3.3' ? facadeFixNotes
    : bundledVersion === '1.3.2' ? spawnFixNotes
    : bundledVersion === '1.3.1' ? mapFixNotes
    : bundledVersion === '1.3.0' ? campaignNotes
    : bundledVersion === '1.2.4' ? [...rallyNotes, ...skylineNotes, ...seasonNotes, ...tagNotes, ...contentNotes, ...initialNotes]
    : bundledVersion === '1.2.0' ? initialNotes : bundledVersion === '1.2.1'
    ? [...contentNotes, ...initialNotes] : bundledVersion === '1.2.2'
      ? [...tagNotes, ...contentNotes, ...initialNotes] : bundledVersion === '1.2.3'
        ? [...seasonNotes, ...tagNotes, ...contentNotes, ...initialNotes]
        : [...skylineNotes, ...seasonNotes, ...tagNotes, ...contentNotes, ...initialNotes]
  let active = { version: bundledVersion, notes, index: null }
  try {
    const saved = JSON.parse(await fs.readFile(path.join(root, 'active.json'), 'utf8'))
    if (isNewer(saved.version, bundledVersion) && Array.isArray(saved.notes)) {
      const index = path.join(root, 'content-versions', saved.version, 'index.html')
      await fs.access(index)
      active = { ...saved, index }
    }
  } catch { /* Start with bundled content if no installed update exists. */ }
  let seen = ''
  try { seen = await fs.readFile(path.join(root, 'seen-version.txt'), 'utf8') } catch { /* First launch. */ }
  return { ...active, unseen: seen !== active.version }
}
async function markSeen(root, version) {
  if (!versionParts(version)) return
  await fs.mkdir(root, { recursive: true })
  await fs.writeFile(path.join(root, 'seen-version.txt'), version)
}
module.exports = { isNewer, validManifest, checkUpdate, installUpdate, readState, markSeen, allowedFile }
