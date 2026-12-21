-- Perfiles: tu drag (una por cuenta de Google), amigas, mensajes, bloqueos, denuncias y avisos.
-- Solo las cuentas de Google tienen perfil (las invitadas siguen jugando como siempre, sin parte social).

-- ¿La sesión es de una cuenta de verdad (no invitada)?
create or replace function public.es_cuenta()
returns boolean language sql stable as $$
  select auth.uid() is not null and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
$$;

-- ------------------------------ Perfil y drag ------------------------------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  drag_name text not null check (char_length(drag_name) between 2 and 28),
  -- Para que no haya dos drags con el mismo nombre (sin mayúsculas ni espacios de más)
  drag_key text generated always as (lower(regexp_replace(btrim(drag_name), '\s+', ' ', 'g'))) stored unique,
  frase text not null default '' check (char_length(frase) <= 90),
  estilo text not null default '' check (char_length(estilo) <= 24),
  ciudad text not null default '' check (char_length(ciudad) <= 40),
  color text not null default '#e0458f' check (color ~ '^#[0-9a-fA-F]{6}$'),
  marco text not null default 'liso' check (char_length(marco) <= 16),
  modelo int not null default 0 check (modelo between 0 and 31),
  -- Las diez habilidades (1 a 10)
  habilidades jsonb not null default '{}'::jsonb,
  -- Ropa que lleva (ids del armario) y resumen público de su progreso (coronas, mejores track records...)
  ropa jsonb not null default '{}'::jsonb,
  publico jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "perfiles: los ve quien ha entrado" on public.profiles for select to authenticated using (true);
create policy "perfiles: crear el mío" on public.profiles for insert to authenticated with check (user_id = auth.uid() and public.es_cuenta());
create policy "perfiles: cambiar el mío" on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.es_cuenta());
create policy "perfiles: borrar el mío" on public.profiles for delete to authenticated using (user_id = auth.uid());

create or replace function public.profiles_guard()
returns trigger language plpgsql set search_path = public as $$
declare k text; v numeric; n int := 0;
begin
  if jsonb_typeof(new.habilidades) <> 'object' then raise exception 'habilidades no válidas'; end if;
  for k, v in select key, value::numeric from jsonb_each_text(new.habilidades) loop
    if k not in ('maquillaje','baile','canto','costura','comedia','interpretacion','improvisacion','lipsync','carisma','moda') then raise exception 'habilidad desconocida: %', left(k, 20); end if;
    if v < 1 or v > 10 then raise exception 'cada habilidad va de 1 a 10'; end if;
    n := n + 1;
  end loop;
  if n <> 10 then raise exception 'faltan habilidades'; end if;
  if pg_column_size(new.ropa) > 4000 or pg_column_size(new.publico) > 20000 then raise exception 'perfil demasiado grande'; end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles for each row execute function public.profiles_guard();

-- ------------------------------ Bloqueos ------------------------------
create table if not exists public.blocks (
  blocker uuid not null references auth.users (id) on delete cascade default auth.uid(),
  blocked uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table public.blocks enable row level security;
create policy "bloqueos: los míos" on public.blocks for select to authenticated using (blocker = auth.uid());
create policy "bloqueos: bloquear" on public.blocks for insert to authenticated with check (blocker = auth.uid());
create policy "bloqueos: desbloquear" on public.blocks for delete to authenticated using (blocker = auth.uid());

create or replace function public.bloqueadas(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a))
$$;

-- ------------------------------ Amigas ------------------------------
create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  from_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  to_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pendiente' check (status in ('pendiente', 'aceptada')),
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create unique index if not exists friendships_par on public.friendships (least(from_id, to_id), greatest(from_id, to_id));
alter table public.friendships enable row level security;
create policy "amigas: las mías" on public.friendships for select to authenticated using (auth.uid() in (from_id, to_id));
create policy "amigas: mandar solicitud" on public.friendships for insert to authenticated
  with check (from_id = auth.uid() and status = 'pendiente' and public.es_cuenta() and not public.bloqueadas(from_id, to_id));
