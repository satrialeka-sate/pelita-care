-- Fictitious demo data (M1.2, issue #39). NOT real people.
-- PRD 1/9: phase 1 has no login, so only made-up data may be stored.
-- NIK starts with 9999 (no such province code), phones start with 0800
-- (not a mobile prefix), no photos. Dates are relative to the reset day so
-- "upcoming" and "Terlambat" visits stay meaningful.

insert into relawan (id, nama, no_hp, aktif) values
  ('a0000000-0000-4000-8000-000000000001', 'Rina Kartika', '080011110001', true),
  ('a0000000-0000-4000-8000-000000000002', 'Budi Santoso', '080011110002', true),
  ('a0000000-0000-4000-8000-000000000003', 'Dewi Lestari', '080011110003', false);

insert into lansia (
  id, tanggal_pendataan, status, nama_lengkap, nama_panggilan, nik, jenis_kelamin, tanggal_lahir,
  alamat, rt, patokan_rumah, status_tinggal, tinggal_bersama,
  faskes_rujukan, status_jaminan, penyakit_kondisi, tingkat_kondisi, mobilitas, risiko_jatuh, alat_bantu,
  butuh_kesehatan, ket_kesehatan, butuh_pendampingan, ket_pendampingan, butuh_sosial, ket_sosial,
  butuh_pangan, ket_pangan, butuh_transportasi, ket_transportasi, butuh_rumah, ket_rumah,
  sumber_pendapatan_utama, rentang_pendapatan, penanggung_biaya, kondisi_ekonomi, status_bansos,
  prioritas, alasan_prioritas, tanggal_kunjungan_terakhir, pic_relawan_id, catatan_terbatas,
  setuju_didata, setuju_difoto, setuju_kontak, pemberi_persetujuan
) values
  ('b0000000-0000-4000-8000-000000000001', current_date - 60, 'aktif', 'Siti Aminah', 'Mbah Siti', '9999010101450001', 'P', '1945-03-12',
   'Jl. Cempaka Putih Barat XI No. 3', '01', 'Depan warung biru', 'sendiri', null,
   'Puskesmas Cempaka Putih', 'bpjs_pbi', 'Hipertensi, pengapuran lutut', 'berat', 'terbaring', 'tinggi', '{kursi_roda,kacamata}',
   true, 'Kontrol tekanan darah rutin', true, 'Perlu dibantu mandi', false, null,
   true, 'Makan siang setiap hari', true, 'Antar kontrol ke puskesmas', false, null,
   'bantuan_keluarga', 'kurang_1jt', 'anak', 'kurang_mampu', 'PKH',
   'P1', 'Tinggal sendiri, terbaring, kondisi berat', current_date - 7, 'a0000000-0000-4000-8000-000000000001', 'Anak tinggal di luar kota',
   true, false, true, 'wali'),

  ('b0000000-0000-4000-8000-000000000002', current_date - 55, 'aktif', 'Ahmad Suryadi', 'Pak Ahmad', '9999010202500002', 'L', '1950-07-01',
   'Jl. Cempaka Putih Barat XIII No. 18', '02', null, 'pasangan_lansia', 'Istri (72 th)',
   'RS Islam Jakarta', 'bpjs_mandiri', 'Diabetes', 'sedang', 'alat_bantu', 'sedang', '{tongkat}',
   true, 'Cek gula darah bulanan', false, null, true, 'Jarang keluar rumah', false, null, false, null, false, null,
   'pensiun', '1_2jt', 'sendiri', 'rentan', 'belum menerima',
   'P2', 'Kondisi sedang, tinggal berdua dengan pasangan lansia', null, 'a0000000-0000-4000-8000-000000000002', null,
   true, true, true, 'lansia_sendiri'),

  ('b0000000-0000-4000-8000-000000000003', current_date - 50, 'aktif', 'Kartini Wulandari', 'Bu Tini', null, 'P', '1952-11-20',
   'Jl. Cempaka Putih Barat XV No. 7', '03', 'Samping musala', 'keluarga', 'Anak dan cucu',
   'Puskesmas Cempaka Putih', 'bpjs_pbi', null, 'ringan', 'mandiri', 'rendah', '{kacamata}',
   false, null, false, null, false, null,
   true, 'Sembako bulanan', false, null, false, null,
   'bantuan_sosial', 'kurang_1jt', 'anak', 'kurang_mampu', 'BPNT',
   'P1', 'Butuh pangan dan ekonomi keluarga kurang mampu', current_date - 30, 'a0000000-0000-4000-8000-000000000001', null,
   true, false, true, 'lansia_sendiri'),

  ('b0000000-0000-4000-8000-000000000004', current_date - 45, 'aktif', 'Hendra Gunawan', 'Opa Hendra', '9999010404480004', 'L', '1948-01-15',
   'Jl. Cempaka Putih Barat XVII No. 22', '04', null, 'keluarga', 'Anak',
   'RS Islam Jakarta', 'asn_pensiunan', 'Asam urat', 'sedang', 'bantuan_sebagian', 'sedang', '{tongkat,alat_dengar}',
   true, 'Kontrol asam urat', false, null, false, null, false, null, false, null, false, null,
   'pensiun', '2_3_5jt', 'sendiri', 'cukup', 'belum menerima',
   'P3', 'Kondisi sedang, keluarga mendampingi', current_date - 14, 'a0000000-0000-4000-8000-000000000002', null,
   true, true, false, 'lansia_sendiri'),

  ('b0000000-0000-4000-8000-000000000005', current_date - 40, 'aktif', 'Sumarni', 'Mbah Marni', '9999010505530005', 'P', '1953-05-05',
   'Jl. Cempaka Putih Barat XIX No. 9', '05', 'Rumah pagar hijau', 'keluarga', 'Menantu',
   'Puskesmas Cempaka Putih', 'bpjs_pbi', null, 'ringan', 'mandiri', 'rendah', '{tidak_ada}',
   false, null, false, null, true, 'Senang ikut pengajian', false, null, false, null, false, null,
   'bantuan_keluarga', '1_2jt', 'anak', 'cukup', 'belum menerima',
   'P3', 'Butuh teman ngobrol, ikut kegiatan sosial', null, null, null,
   true, false, true, 'lansia_sendiri'),

  ('b0000000-0000-4000-8000-000000000006', current_date - 35, 'aktif', 'Joko Prasetyo', 'Pak Joko', '9999010606560006', 'L', '1956-09-09',
   'Jl. Cempaka Putih Barat XXI No. 4', '06', null, 'keluarga', 'Istri dan anak',
   'RS Islam Jakarta', 'bpjs_mandiri', null, 'ringan', 'mandiri', 'rendah', '{kacamata}',
   false, null, false, null, false, null, false, null, false, null, false, null,
   'usaha_pekerjaan', 'lebih_3_5jt', 'sendiri', 'cukup', 'belum menerima',
   'P4', 'Sehat dan mandiri, cukup pantau rutin', current_date - 60, 'a0000000-0000-4000-8000-000000000002', null,
   true, true, true, 'lansia_sendiri'),

  ('b0000000-0000-4000-8000-000000000007', current_date - 30, 'aktif', 'Ratna Sari', 'Bu Ratna', '9999010707580007', 'P', '1958-12-30',
   'Jl. Cempaka Putih Barat XXIII No. 12', '07', 'Dekat pos RW', 'keluarga', 'Suami',
   'Puskesmas Cempaka Putih', 'tidak_ada', null, 'ringan', 'mandiri', 'rendah', '{tidak_ada}',
   false, null, false, null, false, null, false, null, false, null, false, null,
   'pensiun', '2_3_5jt', 'pasangan', 'cukup', 'belum menerima',
   'P4', 'Kondisi baik, tinggal bersama suami', null, null, null,
   true, false, false, 'lansia_sendiri'),

  ('b0000000-0000-4000-8000-000000000008', current_date - 90, 'pindah', 'Yusuf Hidayat', 'Pak Yusuf', null, 'L', '1947-04-17',
   'Jl. Cempaka Putih Barat XXV No. 1', '08', null, 'keluarga', 'Anak',
   null, 'bpjs_pbi', null, 'sedang', 'alat_bantu', 'tinggi', '{walker}',
   true, 'Fisioterapi', false, null, false, null, false, null, false, null, false, null,
   'bantuan_keluarga', '1_2jt', 'anak', 'rentan', 'belum menerima',
   'P2', 'Pindah ikut anak ke Bekasi, data disimpan sebagai riwayat', current_date - 100, null, null,
   true, false, false, 'wali');

-- Agama (#119), added after the original columns.
update lansia set agama = v.agama
from (values
  ('b0000000-0000-4000-8000-000000000001'::uuid, 'islam'),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 'islam'),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 'kristen'),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 'katolik'),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 'islam'),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 'hindu'),
  ('b0000000-0000-4000-8000-000000000007'::uuid, 'buddha'),
  ('b0000000-0000-4000-8000-000000000008'::uuid, 'islam')
) as v(id, agama)
where lansia.id = v.id;

