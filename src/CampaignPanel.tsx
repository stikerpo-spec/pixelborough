import { ArrowRight, Check, Clock3, Crosshair, Gamepad2, Lock, Sparkles } from 'lucide-react'
import { CAMPAIGN_MISSIONS, campaignMissionUnlocked, type CampaignMission, type CampaignProgress } from './campaign'

type Props = {
  progress: CampaignProgress
  disabled?: boolean
  onLaunch: (mission: CampaignMission) => void
}

export function CampaignPanel({ progress, disabled = false, onLaunch }: Props) {
  return <div className="campaign-panel">
    <div className="campaign-intro">
      <div className="campaign-art"><Sparkles size={25}/><span>EMERALD BAY</span></div>
      <div><p>Eine Einzelspieler-Geschichte über Emerald Bay und Sky Gardens.</p>
        <p className="small-note">Schließe jede Mission ab, um das nächste Kapitel freizuschalten. Der Fortschritt wird auf diesem Gerät gespeichert.</p>
      </div>
    </div>
    <div className="campaign-progress"><span>KAMPAGNENFORTSCHRITT</span><strong>{progress.cleared} / {CAMPAIGN_MISSIONS.length} Kapitel</strong>
      <i><b style={{ width: progress.cleared / CAMPAIGN_MISSIONS.length * 100 + '%' }}/></i>
    </div>
    <div className="campaign-missions">
      {CAMPAIGN_MISSIONS.map(mission => {
        const unlocked = campaignMissionUnlocked(mission, progress)
        const cleared = mission.chapter <= progress.cleared
        const icon = mission.mode === 'shooter' ? <Crosshair size={16}/> : mission.mode === 'rally' ? <Gamepad2 size={16}/> : <Sparkles size={16}/>
        return <article className={'campaign-mission' + (unlocked ? '' : ' locked') + (cleared ? ' cleared' : '')} key={mission.id}>
          <div className="campaign-number">{cleared ? <Check size={17}/> : unlocked ? String(mission.chapter).padStart(2, '0') : <Lock size={15}/>}</div>
          <div className="campaign-mission-copy"><span className="campaign-kicker">KAPITEL {String(mission.chapter).padStart(2, '0')} · {mission.map === 'emerald-bay' ? 'EMERALD BAY' : 'SKY GARDENS'}</span>
            <h3>{mission.title}</h3><p>{mission.briefing}</p>
            <div className="campaign-meta"><span>{icon}{mission.goalLabel}</span>
              {progress.best[mission.id] !== undefined && <span>Bestwert {progress.best[mission.id]}</span>}
            </div>
          </div>
          <button className="campaign-launch" disabled={!unlocked || disabled} onClick={() => onLaunch(mission)} aria-label={'Kapitel starten: ' + mission.title}>
            {cleared ? <><Check size={16}/> Nochmal</> : unlocked ? <>Starten <ArrowRight size={16}/></> : <><Lock size={15}/> Gesperrt</>}
          </button>
        </article>
      })}
    </div>
    <div className="campaign-footer"><Clock3 size={15}/> Offline-Kampagne · Spielstände bleiben lokal auf diesem Gerät.</div>
  </div>
}
