-- lansia.agama (issue #119, client 8 Dec 2026): optional when saving, one of
-- the six religions recognised in Indonesia, and needed for data_lengkap.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(7);

select has_column('public', 'lansia', 'agama', 'lansia has agama');
select col_is_null('public', 'lansia', 'agama', 'agama may be skipped for now');
select has_column('public', 'v_lansia', 'agama', 'v_lansia exposes agama');

select lives_ok(
  $$ select public.simpan_lansia(null, '{"nama_lengkap": "Uji Agama", "agama": "konghucu"}', '[]') $$,
  'simpan_lansia stores agama'
);
select is((select agama from lansia where nama_lengkap = 'Uji Agama'), 'konghucu', 'the saved religion');
select throws_ok(
  $$ select public.simpan_lansia(null, '{"nama_lengkap": "Uji Lain", "agama": "kepercayaan"}', '[]') $$,
  '23514', null,
  'only the six recognised religions'
);

-- Seed lansia 1 is complete; without agama it is not.
update lansia set agama = null where id = 'b0000000-0000-4000-8000-000000000001';
select is((select data_lengkap from v_lansia where id = 'b0000000-0000-4000-8000-000000000001'), false,
  'no agama -> not complete');

select * from finish();
rollback;