insert into kontak_darurat (lansia_id, urutan, nama, hubungan, no_hp, terverifikasi) values
  ('b0000000-0000-4000-8000-000000000001', 1, 'Agus Setiawan', 'anak', '080022220001', true),
  ('b0000000-0000-4000-8000-000000000001', 2, 'Lina Marlina', 'tetangga', '080022220002', false),
  ('b0000000-0000-4000-8000-000000000002', 1, 'Fitri Handayani', 'anak', '080022220003', true),
  ('b0000000-0000-4000-8000-000000000003', 1, 'Dimas Saputra', 'cucu', '080022220004', true),
  ('b0000000-0000-4000-8000-000000000004', 1, 'Maya Anggraini', 'anak', '080022220005', true),
  ('b0000000-0000-4000-8000-000000000004', 2, 'Rudi Hartono', 'menantu', '080022220006', true),
  ('b0000000-0000-4000-8000-000000000005', 1, 'Eko Wibowo', 'anak', '080022220007', false),
  ('b0000000-0000-4000-8000-000000000006', 1, 'Sri Wahyuni', 'pasangan', '080022220008', true),
  ('b0000000-0000-4000-8000-000000000007', 1, 'Bambang Irawan', 'pasangan', '080022220009', true),
  ('b0000000-0000-4000-8000-000000000008', 1, 'Nur Aisyah', 'anak', '080022220010', true);

