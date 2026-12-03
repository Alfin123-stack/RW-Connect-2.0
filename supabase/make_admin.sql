-- ============================================================
-- Jadikan sebuah akun sebagai ADMIN (Supabase → SQL Editor)
--
-- Syarat: migrasi 001–013 sudah dijalankan, dan akunnya sudah ada di
-- Authentication → Users (daftar lewat /register atau buat di dashboard Supabase).
--
-- Ganti email di bawah lalu Run. Setelah itu login ulang di aplikasi.
-- Pendaftar baru berstatus 'pending'; admin pertama belum punya pengurus yang bisa
-- menyetujui, jadi statusnya langsung diaktifkan di sini.
--
-- Skrip ini juga membuat baris profil bila belum ada, sehingga aman dipakai
-- untuk akun yang dibuat lewat dashboard Supabase.
-- ============================================================
do $$
declare
  v_email text := 'GANTI-DENGAN-EMAIL-KAMU@contoh.com';
begin
  if not exists (select 1 from auth.users where email = v_email) then
    raise exception 'Akun % belum ada di Authentication → Users.', v_email;
  end if;

  insert into public.users (id, email, full_name, role, status)
  select au.id,
         au.email,
         coalesce(nullif(trim(au.raw_user_meta_data ->> 'full_name'), ''), nullif(split_part(au.email, '@', 1), ''), 'Admin'),
         'admin',
         'active'
    from auth.users au
   where au.email = v_email
  on conflict (id) do update set role = 'admin', status = 'active';
end $$;

-- Hasilnya harus satu baris dengan role admin dan status active:
select email, role, status from public.users where role = 'admin';
