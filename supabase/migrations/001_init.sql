-- ============================================================
-- RWCONNECT — 001_init.sql
-- Skema lengkap: enum, tabel, relasi, fungsi, trigger, RLS, view.
--
-- CARA PAKAI
--   Supabase Dashboard → SQL Editor → New query → tempel SEMUA isi file ini → Run.
--   Aman dijalankan ulang (idempotent): tidak menghapus data.
--
-- SETELAH DIJALANKAN
--   1. Daftar akun lewat halaman /register (otomatis berperan 'warga').
--   2. Jadikan akun pertama sebagai admin → jalankan supabase/make_admin.sql
--      (atau: update public.users set role = 'admin' where email = '...';)
--
-- ROLE
--   warga     : baca pengumuman & kegiatan, kirim/dukung aspirasi, kelola profil sendiri
--   ketua_rw  : + buat/ubah/hapus pengumuman & kegiatan, tanggapi aspirasi, kelola warga
--               (tidak boleh menaikkan/menurunkan role 'admin')
--   admin     : akses penuh, satu-satunya yang boleh mengubah role 'admin'
-- ============================================================


-- ============================================================
-- 0. EXTENSIONS
-- ============================================================
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;   -- pencarian judul (ilike '%...%')


-- ============================================================
-- 1. ENUM
-- ============================================================
do $$ begin create type public.user_role             as enum ('admin', 'ketua_rw', 'warga');                                                  exception when duplicate_object then null; end $$;
do $$ begin create type public.announcement_category as enum ('penting', 'kegiatan', 'kesehatan', 'keamanan', 'sosial', 'umum');             exception when duplicate_object then null; end $$;
do $$ begin create type public.announcement_priority as enum ('tinggi', 'sedang', 'rendah');                                                  exception when duplicate_object then null; end $$;
do $$ begin create type public.event_category        as enum ('rapat', 'kerja_bakti', 'posyandu', 'arisan', 'keamanan', 'sosial', 'lainnya'); exception when duplicate_object then null; end $$;
do $$ begin create type public.aspiration_category   as enum ('infrastruktur', 'keamanan', 'kebersihan', 'sosial', 'administrasi', 'lainnya'); exception when duplicate_object then null; end $$;
do $$ begin create type public.aspiration_status     as enum ('baru', 'diproses', 'selesai', 'ditolak');                                      exception when duplicate_object then null; end $$;
do $$ begin create type public.notification_type     as enum ('announcement', 'event', 'aspiration_update');                                  exception when duplicate_object then null; end $$;


-- ============================================================
-- 2. TABEL
-- ============================================================

-- 2.1 users — profil warga (1:1 dengan auth.users)
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null,
  phone       text,
  address     text,
  rt_number   text,
  role        public.user_role not null default 'warga',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint users_full_name_not_blank check (length(trim(full_name)) > 0)
);

-- 2.2 announcements — pengumuman
create table if not exists public.announcements (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  content       text not null,
  category      public.announcement_category not null default 'umum',
  priority      public.announcement_priority not null default 'sedang',
  author_id     uuid not null references public.users (id) on delete cascade,
  image_url     text,
  is_pinned     boolean not null default false,
  is_published  boolean not null default true,
  published_at  timestamptz,
  expires_at    timestamptz,
  view_count    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint announcements_title_len   check (char_length(title)   between 1 and 150),
  constraint announcements_content_len check (char_length(content) between 10 and 5000),
  constraint announcements_view_count  check (view_count >= 0)
);

-- 2.3 events — kalender kegiatan
create table if not exists public.events (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  description       text,
  category          public.event_category not null default 'lainnya',
  location          text,
  start_date        timestamptz not null,
  end_date          timestamptz,
  is_all_day        boolean not null default false,
  organizer_id      uuid not null references public.users (id) on delete cascade,
  max_participants  integer,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint events_title_len        check (char_length(title) between 1 and 150),
  constraint events_dates_order      check (end_date is null or end_date >= start_date),
  constraint events_max_participants check (max_participants is null or max_participants > 0)
);