insert into kunjungan (
  lansia_id, tanggal, jam, jenis, rencana_kegiatan, relawan_1_id, relawan_2_id, pengingat, catatan_relawan, status,
  kehadiran, kondisi, kegiatan_dilakukan, tekanan_darah, gula_darah, kebutuhan_baru, rekomendasi_prioritas,
  catatan_laporan, dilaporkan_pada
) values
  -- upcoming
  ('b0000000-0000-4000-8000-000000000001', current_date + 2, '09:00', 'rutin', '{cek_kesehatan,antar_makanan}',
   'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', '{h_1}', 'Bawa tensimeter', 'terjadwal',
   null, null, '{}', null, null, '{}', null, null, null),
  ('b0000000-0000-4000-8000-000000000004', current_date + 5, '10:30', 'tindak_lanjut', '{cek_kesehatan}',
   'a0000000-0000-4000-8000-000000000002', null, '{}', null, 'terjadwal',
   null, null, '{}', null, null, '{}', null, null, null),
  -- overdue (Terlambat, rule 8.8)
  ('b0000000-0000-4000-8000-000000000002', current_date - 3, '13:00', 'rutin', '{ngobrol}',
   'a0000000-0000-4000-8000-000000000002', null, '{}', null, 'terjadwal',
   null, null, '{}', null, null, '{}', null, null, null),
  -- completed with report
  ('b0000000-0000-4000-8000-000000000001', current_date - 7, '09:00', 'rutin', '{cek_kesehatan,antar_makanan}',
   'a0000000-0000-4000-8000-000000000001', null, '{}', null, 'selesai',
   'bertemu', 'perlu_perhatian', '{cek_kesehatan,antar_makanan}', '150/95', '140', '{pendampingan}', 'tetap',
   'Tekanan darah tinggi, sudah disarankan kontrol', (current_date - 7) + time '11:00'),
  ('b0000000-0000-4000-8000-000000000003', current_date - 30, '15:00', 'rutin', '{antar_sembako}',
   'a0000000-0000-4000-8000-000000000001', null, '{}', null, 'selesai',
   'bertemu', 'baik', '{antar_sembako}', null, null, '{}', 'tetap',
   'Sembako diterima, kondisi baik', (current_date - 30) + time '16:00'),
  -- cancelled
  ('b0000000-0000-4000-8000-000000000006', current_date - 10, '08:00', 'antar_berobat', '{antar_berobat}',
   'a0000000-0000-4000-8000-000000000002', null, '{}', null, 'dibatalkan',
   null, null, '{}', null, null, '{}', null, null, null);
