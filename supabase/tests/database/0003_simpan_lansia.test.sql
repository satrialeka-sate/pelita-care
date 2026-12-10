-- simpan_lansia: one transaction for a lansia + its emergency contacts
-- (PRD 5.5 "disimpan sekaligus dalam satu transaksi", M4.2, issue #55).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(23);

-- ------------------------------------------------------------- access
select has_function('public', 'simpan_lansia', array['uuid', 'jsonb', 'jsonb']);
select ok(
  not has_function_privilege('anon', 'public.simpan_lansia(uuid, jsonb, jsonb)', 'execute'),
  'anon cannot call simpan_lansia [OWASP A01]'
);
select ok(
  not has_function_privilege('authenticated', 'public.simpan_lansia(uuid, jsonb, jsonb)', 'execute'),
  'authenticated cannot call simpan_lansia yet (no RBAC) [OWASP A01]'
);
select ok(
  has_function_privilege('service_role', 'public.simpan_lansia(uuid, jsonb, jsonb)', 'execute'),
  'the server (service_role) can call simpan_lansia'
);
select is(
  (select prosecdef from pg_proc where proname = 'simpan_lansia'),
  false,
  'runs with the caller''s rights (security invoker)'
);
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc where proname = 'simpan_lansia'),
  'pins an empty search_path (no object hijacking)'
);

-- ----------------------------------------------------------- fixtures
truncate lansia, relawan cascade;
-- setval survives ROLLBACK, so remember the sequence and put it back at the
-- end; otherwise the next real insert could reuse a seeded kode.
create temp table kode_seq_before as select last_value, is_called from lansia_kode_seq;
select setval('lansia_kode_seq', 1, false);

