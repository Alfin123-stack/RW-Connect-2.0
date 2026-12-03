-- ============================================================
-- RWCONNECT — seed_contoh.sql (OPSIONAL: data contoh untuk mencoba)
--
-- Syarat : 001 dan 004–013 sudah dijalankan DAN sudah ada satu akun admin.
-- Isi    : 5 warga contoh (RT 01–05), 7 pengumuman, 6 kegiatan,
--          10 aspirasi berbagai status, dukungan warga, dan beberapa
--          saran analisis AI (hanya terlihat oleh pengurus).
-- Aman dijalankan ulang: yang judul/emailnya sudah ada tidak dibuat lagi.
-- Tidak memicu email: notifikasi & antrean email dari seed dibersihkan di akhir.
--
-- Perhatian: akun warga contoh memakai kata sandi yang tertulis di file ini.
--   Hapus sebelum dipakai warga sungguhan (blok "HAPUS DATA CONTOH" di bawah).
--
--   siti@rwconnect.test  RT 01 · budi@rwconnect.test  RT 02 · wulan@rwconnect.test RT 03
--   dedi@rwconnect.test  RT 04 · sari@rwconnect.test  RT 05      Sandi semuanya: Warga#12345
-- ============================================================
do $$
declare
  staff_id uuid;
  acc      record;
  uid      uuid;
  a_id     uuid;
