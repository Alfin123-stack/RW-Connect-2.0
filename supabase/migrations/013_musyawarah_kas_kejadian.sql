-- ============================================================
-- RWCONNECT — 013_musyawarah_kas_kejadian.sql
-- Tiga fitur pengurus RT/RW:
--   1. Polling warga (untuk satu RT atau seluruh RW), suara rahasia
--   2. Catatan kas RT/RW yang bisa dibaca warga (tanpa pembayaran online)
--   3. Laporan kejadian warga (kelahiran, kematian, pendatang, pindah)
--      yang hanya dilihat penulis dan pengurus RT-nya
--
-- Prasyarat: 011 dan 012. NULL pada rt_number = seluruh RW.
-- Aman dijalankan ulang.
-- ============================================================

-- Boleh melihat isi yang ditujukan ke RT tertentu: seluruh RW, RT sendiri, atau pengurus
create or replace function public.can_see_rt(rt text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_active()
     and (rt is null or public.can_manage_rt(rt) or public.norm_rt(rt) = public.my_rt())
$$;

-- Boleh menulis kas: pengurus (RW untuk semua, Ketua RT untuk RT-nya) atau bendahara RT tersebut
create or replace function public.can_write_cash(rt text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.can_manage_rt(rt)
      or (
        public.is_active()
        and public.norm_rt(rt) is not null
        and public.norm_rt(rt) = public.my_rt()
        and exists (select 1 from public.users u where u.id = auth.uid() and u.jabatan = 'bendahara')
      )
$$;

revoke execute on function public.can_see_rt(text), public.can_write_cash(text) from public, anon;
grant  execute on function public.can_see_rt(text), public.can_write_cash(text) to authenticated, service_role;

-- ------------------------------------------------------------
-- 1. Polling
-- ------------------------------------------------------------
create table if not exists public.polls (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 5 and 150),
  description text check (description is null or char_length(description) <= 1000),
  rt_number   text check (rt_number is null or rt_number ~ '^[0-9]{2,3}$'),
  created_by  uuid references public.users(id) on delete set null,
  closes_at   timestamptz not null,
  is_closed   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.poll_options (
  id        uuid primary key default gen_random_uuid(),
  poll_id   uuid not null references public.polls(id) on delete cascade,
  label     text not null check (char_length(label) between 1 and 100),
  position  int  not null default 0,
  unique (id, poll_id)
);
create index if not exists idx_poll_options_poll on public.poll_options (poll_id, position);

create table if not exists public.poll_votes (
  poll_id    uuid not null,
  user_id    uuid not null references public.users(id) on delete cascade,
  option_id  uuid not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id),
  foreign key (option_id, poll_id) references public.poll_options (id, poll_id) on delete cascade
);

drop trigger if exists trg_polls_updated_at on public.polls;
create trigger trg_polls_updated_at before update on public.polls
  for each row execute function public.set_updated_at();

alter table public.polls        enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes   enable row level security;

drop policy if exists polls_select on public.polls;
create policy polls_select on public.polls for select to authenticated
  using (public.can_see_rt(rt_number));

drop policy if exists polls_insert on public.polls;
create policy polls_insert on public.polls for insert to authenticated
  with check (public.can_manage_rt(rt_number) and created_by = auth.uid());

drop policy if exists polls_update on public.polls;
create policy polls_update on public.polls for update to authenticated
  using (public.can_manage_rt(rt_number))
  with check (public.can_manage_rt(rt_number));

drop policy if exists polls_delete on public.polls;
create policy polls_delete on public.polls for delete to authenticated
  using (public.can_manage_rt(rt_number));

drop policy if exists poll_options_select on public.poll_options;
create policy poll_options_select on public.poll_options for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id));

-- Pilihan hanya boleh ditambah/diubah oleh pengurus polling itu dan selama belum ada suara
drop policy if exists poll_options_insert on public.poll_options;
create policy poll_options_insert on public.poll_options for insert to authenticated
  with check (
    exists (select 1 from public.polls p where p.id = poll_id and public.can_manage_rt(p.rt_number))
    and not exists (select 1 from public.poll_votes v where v.poll_id = poll_options.poll_id)
  );