-- 2.4 aspirations — aspirasi & laporan warga
create table if not exists public.aspirations (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null,
  content            text not null,
  category           public.aspiration_category not null default 'lainnya',
  status             public.aspiration_status not null default 'baru',
  author_id          uuid not null references public.users (id) on delete cascade,
  is_anonymous       boolean not null default false,
  image_url          text,
  admin_response     text,
  admin_response_at  timestamptz,
  upvote_count       integer not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint aspirations_title_len    check (char_length(title)   between 1 and 100),
  constraint aspirations_content_len  check (char_length(content) between 10 and 2000),
  constraint aspirations_response_len check (admin_response is null or char_length(admin_response) <= 1000),
  constraint aspirations_upvote_count check (upvote_count >= 0)
);

-- 2.5 aspiration_upvotes — dukungan warga (satu warga = satu suara per aspirasi)
create table if not exists public.aspiration_upvotes (
  aspiration_id  uuid not null references public.aspirations (id) on delete cascade,
  user_id        uuid not null references public.users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (aspiration_id, user_id)
);

-- 2.6 notifications — notifikasi per pengguna
create table if not exists public.notifications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users (id) on delete cascade,
  type          public.notification_type not null,
  title         text not null,
  message       text not null default '',
  is_read       boolean not null default false,
  reference_id  uuid,
  created_at    timestamptz not null default now()
);


-- ============================================================
-- 3. INDEX
-- ============================================================
create index if not exists idx_users_role                 on public.users (role);
create index if not exists idx_users_rt_number            on public.users (rt_number);

create index if not exists idx_announcements_feed         on public.announcements (is_published, is_pinned desc, created_at desc);
create index if not exists idx_announcements_category     on public.announcements (category);
create index if not exists idx_announcements_priority     on public.announcements (priority);
create index if not exists idx_announcements_author       on public.announcements (author_id);
create index if not exists idx_announcements_title_trgm   on public.announcements using gin (title extensions.gin_trgm_ops);

create index if not exists idx_events_start_date          on public.events (start_date);
create index if not exists idx_events_organizer           on public.events (organizer_id);

create index if not exists idx_aspirations_created        on public.aspirations (created_at desc);
create index if not exists idx_aspirations_status         on public.aspirations (status);
create index if not exists idx_aspirations_category       on public.aspirations (category);
create index if not exists idx_aspirations_author         on public.aspirations (author_id);
create index if not exists idx_aspirations_title_trgm     on public.aspirations using gin (title extensions.gin_trgm_ops);

create index if not exists idx_upvotes_user               on public.aspiration_upvotes (user_id);

create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);
create index if not exists idx_notifications_unread       on public.notifications (user_id) where is_read = false;


-- ============================================================
-- 4. FUNGSI BANTU (dipakai oleh RLS)
--    SECURITY DEFINER + search_path kosong → aman & tanpa rekursi RLS.
-- ============================================================
create or replace function public.current_user_role()
returns public.user_role
language sql stable security definer set search_path = ''
as $$
  select u.role from public.users u where u.id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('admin', 'ketua_rw'), false)
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'admin', false)
$$;


-- ============================================================
-- 5. TRIGGER: updated_at
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- view_count naik tidak dianggap "diedit"
drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row when (old.view_count is not distinct from new.view_count)
  execute function public.set_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

-- upvote_count naik tidak dianggap "diedit"
drop trigger if exists trg_aspirations_updated_at on public.aspirations;
create trigger trg_aspirations_updated_at
  before update on public.aspirations
  for each row when (old.upvote_count is not distinct from new.upvote_count)
  execute function public.set_updated_at();


-- ============================================================
-- 6. TRIGGER: akun baru → baris public.users (role SELALU 'warga')
--    Data diambil dari options.data pada supabase.auth.signUp().
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.users (id, email, full_name, phone, address, rt_number, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Warga'
    ),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'address', ''),
    nullif(new.raw_user_meta_data ->> 'rt_number', ''),
    'warga'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Sinkronkan email jika diganti lewat Supabase Auth
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.users set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();


