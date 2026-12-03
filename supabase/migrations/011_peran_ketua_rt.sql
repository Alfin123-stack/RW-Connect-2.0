-- ============================================================
-- RWCONNECT — 011_peran_ketua_rt.sql
-- Menambah peran 'ketua_rt' dan jenis notifikasi 'incident'. Dipisah dari 012 karena nilai enum baru
-- baru bisa dipakai setelah perintah ini selesai (commit).
-- Jalankan 011 dulu, lalu 012. Aman dijalankan ulang.
-- ============================================================

alter type public.user_role add value if not exists 'ketua_rt';
alter type public.notification_type add value if not exists 'incident';
