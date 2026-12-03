-- ============================================================
-- RWCONNECT — 010_ai.sql
-- Fitur AI (semuanya SARAN; manusia yang memutuskan):
--   • app_settings  : sakelar nyala/mati AI (hanya admin yang bisa mengubah)
--   • ai_usage      : pencatatan pemakaian + batas harian (per pengguna & global)
--   • aspirations   : kolom hasil analisis AI (hanya terlihat oleh pengurus)
--   • similar_aspirations() : pencarian aspirasi mirip (tanpa AI, pakai pg_trgm)
-- Idempotent — aman dijalankan ulang. Syarat: 001–009 sudah dijalankan.
-- ============================================================

create extension if not exists pg_trgm with schema extensions;

-- 1. Pengaturan aplikasi (key/value)
create table if not exists public.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.users(id) on delete set null
);

alter table public.app_settings enable row level security;

drop policy if exists app_settings_select on public.app_settings;
create policy app_settings_select on public.app_settings for select to authenticated
  using (public.is_active());

drop policy if exists app_settings_admin_write on public.app_settings;
create policy app_settings_admin_write on public.app_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update on public.app_settings to authenticated;
revoke all on public.app_settings from anon;

insert into public.app_settings (key, value)
values ('ai_enabled', 'true'::jsonb)
on conflict (key) do nothing;

-- 2. Pencatatan pemakaian AI
create table if not exists public.ai_usage (
  id          bigserial primary key,
  user_id     uuid not null references public.users(id) on delete cascade,
  feature     text not null check (char_length(feature) between 1 and 40),
  created_at  timestamptz not null default now()
);

create index if not exists idx_ai_usage_user_day on public.ai_usage (user_id, feature, created_at desc);
create index if not exists idx_ai_usage_day on public.ai_usage (created_at desc);

alter table public.ai_usage enable row level security;

drop policy if exists ai_usage_select on public.ai_usage;
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Tidak ada policy insert/update/delete: pencatatan HANYA lewat ai_try_consume().
grant select on public.ai_usage to authenticated;
revoke all on public.ai_usage from anon;

-- Cek batas lalu catat pemakaian, atomik. Hasil: ok | disabled | user_limit | global_limit | forbidden
-- Hari dihitung menurut WIB. p_user_limit = batas per pengguna per fitur per hari,
-- p_global_limit = batas semua fitur & pengguna per hari (melindungi kuota API gratis).
create or replace function public.ai_try_consume(p_feature text, p_user_limit int, p_global_limit int)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_day_start timestamptz := date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
  v_enabled   jsonb;
  v_user_cnt  int;
  v_all_cnt   int;
begin
  if auth.uid() is null or not public.is_active() then
    return 'forbidden';
  end if;

  select value into v_enabled from public.app_settings where key = 'ai_enabled';
  if v_enabled is not null and v_enabled = 'false'::jsonb then
    return 'disabled';
  end if;

  -- Serialisasi supaya dua permintaan bersamaan tidak sama-sama lolos batas
  perform pg_advisory_xact_lock(hashtext('rwconnect_ai_usage'));

  select count(*) into v_all_cnt from public.ai_usage where created_at >= v_day_start;
  if v_all_cnt >= p_global_limit then
    return 'global_limit';
  end if;

  select count(*) into v_user_cnt
    from public.ai_usage
   where user_id = auth.uid() and feature = p_feature and created_at >= v_day_start;
  if v_user_cnt >= p_user_limit then
    return 'user_limit';
  end if;

  insert into public.ai_usage (user_id, feature) values (auth.uid(), p_feature);
  return 'ok';
end;
$$;

revoke all on function public.ai_try_consume(text, int, int) from public, anon;
grant execute on function public.ai_try_consume(text, int, int) to authenticated;

-- Status AI untuk UI (hanya nyala/mati) — boleh dibaca semua akun aktif
create or replace function public.ai_is_enabled()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select value <> 'false'::jsonb from public.app_settings where key = 'ai_enabled'), true)
         and public.is_active();
