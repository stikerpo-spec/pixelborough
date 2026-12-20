import type { GameMode, MapId } from './simulation'
import { getPlayerValue, setPlayerValue } from './storage'

export type CampaignMission = {
  id: string
  chapter: number
  title: string
  map: MapId
  mode: GameMode
  goal: number
  goalLabel: string
  briefing: string
}

export const CAMPAIGN_MISSIONS: CampaignMission[] = [
  {
    id: 'harbor-signal', chapter: 1, title: 'Licht über dem Hafen', map: 'emerald-bay', mode: 'collect',
    goal: 8, goalLabel: '8 Prismen sichern', briefing: 'Die Hafenbojen sind ausgefallen. Sammle Energieprismen, um den Signalgeber zu starten.',
  },
  {
    id: 'glassway', chapter: 2, title: 'Der Glasweg', map: 'emerald-bay', mode: 'rally',
    goal: 10, goalLabel: '10 Checkpoints erreichen', briefing: 'Eine Datenkapsel muss durch die ganze Bucht. Folge der Route bis zum alten Bahnhof.',
  },
  {
    id: 'training-yard', chapter: 3, title: 'Trainingshof', map: 'sky-gardens', mode: 'shooter',
    goal: 8, goalLabel: '8 Trainingsbots stoppen', briefing: 'Die Sicherheitsbots blockieren den Weg in die Gärten. Teste alle drei Blaster.',
  },
  {
    id: 'old-town', chapter: 4, title: 'Unruhe in der Altstadt', map: 'emerald-bay', mode: 'shooter',
    goal: 12, goalLabel: '12 Bots stoppen', briefing: 'Die Altstadt wird von fehlerhaften Patrouillen überrannt. Räume die Straßen frei.',
  },
  {
    id: 'beacon-run', chapter: 5, title: 'Zum Leuchtturm', map: 'sky-gardens', mode: 'rally',
    goal: 8, goalLabel: '8 Checkpoints erreichen', briefing: 'Ein Sturm zieht auf. Bring die Notstromzelle über die Dachroute zum Leuchtturm.',
  },
  {
    id: 'bay-guardian', chapter: 6, title: 'Wächter der Bucht', map: 'emerald-bay', mode: 'shooter',
    goal: 1, goalLabel: 'Stikerpo besiegen', briefing: 'Stikerpo, der Boss der Arena, hat die Verteidigung übernommen. Besiege ihn und sichere Emerald Bay.',
  },
]

export type CampaignProgress = { cleared: number; best: Record<string, number> }
const KEY = 'prism-run.campaign.v1'

export function loadCampaignProgress(): CampaignProgress {
  try {
    const raw = getPlayerValue(KEY)
    if (!raw) return { cleared: 0, best: {} }
    const value = JSON.parse(raw) as Partial<CampaignProgress>
    const cleared = Number.isFinite(value.cleared) ? Math.max(0, Math.min(CAMPAIGN_MISSIONS.length, Math.floor(value.cleared!))) : 0
    const best = value.best && typeof value.best === 'object' ? value.best : {}
    return { cleared, best }
  } catch { return { cleared: 0, best: {} } }
}

export function saveCampaignResult(mission: CampaignMission, score: number, won: boolean): CampaignProgress {
  const previous = loadCampaignProgress()
  const best = { ...previous.best, [mission.id]: Math.max(previous.best[mission.id] || 0, Math.floor(score)) }
  const cleared = won ? Math.max(previous.cleared, mission.chapter) : previous.cleared
  const next = { cleared, best }
  setPlayerValue(KEY, JSON.stringify(next))
  return next
}

export function campaignMissionUnlocked(mission: CampaignMission, progress: CampaignProgress): boolean {
  return mission.chapter <= progress.cleared + 1
}
