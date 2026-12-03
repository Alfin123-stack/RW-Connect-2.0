-- ============================================================
-- RWCONNECT — 006_storage_foto.sql
-- bucket foto untuk aspirasi & pengumuman.
--
--  • Bucket publik (URL tidak bisa ditebak: nama file = UUID acak, TANPA user id,
--    sehingga aspirasi anonim tidak membocorkan identitas lewat path).
--  • Batas 5 MB, hanya JPEG/PNG/WebP.
--  • Aspirasi  : warga login boleh unggah; penghapus = pengunggah atau staf.
--  • Pengumuman: hanya staf.
-- Aman dijalankan ulang.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('aspirasi',   'aspirasi',   true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('pengumuman', 'pengumuman', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists aspirasi_upload on storage.objects;
create policy aspirasi_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'aspirasi');

drop policy if exists aspirasi_delete on storage.objects;
create policy aspirasi_delete on storage.objects for delete to authenticated
  using (bucket_id = 'aspirasi' and (owner_id = auth.uid()::text or public.is_staff()));

drop policy if exists pengumuman_upload on storage.objects;
create policy pengumuman_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'pengumuman' and public.is_staff());

drop policy if exists pengumuman_delete on storage.objects;
create policy pengumuman_delete on storage.objects for delete to authenticated
  using (bucket_id = 'pengumuman' and public.is_staff());
