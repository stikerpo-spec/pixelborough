create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  emeralds integer not null default 0 check (emeralds >= 0),
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,20}$')
);

create unique index if not exists profiles_username_ci on public.profiles (lower(username));

create table if not exists public.clans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles(user_id),
  ranking_points bigint not null default 0 check (ranking_points >= 0),
  created_at timestamptz not null default now(),
  constraint clans_name_format check (name ~ '^[A-Za-z0-9_ ]{3,24}$')
);

create unique index if not exists clans_name_ci on public.clans (lower(name));

create table if not exists public.clan_members (
  clan_id uuid not null references public.clans(id) on delete cascade,
  user_id uuid not null unique references public.profiles(user_id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'officer', 'member')),
  joined_at timestamptz not null default now(),
  primary key (clan_id, user_id)
);

create table if not exists public.clan_invites (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references public.clans(id) on delete cascade,
  inviter_id uuid not null references public.profiles(user_id) on delete cascade,
  target_id uuid not null references public.profiles(user_id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  check (inviter_id <> target_id)
);

create unique index if not exists one_pending_clan_invite
  on public.clan_invites (clan_id, target_id) where status = 'pending';

create table if not exists public.emerald_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  delta integer not null check (delta between -50 and 25 and delta <> 0),
  reason text not null check (reason in ('round', 'campaign', 'clan_create')),
  created_at timestamptz not null default now()
);

create table if not exists public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score integer,
  emeralds_awarded integer not null default 0 check (emeralds_awarded between 0 and 10)
);

create index if not exists clan_invites_target_status on public.clan_invites (target_id, status, created_at desc);
create index if not exists clan_members_clan_joined on public.clan_members (clan_id, joined_at);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := coalesce(new.raw_user_meta_data ->> 'username', 'Runner_' || right(replace(new.id::text, '-', ''), 8));
  if requested_username !~ '^[A-Za-z0-9_]{3,20}$'
    or exists (select 1 from public.profiles where lower(username) = lower(requested_username)) then
    requested_username := 'Runner_' || right(replace(new.id::text, '-', ''), 8);
  end if;
  while exists (select 1 from public.profiles where lower(username) = lower(requested_username)) loop
    requested_username := 'Runner_' || right(replace(new.id::text, '-', ''), 8) || substr(md5(random()::text || clock_timestamp()::text), 1, 4);
  end loop;
  insert into public.profiles (user_id, username) values (new.id, requested_username)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists prism_profile_after_signup on auth.users;