drop policy if exists poll_options_delete on public.poll_options;
create policy poll_options_delete on public.poll_options for delete to authenticated
  using (
    exists (select 1 from public.polls p where p.id = poll_id and public.can_manage_rt(p.rt_number))
    and not exists (select 1 from public.poll_votes v where v.poll_id = poll_options.poll_id)
  );

-- Suara rahasia: hanya milik sendiri yang terbaca; tidak bisa diubah atau dihapus
drop policy if exists poll_votes_select on public.poll_votes;
create policy poll_votes_select on public.poll_votes for select to authenticated
  using (user_id = auth.uid());

drop policy if exists poll_votes_insert on public.poll_votes;
create policy poll_votes_insert on public.poll_votes for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_active()
    and exists (
      select 1 from public.polls p
       where p.id = poll_id
         and not p.is_closed
         and p.closes_at > now()
         and (p.rt_number is null or public.norm_rt(p.rt_number) = public.my_rt())
    )
  );

-- Hasil suara per pilihan untuk polling yang boleh dilihat pemanggil
create or replace function public.poll_counts()
returns table (poll_id uuid, option_id uuid, votes bigint)
language sql stable security definer set search_path = ''
as $$
  select o.poll_id, o.id, count(v.user_id)
    from public.poll_options o
    join public.polls p on p.id = o.poll_id
    left join public.poll_votes v on v.option_id = o.id
   where public.can_see_rt(p.rt_number)
   group by o.poll_id, o.id
$$;
revoke execute on function public.poll_counts() from public, anon;
grant  execute on function public.poll_counts() to authenticated, service_role;

