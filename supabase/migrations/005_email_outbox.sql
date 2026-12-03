-- ============================================================
-- RWCONNECT — 005_email_outbox.sql
-- notifikasi email lewat antrean (outbox).
--
-- Alur:  trigger notifikasi (sudah ada) → tabel notifications
--        → trigger enqueue_email_from_notification → tabel email_outbox
--        → aplikasi (lib/email/process-outbox.ts) mengambil antrean via
--          claim_email_batch() lalu mengirim lewat SMTP.
-- Aman dijalankan ulang.
-- ============================================================

-- Preferensi pengguna
alter table public.users
  add column if not exists email_notifications boolean not null default true;

-- Status antrean
do $$ begin
  create type public.email_status as enum ('pending', 'sending', 'sent', 'failed', 'skipped');
exception when duplicate_object then null; end $$;

create table if not exists public.email_outbox (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.users (id) on delete cascade,
  notification_id  uuid references public.notifications (id) on delete set null,
  status           public.email_status not null default 'pending',
  attempts         integer not null default 0,
  last_error       text,
  send_after       timestamptz not null default now(),
  sent_at          timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_email_outbox_queue on public.email_outbox (status, send_after, created_at);
create index if not exists idx_email_outbox_sent  on public.email_outbox (sent_at) where status = 'sent';

-- Hanya service role yang boleh menyentuh antrean (RLS aktif TANPA policy).
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from anon, authenticated;

-- Setiap notifikasi baru → satu email antre (bila pengguna mengizinkan)
create or replace function public.enqueue_email_from_notification()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.email_outbox (user_id, notification_id)
  select u.id, new.id
    from public.users u
   where u.id = new.user_id
     and u.email_notifications
     and coalesce(u.email, '') <> '';
  return null;
end;
$$;

drop trigger if exists trg_notifications_enqueue_email on public.notifications;
create trigger trg_notifications_enqueue_email
  after insert on public.notifications
  for each row execute function public.enqueue_email_from_notification();

-- Ambil satu batch antrean dengan aman (tanpa kirim ganda saat berjalan paralel).
create or replace function public.claim_email_batch(batch_size integer default 25)
returns table (
  out_id        uuid,
  out_email     text,
  out_name      text,
  out_user_id   uuid,
  out_type      public.notification_type,
  out_title     text,
  out_message   text,
  out_ref       uuid,
  out_attempts  integer
)
language plpgsql security definer set search_path = ''
as $$
begin
  -- Pengguna yang sudah mematikan email → lewati
  update public.email_outbox o
     set status = 'skipped', updated_at = now()
    from public.users u
   where o.user_id = u.id
     and o.status = 'pending'
     and u.email_notifications = false;

  return query
  with picked as (
    select o.id
      from public.email_outbox o
     where (o.status = 'pending' and o.send_after <= now())
        or (o.status = 'sending' and o.updated_at < now() - interval '10 minutes')
     order by o.created_at
     limit greatest(batch_size, 0)
       for update skip locked
  ), upd as (
    update public.email_outbox o
       set status = 'sending', attempts = o.attempts + 1, updated_at = now()
      from picked
     where o.id = picked.id
    returning o.id, o.user_id, o.notification_id, o.attempts
  )
  select upd.id, u.email, u.full_name, u.id, n.type, n.title, n.message, n.reference_id, upd.attempts
    from upd
    join public.users u on u.id = upd.user_id
    left join public.notifications n on n.id = upd.notification_id;
end;
$$;

revoke all on function public.claim_email_batch(integer) from public, anon, authenticated;
grant execute on function public.claim_email_batch(integer) to service_role;