-- ============================================================
-- 7. TRIGGER: perlindungan kolom (anti-eskalasi role)
--    Hanya berlaku untuk permintaan langsung dari klien (pengguna login).
--    SQL Editor / service_role / trigger lain dikecualikan.
-- ============================================================

-- 7.1 users: id & email tidak bisa diubah klien; role dijaga
create or replace function public.protect_user_columns()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor public.user_role;
begin
  if pg_trigger_depth() > 1 or auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'ID pengguna tidak boleh diubah' using errcode = '42501';
  end if;

  if new.email is distinct from old.email then
    new.email := old.email;
  end if;

  if new.role is distinct from old.role then
    actor := public.current_user_role();
    if not (
      actor = 'admin'
      or (actor = 'ketua_rw' and old.role <> 'admin' and new.role <> 'admin')
    ) then
      raise exception 'Anda tidak diizinkan mengubah role ini' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_users_protect on public.users;
create trigger trg_users_protect
  before update on public.users
  for each row execute function public.protect_user_columns();

-- 7.2 aspirations (insert): warga biasa selalu mulai dari status 'baru'
create or replace function public.normalize_aspiration_insert()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    new.status            := 'baru';
    new.admin_response    := null;
    new.admin_response_at := null;
    new.upvote_count      := 0;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_aspirations_normalize on public.aspirations;
create trigger trg_aspirations_normalize
  before insert on public.aspirations
  for each row execute function public.normalize_aspiration_insert();

-- 7.3 aspirations (update): non-staf tidak bisa mengubah status/tanggapan/dukungan
create or replace function public.guard_aspiration_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 or auth.uid() is null or public.is_staff() then
    return new;
  end if;
  new.author_id         := old.author_id;
  new.status            := old.status;
  new.admin_response    := old.admin_response;
  new.admin_response_at := old.admin_response_at;
  new.upvote_count      := old.upvote_count;
  return new;
end;
$$;

drop trigger if exists trg_aspirations_guard on public.aspirations;
create trigger trg_aspirations_guard
  before update on public.aspirations
  for each row execute function public.guard_aspiration_update();

-- 7.4 announcements: isi published_at otomatis
create or replace function public.set_announcement_published_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.is_published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_announcements_published_at on public.announcements;
create trigger trg_announcements_published_at
  before insert or update on public.announcements
  for each row execute function public.set_announcement_published_at();


-- ============================================================
-- 8. TRIGGER: dukungan (upvote) selalu konsisten
-- ============================================================
create or replace function public.sync_upvote_count()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  aid uuid;
begin
  if tg_op = 'DELETE' then
    aid := old.aspiration_id;
  else
    aid := new.aspiration_id;
  end if;

  update public.aspirations a
     set upvote_count = (
       select count(*) from public.aspiration_upvotes v where v.aspiration_id = aid
     )
   where a.id = aid;

  return null;
end;
$$;

drop trigger if exists trg_upvotes_sync on public.aspiration_upvotes;
create trigger trg_upvotes_sync
  after insert or delete on public.aspiration_upvotes
  for each row execute function public.sync_upvote_count();


-- ============================================================
-- 9. TRIGGER: notifikasi otomatis
-- ============================================================

-- 9.1 pengumuman terbit → semua pengguna (kecuali penulis)
create or replace function public.notify_announcement()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select u.id, 'announcement', new.title, left(new.content, 140), new.id
    from public.users u
   where u.id <> new.author_id;
  return null;
end;
$$;

drop trigger if exists trg_announcements_notify_insert on public.announcements;
create trigger trg_announcements_notify_insert
  after insert on public.announcements
  for each row when (new.is_published)
  execute function public.notify_announcement();

drop trigger if exists trg_announcements_notify_publish on public.announcements;
create trigger trg_announcements_notify_publish
  after update of is_published on public.announcements
  for each row when (old.is_published = false and new.is_published = true)
  execute function public.notify_announcement();

