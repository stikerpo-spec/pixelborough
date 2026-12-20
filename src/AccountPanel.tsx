import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Check, Gem, LogOut, Mail, Shield, UsersRound, X } from 'lucide-react'
import { cloud, cloudConfigured, loadClanInvites, loadClanLeaderboard, loadClanOverview, loadOnlineProfile, type ClanInvite, type ClanOverview, type ClanRank, type OnlineProfile } from './cloud'

type Props = { initialName: string; onNameChange: (name: string) => void; onClose: () => void }

export function AccountPanel({ initialName, onNameChange, onClose }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState(initialName)
  const [profile, setProfile] = useState<OnlineProfile | null>(null)
  const [clan, setClan] = useState<ClanOverview | null>(null)
  const [invites, setInvites] = useState<ClanInvite[]>([])
  const [ranking, setRanking] = useState<ClanRank[]>([])
  const [clanName, setClanName] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [guest, setGuest] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!cloud) return
    setBusy(true); setError('')
    try {
      const { data: { session }, error: sessionError } = await cloud.auth.getSession()
      if (sessionError) throw sessionError
      if (!session) { setProfile(null); setClan(null); setInvites([]); return }
      setGuest(!!session.user.is_anonymous)
      const [nextProfile, nextClan, nextInvites, nextRanking] = await Promise.all([
        loadOnlineProfile(), loadClanOverview(), loadClanInvites(), loadClanLeaderboard(),
      ])
      setProfile(nextProfile); setUsername(nextProfile?.username || initialName)
      setClan(nextClan); setInvites(nextInvites); setRanking(nextRanking)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Online-Daten konnten nicht geladen werden.') }
    finally { setBusy(false) }
  }, [initialName])

  useEffect(() => { void refresh() }, [refresh])

  async function run(action: () => Promise<void>, success?: string) {
    setBusy(true); setError(''); setNotice('')
    try { await action(); if (success) setNotice(success); await refresh() }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Aktion fehlgeschlagen.') }
    finally { setBusy(false) }
  }

  async function signUp() {
    const client = cloud
    if (!client) return
    const name = username.trim()
    await run(async () => {
      const { data, error: authError } = await client.auth.signUp({ email: email.trim(), password,
        options: { data: { username: name } } })
      if (authError) throw authError
      if (data.user && data.session) {
        const { error: nameError } = await client.rpc('set_my_username', { p_username: name })
        if (nameError) throw nameError
        onNameChange(name)
      } else setNotice('Bitte bestätige zuerst die E-Mail-Adresse. Danach kannst du dich hier anmelden.')
    })
  }

  async function signIn() {
    const client = cloud
    if (!client) return
    await run(async () => {
      const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password })
      if (authError) throw authError
    })
  }

  async function signInGuest() {
    const client = cloud
    if (!client) return
    await run(async () => {
      const { error: authError } = await client.auth.signInAnonymously({ options: { data: { username: username.trim() } } })
      if (authError) throw authError
      if (username.trim()) {
        const { error: nameError } = await client.rpc('set_my_username', { p_username: username.trim() })
        if (nameError) throw nameError
        onNameChange(username.trim())
      }
    })
  }

  async function linkGuest() {
    const client = cloud
    if (!client) return
    await run(async () => {
      const { error: authError } = await client.auth.updateUser({ email: email.trim(), password })
      if (authError) throw authError
      const { error: nameError } = await client.rpc('set_my_username', { p_username: username.trim() })
      if (nameError) throw nameError
      onNameChange(username.trim())
    }, 'Login-Daten verknüpft. Prüfe bei Bedarf deine E-Mail zur Bestätigung.')
  }

  async function createClan() {
    const client = cloud
    if (!client) return
    await run(async () => {
      const { error: actionError } = await client.rpc('create_clan', { p_name: clanName.trim() })
      if (actionError) throw actionError
      setClanName('')
    }, 'Clan erstellt. 50 Smaragde wurden abgezogen.')
  }

  async function inviteFriend() {
    const client = cloud
    if (!client || !clan) return
    await run(async () => {
      const { error: actionError } = await client.rpc('invite_to_clan', { p_clan_id: clan.id, p_username: inviteName.trim() })
      if (actionError) throw actionError
      setInviteName('')
    }, 'Einladung gesendet.')
  }

  async function answerInvite(invite: ClanInvite, accept: boolean) {
    const client = cloud
    if (!client) return
    await run(async () => {
      const { error: actionError } = await client.rpc('respond_to_clan_invite', { p_invite_id: invite.id, p_accept: accept })
      if (actionError) throw actionError
    }, accept ? 'Du bist dem Clan beigetreten.' : 'Einladung abgelehnt.')
  }

  async function signOut() {
    const client = cloud
    if (!client) return
    await run(async () => {
      const { error: authError } = await client.auth.signOut()
      if (authError) throw authError
    }, 'Abgemeldet.')
  }

  async function leaveClan() {
    const client = cloud
    if (!client || !clan) return
    const prompt = clan.my_role === 'owner' ? 'Clan auflösen? Alle Mitglieder werden entfernt.' : 'Clan wirklich verlassen?'
    if (!window.confirm(prompt)) return
    await run(async () => {
      const { error: actionError } = await client.rpc('leave_clan')
      if (actionError) throw actionError
    }, clan.my_role === 'owner' ? 'Clan aufgelöst.' : 'Clan verlassen.')
  }

  return <div className="modal-backdrop account-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="dialog account-dialog" role="dialog" aria-modal="true" aria-label="Account und Clan">
      <button className="close" onClick={onClose} aria-label="Schließen"><X size={20}/></button>
      <div className="dialog-kicker"><span/> ONLINE-PROFIL</div>
      <h2>Account &amp; Clans</h2>
      {!cloudConfigured ? <>
        <p>Das Online-Backend ist noch nicht verbunden. Accounts, Smaragde und Clan-Einladungen werden erst aktiv, wenn ein kostenloses Supabase-Projekt eingerichtet ist.</p>
        <div className="account-setup"><Shield size={20}/><span>Die Datenbankregeln ziehen die 50 Smaragde beim Erstellen eines Clans atomar ab. Das öffentliche Spiel bekommt nur den Client-Schlüssel; ein Service-Schlüssel gehört nie in die App.</span></div>
        <p className="small-note">Ein Gastkonto bleibt auf diesem Gerät. Für Gerätewechsel brauchst du Login-Daten und bestätigte E-Mail.</p>
      </> : !profile ? <>
        <p>Erstelle ein Online-Profil oder melde dich an. Dein Anzeigename ist für Clan-Einladungen sichtbar.</p>
        <label className="input-label">Spielname<input value={username} maxLength={20} autoComplete="username" onChange={event => setUsername(event.target.value)}/></label>
        <label className="input-label">E-Mail<input value={email} type="email" autoComplete="email" onChange={event => setEmail(event.target.value)}/></label>
        <label className="input-label">Passwort<input value={password} type="password" minLength={8} autoComplete="new-password" onChange={event => setPassword(event.target.value)}/></label>
        <button className="dialog-primary" disabled={busy || !email.includes('@') || password.length < 8 || username.trim().length < 3} onClick={() => void signUp()}><Mail size={17}/> Account erstellen</button>
        <button className="dialog-secondary" disabled={busy || !email.includes('@') || password.length < 8} onClick={() => void signIn()}>Mit Login anmelden <ArrowRight size={17}/></button>
        <button className="subtle-button" disabled={busy || username.trim().length < 3} onClick={() => void signInGuest()}>Ohne E-Mail als Gast starten</button>
        <p className="small-note">Gastprofile sind an dieses Gerät gebunden. Nutze keine privaten Daten als Spielnamen.</p>
      </> : <>
        <div className="online-profile-card"><div><small>SPIELNAME</small><strong>{profile.username}</strong></div><span className="emerald-balance"><Gem size={17}/>{profile.emeralds}</span></div>
        {guest && <div className="account-setup"><Shield size={18}/><span>Gastkonto auf diesem Gerät. Füge Login-Daten hinzu, damit dein Fortschritt mit deinem Login verknüpft bleibt.</span></div>}
        {guest && <>
          <label className="input-label">Spielname<input value={username} maxLength={20} onChange={event => setUsername(event.target.value)}/></label>
          <label className="input-label">E-Mail<input value={email} type="email" autoComplete="email" onChange={event => setEmail(event.target.value)}/></label>
          <label className="input-label">Passwort<input value={password} type="password" minLength={8} autoComplete="new-password" onChange={event => setPassword(event.target.value)}/></label>
          <button className="dialog-secondary" disabled={busy || !email.includes('@') || password.length < 8 || username.trim().length < 3} onClick={() => void linkGuest()}><Mail size={17}/> Login-Daten hinzufügen</button>
        </>}
        <div className="clan-section"><h3><UsersRound size={17}/> Clan</h3>
          {clan ? <>
            <div className="online-profile-card"><div><small>DEIN CLAN</small><strong>{clan.name}</strong></div><span>{clan.members.length} Mitglieder</span></div>
            <div className="clan-members">{clan.members.map(member => <div key={member.username}><span>{member.username}</span><small>{member.role === 'owner' ? 'Leitung' : member.role === 'officer' ? 'Offizier' : 'Mitglied'}</small></div>)}</div>
            {clan.my_role !== 'member' && <>
              <label className="input-label">Freund einladen (Spielname)<input value={inviteName} maxLength={20} onChange={event => setInviteName(event.target.value)}/></label>
              <button className="dialog-secondary" disabled={busy || inviteName.trim().length < 3} onClick={() => void inviteFriend()}>Einladung senden <ArrowRight size={17}/></button>
            </>}
            <button className="subtle-button" disabled={busy} onClick={() => void leaveClan()}><LogOut size={16}/> {clan.my_role === 'owner' ? 'Clan auflösen' : 'Clan verlassen'}</button>
          </> : <>
            <p className="small-note">Ein Clan kostet 50 Smaragde. Der Betrag wird erst nach bestätigter Gründung abgezogen.</p>
            <label className="input-label">Neuer Clanname<input value={clanName} maxLength={24} onChange={event => setClanName(event.target.value)}/></label>
            <button className="dialog-primary" disabled={busy || profile.emeralds < 50 || clanName.trim().length < 3} onClick={() => void createClan()}><Gem size={17}/> Clan erstellen · 50</button>
          </>}
        </div>
        {!!invites.length && <div className="clan-section"><h3>Einladungen</h3>{invites.map(invite => <div className="clan-invite" key={invite.id}><span><b>{invite.clan_name}</b><small>von {invite.inviter}</small></span><button aria-label="Clan beitreten" disabled={busy} onClick={() => void answerInvite(invite, true)}><Check size={17}/></button><button aria-label="Einladung ablehnen" disabled={busy} onClick={() => void answerInvite(invite, false)}><X size={17}/></button></div>)}</div>}
        <div className="clan-section"><h3>Clan-Rangliste</h3>{ranking.length ? ranking.slice(0, 10).map((rank, index) => <div className="clan-rank" key={rank.id}><b>{index + 1}</b><span>{rank.name}<small>{rank.members} Mitglieder</small></span><strong>{rank.points}</strong></div>) : <p className="small-note">Noch keine Clans in der Rangliste.</p>}</div>
        <button className="subtle-button" disabled={busy} onClick={() => void signOut()}><LogOut size={16}/> Abmelden</button>
      </>}
      {busy && <p className="small-note" role="status">Online-Daten werden geladen …</p>}
      {notice && <p className="online-success" role="status">{notice}</p>}
      {error && <p className="error-note" role="status">{error}</p>}
      <button className="dialog-secondary" onClick={onClose}>Schließen</button>
    </section>
  </div>
}