begin
  select id into staff_id
    from public.users
   where role in ('admin', 'ketua_rw') and status = 'active'
   order by (role = 'admin') desc, created_at
   limit 1;

  if staff_id is null then
    raise exception 'Seed dibatalkan: belum ada akun admin/ketua RW yang aktif. Buat admin dulu.';
  end if;

  -- 1. Warga contoh
  for acc in
    select * from (values
      ('siti@rwconnect.test',  'Siti Hartini',   '081200000011', 'Jl. Melati No. 12', 'RT 01'),
      ('budi@rwconnect.test',  'Budi Santoso',   '081200000012', 'Jl. Mawar No. 5',   'RT 02'),
      ('wulan@rwconnect.test', 'Wulandari Sari', '081200000013', 'Jl. Kenanga No. 8', 'RT 03'),
      ('dedi@rwconnect.test',  'Dedi Kurniawan', '081200000014', 'Jl. Anggrek No. 3', 'RT 04'),
      ('sari@rwconnect.test',  'Sari Indrawati', '081200000015', 'Jl. Dahlia No. 21', 'RT 05')
    ) as t(email, full_name, phone, address, rt_number)
  loop
    continue when exists (select 1 from auth.users u where u.email = acc.email);
    uid := gen_random_uuid();

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
      acc.email, extensions.crypt('Warga#12345', extensions.gen_salt('bf')), now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
      jsonb_build_object('full_name', acc.full_name, 'phone', acc.phone, 'address', acc.address,
                         'rt_number', acc.rt_number, 'email_verified', true),
      now(), now(), '', '', '', '', '', '', '', ''
    );

    insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid,
            jsonb_build_object('sub', uid::text, 'email', acc.email, 'email_verified', true, 'phone_verified', false),
            'email', uid::text, now(), now(), now());
  end loop;

  -- pendaftar baru otomatis "pending": untuk warga contoh langsung aktif
  update public.users set status = 'active' where email like '%@rwconnect.test' and status <> 'active';

  -- 2. Pengumuman
  insert into public.announcements
    (title, content, category, priority, author_id, is_pinned, is_published, published_at, created_at, target_rt)
  select v.title, v.content, v.category::public.announcement_category, v.priority::public.announcement_priority,
         staff_id, v.pinned, true, now() - v.ago, now() - v.ago, v.rt
    from (values
      ('Kerja bakti membersihkan selokan',
       'Kerja bakti dilaksanakan hari Minggu pukul 07.00 di depan balai RW. Harap membawa cangkul, sapu, dan kantong sampah. Konsumsi disiapkan oleh ibu-ibu PKK.',
       'kegiatan', 'tinggi', true,  interval '1 day',   null::text),
      ('Perbaikan saluran air RT 04',
       'Air akan dimatikan sementara Selasa pukul 09.00–14.00 karena perbaikan pipa utama. Mohon menampung air terlebih dahulu.',
       'penting', 'tinggi', false, interval '2 days',  '04'),
      ('Jadwal Posyandu balita bulan ini',
       'Posyandu balita dilaksanakan Kamis pertama setiap bulan pukul 08.00 di rumah Bu Sari. Jangan lupa membawa buku KIA.',
       'kesehatan', 'sedang', false, interval '4 days', null),
      ('Jadwal ronda malam diperbarui',
       'Jadwal ronda bulan ini telah diperbarui. Silakan cek giliran masing-masing dan tukar jadwal bila berhalangan.',
       'keamanan', 'sedang', false, interval '6 days', null),
      ('Iuran kebersihan bulan ini',
       'Iuran kebersihan Rp15.000 per rumah dapat dibayarkan kepada bendahara RT paling lambat tanggal 10.',
       'umum', 'rendah', false, interval '8 days', null),
      ('Arisan warga RT 02',
       'Arisan RT 02 diadakan Sabtu malam setelah isya di rumah Pak Budi. Hadir dengan membawa camilan secukupnya.',
       'sosial', 'rendah', false, interval '10 days', '02'),
      ('Pembagian kartu keluarga baru',
       'Warga yang sudah mengurus pembaruan kartu keluarga dapat mengambilnya di sekretariat RW setiap hari Sabtu pukul 09.00–12.00.',
       'umum', 'sedang', false, interval '12 days', null)
    ) as v(title, content, category, priority, pinned, ago, rt)
   where not exists (select 1 from public.announcements a where a.title = v.title);

  -- 3. Kegiatan (tanggal relatif terhadap hari ini)
  insert into public.events
    (title, description, category, location, start_date, end_date, organizer_id, target_rt)
  select v.title, v.description, v.category::public.event_category, v.location, v.s, v.s + v.dur, staff_id, v.rt
    from (values
      ('Rapat RT 03',          'Pembahasan anggaran dan agenda bulan depan.',  'rapat',       'Balai RW',        date_trunc('day', now()) + interval '3 days 19 hours',  interval '2 hours', '03'),
      ('Kerja bakti selokan',  'Membersihkan selokan sepanjang Gang Melati.',  'kerja_bakti', 'Depan Balai RW',  date_trunc('day', now()) + interval '5 days 7 hours',   interval '3 hours', null::text),
      ('Posyandu balita',      'Penimbangan dan imunisasi dasar balita.',      'posyandu',    'Rumah Bu Sari',   date_trunc('day', now()) + interval '8 days 8 hours',   interval '3 hours', null),
      ('Arisan warga RT 02',   'Arisan bulanan dan silaturahmi warga.',        'arisan',      'Rumah Pak Budi',  date_trunc('day', now()) + interval '10 days 19 hours', interval '2 hours', '02'),
      ('Ronda malam gabungan', 'Ronda gabungan RT 01 sampai RT 05.',           'keamanan',    'Pos Kamling',     date_trunc('day', now()) + interval '12 days 21 hours', interval '6 hours', null),
      ('Rapat pengurus RW',    'Evaluasi program triwulan dan laporan kas.',   'rapat',       'Sekretariat RW',  date_trunc('day', now()) + interval '15 days 19 hours', interval '2 hours', null)
    ) as v(title, description, category, location, s, dur, rt)
   where not exists (select 1 from public.events e where e.title = v.title);

  -- 4. Aspirasi (penulis: warga contoh; RT penulis disalin otomatis)
  insert into public.aspirations
    (title, content, category, status, author_id, is_anonymous, admin_response, admin_response_at, created_at)
  select v.title, v.content, v.category::public.aspiration_category, v.status::public.aspiration_status,
         (select id from public.users where email = v.email), v.anon, v.resp,
         case when v.resp is null then null else now() - v.resp_ago end,
         now() - v.ago
    from (values
      ('siti@rwconnect.test',  'Lampu jalan Gang Melati mati',
       'Lampu jalan di Gang Melati sudah mati dua minggu sehingga gelap dan rawan. Mohon segera ditindaklanjuti.',
       'infrastruktur', 'diproses', false, 'Sudah kami teruskan ke petugas penerangan jalan. Perbaikan dijadwalkan minggu ini.', interval '1 day',  interval '9 days'),
      ('sari@rwconnect.test',  'Selokan RT 05 tersumbat saat hujan',
       'Setiap hujan deras selokan di RT 05 meluap karena tersumbat sampah dan lumpur di dekat jembatan kecil.',
       'kebersihan', 'baru', false, null, null::interval, interval '2 days'),
      ('budi@rwconnect.test',  'Usul jadwal angkut sampah tambahan',
       'Mohon jadwal pengangkutan sampah ditambah menjadi tiga kali seminggu karena volume sampah meningkat.',
       'kebersihan', 'selesai', false, 'Mulai bulan ini jadwal angkut sampah Senin, Rabu, dan Sabtu.', interval '10 days', interval '25 days'),
      ('dedi@rwconnect.test',  'Kendaraan melaju kencang di gang',
       'Banyak motor melaju kencang di gang permukiman terutama sore hari, membahayakan anak-anak yang bermain.',
       'keamanan', 'baru', true, null, null, interval '3 days'),
      ('wulan@rwconnect.test', 'Portal masuk perumahan rusak',
       'Portal masuk perumahan sudah dua bulan tidak bisa ditutup sehingga keamanan malam hari berkurang.',
       'keamanan', 'diproses', true, 'Sedang kami koordinasikan dengan warga untuk iuran perbaikan.', interval '4 days', interval '12 days'),
      ('siti@rwconnect.test',  'Pengajuan surat pengantar online',
       'Mohon disediakan layanan pengajuan surat pengantar RT/RW secara online agar warga tidak perlu datang langsung.',
       'administrasi', 'ditolak', false, 'Untuk saat ini surat pengantar tetap diproses langsung di sekretariat RW karena perlu tanda tangan basah.', interval '6 days', interval '15 days'),
      ('budi@rwconnect.test',  'Tempat sampah di taman bermain penuh',
       'Tempat sampah di taman bermain dekat pos ronda sering penuh dan baunya mengganggu. Mohon ditambah satu tempat sampah.',
       'kebersihan', 'baru', false, null, null, interval '1 day'),
      ('dedi@rwconnect.test',  'Jalan berlubang di depan masjid',
       'Ada lubang cukup dalam di jalan depan masjid. Sudah beberapa kali ada motor yang hampir terjatuh, apalagi saat hujan.',
       'infrastruktur', 'diproses', false, 'Sudah kami foto dan ajukan ke kelurahan untuk penambalan.', interval '2 days', interval '7 days'),
      ('sari@rwconnect.test',  'Usul kerja bakti rutin tiap bulan',
       'Usul agar kerja bakti dijadwalkan rutin setiap minggu pertama supaya lingkungan tetap bersih dan warga makin akrab.',
       'sosial', 'selesai', false, 'Disetujui. Kerja bakti rutin dimulai bulan ini, jadwalnya akan diumumkan.', interval '12 days', interval '30 days'),
      ('wulan@rwconnect.test', 'Mohon pengumuman dikirim lewat grup warga juga',
       'Tidak semua warga rajin membuka aplikasi. Mohon pengumuman penting juga dibagikan di grup WhatsApp warga.',
       'administrasi', 'baru', false, null, null, interval '5 hours')
    ) as v(email, title, content, category, status, anon, resp, resp_ago, ago)
   where not exists (select 1 from public.aspirations a where a.title = v.title);

  -- waktu selesai yang masuk akal (untuk rata-rata penyelesaian di laporan)
  update public.aspirations
     set resolved_at = admin_response_at
   where status = 'selesai' and admin_response_at is not null;

  -- 5. Dukungan warga (jumlah dihitung otomatis oleh trigger)
  for a_id in
    select id from public.aspirations
     where title in ('Lampu jalan Gang Melati mati', 'Usul jadwal angkut sampah tambahan',
                     'Selokan RT 05 tersumbat saat hujan', 'Jalan berlubang di depan masjid',
                     'Kendaraan melaju kencang di gang')
  loop
    insert into public.aspiration_upvotes (aspiration_id, user_id)
    select a_id, u.id from public.users u
     where u.email like '%@rwconnect.test'
     order by md5(u.id::text || a_id::text)
     limit 2 + (abs(hashtext(a_id::text)) % 4)
    on conflict do nothing;
  end loop;

  -- 6. Saran analisis AI (hanya terlihat pengurus; contoh tampilan)
  update public.aspirations set
    ai_summary = 'Lampu jalan di Gang Melati mati sekitar dua minggu; warga khawatir soal keamanan.',
    ai_category = 'infrastruktur', ai_urgency = 'sedang', ai_flags = '[]'::jsonb, ai_processed_at = now()
  where title = 'Lampu jalan Gang Melati mati' and ai_processed_at is null;

  update public.aspirations set
    ai_summary = 'Selokan RT 05 meluap saat hujan deras karena sumbatan sampah dan lumpur.',
    ai_category = 'kebersihan', ai_urgency = 'tinggi', ai_flags = '[]'::jsonb, ai_processed_at = now()
  where title = 'Selokan RT 05 tersumbat saat hujan' and ai_processed_at is null;

  update public.aspirations set
    ai_summary = 'Motor melaju kencang di gang permukiman pada sore hari; anak-anak yang bermain terancam.',
    ai_category = 'keamanan', ai_urgency = 'tinggi', ai_flags = '[]'::jsonb, ai_processed_at = now()
  where title = 'Kendaraan melaju kencang di gang' and ai_processed_at is null;

  update public.aspirations set
    ai_summary = 'Lubang di jalan depan masjid membahayakan pengendara motor, terutama saat hujan.',
    ai_category = 'infrastruktur', ai_urgency = 'sedang', ai_flags = '[]'::jsonb, ai_processed_at = now()
  where title = 'Jalan berlubang di depan masjid' and ai_processed_at is null;

  -- 7. Jangan kirim email/notifikasi dari data contoh
  -- Semua baris yang dibuat seed memakai waktu transaksi yang sama (now()).
  delete from public.email_outbox  where created_at >= now();
  delete from public.notifications where created_at >= now();

  raise notice 'Seed selesai. Penulis pengumuman/kegiatan: %', staff_id;
end $$;

-- Ringkasan
select (select count(*) from public.users where email like '%@rwconnect.test') as warga_contoh,
       (select count(*) from public.announcements) as pengumuman,
       (select count(*) from public.events)        as kegiatan,
       (select count(*) from public.aspirations)   as aspirasi,
       (select count(*) from public.aspiration_upvotes) as dukungan;

-- ------------------------------------------------------------
-- HAPUS DATA CONTOH (hapus tanda komentar, lalu Run)
-- Menghapus warga contoh beserta aspirasi & dukungan miliknya (CASCADE),
-- lalu pengumuman & kegiatan contoh.
-- ------------------------------------------------------------
-- delete from auth.users where email like '%@rwconnect.test';
-- delete from public.announcements where title in ('Kerja bakti membersihkan selokan','Perbaikan saluran air RT 04','Jadwal Posyandu balita bulan ini','Jadwal ronda malam diperbarui','Iuran kebersihan bulan ini','Arisan warga RT 02','Pembagian kartu keluarga baru');
-- delete from public.events        where title in ('Rapat RT 03','Kerja bakti selokan','Posyandu balita','Arisan warga RT 02','Ronda malam gabungan','Rapat pengurus RW');
