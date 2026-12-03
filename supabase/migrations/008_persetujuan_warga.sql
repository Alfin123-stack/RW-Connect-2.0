-- ============================================================
-- RWCONNECT — 008_persetujuan_warga.sql
-- pendaftaran warga harus disetujui pengurus.
--
--  • users.status : pending → active | rejected
--  • Akun yang SUDAH ada otomatis 'active'.
--  • Gerbang ada di DATABASE (RLS), bukan hanya di UI: akun pending tidak bisa
--    membaca pengumuman/kegiatan/aspirasi walau memanggil API Supabase langsung.
--  • Pengurus diberi notifikasi (→ email) saat ada pendaftar baru; pendaftar
--    diberi notifikasi (→ email) saat disetujui / ditolak.
-- Aman dijalankan ulang.
-- ============================================================

alter type public.notification_type add value if not exists 'account';

do $$ begin
  create type public.user_status as enum ('pending', 'active', 'rejected');
exception when duplicate_object then null; end $$;

-- default 'active' → semua baris lama otomatis aktif. Pendaftar baru diset 'pending' oleh trigger.
alter table public.users add column if not exists status public.user_status not null default 'active';
create index if not exists idx_users_status on public.users (status);

-- Fungsi bantu
create or replace function public.is_active()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select u.status = 'active' from public.users u where u.id = auth.uid()), false)
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('admin', 'ketua_rw') and public.is_active(), false)
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'admin' and public.is_active(), false)
$$;

-- Hak eksekusi sama seperti is_staff()/is_admin() (anon tidak perlu memanggilnya)
revoke execute on function public.is_active() from public, anon;
grant  execute on function public.is_active() to authenticated, service_role;

-- Pendaftar baru = pending
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.users (id, email, full_name, phone, address, rt_number, role, status, email_notifications)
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
    'warga',
    'pending',
    -- aman terhadap nilai aneh: hanya 'false'/'f'/'0' yang mematikan
    case when lower(coalesce(new.raw_user_meta_data ->> 'email_notifications', 'true')) in ('false', 'f', '0')
         then false else true end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Status & role dilindungi dari perubahan oleh pengguna biasa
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

  if new.status is distinct from old.status and not public.is_staff() then
    raise exception 'Anda tidak diizinkan mengubah status akun' using errcode = '42501';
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

-- Notifikasi akun
-- (a) pendaftar baru → semua pengurus aktif
create or replace function public.notify_new_registration()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select s.id,
         'account',
         'Pendaftaran baru menunggu persetujuan',
         new.full_name || coalesce(' (RT ' || public.norm_rt(new.rt_number) || ')', '') || ' ingin bergabung.',
         new.id
    from public.users s
   where s.role in ('admin', 'ketua_rw') and s.status = 'active';
  return null;
end;
$$;

drop trigger if exists trg_users_notify_registration on public.users;
create trigger trg_users_notify_registration
  after insert on public.users
  for each row when (new.status = 'pending')
  execute function public.notify_new_registration();

-- (b) disetujui / ditolak → pendaftar
create or replace function public.notify_account_status()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'active' then
    insert into public.notifications (user_id, type, title, message, reference_id)
    values (new.id, 'account', 'Akunmu sudah disetujui',
            'Selamat datang di RWConnect! Kamu sekarang bisa melihat pengumuman, kegiatan, dan mengirim aspirasi.', null);
  elsif new.status = 'rejected' then
    insert into public.notifications (user_id, type, title, message, reference_id)
    values (new.id, 'account', 'Pendaftaranmu belum dapat disetujui',
            'Pengurus RW belum dapat memverifikasi pendaftaranmu. Hubungi pengurus RW untuk informasi lebih lanjut.', null);
  end if;
  return null;
end;
$$;

drop trigger if exists trg_users_notify_status on public.users;
create trigger trg_users_notify_status
  after update of status on public.users
  for each row when (old.status = 'pending' and new.status in ('active', 'rejected'))
  execute function public.notify_account_status();

-- RLS: hanya akun aktif
drop policy if exists users_insert on public.users;
create policy users_insert on public.users for insert to authenticated
  with check (id = auth.uid() and role = 'warga' and status = 'pending');

drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select to authenticated
  using (
    public.is_active()
    and ((is_published and (expires_at is null or expires_at > now())) or public.is_staff())
  );

drop policy if exists events_select on public.events;
create policy events_select on public.events for select to authenticated
  using (public.is_active());

drop policy if exists aspirations_insert on public.aspirations;
create policy aspirations_insert on public.aspirations for insert to authenticated
  with check (author_id = auth.uid() and public.is_active());

drop policy if exists upvotes_insert on public.aspiration_upvotes;
create policy upvotes_insert on public.aspiration_upvotes for insert to authenticated
  with check (user_id = auth.uid() and public.is_active());

-- Storage: unggah hanya untuk akun aktif
drop policy if exists aspirasi_upload on storage.objects;
create policy aspirasi_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'aspirasi' and public.is_active());

-- View: hanya akun aktif
create or replace view public.profiles as
  select u.id, u.full_name, u.avatar_url, u.rt_number
    from public.users u
   where public.is_active();

-- Dibuat ulang (bukan "create or replace") agar migration ini tetap bisa dijalankan ulang
-- setelah 010 menambah kolom pada view ini.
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
    end                                                          as author,
    case when a.is_anonymous and not (public.is_staff() or a.author_id = auth.uid())
         then null else a.rt_number end                          as rt_number,
    a.resolved_at                                                as resolved_at
  from public.aspirations a
  left join public.users u on u.id = a.author_id
  where public.is_active();

grant select on public.aspirations_public to authenticated;
revoke all on public.aspirations_public from anon;
