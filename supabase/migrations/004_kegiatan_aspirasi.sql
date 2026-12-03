-- ============================================================
-- RWCONNECT — 004_kegiatan_aspirasi.sql
-- notifikasi saat kegiatan DIUBAH / DIBATALKAN
-- kolom resolved_at (waktu penyelesaian aspirasi) untuk statistik
-- aspirasi berstatus 'ditolak' WAJIB punya tanggapan (alasan)
-- Aman dijalankan ulang.
-- ============================================================

-- kegiatan diubah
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
   where u.id <> coalesce(auth.uid(), new.organizer_id);
  return null;
end;
$$;

drop trigger if exists trg_events_notify_update on public.events;
create trigger trg_events_notify_update
  after update on public.events
  for each row
  when (old.start_date is distinct from new.start_date
        or old.location is distinct from new.location)
  execute function public.notify_event_update();

-- kegiatan dibatalkan (dihapus)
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
   where u.id <> coalesce(auth.uid(), old.organizer_id);
  return null;
end;
$$;

drop trigger if exists trg_events_notify_delete on public.events;
create trigger trg_events_notify_delete
  after delete on public.events
  for each row execute function public.notify_event_delete();

-- resolved_at
alter table public.aspirations add column if not exists resolved_at timestamptz;

update public.aspirations
   set resolved_at = coalesce(admin_response_at, updated_at)
 where status = 'selesai' and resolved_at is null;

create or replace function public.set_aspiration_resolved_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'selesai' and (tg_op = 'INSERT' or old.status is distinct from 'selesai') then
    new.resolved_at := now();
  elsif new.status <> 'selesai' then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_aspirations_resolved_at on public.aspirations;
create trigger trg_aspirations_resolved_at
  before insert or update of status on public.aspirations
  for each row execute function public.set_aspiration_resolved_at();

-- ditolak wajib beralasan
-- NOT VALID: data lama tidak diperiksa ulang, hanya data baru/yang diubah.
do $$ begin
  alter table public.aspirations
    add constraint aspirations_rejected_needs_response
    check (status <> 'ditolak' or admin_response is not null) not valid;
exception when duplicate_object then null; end $$;