create trigger prism_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create or replace function public.is_clan_member(p_clan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.clan_members m
    where m.clan_id = p_clan_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.set_my_username(p_username text)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  result public.profiles;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  if p_username !~ '^[A-Za-z0-9_]{3,20}$' then raise exception 'Name: 3–20 Zeichen, Buchstaben, Zahlen oder _'; end if;
  update public.profiles set username = p_username where user_id = auth.uid() returning * into result;
  if not found then raise exception 'Spielerprofil fehlt'; end if;
  return result;
end;
$$;

create or replace function public.create_clan(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  clan_id uuid;
  new_balance integer;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  if p_name !~ '^[A-Za-z0-9_ ]{3,24}$' then raise exception 'Clanname: 3–24 Buchstaben, Zahlen, Leerzeichen oder _'; end if;
  if exists (select 1 from public.clan_members where user_id = auth.uid()) then raise exception 'Du bist bereits in einem Clan'; end if;
  update public.profiles set emeralds = emeralds - 50
    where user_id = auth.uid() and emeralds >= 50
    returning emeralds into new_balance;
  if not found then raise exception 'Ein Clan kostet 50 Smaragde'; end if;
  insert into public.clans (name, owner_id) values (p_name, auth.uid()) returning id into clan_id;
  insert into public.clan_members (clan_id, user_id, role) values (clan_id, auth.uid(), 'owner');
  insert into public.emerald_ledger (user_id, delta, reason) values (auth.uid(), -50, 'clan_create');
  return jsonb_build_object('id', clan_id, 'name', p_name, 'emeralds', new_balance);
end;
$$;

create or replace function public.invite_to_clan(p_clan_id uuid, p_username text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
  invite_id uuid;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  if not exists (
    select 1 from public.clan_members m
    where m.clan_id = p_clan_id and m.user_id = auth.uid() and m.role in ('owner', 'officer')
  ) then raise exception 'Nur Clanleitung und Offiziere können einladen'; end if;
  if (select count(*) from public.clan_members where clan_id = p_clan_id) >= 50 then raise exception 'Dieser Clan ist voll'; end if;
  select user_id into target from public.profiles where lower(username) = lower(trim(p_username));
  if target is null then raise exception 'Spielername nicht gefunden'; end if;
  if target = auth.uid() then raise exception 'Du bist bereits in diesem Clan'; end if;
  if exists (select 1 from public.clan_members where user_id = target) then raise exception 'Spieler ist bereits in einem Clan'; end if;
  insert into public.clan_invites (clan_id, inviter_id, target_id)
    values (p_clan_id, auth.uid(), target) returning id into invite_id;
  return invite_id;
end;
$$;

create or replace function public.respond_to_clan_invite(p_invite_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite public.clan_invites;
  clan_name text;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  select * into invite from public.clan_invites
    where id = p_invite_id and target_id = auth.uid() for update;
  if not found then raise exception 'Einladung nicht gefunden'; end if;
  if invite.status <> 'pending' or invite.expires_at <= now() then raise exception 'Einladung ist abgelaufen'; end if;
  if not p_accept then
    update public.clan_invites set status = 'declined' where id = invite.id;
    return jsonb_build_object('accepted', false);
  end if;
  if exists (select 1 from public.clan_members where user_id = auth.uid()) then raise exception 'Du bist bereits in einem Clan'; end if;
  select name into clan_name from public.clans where id = invite.clan_id;
  insert into public.clan_members (clan_id, user_id, role) values (invite.clan_id, auth.uid(), 'member');
  update public.clan_invites set status = 'accepted' where id = invite.id;
  return jsonb_build_object('accepted', true, 'clan_id', invite.clan_id, 'clan_name', clan_name);
end;
$$;

create or replace function public.get_my_clan_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when membership.clan_id is null then null else jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'owner_id', c.owner_id,
    'my_role', membership.role,
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('username', p.username, 'role', m.role) order by m.joined_at)
      from public.clan_members m join public.profiles p on p.user_id = m.user_id
      where m.clan_id = c.id
    ), '[]'::jsonb)
  ) end
  from (select clan_id, role from public.clan_members where user_id = auth.uid() limit 1) membership
  left join public.clans c on c.id = membership.clan_id;
$$;

create or replace function public.get_my_clan_invites()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'clan_id', i.clan_id, 'clan_name', c.name,
    'inviter', p.username, 'created_at', i.created_at, 'expires_at', i.expires_at
  ) order by i.created_at desc), '[]'::jsonb)
  from public.clan_invites i
  join public.clans c on c.id = i.clan_id
  join public.profiles p on p.user_id = i.inviter_id
  where i.target_id = auth.uid() and i.status = 'pending' and i.expires_at > now();
$$;

create or replace function public.leave_clan()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  membership public.clan_members;
  clan_name text;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  select * into membership from public.clan_members where user_id = auth.uid() for update;
  if not found then raise exception 'Du bist in keinem Clan'; end if;
  select name into clan_name from public.clans where id = membership.clan_id;
  if membership.role = 'owner' then
    delete from public.clans where id = membership.clan_id;
    return 'Clan aufgelöst: ' || clan_name;
  end if;
  delete from public.clan_members where clan_id = membership.clan_id and user_id = auth.uid();
  return 'Clan verlassen: ' || clan_name;
end;
$$;

create or replace function public.get_clan_leaderboard()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', ranked.id, 'name', ranked.name, 'points', ranked.ranking_points, 'members', ranked.member_count
  ) order by ranked.ranking_points desc, ranked.created_at asc), '[]'::jsonb)
  from (
    select c.id, c.name, c.ranking_points, c.created_at, count(m.user_id)::integer as member_count
    from public.clans c left join public.clan_members m on m.clan_id = c.id
    group by c.id, c.name, c.ranking_points, c.created_at
    order by c.ranking_points desc, c.created_at asc
    limit 25
  ) ranked;
$$;

create or replace function public.start_game_round()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  round_id uuid;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  if exists (
    select 1 from public.game_rounds r
    where r.user_id = auth.uid() and r.finished_at is null
      and r.started_at > now() - interval '30 seconds'
  ) then raise exception 'Bitte warte einen Moment bis zur nächsten Runde'; end if;
  insert into public.game_rounds (user_id) values (auth.uid()) returning id into round_id;
  return round_id;
end;
$$;

