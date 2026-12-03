-- ============================================================
-- OPSIONAL — penjadwal retry email lewat Supabase (pg_cron + pg_net)
--
-- Perlu hanya bila hosting-mu TIDAK punya cron yang cukup sering
-- (mis. Vercel Hobby hanya mengizinkan cron 1x/hari).
-- Pengiriman utama tetap berjalan segera lewat after() di aplikasi;
-- ini hanya "penyapu" untuk email yang gagal terkirim dan perlu dicoba ulang.
--
-- Cara pakai:
--   1) Supabase Dashboard → Database → Extensions → aktifkan `pg_cron` dan `pg_net`.
--   2) Ganti URL aplikasi & CRON_SECRET di bawah (sama dengan env CRON_SECRET di hosting).
--   3) Jalankan di SQL Editor.
-- Hentikan dengan:  select cron.unschedule('rwconnect-email-sweeper');
-- ============================================================
select cron.schedule(
  'rwconnect-email-sweeper',
  '*/10 * * * *',                       -- tiap 10 menit
  $$
  select net.http_get(
    url     := 'https://GANTI-DENGAN-DOMAIN-KAMU.vercel.app/api/cron/send-emails',
    headers := jsonb_build_object('Authorization', 'Bearer GANTI-DENGAN-CRON_SECRET')
  );
  $$
);
