-- Infografik revisi 2 (issue #138): age bands and needs per RT. Only counts
-- leave the database, never names or birth dates.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(10);

select columns_are('public', 'v_usia_rt', array['rt', 'kategori', 'jumlah'], 'v_usia_rt: only counts leave the view');
select columns_are('public', 'v_kebutuhan_rt', array['rt', 'kebutuhan', 'jumlah'], 'v_kebutuhan_rt: only counts leave the view');
select ok(not has_table_privilege('anon', 'public.v_usia_rt', 'select'), 'anon cannot read v_usia_rt [OWASP A01]');
select ok(not has_table_privilege('authenticated', 'public.v_usia_rt', 'select'), 'authenticated cannot read v_usia_rt [OWASP A01]');
select ok(not has_table_privilege('anon', 'public.v_kebutuhan_rt', 'select'), 'anon cannot read v_kebutuhan_rt [OWASP A01]');
select ok(not has_table_privilege('authenticated', 'public.v_kebutuhan_rt', 'select'), 'authenticated cannot read v_kebutuhan_rt [OWASP A01]');
select ok(
  has_table_privilege('service_role', 'public.v_usia_rt', 'select')
    and has_table_privilege('service_role', 'public.v_kebutuhan_rt', 'select'),
  'the server can read both'
);

-- Known data: everyone else leaves, then five active lansia and one who moved.
update lansia set status = 'pindah';
insert into lansia (nama_lengkap, setuju_didata, rt, tanggal_lahir, butuh_kesehatan, butuh_pangan) values
  ('Lansia A', true, '01', current_date - interval '65 years', true, true),
  ('Lansia B', true, '01', current_date - interval '66 years', true, false),
  ('Lansia C', true, '01', current_date - interval '91 years', false, false),
  ('Lansia D', true, '10', null, true, false),
  ('Lansia E', true, null, current_date - interval '75 years', false, true);
insert into lansia (nama_lengkap, setuju_didata, status, rt, tanggal_lahir, butuh_kesehatan)
  values ('Pindah', true, 'pindah', '01', current_date - interval '75 years', true);

select results_eq(
  $$ select rt, kategori, jumlah from v_usia_rt order by rt collate "C" nulls last, kategori collate "C" $$,
  $$ values ('01', '60-69', 2), ('01', '90+', 1), ('10', 'belum', 1), (null, '70-79', 1) $$,
  'age bands of active lansia per RT, unknown age apart, empty bands left out'
);
select results_eq(
  $$ select rt, kebutuhan, jumlah from v_kebutuhan_rt order by rt collate "C" nulls last, kebutuhan collate "C" $$,
  $$ values ('01', 'kesehatan', 2), ('01', 'pangan', 1), ('10', 'kesehatan', 1), (null, 'pangan', 1) $$,
  'needs of active lansia per RT, one lansia counted under each need'
);

update lansia set status = 'pindah';
select is((select count(*)::int from v_usia_rt) + (select count(*)::int from v_kebutuhan_rt), 0, 'no active lansia, no rows');

select * from finish();
rollback;
