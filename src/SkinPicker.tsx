import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Check, Crown, Leaf, Lock, RotateCw, Shield, Sparkles, Sun, X } from 'lucide-react'
import modelUrls from 'virtual:prism-models'
import { skins, saveSkin, isSkinUnlocked, type Skin, type SkinId } from './skins'
import './skins.css'

type Props = {
  selected: SkinId
  progress: number
  onSelect: (skin: SkinId) => void
  onClose: () => void
}
const symbols = { crown: Crown, shield: Shield, leaf: Leaf, spark: Sparkles, sun: Sun }

function disposeObject(object: THREE.Object3D) {
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return
    child.geometry.dispose()
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) material.dispose()
  })
}

function SkinPreview({ skin }: { skin: Skin }) {
  const mount = useRef<HTMLDivElement>(null)
  const modelGroup = useRef<THREE.Group | null>(null)
  const angle = useRef(0)
  const drag = useRef<number | null>(null)
  const lastDrag = useRef(0)
  const [unavailable, setUnavailable] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const element = mount.current
    if (!element) return
    lastDrag.current = performance.now()
    let renderer: THREE.WebGLRenderer
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }) }
    catch { setUnavailable(true); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.25
    element.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(33, 1, .1, 30)
    camera.position.set(1.7, 1.65, -4.7)
    camera.lookAt(0, .94, 0)
    scene.add(new THREE.HemisphereLight('#e4f5ff', '#8279b7', 2.3))
    const key = new THREE.DirectionalLight('#fff0d9', 3)
    key.position.set(3, 5, -4); scene.add(key)
    const rim = new THREE.DirectionalLight('#a699ff', 2.5)
    rim.position.set(-3, 2, 3); scene.add(rim)
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, .16, 48),
      new THREE.MeshStandardMaterial({ color: '#283853', metalness: .36, roughness: .45 }))
    floor.position.y = -.1; scene.add(floor)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.92, .025, 8, 64),
      new THREE.MeshStandardMaterial({ color: '#7debd4', emissive: '#35a591', emissiveIntensity: .7 }))
    ring.rotation.x = Math.PI / 2; ring.position.y = -.01; scene.add(ring)
    const group = new THREE.Group()
    scene.add(group); modelGroup.current = group
    const resize = () => {
      const width = Math.max(element.clientWidth, 1)
      const height = Math.max(element.clientHeight, 1)
      renderer.setSize(width, height)
      camera.aspect = width / height; camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element); resize()
    let frame = 0, last = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = (time: number) => {
      const delta = last ? Math.min((time - last) / 1000, .05) : 0
      last = time
      if (!reduced && drag.current === null && time - lastDrag.current > 4500) angle.current += delta * .24
      group.rotation.y = angle.current
      renderer.render(scene, camera)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame); observer.disconnect()
      modelGroup.current = null
      disposeObject(scene)
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    }
  }, [])

  useEffect(() => {
    const group = modelGroup.current
    if (!group || unavailable) return
    setLoading(true)
    let cancelled = false
    const url = modelUrls[skin.modelKey]
    if (!url) { setUnavailable(true); return }
    const loader = new GLTFLoader()
    loader.load(url, gltf => {
      if (cancelled) { disposeObject(gltf.scene); return }
      const model = gltf.scene
      const bounds = new THREE.Box3().setFromObject(model)
      const size = bounds.getSize(new THREE.Vector3())
      const center = bounds.getCenter(new THREE.Vector3())
      const scale = size.y > 0 ? 1.8 / size.y : 1
      model.scale.multiplyScalar(scale)
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
      group.add(model); setLoading(false)
    }, undefined, () => { if (!cancelled) { setLoading(false); setUnavailable(true) } })
    return () => {
      cancelled = true
      for (const child of [...group.children]) { group.remove(child); disposeObject(child) }
    }
  }, [skin.modelKey, unavailable])

  return <div className="skin-preview-stage" style={{ '--skin-main': skin.primary, '--skin-accent': skin.accent } as React.CSSProperties}
    onPointerDown={e => { if (unavailable) return; drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
    onPointerMove={e => {
      if (drag.current === null) return
      angle.current += (e.clientX - drag.current) * .014
      drag.current = e.clientX; lastDrag.current = performance.now()
    }}
    onPointerUp={() => { drag.current = null; lastDrag.current = performance.now() }}
    onPointerCancel={() => { drag.current = null }}>
    <div className="skin-stage-grid" aria-hidden="true"/>
    <div className="skin-canvas" ref={mount} aria-label={'Drehbare 3D-Vorschau von ' + skin.name}/>
    {loading && !unavailable && <span className="skin-stage-message">Vorschau wird geladen …</span>}
    {unavailable && <div className="skin-preview-fallback"><SkinEmblem skin={skin}/><span>3D-Vorschau nicht verfügbar</span></div>}
    <div className="skin-stage-hint"><RotateCw size={14}/> {unavailable ? 'Skin-Auswahl verfügbar' : 'Ziehen zum Drehen'}</div>
  </div>
}

function SkinEmblem({ skin }: { skin: Skin }) {
  const Icon = symbols[skin.symbol]
  return <span className="skin-emblem" style={{ '--skin-main': skin.primary, '--skin-accent': skin.accent } as React.CSSProperties}>
    <Icon size={22} strokeWidth={2.2}/>
  </span>
}

export function SkinPicker({ selected, progress, onSelect, onClose }: Props) {
  const [candidate, setCandidate] = useState<SkinId>(selected)
  const dialog = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const skin = skins.find(s => s.id === candidate) || skins[0]
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.current?.querySelector<HTMLButtonElement>('.skin-close')?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(); return }
      if (e.key !== 'Tab' || !dialog.current) return
      const focusable = [...dialog.current.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
      const first = focusable[0], last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      document.body.style.overflow = oldOverflow
      previous?.focus()
    }
  }, [])
  const unlocked = isSkinUnlocked(candidate, progress)
  function confirm() { if (!unlocked) return; saveSkin(candidate); onSelect(candidate); onClose() }
  return <div className="skin-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="skin-dialog" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="skin-title">
      <header className="skin-header">
        <div><div className="skin-kicker"><span/> ARENA-STUDIO</div><h2 id="skin-title">Skin auswählen</h2></div>
        <button className="skin-close" onClick={onClose} aria-label="Skin-Auswahl schließen"><X size={21}/></button>
      </header>
      <div className="skin-body">
        <div className="skin-preview-column">
          <SkinPreview skin={skin}/>
          <div className="skin-preview-caption"><SkinEmblem skin={skin}/><div><h3>{skin.name}</h3><p>{skin.description}</p></div></div>
        </div>
        <div className="skin-list" aria-label="Verfügbare Skins">
          <div className="skin-list-heading"><span>Sammlung</span><small>{skins.length} Skins</small></div>
          {skins.map((item, index) => <button key={item.id} className={'skin-option' + (candidate === item.id ? ' is-selected' : '')}
            style={{ '--skin-main': item.primary, '--skin-accent': item.accent } as React.CSSProperties}
            aria-pressed={candidate === item.id} onClick={() => setCandidate(item.id)}>
            <SkinEmblem skin={item}/><span className="skin-option-text"><strong>{item.name}</strong><small>{isSkinUnlocked(item.id, progress) ? 'Kollektion ' + String(index + 1).padStart(2, '0') + ' · ' + item.series : progress >= (item.unlockAt || 0) ? 'Im Season Pass abholen' : 'Season Pass · ' + progress + ' / ' + item.unlockAt + ' Prismen'}</small></span>
            {!isSkinUnlocked(item.id, progress) ? <Lock size={16}/> : candidate === item.id ? <span className="skin-check"><Check size={16}/></span> : <span className="skin-radio"/>}
          </button>)}
        </div>
      </div>
      <footer className="skin-footer">
        <span><span className="skin-footer-dot"/> {unlocked ? candidate === selected ? 'Aktueller Skin' : 'Neue Auswahl' : progress >= (skin.unlockAt || 0) ? 'Im Season Pass abholen' : 'Noch ' + Math.max(0, (skin.unlockAt || 0) - progress) + ' Prismen sammeln'}</span>
        <div><button className="skin-cancel" onClick={onClose}>Abbrechen</button><button className="skin-confirm" disabled={!unlocked} onClick={confirm}>{unlocked ? <Check size={17}/> : <Lock size={17}/>} {unlocked ? 'Skin übernehmen' : 'Gesperrt'}</button></div>
      </footer>
    </div>
  </div>
}