create or replace function public.finish_game_round(p_round_id uuid, p_score integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  round public.game_rounds;
  score_value integer;
  earned_today integer;
  reward integer;
  new_balance integer;
begin
  if auth.uid() is null then raise exception 'Anmeldung erforderlich'; end if;
  select * into round from public.game_rounds
    where id = p_round_id and user_id = auth.uid() for update;
  if not found then raise exception 'Runde nicht gefunden'; end if;
  if round.finished_at is not null then raise exception 'Belohnung für diese Runde bereits abgeholt'; end if;
  if now() - round.started_at < interval '30 seconds' then raise exception 'Runde muss mindestens 30 Sekunden laufen'; end if;
  if now() - round.started_at > interval '30 minutes' then raise exception 'Runde ist abgelaufen'; end if;
  score_value := greatest(0, least(coalesce(p_score, 0), 200));
  reward := least(10, floor(score_value / 3.0)::integer);
  select coalesce(sum(l.delta), 0)::integer into earned_today
    from public.emerald_ledger l
    where l.user_id = auth.uid() and l.reason = 'round' and l.delta > 0
      and l.created_at >= date_trunc('day', now());
  reward := least(reward, greatest(0, 20 - earned_today));
  update public.game_rounds set finished_at = now(), score = score_value, emeralds_awarded = reward where id = round.id;
  if reward > 0 then
    update public.profiles set emeralds = emeralds + reward where user_id = auth.uid() returning emeralds into new_balance;
    insert into public.emerald_ledger (user_id, delta, reason) values (auth.uid(), reward, 'round');
  else
    select emeralds into new_balance from public.profiles where user_id = auth.uid();
  end if;
  update public.clans c set ranking_points = c.ranking_points + score_value
    where c.id = (select m.clan_id from public.clan_members m where m.user_id = auth.uid());
  return jsonb_build_object('score', score_value, 'emeralds_awarded', reward, 'emeralds', new_balance);
end;
$$;

alter table public.profiles enable row level security;
alter table public.clans enable row level security;
alter table public.clan_members enable row level security;
alter table public.clan_invites enable row level security;
alter table public.emerald_ledger enable row level security;
alter table public.game_rounds enable row level security;

drop policy if exists profiles_read_self on public.profiles;
create policy profiles_read_self on public.profiles for select to authenticated using (user_id = auth.uid());

drop policy if exists clans_read_members on public.clans;
create policy clans_read_members on public.clans for select to authenticated using (public.is_clan_member(id));

drop policy if exists members_read_clan on public.clan_members;
create policy members_read_clan on public.clan_members for select to authenticated using (public.is_clan_member(clan_id));

drop policy if exists invites_read_participants on public.clan_invites;
create policy invites_read_participants on public.clan_invites for select to authenticated using (inviter_id = auth.uid() or target_id = auth.uid());

drop policy if exists emeralds_read_self on public.emerald_ledger;
create policy emeralds_read_self on public.emerald_ledger for select to authenticated using (user_id = auth.uid());

revoke all on public.profiles, public.clans, public.clan_members, public.clan_invites, public.emerald_ledger, public.game_rounds from anon, authenticated;
grant select on public.profiles, public.clans, public.clan_members, public.clan_invites, public.emerald_ledger to authenticated;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
revoke all on function public.is_clan_member(uuid) from public, anon;
revoke all on function public.set_my_username(text) from public, anon;
revoke all on function public.create_clan(text) from public, anon;
revoke all on function public.invite_to_clan(uuid, text) from public, anon;
revoke all on function public.respond_to_clan_invite(uuid, boolean) from public, anon;
revoke all on function public.get_my_clan_overview() from public, anon;
revoke all on function public.get_my_clan_invites() from public, anon;
revoke all on function public.leave_clan() from public, anon;
revoke all on function public.get_clan_leaderboard() from public, anon;
revoke all on function public.start_game_round() from public, anon;
revoke all on function public.finish_game_round(uuid, integer) from public, anon;
grant execute on function public.is_clan_member(uuid) to authenticated;
grant execute on function public.set_my_username(text) to authenticated;
grant execute on function public.create_clan(text) to authenticated;
grant execute on function public.invite_to_clan(uuid, text) to authenticated;
grant execute on function public.respond_to_clan_invite(uuid, boolean) to authenticated;
grant execute on function public.get_my_clan_overview() to authenticated;
grant execute on function public.get_my_clan_invites() to authenticated;
grant execute on function public.leave_clan() to authenticated;
grant execute on function public.get_clan_leaderboard() to authenticated;
grant execute on function public.start_game_round() to authenticated;
grant execute on function public.finish_game_round(uuid, integer) to authenticated;