-- 9.2 kegiatan baru → semua pengguna (kecuali penyelenggara)
create or replace function public.notify_event()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select u.id,
         'event',
         'Kegiatan baru: ' || new.title,
         'Dimulai ' || to_char(new.start_date at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI')
           || coalesce(' di ' || new.location, ''),
         new.id
    from public.users u
   where u.id <> new.organizer_id;
  return null;
end;
$$;

drop trigger if exists trg_events_notify on public.events;
create trigger trg_events_notify
  after insert on public.events
  for each row execute function public.notify_event();

-- 9.3 status / tanggapan aspirasi berubah → beri tahu penulisnya
create or replace function public.notify_aspiration_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    insert into public.notifications (user_id, type, title, message, reference_id)
    values (
      new.author_id,
      'aspiration_update',
      'Status aspirasi diperbarui',
      'Aspirasi "' || left(new.title, 80) || '" kini berstatus ' || new.status::text,
      new.id
    );
  end if;

  if new.admin_response is distinct from old.admin_response and new.admin_response is not null then
    insert into public.notifications (user_id, type, title, message, reference_id)
    values (
      new.author_id,
      'aspiration_update',
      'Aspirasi Anda ditanggapi',
      left(new.admin_response, 140),
      new.id
    );
  end if;

  return null;
end;
$$;

drop trigger if exists trg_aspirations_notify on public.aspirations;
create trigger trg_aspirations_notify
  after update on public.aspirations
  for each row when (old.status is distinct from new.status or old.admin_response is distinct from new.admin_response)
  execute function public.notify_aspiration_update();


-- ============================================================
-- 10. RPC (dipanggil dari actions/*.ts)
-- ============================================================

-- actions/announcements.ts → supabase.rpc("increment_view_count", { announcement_id })
create or replace function public.increment_view_count(announcement_id uuid)
returns void
language sql security definer set search_path = ''
as $$
  update public.announcements a
     set view_count = a.view_count + 1
   where a.id = $1
     and a.is_published
     and (a.expires_at is null or a.expires_at > now());
$$;

-- actions/aspirations.ts → supabase.rpc("increment_upvote_count", { aspiration_id })
-- Idempotent: menghitung ulang dari tabel aspiration_upvotes (tidak pernah dobel).
create or replace function public.increment_upvote_count(aspiration_id uuid)
returns void
language sql security definer set search_path = ''
as $$
  update public.aspirations a
     set upvote_count = (select count(*) from public.aspiration_upvotes v where v.aspiration_id = $1)
   where a.id = $1;
$$;


-- ============================================================
-- 11. VIEW (data publik yang aman)
-- ============================================================

-- 11.1 profiles — hanya data yang boleh dilihat sesama warga (tanpa email/telepon/alamat)
--      Dipakai untuk embed:  author:profiles(full_name, avatar_url)
create or replace view public.profiles as
  select u.id, u.full_name, u.avatar_url, u.rt_number
    from public.users u
   where auth.uid() is not null;

-- 11.2 aspirations_public — aspirasi untuk semua warga, penulis anonim DISAMARKAN
--      Hanya penulis & staf yang melihat identitas aslinya.
-- (drop dulu supaya file ini aman dijalankan ulang setelah migration 007/008/010 menambah kolom view)
drop view if exists public.aspirations_public;
create or replace view public.aspirations_public as
  select
    a.id,
    a.title,
    a.content,
    a.category,
    a.status,
    case when a.is_anonymous and not (public.is_staff() or a.author_id = auth.uid())
         then null else a.author_id end                          as author_id,
    a.is_anonymous,
    a.image_url,
    a.admin_response,
    a.admin_response_at,
    a.upvote_count,
    a.created_at,
    a.updated_at,
    case when a.is_anonymous and not (public.is_staff() or a.author_id = auth.uid())
         then null
         else jsonb_build_object('full_name', u.full_name, 'avatar_url', u.avatar_url)
    end                                                          as author
  from public.aspirations a
  left join public.users u on u.id = a.author_id
  where auth.uid() is not null;


-- ============================================================
-- 12. ROW LEVEL SECURITY
-- ============================================================
alter table public.users              enable row level security;
alter table public.announcements      enable row level security;
alter table public.events             enable row level security;
alter table public.aspirations        enable row level security;
alter table public.aspiration_upvotes enable row level security;
alter table public.notifications      enable row level security;

-- users
drop policy if exists users_select on public.users;
create policy users_select on public.users for select to authenticated
  using (id = auth.uid() or public.is_staff());

drop policy if exists users_insert on public.users;
create policy users_insert on public.users for insert to authenticated
  with check (id = auth.uid() and role = 'warga');

drop policy if exists users_update on public.users;
create policy users_update on public.users for update to authenticated
  using (id = auth.uid() or public.is_staff())
  with check (id = auth.uid() or public.is_staff());

drop policy if exists users_delete on public.users;
create policy users_delete on public.users for delete to authenticated
  using (public.is_admin());

-- announcements
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
  using (
    (is_published and (expires_at is null or expires_at > now()))
    or public.is_staff()
  );

drop policy if exists announcements_insert on public.announcements;
create policy announcements_insert on public.announcements for insert to authenticated
  with check (public.is_staff() and author_id = auth.uid());

drop policy if exists announcements_update on public.announcements;
create policy announcements_update on public.announcements for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists announcements_delete on public.announcements;
create policy announcements_delete on public.announcements for delete to authenticated
  using (public.is_staff());

-- events
drop policy if exists events_select on public.events;
create policy events_select on public.events for select to authenticated
  using (true);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to authenticated
  with check (public.is_staff() and organizer_id = auth.uid());

drop policy if exists events_update on public.events;
create policy events_update on public.events for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists events_delete on public.events;
create policy events_delete on public.events for delete to authenticated
  using (public.is_staff());

-- aspirations (tabel) — pembacaan umum lewat view aspirations_public
drop policy if exists aspirations_select on public.aspirations;
create policy aspirations_select on public.aspirations for select to authenticated
  using (author_id = auth.uid() or public.is_staff());

drop policy if exists aspirations_insert on public.aspirations;
create policy aspirations_insert on public.aspirations for insert to authenticated
  with check (author_id = auth.uid());

drop policy if exists aspirations_update on public.aspirations;
create policy aspirations_update on public.aspirations for update to authenticated
  using (public.is_staff() or (author_id = auth.uid() and status = 'baru'))
  with check (public.is_staff() or author_id = auth.uid());

drop policy if exists aspirations_delete on public.aspirations;
create policy aspirations_delete on public.aspirations for delete to authenticated
  using (public.is_staff() or (author_id = auth.uid() and status = 'baru'));

-- aspiration_upvotes
drop policy if exists upvotes_select on public.aspiration_upvotes;
create policy upvotes_select on public.aspiration_upvotes for select to authenticated
  using (user_id = auth.uid() or public.is_staff());

drop policy if exists upvotes_insert on public.aspiration_upvotes;
create policy upvotes_insert on public.aspiration_upvotes for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists upvotes_delete on public.aspiration_upvotes;
create policy upvotes_delete on public.aspiration_upvotes for delete to authenticated
  using (user_id = auth.uid());

-- notifications (dibuat HANYA oleh trigger)
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = auth.uid());


-- ============================================================
-- 13. HAK AKSES (GRANT) — anon tidak punya akses apa pun
-- ============================================================
revoke all on public.users, public.announcements, public.events, public.aspirations,
              public.aspiration_upvotes, public.notifications,
              public.profiles, public.aspirations_public
  from anon;

-- Notifikasi: klien hanya boleh mengubah kolom is_read
revoke insert, update on public.notifications from authenticated;
grant  update (is_read)  on public.notifications to authenticated;

grant select on public.profiles, public.aspirations_public to authenticated;

-- Fungsi
revoke execute on function public.current_user_role(), public.is_staff(), public.is_admin(),
                           public.increment_view_count(uuid), public.increment_upvote_count(uuid)
  from public, anon;
grant  execute on function public.current_user_role(), public.is_staff(), public.is_admin(),
                           public.increment_view_count(uuid), public.increment_upvote_count(uuid)
  to authenticated, service_role;

-- ============================================================
-- SELESAI. Cek cepat:
--   select count(*) from public.users;
--   select * from public.profiles limit 5;
-- ============================================================
