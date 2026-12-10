-- Schema tests for PRD section 7 (M1.1, issue #38).
-- Run: npx supabase test db   (local database, every test rolls back)
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(52);

-- ---------------------------------------------------------------- tables
select has_table('relawan');
select has_table('lansia');
select has_table('kontak_darurat');
select has_table('kunjungan');
select has_view('v_lansia');

-- Every table locked: RLS on, no policies -> only the server's secret key
-- (service role, bypasses RLS) can read or write. [OWASP A01]
select ok(
  (select bool_and(relrowsecurity) from pg_class
   where relname in ('relawan','lansia','kontak_darurat','kunjungan') and relnamespace = 'public'::regnamespace),
  'RLS is enabled on all four tables'
);
select is(
  (select count(*)::int from pg_policies where schemaname = 'public'),
  0,
  'no RLS policies yet (deny all for anon/authenticated)'
);
select ok(
  (select 'security_invoker=true' = any(reloptions) from pg_class where relname = 'v_lansia'),
  'v_lansia runs with the caller''s rights (does not bypass RLS)'
);
select ok(
  not has_table_privilege('anon', 'public.lansia', 'select'),
  'anon role cannot select lansia even before RLS'
);

-- ---------------------------------------------------------- fixtures
-- Start from empty tables so counts below do not depend on seed.sql
-- (TRUNCATE is transactional: the rollback at the end restores the seed).
truncate lansia, relawan cascade;
insert into relawan (id, nama) values ('00000000-0000-0000-0000-0000000000a1', 'Relawan Uji');

create function pg_temp.lansia_row(extra jsonb default '{}') returns lansia language sql as $$
  select * from jsonb_populate_record(null::lansia, jsonb_build_object(
    'nama_lengkap', 'Lansia Uji', 'jenis_kelamin', 'P', 'tanggal_lahir', '1950-01-01',
    'alamat', 'Jl. Uji 1', 'rt', '01', 'status_tinggal', 'keluarga',
    'tingkat_kondisi', 'ringan', 'prioritas', 'P4',
    'alasan_prioritas', 'Kondisi stabil, pantau rutin', 'setuju_didata', true
  ) || extra)
$$;

create function pg_temp.insert_lansia(extra jsonb default '{}') returns uuid language plpgsql as $$
declare r lansia := pg_temp.lansia_row(extra); new_id uuid;
begin
  insert into lansia (nama_lengkap, jenis_kelamin, tanggal_lahir, alamat, rt, status_tinggal,
    tingkat_kondisi, prioritas, alasan_prioritas, setuju_didata, nik, status)
  values (r.nama_lengkap, r.jenis_kelamin, r.tanggal_lahir, r.alamat, r.rt, r.status_tinggal,
    r.tingkat_kondisi, r.prioritas, r.alasan_prioritas, r.setuju_didata, r.nik, coalesce(r.status, 'aktif'))
  returning id into new_id;
  return new_id;
end $$;

-- A row inserted inside a SELECT is invisible to that same SELECT (statement
-- snapshot), so tests insert first and look the row up in a later statement.
create temp table made (label text primary key, id uuid);
create function pg_temp.make(label text, extra jsonb default '{}') returns void language sql as $$
  insert into made values (label, pg_temp.insert_lansia(extra))
$$;

-- ----------------------------------------------------- kode (rule 8.1)
-- Sequences are not transactional (rollback does not undo setval/nextval),
-- so pin the starting point to keep the test repeatable.
-- setval survives ROLLBACK, so remember the sequence and put it back at the
-- end; otherwise the next real insert could reuse a seeded kode.
create temp table kode_seq_before as select last_value, is_called from lansia_kode_seq;
select setval('lansia_kode_seq', 1, false);
select lives_ok($$ select pg_temp.insert_lansia() $$, 'valid lansia is accepted');
select is(
  (select kode from lansia limit 1),
  'PC-RW03-0001',
  'first kode is PC-RW03-0001 (generated, never typed by users)'
);
select lives_ok($$ select pg_temp.insert_lansia() $$, 'second lansia is accepted');
select is(
  (select count(distinct kode)::int from lansia), 2, 'each lansia gets a different kode'
);
select is(
  (select status from lansia limit 1), 'aktif', 'status defaults to aktif'
);
-- corner case: PRD's lpad(..., 4) would cut 10000 to '1000' and collide
select lives_ok($$ select setval('lansia_kode_seq', 9999) $$, 'sequence can jump to 9999 (simulate 9,999 lansia)');
select pg_temp.make('ke-10000');
select is(
  (select kode from lansia join made using (id) where label = 'ke-10000'),
  'PC-RW03-10000',
  'kode keeps all digits after 9999 instead of truncating to 4'
);
select is(
  (select rw from lansia limit 1), '03', 'RW defaults to 03'
);

-- ------------------------------------------- constraints: negative + edges
select lives_ok($$ select pg_temp.insert_lansia('{"setuju_didata": false}') $$,
  'can save before consent is recorded (Revisi 1 §5.7 replaces rule 8.10)');
select throws_ok($$ select pg_temp.insert_lansia('{"setuju_didata": null}') $$, '23502', null,
  'consent cannot be left empty');

select lives_ok($$ select pg_temp.insert_lansia('{"nik": "3171012345678901"}') $$, 'NIK with exactly 16 digits is accepted');
select throws_ok($$ select pg_temp.insert_lansia('{"nik": "317101234567890"}') $$, '23514', null, 'NIK with 15 digits is rejected');
select throws_ok($$ select pg_temp.insert_lansia('{"nik": "31710123456789012"}') $$, '23514', null, 'NIK with 17 digits is rejected');
select throws_ok($$ select pg_temp.insert_lansia('{"nik": "31710123456789AB"}') $$, '23514', null, 'NIK with letters is rejected');
select lives_ok($$ select pg_temp.insert_lansia('{"nik": null}') $$, 'NIK is optional');

select lives_ok($$ select pg_temp.insert_lansia('{"rt": "08"}') $$, 'RT 08 (upper bound) is accepted');
select lives_ok($$ select pg_temp.insert_lansia('{"rt": "10"}') $$, 'RT 10 is accepted (RW 03 has RT 01-10, #131)');
select throws_ok($$ select pg_temp.insert_lansia('{"rt": "11"}') $$, '23514', null, 'RT 11 is rejected');
select throws_ok($$ select pg_temp.insert_lansia('{"rt": "00"}') $$, '23514', null, 'RT 00 is rejected');
select throws_ok($$ select pg_temp.insert_lansia('{"rt": "00"}') $$, '23514', null, 'RT 00 is rejected');
select throws_ok($$ select pg_temp.insert_lansia('{"rt": "1"}') $$, '23514', null, 'RT must be two digits (01, not 1)');

select throws_ok($$ select pg_temp.insert_lansia('{"jenis_kelamin": "X"}') $$, '23514', null, 'jenis kelamin only L or P');
select throws_ok($$ select pg_temp.insert_lansia('{"prioritas": "P5"}') $$, '23514', null, 'prioritas only P1-P4');
select throws_ok($$ select pg_temp.insert_lansia('{"tingkat_kondisi": "kritis"}') $$, '23514', null, 'tingkat kondisi only ringan/sedang/berat');
select throws_ok($$ select pg_temp.insert_lansia('{"status": "hilang"}') $$, '23514', null, 'status only aktif/pindah/meninggal/tidak_aktif');
select throws_ok($$ select pg_temp.insert_lansia('{"alasan_prioritas": "singkat"}') $$, '23514', null,
  'alasan prioritas needs at least 10 characters (PRD 7 no. 42)');

-- ---------------------------------------------------- v_lansia.usia (rule 8.2)
select pg_temp.make('ulang-tahun', jsonb_build_object('tanggal_lahir', current_date - interval '70 years'));
select pg_temp.make('besok-ulang-tahun', jsonb_build_object('tanggal_lahir', current_date - interval '70 years' + interval '1 day'));
select is(
  (select usia from v_lansia join made using (id) where label = 'ulang-tahun'),
  70, 'usia = 70 on the 70th birthday'
);
select is(
  (select usia from v_lansia join made using (id) where label = 'besok-ulang-tahun'),
  69, 'usia = 69 one day before the 70th birthday (full years only)'
);

-- ------------------------------------------------- updated_at trigger
update lansia set updated_at = '2000-01-01' where true;
update lansia set nama_panggilan = 'Uji' where true;
select ok(
  (select bool_and(updated_at > '2000-01-01') from lansia),
  'updated_at is refreshed on every update of lansia'
);

-- --------------------------------------------------------- kontak_darurat
select lives_ok($$
  insert into kontak_darurat (lansia_id, urutan, nama, hubungan, no_hp)
  select id, 1, 'Anak Uji', 'anak', '081234567890' from lansia limit 1
$$, 'first emergency contact is accepted');
select throws_ok($$
  insert into kontak_darurat (lansia_id, urutan, nama, hubungan, no_hp)
  select id, 1, 'Anak Lain', 'anak', '081234567891' from lansia limit 1
$$, '23505', null, 'only one contact per slot (urutan) per lansia');
select throws_ok($$
  insert into kontak_darurat (lansia_id, urutan, nama, hubungan, no_hp)
  select id, 3, 'Kontak Ketiga', 'kerabat', '081234567892' from lansia limit 1
$$, '23514', null, 'at most two emergency contacts (urutan 1 or 2)');
select throws_ok($$
  insert into kontak_darurat (lansia_id, urutan, nama, hubungan, no_hp)
  select id, 2, 'Format Salah', 'anak', '0812 3456 789' from lansia limit 1
$$, '23514', null, 'phone stored as 08xx digits without spaces (rule 8.12)');

-- ---------------------------------------------------------------- kunjungan
select lives_ok($$
  insert into kunjungan (lansia_id, tanggal, jam, jenis, relawan_1_id)
  select id, current_date, '09:00', 'rutin', '00000000-0000-0000-0000-0000000000a1' from lansia limit 1
$$, 'valid visit is accepted');
select is((select status from kunjungan limit 1), 'terjadwal', 'new visit starts as terjadwal');
select throws_ok($$
  insert into kunjungan (lansia_id, tanggal, jam, jenis, relawan_1_id)
  select id, current_date, '09:00', 'piknik', '00000000-0000-0000-0000-0000000000a1' from lansia limit 1
$$, '23514', null, 'visit type only rutin/tindak_lanjut/antar_berobat/darurat');
select throws_ok($$
  insert into kunjungan (lansia_id, tanggal, jam, jenis, relawan_1_id, relawan_2_id)
  select id, current_date, '09:00', 'rutin', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1' from lansia limit 1
$$, '23514', null, 'the second volunteer must be a different person');

update kunjungan set updated_at = '2000-01-01';
update kunjungan set catatan_relawan = 'cek';
select ok((select updated_at > '2000-01-01' from kunjungan limit 1), 'updated_at is refreshed on kunjungan');

-- cascade: deleting a lansia removes contacts and visits
delete from lansia where id = (select lansia_id from kontak_darurat limit 1);
select is((select count(*)::int from kontak_darurat), 0, 'contacts are removed with their lansia');
select is((select count(*)::int from kunjungan), 0, 'visits are removed with their lansia');

-- ------------------------------------------------- foto bucket [OWASP A01]
select is((select public from storage.buckets where id = 'foto-lansia'), false,
  'photo bucket is private (photos only via signed URL)');
select is((select file_size_limit from storage.buckets where id = 'foto-lansia'), 5242880::bigint,
  'photo uploads are capped at 5 MB');
select is((select allowed_mime_types from storage.buckets where id = 'foto-lansia'),
  array['image/jpeg','image/png','image/webp'],
  'only JPEG, PNG and WebP images can be uploaded');

select setval('lansia_kode_seq', last_value, is_called) from kode_seq_before;
select * from finish();
rollback;
