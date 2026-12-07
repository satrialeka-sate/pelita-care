-- Revisi 1 R4.1 (issue #89): a lansia can be saved with only a name;
-- v_lansia.data_lengkap flags the nine fields of PRD Revisi 1 §5.2.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(27);

-- ------------------------------------------------ optional columns (§5.3)
select col_is_null('public', 'lansia', c, c || ' may be left empty')
from unnest(array['jenis_kelamin', 'tanggal_lahir', 'alamat', 'rt', 'status_tinggal',
                  'tingkat_kondisi', 'prioritas', 'alasan_prioritas']) as c;
select col_not_null('public', 'lansia', c, c || ' stays required')
from unnest(array['nama_lengkap', 'tanggal_pendataan', 'status', 'rw', 'setuju_didata']) as c;
select col_default_is('public', 'lansia', 'setuju_didata', 'false', 'consent defaults to false');

-- ------------------------------------------------------------ helpers
create function pg_temp.simpan(p jsonb, k jsonb default '[]') returns uuid
language sql as $$ select id from public.simpan_lansia(null, p, k) $$;

create function pg_temp.lengkap(extra jsonb default '{}') returns jsonb
language sql as $$
  select jsonb_build_object(
    'nama_lengkap', 'E2E Lengkap', 'jenis_kelamin', 'P', 'tanggal_lahir', '1950-01-01', 'agama', 'islam',
    'alamat', 'Jl. Contoh 1', 'rt', '02', 'status_tinggal', 'sendiri',
    'tingkat_kondisi', 'sedang', 'prioritas', 'P3', 'alasan_prioritas', 'Kondisi stabil, pantau rutin'
  ) || extra
$$;

create function pg_temp.kontak1() returns jsonb
language sql as $$
  select jsonb_build_array(jsonb_build_object(
    'urutan', 1, 'nama', 'Anak', 'hubungan', 'anak', 'no_hp', '081234567890', 'terverifikasi', false))
$$;

create function pg_temp.data_lengkap(p_id uuid) returns boolean
language sql as $$ select data_lengkap from public.v_lansia where id = p_id $$;

-- ------------------------------------------------- save with only a name
select lives_ok(
  $$ select pg_temp.simpan('{"nama_lengkap": "Hanya Nama"}') $$,
  'a lansia with only a name and no consent can be saved (Revisi 1 §5.7)'
);
select is(
  (select setuju_didata from lansia where nama_lengkap = 'Hanya Nama'), false,
  'missing consent is stored as false, not null'
);
select is(
  (select count(*)::int from kontak_darurat k join lansia l on l.id = k.lansia_id
   where l.nama_lengkap = 'Hanya Nama'), 0,
  'no emergency contact is required'
);

-- -------------------------------------------- priority needs its reason
select throws_ok(
  $$ select pg_temp.simpan('{"nama_lengkap": "Tanpa Alasan", "prioritas": "P2"}') $$,
  '23514', null,
  'a priority without a reason is rejected'
);
select lives_ok(
  $$ select pg_temp.simpan('{"nama_lengkap": "Alasan Saja", "alasan_prioritas": "Belum dinilai, catatan awal"}') $$,
  'a reason without a priority is allowed'
);
select throws_ok(
  $$ select pg_temp.simpan('{"nama_lengkap": "Format Salah", "rt": "09"}') $$,
  '23514', null,
  'filled values are still checked (RT 01-08)'
);

-- ----------------------------------------------- data_lengkap (§5.2)
select has_column('public', 'v_lansia', 'data_lengkap', 'v_lansia exposes data_lengkap');
select is(
  pg_temp.data_lengkap((select id from lansia where nama_lengkap = 'Hanya Nama')), false,
  'name only -> not complete'
);
select is(pg_temp.data_lengkap(pg_temp.simpan(pg_temp.lengkap(), pg_temp.kontak1())), true,
  'all nine fields + contact 1 -> complete');
select is(pg_temp.data_lengkap(pg_temp.simpan(pg_temp.lengkap())), false,
  'no emergency contact 1 -> not complete');
select is(pg_temp.data_lengkap(pg_temp.simpan(pg_temp.lengkap('{"alamat": "   "}'), pg_temp.kontak1())), false,
  'a blank address counts as empty');
select is(
  pg_temp.data_lengkap(pg_temp.simpan(pg_temp.lengkap('{"setuju_didata": false}'), pg_temp.kontak1())), true,
  'consent is not one of the nine fields'
);

-- --------------------------------------- v_sebaran_rt with empty values
select is(
  (select jumlah from v_sebaran_rt where rt is null and prioritas is null), 2,
  'lansia without RT or priority are still counted (as their own row)'
);

select * from finish();
rollback;