-- ------------------------------------------------------------
-- 2. Catatan kas
-- ------------------------------------------------------------
create table if not exists public.cash_entries (
  id          uuid primary key default gen_random_uuid(),
  rt_number   text check (rt_number is null or rt_number ~ '^[0-9]{2,3}$'),
  entry_date  date not null default ((now() at time zone 'Asia/Jakarta')::date),
  kind        text not null check (kind in ('masuk', 'keluar')),
  amount      bigint not null check (amount > 0 and amount <= 1000000000000),
  description text not null check (char_length(description) between 3 and 200),
  created_by  uuid references public.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_cash_rt_date on public.cash_entries (rt_number, entry_date desc);

drop trigger if exists trg_cash_updated_at on public.cash_entries;
create trigger trg_cash_updated_at before update on public.cash_entries
  for each row execute function public.set_updated_at();

alter table public.cash_entries enable row level security;

drop policy if exists cash_select on public.cash_entries;
create policy cash_select on public.cash_entries for select to authenticated
  using (public.can_see_rt(rt_number));

drop policy if exists cash_insert on public.cash_entries;
create policy cash_insert on public.cash_entries for insert to authenticated
  with check (public.can_write_cash(rt_number) and created_by = auth.uid());

drop policy if exists cash_update on public.cash_entries;
create policy cash_update on public.cash_entries for update to authenticated
  using (public.can_write_cash(rt_number))
  with check (public.can_write_cash(rt_number));

drop policy if exists cash_delete on public.cash_entries;
create policy cash_delete on public.cash_entries for delete to authenticated
  using (public.can_write_cash(rt_number));

-- ------------------------------------------------------------
-- 3. Laporan kejadian warga
-- ------------------------------------------------------------
create table if not exists public.incident_reports (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('kelahiran', 'kematian', 'pendatang', 'pindah')),
  person_name text not null check (char_length(person_name) between 2 and 100),
  event_date  date not null,
  rt_number   text not null check (rt_number ~ '^[0-9]{2,3}$'),
  note        text check (note is null or char_length(note) <= 500),
  reported_by uuid not null references public.users(id) on delete cascade,
  handled_at  timestamptz,
  handled_by  uuid references public.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists idx_incident_rt on public.incident_reports (rt_number, created_at desc);

-- RT diambil dari profil pelapor; penanda "sudah dicatat" hanya bisa diubah pengurus
create or replace function public.guard_incident()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.rt_number  := public.my_rt();
      new.reported_by := auth.uid();
      new.handled_at := null;
      new.handled_by := null;
    end if;
    if new.rt_number is null then
      raise exception 'Isi RT di profilmu dulu' using errcode = '23514';
    end if;
    return new;
  end if;

  -- UPDATE: hanya penanda penanganan yang boleh berubah
  if pg_trigger_depth() > 1 or auth.uid() is null then
    return new;
  end if;
  new.kind        := old.kind;
  new.person_name := old.person_name;
  new.event_date  := old.event_date;
  new.rt_number   := old.rt_number;
  new.note        := old.note;
  new.reported_by := old.reported_by;
  new.created_at  := old.created_at;
  if new.handled_at is null then
    new.handled_by := null;
  elsif old.handled_at is null then
    new.handled_at := now();
    new.handled_by := auth.uid();
  else
    new.handled_at := old.handled_at;
    new.handled_by := old.handled_by;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_incident_guard_ins on public.incident_reports;
create trigger trg_incident_guard_ins before insert on public.incident_reports
  for each row execute function public.guard_incident();
drop trigger if exists trg_incident_guard_upd on public.incident_reports;
create trigger trg_incident_guard_upd before update on public.incident_reports
  for each row execute function public.guard_incident();

-- Beri tahu Ketua RT di RT itu; bila belum ada, pengurus RW
create or replace function public.notify_incident()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  label text := case new.kind
    when 'kelahiran' then 'kelahiran' when 'kematian' then 'kematian'
    when 'pendatang' then 'warga pendatang' else 'warga pindah' end;
  n int;
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select s.id, 'incident', 'Laporan kejadian baru (RT ' || new.rt_number || ')',
         'Laporan ' || label || ' menunggu dicatat.', new.id
    from public.users s
   where s.status = 'active' and s.role::text = 'ketua_rt' and public.norm_rt(s.rt_number) = new.rt_number;
  get diagnostics n = row_count;

  if n = 0 then
    insert into public.notifications (user_id, type, title, message, reference_id)
    select s.id, 'incident', 'Laporan kejadian baru (RT ' || new.rt_number || ')',
           'Laporan ' || label || ' menunggu dicatat.', new.id
      from public.users s
     where s.status = 'active' and s.role::text in ('admin', 'ketua_rw');
  end if;
  return null;
end;
$$;

drop trigger if exists trg_incident_notify on public.incident_reports;
create trigger trg_incident_notify after insert on public.incident_reports
  for each row execute function public.notify_incident();

alter table public.incident_reports enable row level security;

drop policy if exists incident_select on public.incident_reports;
create policy incident_select on public.incident_reports for select to authenticated
  using (reported_by = auth.uid() or public.can_manage_rt(rt_number));

drop policy if exists incident_insert on public.incident_reports;
create policy incident_insert on public.incident_reports for insert to authenticated
  with check (reported_by = auth.uid() and public.is_active());

drop policy if exists incident_update on public.incident_reports;
create policy incident_update on public.incident_reports for update to authenticated
  using (public.can_manage_rt(rt_number))
  with check (public.can_manage_rt(rt_number));

-- Pelapor boleh menarik laporannya selama belum dicatat; pengurus boleh menghapus
drop policy if exists incident_delete on public.incident_reports;
create policy incident_delete on public.incident_reports for delete to authenticated
  using ((reported_by = auth.uid() and handled_at is null) or public.can_manage_rt(rt_number));

-- Saldo per kas dihitung di database supaya tetap benar walau catatannya ratusan
-- (daftar di layar hanya menampilkan yang terbaru). Mengikuti aturan akses pemanggil.
create or replace view public.cash_balances with (security_invoker = true) as
  select rt_number,
         coalesce(sum(amount) filter (where kind = 'masuk'), 0)::bigint  as masuk,
         coalesce(sum(amount) filter (where kind = 'keluar'), 0)::bigint as keluar
    from public.cash_entries
   group by rt_number;
revoke all on public.cash_balances from public, anon;
grant select on public.cash_balances to authenticated;

-- ============================================================
-- SELESAI. Cek cepat:
--   select * from public.poll_counts();
--   select count(*) from public.cash_entries;
-- ============================================================