$$;

revoke all on function public.ai_is_enabled() from public, anon;
grant execute on function public.ai_is_enabled() to authenticated;

-- 3. Kolom hasil analisis AI pada aspirations
alter table public.aspirations add column if not exists ai_summary      text;
alter table public.aspirations add column if not exists ai_category     text;
alter table public.aspirations add column if not exists ai_urgency      text;
alter table public.aspirations add column if not exists ai_flags        jsonb not null default '[]'::jsonb;
alter table public.aspirations add column if not exists ai_processed_at timestamptz;

alter table public.aspirations drop constraint if exists aspirations_ai_category_check;
alter table public.aspirations add constraint aspirations_ai_category_check
  check (ai_category is null or ai_category in
    ('infrastruktur','keamanan','kebersihan','sosial','administrasi','lainnya')) not valid;

alter table public.aspirations drop constraint if exists aspirations_ai_urgency_check;
alter table public.aspirations add constraint aspirations_ai_urgency_check
  check (ai_urgency is null or ai_urgency in ('rendah','sedang','tinggi')) not valid;

-- Penulis tidak boleh memalsukan hasil AI pada aspirasinya sendiri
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
  new.ai_summary        := old.ai_summary;
  new.ai_category       := old.ai_category;
  new.ai_urgency        := old.ai_urgency;
  new.ai_flags          := old.ai_flags;
  new.ai_processed_at   := old.ai_processed_at;
  return new;
end;
$$;

-- Analisis AI tidak dianggap "diedit" (updated_at tidak berubah)
drop trigger if exists trg_aspirations_updated_at on public.aspirations;
create trigger trg_aspirations_updated_at
  before update on public.aspirations
  for each row
  when (old.upvote_count is not distinct from new.upvote_count
        and old.ai_processed_at is not distinct from new.ai_processed_at)
  execute function public.set_updated_at();

-- View: tambahkan kolom AI di AKHIR; nilainya hanya untuk pengurus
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
    end                                                          as author,
    case when a.is_anonymous and not (public.is_staff() or a.author_id = auth.uid())
         then null else a.rt_number end                          as rt_number,
    a.resolved_at                                                as resolved_at,
    case when public.is_staff() then a.ai_summary  end           as ai_summary,
    case when public.is_staff() then a.ai_category end           as ai_category,
    case when public.is_staff() then a.ai_urgency  end           as ai_urgency,
    case when public.is_staff() then a.ai_flags    end           as ai_flags
  from public.aspirations a
  left join public.users u on u.id = a.author_id
  where public.is_active();

grant select on public.aspirations_public to authenticated;

-- 4. Aspirasi mirip (tanpa AI)
-- Dipakai warga ("sudah ada aspirasi serupa, dukung saja?") dan pengurus (duplikat).
-- Hanya mengembalikan judul/status — sama dengan yang sudah terlihat di aspirations_public.
create or replace function public.similar_aspirations(p_text text, p_exclude uuid default null, p_limit int default 5)
returns table (id uuid, title text, status public.aspiration_status, similarity real, created_at timestamptz)
language plpgsql stable security definer set search_path = public, extensions
as $$
begin
  if auth.uid() is null or not public.is_active() then
    return;
  end if;
  if p_text is null or char_length(btrim(p_text)) < 8 then
    return;
  end if;

  return query
    select a.id, a.title, a.status,
           similarity(lower(a.title || ' ' || left(a.content, 400)), lower(left(p_text, 600))) as sim,
           a.created_at
      from public.aspirations a
     where (p_exclude is null or a.id <> p_exclude)
       and similarity(lower(a.title || ' ' || left(a.content, 400)), lower(left(p_text, 600))) >= 0.3
     order by sim desc, a.created_at desc
     limit greatest(1, least(coalesce(p_limit, 5), 10));
end;
$$;

revoke all on function public.similar_aspirations(text, uuid, int) from public, anon;
grant execute on function public.similar_aspirations(text, uuid, int) to authenticated;
