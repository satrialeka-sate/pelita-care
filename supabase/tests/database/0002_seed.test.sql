-- Seed tests (M1.2, issue #39). Run after `supabase db reset` (applies seed.sql).
-- PRD 2 step 7: 5-10 lansia, 3 relawan, some visits. PRD 1/9: fictitious only.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(17);

-- --------------------------------------------------------------- volume
select ok((select count(*) from lansia) between 5 and 10, '5-10 fictitious lansia');
select is((select count(*)::int from relawan), 3, 'exactly 3 relawan');
select ok((select count(*) from kunjungan) >= 4, 'several visits');

-- ------------------------------------------------ coverage of the UI states
select is(
  (select array_agg(distinct prioritas order by prioritas) from lansia),
  array['P1','P2','P3','P4'],
  'every priority appears (list order, filter chips, badges)'
);
select ok((select count(distinct rt) from lansia) >= 4, 'lansia spread over at least 4 RT (peta RT)');
select ok(exists(select 1 from lansia where status <> 'aktif'), 'at least one non-active lansia (chip counts only aktif, rule 8.6)');
select ok(exists(select 1 from lansia where nik is null), 'NIK left empty for someone (optional field)');
select ok(exists(select 1 from lansia where butuh_pangan and kondisi_ekonomi = 'kurang_mampu'), 'a case that triggers saran P1 by need + economy');
select ok(
  (select bool_and(exists(select 1 from kontak_darurat k where k.lansia_id = l.id and k.urutan = 1)) from lansia l),
  'every lansia has emergency contact 1 (required)'
);
select ok(exists(select 1 from kontak_darurat where urutan = 2), 'some lansia have a second contact');

select ok(exists(select 1 from kunjungan where status = 'terjadwal' and tanggal >= current_date), 'an upcoming visit');
select ok(exists(select 1 from kunjungan where status = 'terjadwal' and tanggal < current_date), 'an overdue visit (Terlambat, rule 8.8)');
select ok(exists(select 1 from kunjungan where status = 'selesai' and dilaporkan_pada is not null and kondisi is not null), 'a completed visit with a report');
select ok(exists(select 1 from relawan where not aktif), 'an inactive volunteer (hidden from PIC select)');

-- ------------------------------------------------ fictitious only [UU PDP]
-- 9999 is not a province code, so seeded NIKs can never belong to a real person.
select ok(
  (select bool_and(nik like '9999%') from lansia where nik is not null),
  'every seeded NIK starts with 9999 (not a real province code)'
);
select ok(
  (select bool_and(no_hp like '0800%') from kontak_darurat)
  and (select bool_and(no_hp like '0800%') from relawan where no_hp is not null),
  'every seeded phone number starts with 0800 (not a mobile prefix)'
);
select is(
  (select count(*)::int from lansia where foto_path is not null), 0,
  'no photos in the seed (photos only with real consent)'
);

select * from finish();
rollback;