create function pg_temp.profil(extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object(
    'tanggal_pendataan', '2026-12-01', 'status', 'aktif',
    'nama_lengkap', 'Lansia Uji', 'jenis_kelamin', 'P', 'tanggal_lahir', '1950-01-01',
    'alamat', 'Jl. Uji 1', 'rt', '01', 'status_tinggal', 'sendiri',
    'tingkat_kondisi', 'berat', 'alat_bantu', jsonb_build_array('tongkat'),
    'butuh_pangan', true, 'ket_pangan', 'Makan siang',
    'prioritas', 'P1', 'alasan_prioritas', 'Tinggal sendiri, kondisi berat',
    'setuju_didata', true, 'setuju_difoto', false, 'setuju_kontak', true
  ) || extra
$$;

create function pg_temp.kontak(hp text default '080011110001') returns jsonb language sql as $$
  select jsonb_build_array(
    jsonb_build_object('urutan', 1, 'nama', 'Anak Uji', 'hubungan', 'Anak', 'no_hp', hp, 'terverifikasi', true),
    jsonb_build_object('urutan', 2, 'nama', 'Tetangga Uji', 'hubungan', 'Tetangga', 'no_hp', '080011110002', 'terverifikasi', false)
  )
$$;

-- A row written inside a SELECT is invisible to that SELECT, so results are
-- kept in a temp table and checked in later statements.
create temp table saved as select * from simpan_lansia(null, pg_temp.profil(), pg_temp.kontak());

-- ------------------------------------------------------------- insert
select is((select kode from saved), 'PC-RW03-0001', 'insert returns the generated kode (rule 8.1)');
select is(
  (select nama_lengkap || '|' || rw || '|' || array_to_string(alat_bantu, ',') || '|' || ket_pangan
   from lansia where id = (select id from saved)),
  'Lansia Uji|03|tongkat|Makan siang',
  'profile columns are stored, RW defaults to 03'
);
select results_eq(
  $$ select urutan::int, no_hp, terverifikasi from kontak_darurat
     where lansia_id = (select id from saved) order by urutan $$,
  $$ values (1, '080011110001', true), (2, '080011110002', false) $$,
  'both emergency contacts are stored with the lansia'
);

-- Client cannot choose system columns even if they reach the payload.
create temp table sneaky as select * from simpan_lansia(
  null,
  pg_temp.profil(jsonb_build_object(
    'id', '00000000-0000-4000-8000-000000000bad', 'kode', 'PC-RW03-9999',
    'foto_path', 'lain/foto.jpg', 'rw', '99', 'created_at', '2000-01-01T00:00:00Z'
  )),
  pg_temp.kontak()
);
select is(
  (select l.kode || '|' || l.rw || '|' || (select count(*) from foto_lansia f where f.lansia_id = l.id) || coalesce(l.foto_path, '') || '|' || (l.id <> '00000000-0000-4000-8000-000000000bad')::text
   || '|' || (l.created_at > '2020-01-01')::text
   from lansia l where l.id = (select id from sneaky)),
  'PC-RW03-0002|03|0|true|true',
  'id, kode, foto_path, rw and created_at in the payload are ignored [OWASP A04]'
);

-- ------------------------------------------------------------- update
update lansia set setuju_difoto = true where id = (select id from saved);
create temp table profil_lama as
  select * from ganti_foto_profil((select id from saved), 'foto/uji.jpg', null, current_date);
create temp table updated as select * from simpan_lansia(
  (select id from saved),
  pg_temp.profil(jsonb_build_object('nama_lengkap', 'Lansia Diubah', 'butuh_pangan', false, 'ket_pangan', null)),
  jsonb_build_array(jsonb_build_object('urutan', 1, 'nama', 'Cucu Uji', 'hubungan', 'Cucu', 'no_hp', '080011110009', 'terverifikasi', false))
);
select is((select id from updated), (select id from saved), 'update returns the same id');
select is((select kode from updated), 'PC-RW03-0001', 'update keeps the kode');
select is(
  (select nama_lengkap || '|' || butuh_pangan::text || '|' || coalesce(ket_pangan, 'null') from lansia where id = (select id from saved)),
  'Lansia Diubah|false|null',
  'update replaces the profile values'
);
select is(
  (select foto_path from v_lansia where id = (select id from saved)),
  'foto/uji.jpg',
  'update keeps the profile photo (photos are uploaded separately, #122)'
);
select results_eq(
  $$ select urutan::int, nama from kontak_darurat where lansia_id = (select id from saved) order by urutan $$,
  $$ values (1, 'Cucu Uji') $$,
  'update replaces the contacts (removed contact 2 is gone)'
);
select is((select count(*)::int from lansia), 2, 'update does not add a row');

select throws_ok(
  $$ select * from simpan_lansia('00000000-0000-4000-8000-000000000099', pg_temp.profil(), pg_temp.kontak()) $$,
  'P0002', null,
  'updating an unknown id fails with no_data_found'
);

-- ---------------------------------------------------------- atomicity
select throws_ok(
  $$ select * from simpan_lansia(null, pg_temp.profil(), pg_temp.kontak('0712')) $$,
  '23514', null,
  'an invalid contact phone fails the whole save'
);
select is((select count(*)::int from lansia), 2, 'nothing is left behind after a failed save (one transaction)');

create temp table tanpa_persetujuan as
  select * from simpan_lansia(null, pg_temp.profil('{"setuju_didata": null}'), pg_temp.kontak());
select is(
  (select setuju_didata from lansia where id = (select id from tanpa_persetujuan)),
  false,
  'consent not given yet -> stored as false (Revisi 1 §5.7 replaces rule 8.10)'
);
select throws_ok(
  $$ select * from simpan_lansia(null, pg_temp.profil(), pg_temp.kontak() || jsonb_build_array(
       jsonb_build_object('urutan', 3, 'nama', 'X', 'hubungan', 'Y', 'no_hp', '080011110003', 'terverifikasi', false))) $$,
  '23514', null,
  'at most two emergency contacts'
);
select throws_ok(
  $$ select * from simpan_lansia(
       (select id from saved),
       pg_temp.profil(),
       jsonb_build_array(jsonb_build_object('urutan', 1, 'nama', 'X', 'hubungan', 'Y', 'no_hp', '0712', 'terverifikasi', false))) $$,
  '23514', null,
  'an invalid contact fails the update'
);
select results_eq(
  $$ select nama from kontak_darurat where lansia_id = (select id from saved) $$,
  $$ values ('Cucu Uji') $$,
  'a failed update keeps the old contacts'
);

select setval('lansia_kode_seq', last_value, is_called) from kode_seq_before;
select * from finish();
rollback;
