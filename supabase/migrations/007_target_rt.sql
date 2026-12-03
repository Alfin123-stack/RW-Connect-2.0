-- ============================================================
-- RWCONNECT — 007_target_rt.sql
-- Pengumuman & kegiatan bisa ditujukan ke RT tertentu;
-- aspirasi menyimpan RT penulisnya (untuk filter & laporan).
--
-- Konvensi: RT disimpan sebagai angka 2 digit ('03'). NULL = semua RT.
-- Privasi : RT pada aspirasi ANONIM hanya terlihat oleh penulis & staf.
-- Aman dijalankan ulang.
-- ============================================================

-- Normalisasi: "RT 3", "rt03", "3" → '03' ; kosong → NULL
create or replace function public.norm_rt(value text)
returns text
language sql immutable set search_path = ''
as $$
  select case
           when regexp_replace(coalesce(value, ''), '\D', '', 'g') = '' then null
           else lpad(regexp_replace(value, '\D', '', 'g'), 2, '0')
         end
$$;

alter table public.announcements add column if not exists target_rt text;
alter table public.events        add column if not exists target_rt text;
alter table public.aspirations   add column if not exists rt_number text;

do $$ begin
  alter table public.announcements add constraint announcements_target_rt_fmt
    check (target_rt is null or target_rt ~ '^[0-9]{2,3}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.events add constraint events_target_rt_fmt
    check (target_rt is null or target_rt ~ '^[0-9]{2,3}$');
exception when duplicate_object then null; end $$;

create index if not exists idx_aspirations_rt on public.aspirations (rt_number);

-- Isi RT pada aspirasi lama dari profil penulis
update public.aspirations a
   set rt_number = public.norm_rt(u.rt_number)
  from public.users u
 where u.id = a.author_id and a.rt_number is null;

-- Aspirasi baru: salin RT penulis (selain aturan lama: non-staf mulai dari 'baru')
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
  new.rt_number := (select public.norm_rt(u.rt_number) from public.users u where u.id = new.author_id);
  return new;
end;
$$;

-- Notifikasi hanya ke RT tujuan
create or replace function public.notify_announcement()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select u.id, 'announcement', new.title, left(new.content, 140), new.id
    from public.users u
   where u.id <> new.author_id
     and (new.target_rt is null or public.norm_rt(u.rt_number) = new.target_rt);
  return null;
end;
$$;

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
   where u.id <> new.organizer_id
     and (new.target_rt is null or public.norm_rt(u.rt_number) = new.target_rt);
  return null;
end;
$$;

create or replace function public.notify_event_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select u.id,
         'event',
         'Kegiatan diperbarui: ' || new.title,
         'Jadwal sekarang ' || to_char(new.start_date at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI')
           || coalesce(' di ' || new.location, ''),
         new.id
    from public.users u
   where u.id <> coalesce(auth.uid(), new.organizer_id)
     and (new.target_rt is null or public.norm_rt(u.rt_number) = new.target_rt);
  return null;
end;
$$;

create or replace function public.notify_event_delete()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, message, reference_id)
  select u.id,
         'event',
         'Kegiatan dibatalkan: ' || old.title,
         'Kegiatan yang dijadwalkan ' || to_char(old.start_date at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI')
           || ' dibatalkan.',
         null
    from public.users u
   where u.id <> coalesce(auth.uid(), old.organizer_id)
     and (old.target_rt is null or public.norm_rt(u.rt_number) = old.target_rt);
  return null;
end;
$$;

-- View aspirations_public: tambah rt_number & resolved_at (kolom baru HARUS di akhir)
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
  where auth.uid() is not null;

grant select on public.aspirations_public to authenticated;
revoke all on public.aspirations_public from anon;
