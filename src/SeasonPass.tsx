import { useEffect, useRef } from 'react'
import { Check, Crown, Lock, Sparkles, Ticket, Trophy, X } from 'lucide-react'
import { canClaim, claimReward, equippedReward, rewards, seasonXP, XP_PER_LEVEL, type SeasonProfile } from './season'
import './season.css'

type Props = { progress: number; profile: SeasonProfile; onChange: (profile: SeasonProfile) => void; onClose: () => void }
export function SeasonPass({ progress, profile, onChange, onClose }: Props) {
  const close = useRef<HTMLButtonElement>(null)
  const closeRef = useRef(onClose); closeRef.current = onClose
  const xp = seasonXP(progress)
  const level = Math.min(20, Math.floor(xp / XP_PER_LEVEL))
  const ready = rewards.filter(r => canClaim(r.id, progress, profile)).length
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() } }
    document.addEventListener('keydown', onKey, true)
    return () => { document.removeEventListener('keydown', onKey, true); previous?.focus() }
  }, [])
  return <div className="season-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className="season-dialog" role="dialog" aria-modal="true" aria-labelledby="season-title">
      <header className="season-header">
        <div><div className="season-kicker"><Ticket size={16}/> SEASON 01 · KOSTENLOS</div><h2 id="season-title">Prismen-Aufstieg</h2></div>
        <button ref={close} className="season-close" onClick={onClose} aria-label="Season Pass schließen"><X size={21}/></button>
      </header>
      <div className="season-summary">
        <div><strong>{xp.toLocaleString('de-DE')} XP</strong><span> · {progress} Prismen gesammelt</span></div>
        <div className="season-meter"><i style={{ width: Math.min(100, xp / (20 * XP_PER_LEVEL) * 100) + '%' }}/></div>
        <small>{level === 20 ? 'Alle Stufen erreicht' : 'Nächste Stufe bei ' + ((level + 1) * XP_PER_LEVEL).toLocaleString('de-DE') + ' XP'} · {ready} abholbar</small>
      </div>
      <div className="season-list">
        {rewards.map(reward => {
          const claimed = profile.claimed.includes(reward.id)
          const available = canClaim(reward.id, progress, profile)
          const equipped = reward.kind === 'trail' ? profile.trail === reward.id : reward.kind === 'badge' && profile.badge === reward.id
          const Icon = reward.kind === 'skin' ? Crown : reward.kind === 'trail' ? Sparkles : Trophy
          return <div key={reward.id} className={'season-row' + (reward.level === 20 ? ' season-boss' : '')}>
            <span className="season-level">{String(reward.level).padStart(2, '0')}</span>
            <span className="season-icon" style={{ color: reward.color || '#f5cb79' }}><Icon size={21}/></span>
            <div className="season-reward"><strong>{reward.name}</strong><small>{reward.kind === 'skin' ? 'Charakter-Skin' : reward.kind === 'trail' ? 'Laufspur' : 'Profilabzeichen'} · {reward.level * XP_PER_LEVEL} XP</small></div>
            {claimed ? reward.kind === 'skin' || equipped ? <span className="season-claimed"><Check size={16}/> {equipped ? 'Ausgerüstet' : 'Abgeholt'}</span> :
              <button onClick={() => onChange({ ...profile, ...(reward.kind === 'trail' ? { trail: reward.id } : { badge: reward.id }) })}>Ausrüsten</button>
              : available ? <button onClick={() => onChange(claimReward(reward.id, progress, profile))}>Abholen</button>
              : <span className="season-locked"><Lock size={15}/> Gesperrt</span>}
          </div>
        })}
      </div>
      <footer className="season-footer">Eine abgeschlossene Runde gibt 10 XP je Prisma. Skins wählst du nach dem Abholen unter Skins aus. {equippedReward(profile.badge, 'badge')?.name || ''}</footer>
    </section>
  </div>
}
