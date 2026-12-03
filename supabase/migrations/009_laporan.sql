-- ============================================================
-- RWCONNECT — 009_laporan.sql
-- ringkasan statistik dalam SATU panggilan (RPC).
--
-- Dapat dipanggil semua warga AKTIF (transparansi). Rincian per RT hanya untuk staf.
-- Aman dijalankan ulang.
-- ============================================================
create or replace function public.report_summary(days integer default 30)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(days, 1));
  res   jsonb;
begin
  if not public.is_active() then
    raise exception 'Tidak diizinkan' using errcode = '42501';
  end if;

  res := jsonb_build_object(
    'days', greatest(days, 1),

    'by_category', (
      select coalesce(jsonb_agg(jsonb_build_object('category', t.category, 'total', t.n) order by t.n desc), '[]'::jsonb)
        from (select a.category::text as category, count(*) as n
                from public.aspirations a
               where a.created_at >= since
               group by a.category) t
    ),

    'by_status', (
      select coalesce(jsonb_object_agg(t.status, t.n), '{}'::jsonb)
        from (select a.status::text as status, count(*) as n
                from public.aspirations a group by a.status) t
    ),

    'trend', (
      select coalesce(jsonb_agg(jsonb_build_object('month', t.m, 'masuk', t.masuk, 'selesai', t.selesai) order by t.m), '[]'::jsonb)
        from (
          select to_char(date_trunc('month', g.d), 'YYYY-MM') as m,
                 (select count(*) from public.aspirations a
                   where date_trunc('month', a.created_at at time zone 'Asia/Jakarta') = g.d) as masuk,
                 (select count(*) from public.aspirations a
                   where a.resolved_at is not null
                     and date_trunc('month', a.resolved_at at time zone 'Asia/Jakarta') = g.d) as selesai
            from generate_series(
                   date_trunc('month', (now() at time zone 'Asia/Jakarta')) - interval '5 months',
                   date_trunc('month', (now() at time zone 'Asia/Jakarta')),
                   interval '1 month') as g(d)
        ) t
    ),

    'avg_resolution_days', (
      select round(avg(extract(epoch from (a.resolved_at - a.created_at)) / 86400.0)::numeric, 1)
        from public.aspirations a
       where a.resolved_at is not null
    ),

    'top_supported', (
      select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'status', t.status, 'upvotes', t.upvote_count)), '[]'::jsonb)
        from (select a.id, a.title, a.status::text as status, a.upvote_count
                from public.aspirations a
               where a.status in ('baru', 'diproses')
               order by a.upvote_count desc, a.created_at desc
               limit 5) t
    ),

    'by_rt', case when public.is_staff() then (
      select coalesce(jsonb_agg(jsonb_build_object('rt', t.rt, 'total', t.total, 'selesai', t.selesai, 'terbuka', t.terbuka) order by t.rt), '[]'::jsonb)
        from (select coalesce(a.rt_number, '—') as rt,
                     count(*) as total,
                     count(*) filter (where a.status = 'selesai') as selesai,
                     count(*) filter (where a.status in ('baru', 'diproses')) as terbuka
                from public.aspirations a
               group by coalesce(a.rt_number, '—')) t
    ) else null end
  );

  return res;
end;
$$;

revoke all on function public.report_summary(integer) from public, anon;
grant execute on function public.report_summary(integer) to authenticated;