create policy "amigas: aceptar" on public.friendships for update to authenticated using (to_id = auth.uid()) with check (to_id = auth.uid() and status = 'aceptada');
create policy "amigas: quitar o rechazar" on public.friendships for delete to authenticated using (auth.uid() in (from_id, to_id));

create or replace function public.son_amigas(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friendships where status = 'aceptada' and ((from_id = a and to_id = b) or (from_id = b and to_id = a)))
    and not public.bloqueadas(a, b)
$$;

-- Al bloquear, se rompe la amistad (o la solicitud)
create or replace function public.blocks_after()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from friendships where (from_id = new.blocker and to_id = new.blocked) or (from_id = new.blocked and to_id = new.blocker);
  return new;
end $$;
drop trigger if exists blocks_after on public.blocks;
create trigger blocks_after after insert on public.blocks for each row execute function public.blocks_after();

-- ------------------------------ Mensajes (solo entre amigas) ------------------------------
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  from_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  to_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_chat on public.messages (least(from_id, to_id), greatest(from_id, to_id), created_at desc);
alter table public.messages enable row level security;
create policy "mensajes: los de mis chats" on public.messages for select to authenticated using (auth.uid() in (from_id, to_id));
create policy "mensajes: escribir a una amiga" on public.messages for insert to authenticated
  with check (from_id = auth.uid() and public.son_amigas(from_id, to_id));
create policy "mensajes: marcar leídos" on public.messages for update to authenticated using (to_id = auth.uid()) with check (to_id = auth.uid());

-- Que nadie inunde: como mucho 30 mensajes por minuto
create or replace function public.messages_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from messages where from_id = new.from_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'demasiados mensajes seguidos';
  end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists messages_guard on public.messages;
create trigger messages_guard before insert on public.messages for each row execute function public.messages_guard();

-- ------------------------------ Denuncias (las mira la admin en el panel de Supabase) ------------------------------
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references auth.users (id) on delete cascade default auth.uid(),
  reported uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  message_id bigint references public.messages (id) on delete set null,
  created_at timestamptz not null default now(),
  check (reporter <> reported)
);
alter table public.reports enable row level security;
create policy "denuncias: denunciar" on public.reports for insert to authenticated with check (reporter = auth.uid());
-- Sin lectura desde el navegador: se revisan en el panel (tabla reports).

-- ------------------------------ Avisos ------------------------------
-- solicitud · aceptada · rival (te han metido en su temporada) · invitacion (a una sala) · mensaje
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  from_id uuid references auth.users (id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('solicitud', 'aceptada', 'rival', 'invitacion', 'mensaje')),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 4000),
  reward int not null default 0 check (reward between 0 and 5000),
  claimed boolean not null default false,
  claimed_at timestamptz,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
create policy "avisos: los míos" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "avisos: mandar" on public.notifications for insert to authenticated
  with check (from_id = auth.uid() and claimed = false and claimed_at is null and read = false
    and not public.bloqueadas(from_id, user_id)
    and (kind in ('solicitud', 'aceptada') or public.son_amigas(from_id, user_id)));
create policy "avisos: marcar leídos" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "avisos: borrar los míos" on public.notifications for delete to authenticated using (user_id = auth.uid());

-- Premio por jugar en la temporada de otra: como mucho uno al día (devuelve lo que se cobra; 0 si ya se cobró hoy)
create or replace function public.cobrar_premio(p_id bigint)
returns int language plpgsql security definer set search_path = public as $$
declare v_reward int; v_hoy int;
begin
  select reward into v_reward from notifications where id = p_id and user_id = auth.uid() and kind = 'rival' and not claimed for update;
  if v_reward is null then return 0; end if;
  select count(*) into v_hoy from notifications
    where user_id = auth.uid() and kind = 'rival' and claimed and reward > 0 and claimed_at::date = current_date;
  update notifications set claimed = true, claimed_at = now(), read = true, reward = case when v_hoy >= 1 then 0 else reward end where id = p_id;
  return case when v_hoy >= 1 then 0 else v_reward end;
end $$;
revoke all on function public.cobrar_premio(bigint) from public, anon;
grant execute on function public.cobrar_premio(bigint) to authenticated;
