-- Infografik: age bands and gender of active lansia (issue #133). Only counts
-- leave the database, never names or birth dates.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(7);

select columns_are('public', 'v_demografi_lansia', array['dimensi', 'kategori', 'jumlah'], 'only counts leave the view');
select ok(not has_table_privilege('anon', 'public.v_demografi_lansia', 'select'), 'anon cannot read it [OWASP A01]');
select ok(not has_table_privilege('authenticated', 'public.v_demografi_lansia', 'select'), 'authenticated cannot read it [OWASP A01]');
select ok(has_table_privilege('service_role', 'public.v_demografi_lansia', 'select'), 'the server can read it');

-- Known data: everyone else leaves, then six active lansia and one who moved.
update lansia set status = 'pindah';
insert into lansia (nama_lengkap, setuju_didata, jenis_kelamin, tanggal_lahir) values
  ('Usia 65', true, 'P', current_date - interval '65 years'),
  ('Usia 69', true, 'L', current_date - interval '69 years 11 months'),
  ('Usia 70', true, 'P', current_date - interval '70 years'),
  ('Usia 85', true, 'P', current_date - interval '85 years'),
  ('Usia 95', true, null, current_date - interval '95 years'),
  ('Tanpa tanggal', true, 'L', null);
insert into lansia (nama_lengkap, setuju_didata, status, jenis_kelamin, tanggal_lahir)
  values ('Pindah', true, 'pindah', 'P', current_date - interval '75 years');

select results_eq(
  $$ select kategori, jumlah from v_demografi_lansia where dimensi = 'usia' order by kategori collate "C" $$,
  $$ values ('60-69', 2), ('70-79', 1), ('80-89', 1), ('90+', 1), ('belum', 1) $$,
  'age bands of active lansia, zero bands included, unknown apart'
);
select results_eq(
  $$ select kategori, jumlah from v_demografi_lansia where dimensi = 'jenis_kelamin' order by kategori collate "C" $$,
  $$ values ('L', 2), ('P', 3), ('belum', 1) $$,
  'gender of active lansia, unknown apart'
);

update lansia set status = 'pindah';
select is(
  (select sum(jumlah)::int from v_demografi_lansia), 0,
  'no active lansia gives zero rows of counts, not missing rows'
);

select * from finish();
rollback;
