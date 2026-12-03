-- ============================================================
-- RWCONNECT — 012_ketua_rt.sql
-- Ketua RT yang wewenangnya terbatas pada satu RT, aspirasi yang
-- diteruskan ke RW, dan jabatan pengurus (ketua/sekretaris/bendahara).
--
-- Prasyarat: 011 sudah dijalankan.
-- Aturan RT: dibandingkan setelah dinormalisasi (norm_rt), NULL = seluruh RW.
-- Aman dijalankan ulang.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Fungsi bantu
-- ------------------------------------------------------------

-- RT milik pengguna yang sedang login (dinormalisasi), NULL bila belum diisi
create or replace function public.my_rt()
returns text
language sql stable security definer set search_path = ''
as $$
  select public.norm_rt(u.rt_number) from public.users u where u.id = auth.uid()
$$;

-- Ketua RT yang aktif dan punya RT
create or replace function public.is_rt_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    public.current_user_role()::text = 'ketua_rt' and public.is_active() and public.my_rt() is not null,
    false)
$$;

-- Boleh mengelola isi untuk RT tertentu: pengurus RW untuk semua RT (termasuk NULL = seluruh RW),
-- Ketua RT hanya untuk RT-nya sendiri.
create or replace function public.can_manage_rt(rt text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_staff()
      or (public.is_rt_staff() and public.norm_rt(rt) is not null and public.norm_rt(rt) = public.my_rt())
$$;

revoke execute on function public.my_rt(), public.is_rt_staff(), public.can_manage_rt(text) from public, anon;
grant  execute on function public.my_rt(), public.is_rt_staff(), public.can_manage_rt(text) to authenticated, service_role;

-- ------------------------------------------------------------
-- 2. Kolom baru
-- ------------------------------------------------------------
alter table public.users add column if not exists jabatan text;

do $$ begin
  alter table public.users add constraint users_jabatan_chk
    check (jabatan is null or jabatan in ('ketua', 'sekretaris', 'bendahara'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.users add constraint users_ketua_rt_has_rt
    check (role::text <> 'ketua_rt' or nullif(btrim(rt_number), '') is not null);
exception when duplicate_object then null; end $$;

alter table public.aspirations add column if not exists escalated_at     timestamptz;
alter table public.aspirations add column if not exists escalated_by     uuid references public.users(id) on delete set null;
alter table public.aspirations add column if not exists escalation_note  text;

do $$ begin
  alter table public.aspirations add constraint aspirations_escalation_note_len
    check (escalation_note is null or char_length(escalation_note) <= 500);
exception when duplicate_object then null; end $$;

create index if not exists idx_aspirations_escalated on public.aspirations (escalated_at) where escalated_at is not null;

-- ------------------------------------------------------------
-- 3. Pengguna: Ketua RT hanya mengurus warga di RT-nya
-- ------------------------------------------------------------
drop policy if exists users_select on public.users;
create policy users_select on public.users
  for select to authenticated
  using (
    id = auth.uid()
    or public.is_staff()
    or (public.is_rt_staff() and public.norm_rt(rt_number) = public.my_rt())
  );

drop policy if exists users_update on public.users;
create policy users_update on public.users
  for update to authenticated
  using (
    id = auth.uid()
    or public.is_staff()
    or (public.is_rt_staff() and public.norm_rt(rt_number) = public.my_rt())
  )
  with check (
    id = auth.uid()
    or public.is_staff()
    or (public.is_rt_staff() and public.norm_rt(rt_number) = public.my_rt())
  );

create or replace function public.protect_user_columns()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor text;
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

  actor := public.current_user_role()::text;

  -- Ketua RT: tidak boleh mengubah role, RT, status, atau jabatannya sendiri;
  -- untuk akun lain hanya boleh menyetujui/menolak warga di RT-nya (kolom status saja).
  if actor = 'ketua_rt' then
    if old.id = auth.uid() then
      if new.role is distinct from old.role
         or public.norm_rt(new.rt_number) is distinct from public.norm_rt(old.rt_number)
         or new.status is distinct from old.status
         or new.jabatan is distinct from old.jabatan then
        raise exception 'Anda tidak diizinkan mengubah data jabatan ini' using errcode = '42501';
      end if;
      return new;
    end if;

    if not public.is_rt_staff()
       or old.role::text <> 'warga'
       or public.norm_rt(old.rt_number) is distinct from public.my_rt() then
      raise exception 'Anda tidak diizinkan mengubah akun ini' using errcode = '42501';
    end if;
    if (to_jsonb(new) - 'status' - 'updated_at') is distinct from (to_jsonb(old) - 'status' - 'updated_at') then
      raise exception 'Ketua RT hanya boleh menyetujui atau menolak pendaftar' using errcode = '42501';
    end if;
    if new.status::text not in ('active', 'rejected') then
      raise exception 'Status tidak diizinkan' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status and not public.is_staff() then
    raise exception 'Anda tidak diizinkan mengubah status akun' using errcode = '42501';
  end if;

  -- Warga yang sudah disetujui tidak bisa pindah RT sendiri (supaya tidak mengintip kas/laporan RT lain);
  -- pindah RT lewat pengurus RW. Mengisi RT yang masih kosong, atau memperbaiki saat masih menunggu, tetap boleh.
  if public.norm_rt(new.rt_number) is distinct from public.norm_rt(old.rt_number)
     and not public.is_staff()
     and old.status::text = 'active'
     and nullif(btrim(old.rt_number), '') is not null then
    raise exception 'RT hanya bisa diubah oleh pengurus RW' using errcode = '42501';
  end if;

  -- Ketua RW tidak boleh mengubah status akun admin
  if new.status is distinct from old.status and actor = 'ketua_rw' and old.role::text = 'admin' then
    raise exception 'Hanya admin yang bisa mengubah akun admin' using errcode = '42501';
  end if;

  if new.jabatan is distinct from old.jabatan and not public.is_staff() then
    raise exception 'Anda tidak diizinkan mengubah jabatan' using errcode = '42501';
  end if;

  if new.role is distinct from old.role then
    if not (
      actor = 'admin'
      or (actor = 'ketua_rw' and old.role::text <> 'admin' and new.role::text <> 'admin')
    ) then
      raise exception 'Anda tidak diizinkan mengubah role ini' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

-- Pendaftar baru: beri tahu admin, Ketua RW, dan Ketua RT di RT yang sama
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
   where s.status = 'active'
     and (
       s.role::text in ('admin', 'ketua_rw')
       or (s.role::text = 'ketua_rt' and public.norm_rt(s.rt_number) = public.norm_rt(new.rt_number))
     );
  return null;
end;
$$;

-- ------------------------------------------------------------
-- 4. Pengumuman dan kegiatan: Ketua RT hanya untuk RT-nya
-- ------------------------------------------------------------
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements
  for select to authenticated
  using (
    public.is_active()
    and ((is_published and (expires_at is null or expires_at > now())) or public.can_manage_rt(target_rt))
  );

drop policy if exists announcements_insert on public.announcements;
create policy announcements_insert on public.announcements
  for insert to authenticated
  with check (public.can_manage_rt(target_rt) and author_id = auth.uid());

drop policy if exists announcements_update on public.announcements;
create policy announcements_update on public.announcements
  for update to authenticated
  using (public.can_manage_rt(target_rt))
  with check (public.can_manage_rt(target_rt));

drop policy if exists announcements_delete on public.announcements;
create policy announcements_delete on public.announcements
  for delete to authenticated
  using (public.can_manage_rt(target_rt));

drop policy if exists events_insert on public.events;
create policy events_insert on public.events
  for insert to authenticated
  with check (public.can_manage_rt(target_rt) and organizer_id = auth.uid());

drop policy if exists events_update on public.events;
create policy events_update on public.events
  for update to authenticated
  using (public.can_manage_rt(target_rt))
  with check (public.can_manage_rt(target_rt));

drop policy if exists events_delete on public.events;
create policy events_delete on public.events
  for delete to authenticated
  using (public.can_manage_rt(target_rt));

-- Foto pengumuman: Ketua RT juga boleh mengunggah
drop policy if exists pengumuman_upload on storage.objects;
create policy pengumuman_upload on storage.objects
  for insert to authenticated
  with check (bucket_id = 'pengumuman' and (public.is_staff() or public.is_rt_staff()));

drop policy if exists pengumuman_delete on storage.objects;
create policy pengumuman_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'pengumuman' and (public.is_staff() or public.is_rt_staff()));

-- ------------------------------------------------------------
-- 5. Aspirasi: Ketua RT menangani aspirasi dari RT-nya
-- ------------------------------------------------------------
drop policy if exists aspirations_select on public.aspirations;
create policy aspirations_select on public.aspirations
  for select to authenticated
  using (author_id = auth.uid() or public.can_manage_rt(rt_number));

drop policy if exists aspirations_update on public.aspirations;
create policy aspirations_update on public.aspirations
  for update to authenticated
  using (public.can_manage_rt(rt_number) or (author_id = auth.uid() and status = 'baru'))
  with check (public.can_manage_rt(rt_number) or author_id = auth.uid());

-- Hapus aspirasi tetap hanya untuk pengurus RW atau penulis (selama masih "baru"): kebijakan lama dipertahankan.

-- Saat diubah: pengurus RW bebas; Ketua RT tidak boleh mengganti penulis atau RT; warga seperti semula
create or replace function public.guard_aspiration_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if pg_trigger_depth() > 1 or auth.uid() is null or public.is_staff() then
    return new;
  end if;

  if public.can_manage_rt(old.rt_number) then
    new.author_id    := old.author_id;
    new.rt_number    := old.rt_number;
    new.is_anonymous := old.is_anonymous;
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
  new.escalated_at      := old.escalated_at;
  new.escalated_by      := old.escalated_by;
  new.escalation_note   := old.escalation_note;
  return new;
end;
$$;

-- Penerusan ke RW: cap waktu dan pelaku diisi server, bukan klien
create or replace function public.set_aspiration_escalation()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.escalated_at is null then
    new.escalated_by    := null;
    new.escalation_note := null;
  elsif old.escalated_at is null then
    new.escalated_at := now();
    new.escalated_by := auth.uid();
  else
    new.escalated_at := old.escalated_at;
    new.escalated_by := old.escalated_by;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_aspirations_escalate on public.aspirations;
create trigger trg_aspirations_escalate
  before update on public.aspirations
  for each row execute function public.set_aspiration_escalation();

-- Notifikasi saat diteruskan: pengurus RW dan penulisnya
create or replace function public.notify_aspiration_escalation()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.escalated_at is null and new.escalated_at is not null then
    insert into public.notifications (user_id, type, title, message, reference_id)
    select s.id,
           'aspiration_update',
           'Aspirasi diteruskan ke RW',
           coalesce('RT ' || new.rt_number || ': ', '') || '"' || left(new.title, 80) || '"',
           new.id
      from public.users s
     where s.status = 'active' and s.role::text in ('admin', 'ketua_rw');

    insert into public.notifications (user_id, type, title, message, reference_id)
    values (new.author_id, 'aspiration_update', 'Aspirasimu diteruskan ke pengurus RW',
            '"' || left(new.title, 80) || '"', new.id);
  end if;
  return null;
end;
$$;

drop trigger if exists trg_aspirations_notify_escalation on public.aspirations;
create trigger trg_aspirations_notify_escalation
  after update on public.aspirations
  for each row execute function public.notify_aspiration_escalation();

-- View aspirasi: pengurus RT melihat data lengkap hanya untuk RT-nya.
-- Dibuat ulang (kolom baru harus di akhir).
drop view if exists public.aspirations_public;
create view public.aspirations_public as
  select
    a.id,
    a.title,
    a.content,
    a.category,
    a.status,
    case when a.is_anonymous and not (public.can_manage_rt(a.rt_number) or a.author_id = auth.uid())
         then null else a.author_id end                          as author_id,
    a.is_anonymous,
    a.image_url,
    a.admin_response,
    a.admin_response_at,
    a.upvote_count,
    a.created_at,
    a.updated_at,
    case when a.is_anonymous and not (public.can_manage_rt(a.rt_number) or a.author_id = auth.uid())
         then null
         else jsonb_build_object('full_name', u.full_name, 'avatar_url', u.avatar_url)
    end                                                          as author,
    case when a.is_anonymous and not (public.can_manage_rt(a.rt_number) or a.author_id = auth.uid())
         then null else a.rt_number end                          as rt_number,
    a.resolved_at                                                as resolved_at,
    case when public.can_manage_rt(a.rt_number) then a.ai_summary  end  as ai_summary,
    case when public.can_manage_rt(a.rt_number) then a.ai_category end  as ai_category,
    case when public.can_manage_rt(a.rt_number) then a.ai_urgency  end  as ai_urgency,
    case when public.can_manage_rt(a.rt_number) then a.ai_flags    end  as ai_flags,
    a.escalated_at                                               as escalated_at,
    case when public.can_manage_rt(a.rt_number) then a.escalation_note end as escalation_note
  from public.aspirations a
  left join public.users u on u.id = a.author_id
  where public.is_active();

grant select on public.aspirations_public to authenticated;
revoke all on public.aspirations_public from anon;

-- ------------------------------------------------------------
-- 6. Statistik per RT juga untuk pengurus RT
-- ------------------------------------------------------------
do $$
declare
  def text;
begin
  select pg_get_functiondef('public.report_summary(integer)'::regprocedure) into def;
  if def like '%case when public.is_staff() then (%' then
    def := replace(def, 'case when public.is_staff() then (', 'case when public.is_staff() or public.is_rt_staff() then (');
    execute def;
  end if;
end $$;

-- ============================================================
-- SELESAI. Cek cepat:
--   select public.is_rt_staff(), public.my_rt();
--   select email, role, rt_number, jabatan from public.users where role in ('admin','ketua_rw','ketua_rt');
-- ============================================================
