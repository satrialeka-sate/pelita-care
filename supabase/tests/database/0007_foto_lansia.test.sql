-- foto_lansia: a gallery of at most 9 photos per lansia, newest first
-- (PRD Revisi 1 §6.3, issue #93).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(31);

-- ------------------------------------------------------------- schema
select has_table('public', 'foto_lansia', 'foto_lansia exists');
select is((select relrowsecurity from pg_class where oid = 'public.foto_lansia'::regclass), true, 'RLS is on');
select is((select count(*)::int from pg_policies where tablename = 'foto_lansia'), 0, 'no policies (server only)');
select ok(not has_table_privilege('anon', 'public.foto_lansia', 'select'), 'anon cannot read foto_lansia [OWASP A01]');
select ok(
  not has_table_privilege('authenticated', 'public.foto_lansia', 'select'),
  'authenticated cannot read foto_lansia yet (no RBAC) [OWASP A01]'
);
select hasnt_column('public', 'lansia', 'foto_path', 'lansia.foto_path moved to foto_lansia');
select hasnt_column('public', 'lansia', 'tanggal_foto', 'lansia.tanggal_foto moved to foto_lansia');
select hasnt_column('public', 'kunjungan', 'foto_path', 'kunjungan.foto_path moved to foto_lansia');
select has_column('public', 'v_lansia', 'foto_path', 'v_lansia exposes the newest photo');
select has_column('public', 'v_lansia', 'foto_thumb_path', 'v_lansia exposes the newest thumbnail');
select has_column('public', 'v_lansia', 'tanggal_foto', 'v_lansia exposes the newest photo date');

-- ------------------------------------------------------------- access
select ok(
  not has_function_privilege('anon', 'public.tambah_foto_lansia(uuid, text, text, date, uuid)', 'execute'),
  'anon cannot call tambah_foto_lansia [OWASP A01]'
);
select ok(
  not has_function_privilege('authenticated', 'public.hapus_foto_lansia(uuid)', 'execute'),
  'authenticated cannot call hapus_foto_lansia yet [OWASP A01]'
);
select ok(
  has_function_privilege('service_role', 'public.tambah_foto_lansia(uuid, text, text, date, uuid)', 'execute')
  and has_function_privilege('service_role', 'public.hapus_foto_lansia(uuid)', 'execute'),
  'the server (service_role) can call both functions'
);
select is(
  (select count(*)::int from pg_proc
   where proname in ('tambah_foto_lansia', 'hapus_foto_lansia')
     and not prosecdef and proconfig @> array['search_path=""']),
  2,
  'both are security invoker with an empty search_path'
);

-- -------------------------------------------------------------- setup
update lansia set setuju_difoto = true
  where id in ('b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002');
update lansia set setuju_difoto = false where id = 'b0000000-0000-4000-8000-000000000003';

-- Lansia ...02 has one photo that must survive everything done to ...01.
select tambah_foto_lansia('b0000000-0000-4000-8000-000000000002', 'b2/lain.jpg', 'b2/lain-t.jpg', current_date, null);

-- Nine photos fill the gallery of ...01 without removing anything.
create temp table removed (path text, thumb_path text);
insert into removed
  select r.* from generate_series(1, 9) i,
    lateral tambah_foto_lansia('b0000000-0000-4000-8000-000000000001', 'b1/' || i || '.jpg', 'b1/' || i || '-t.jpg',
                               current_date - (10 - i), null) r;
select is((select count(*)::int from removed), 0, 'photos 1-9 remove nothing');

-- ---------------------------------------------------------- 10th photo
select results_eq(
  $$ select path, thumb_path from tambah_foto_lansia('b0000000-0000-4000-8000-000000000001',
       'b1/10.jpg', 'b1/10-t.jpg', current_date, null) $$,
  $$ values ('b1/1.jpg', 'b1/1-t.jpg') $$,
  'the 10th photo returns the paths of the oldest upload'
);
select is(
  (select count(*)::int from foto_lansia where lansia_id = 'b0000000-0000-4000-8000-000000000001'), 9,
  '9 photos remain after the 10th'
);
select is(
  (select count(*)::int from foto_lansia where path = 'b1/1.jpg'), 0, 'the oldest upload is gone'
);
select is(
  (select foto_path || '|' || foto_thumb_path || '|' || tanggal_foto from v_lansia
   where id = 'b0000000-0000-4000-8000-000000000001'),
  'b1/10.jpg|b1/10-t.jpg|' || current_date,
  'v_lansia shows the newest upload as the profile photo'
);
select is(
  (select count(*)::int from foto_lansia where lansia_id = 'b0000000-0000-4000-8000-000000000002'), 1,
  'another lansia is not affected'
);

-- ------------------------------------------------------------ consent
select throws_ok(
  $$ select tambah_foto_lansia('b0000000-0000-4000-8000-000000000003', 'b3/x.jpg', null, current_date, null) $$,
  'PC002', null, 'no photo without consent to be photographed (PRD 8.10)'
);
select throws_ok(
  $$ select tambah_foto_lansia('b0000000-0000-4000-8000-0000000000ff', 'x/x.jpg', null, current_date, null) $$,
  'P0002', null, 'an unknown lansia is refused'
);

-- ------------------------------------------------------- report photos
create temp table v as
  select id from kunjungan where lansia_id = 'b0000000-0000-4000-8000-000000000002' limit 1;
select tambah_foto_lansia('b0000000-0000-4000-8000-000000000002', 'b2/lap-1.jpg', null, current_date,
                          (select id from v));
select results_eq(
  $$ select path from tambah_foto_lansia('b0000000-0000-4000-8000-000000000002', 'b2/lap-2.jpg', null,
       current_date, (select id from v)) $$,
  $$ values ('b2/lap-1.jpg') $$,
  'replacing a report photo returns the previous one'
);
select is(
  (select count(*)::int from foto_lansia where kunjungan_id = (select id from v)), 1,
  'a report keeps one photo'
);
select throws_ok(
  $$ insert into foto_lansia (lansia_id, kunjungan_id, path, tanggal_foto)
     values ('b0000000-0000-4000-8000-000000000002', (select id from v), 'b2/dobel.jpg', current_date) $$,
  '23505', null, 'a report cannot have 2 photos'
);
select throws_ok(
  $$ select tambah_foto_lansia('b0000000-0000-4000-8000-000000000001', 'b1/x.jpg', null, current_date,
       (select id from v)) $$,
  'PC003', null, 'a visit of another lansia is refused'
);

-- ------------------------------------------------------ manual delete
select results_eq(
  $$ select path, thumb_path from hapus_foto_lansia(
       (select id from foto_lansia where path = 'b1/5.jpg')) $$,
  $$ values ('b1/5.jpg', 'b1/5-t.jpg') $$,
  'manual delete returns the paths of that photo'
);
select is(
  (select count(*)::int from foto_lansia where lansia_id = 'b0000000-0000-4000-8000-000000000001'), 8,
  'manual delete removes one row'
);
select is_empty(
  $$ select * from hapus_foto_lansia('00000000-0000-4000-8000-000000000000') $$,
  'deleting an unknown photo returns nothing'
);

-- ----------------------------------------------------------- cascade
delete from kunjungan where id = (select id from v);
select is(
  (select kunjungan_id from foto_lansia where path = 'b2/lap-2.jpg'), null,
  'a deleted visit keeps its photo in the gallery'
);

select * from finish();
rollback;
