import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ''

export const cloudConfigured = !!url && !!key && !url.includes('your-project') && !key.includes('your-anon-key')
export const cloud = cloudConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null

export type OnlineProfile = { user_id: string; username: string; emeralds: number }
export type ClanMember = { username: string; role: 'owner' | 'officer' | 'member' }
export type ClanOverview = { id: string; name: string; owner_id: string; my_role: ClanMember['role']; members: ClanMember[] }
export type ClanInvite = { id: string; clan_id: string; clan_name: string; inviter: string; created_at: string; expires_at: string }
export type ClanRank = { id: string; name: string; points: number; members: number }

export async function requireCloud() {
  if (!cloud) throw new Error('Das kostenlose Online-Backend ist noch nicht verbunden.')
  const { data: { session }, error } = await cloud.auth.getSession()
  if (error) throw error
  if (!session) throw new Error('Bitte melde dich zuerst an.')
  return cloud
}

export async function loadOnlineProfile(): Promise<OnlineProfile | null> {
  const client = await requireCloud()
  const { data, error } = await client.from('profiles').select('user_id,username,emeralds').single()
  if (error) throw error
  return data
}

export async function loadClanOverview(): Promise<ClanOverview | null> {
  const client = await requireCloud()
  const { data, error } = await client.rpc('get_my_clan_overview')
  if (error) throw error
  return data as ClanOverview | null
}

export async function loadClanInvites(): Promise<ClanInvite[]> {
  const client = await requireCloud()
  const { data, error } = await client.rpc('get_my_clan_invites')
  if (error) throw error
  return (data || []) as ClanInvite[]
}

export async function loadClanLeaderboard(): Promise<ClanRank[]> {
  const client = await requireCloud()
  const { data, error } = await client.rpc('get_clan_leaderboard')
  if (error) throw error
  return (data || []) as ClanRank[]
}

export async function startOnlineRound(): Promise<string | null> {
  if (!cloud) return null
  const { data: { session }, error: sessionError } = await cloud.auth.getSession()
  if (sessionError) throw sessionError
  if (!session) return null
  const { data, error } = await cloud.rpc('start_game_round')
  if (error) throw error
  return data as string
}

export async function finishOnlineRound(roundId: string, score: number): Promise<number> {
  const client = await requireCloud()
  const { data, error } = await client.rpc('finish_game_round', { p_round_id: roundId, p_score: Math.max(0, Math.floor(score)) })
  if (error) throw error
  return Number((data as { emeralds_awarded?: unknown } | null)?.emeralds_awarded) || 0
}
