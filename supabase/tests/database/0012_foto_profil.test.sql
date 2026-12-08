-- Profile photo apart from the gallery (issue #122, client 8 Dec 2026): it
-- lives on lansia, a gallery photo never changes it, and existing lansia
-- start without one.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(20);

update lansia set setuju_difoto = true where id = 'b0000000-0000-4000-8000-000000000001';
update lansia set setuju_difoto = false where id = 'b0000000-0000-4000-8000-000000000003';

-- ------------------------------------------------------------- schema
select has_column('public', 'lansia', 'foto_path', 'lansia.foto_path holds the profile photo');
select has_column('public', 'lansia', 'foto_thumb_path', 'lansia.foto_thumb_path holds its thumbnail');
select has_column('public', 'lansia', 'tanggal_foto', 'lansia.tanggal_foto holds its date');
select is(
  (select count(*)::int from lansia where foto_path is not null), 0,
  'existing lansia start without a profile photo (client: start empty)'
);

-- ------------------------------------------------------------- access
select ok(
  not has_function_privilege('anon', 'public.ganti_foto_profil(uuid, text, text, date)', 'execute'),
  'anon cannot call ganti_foto_profil [OWASP A01]'
);
select ok(
  not has_function_privilege('authenticated', 'public.ganti_foto_profil(uuid, text, text, date)', 'execute'),
  'authenticated cannot call ganti_foto_profil [OWASP A01]'
);
select ok(
  not has_function_privilege('anon', 'public.hapus_foto_profil(uuid)', 'execute'),
  'anon cannot call hapus_foto_profil [OWASP A01]'
);
select ok(
  not has_function_privilege('authenticated', 'public.hapus_foto_profil(uuid)', 'execute'),
  'authenticated cannot call hapus_foto_profil [OWASP A01]'
);

-- -------------------------------------------------------------- ganti
select is_empty(
  $$ select * from ganti_foto_profil('b0000000-0000-4000-8000-000000000001', 'b1/profil/a.jpg', 'b1/profil/a_t.jpg', current_date) $$,
  'the first profile photo replaces nothing'
);
select is(
  (select foto_path || '|' || foto_thumb_path || '|' || tanggal_foto from v_lansia
   where id = 'b0000000-0000-4000-8000-000000000001'),
  'b1/profil/a.jpg|b1/profil/a_t.jpg|' || current_date,
  'v_lansia shows the profile photo'
);
select results_eq(
  $$ select * from ganti_foto_profil('b0000000-0000-4000-8000-000000000001', 'b1/profil/b.jpg', 'b1/profil/b_t.jpg', current_date - 1) $$,
  $$ values ('b1/profil/a.jpg'::text, 'b1/profil/a_t.jpg'::text) $$,
  'replacing returns the old files to delete'
);
select is(
  (select tanggal_foto from lansia where id = 'b0000000-0000-4000-8000-000000000001'), current_date - 1,
  'the new date is stored'
);

-- ------------------------------------------------ gallery is separate
create temp table digeser as
  select * from tambah_foto_lansia('b0000000-0000-4000-8000-000000000001', 'b1/g.jpg', 'b1/g_t.jpg', current_date, null);
select is(
  (select foto_path from v_lansia where id = 'b0000000-0000-4000-8000-000000000001'), 'b1/profil/b.jpg',
  'a new gallery photo leaves the profile photo alone'
);
select is(
  (select count(*)::int from foto_lansia where path like 'b1/profil/%'), 0,
  'the profile photo is not in the gallery'
);

-- ------------------------------------------------------------ refusals
select throws_ok(
  $$ select ganti_foto_profil('b0000000-0000-4000-8000-000000000003', 'b3/profil/x.jpg', null, current_date) $$,
  'PC002', null, 'no profile photo without consent to be photographed (PRD 8.10)'
);
select throws_ok(
  $$ select ganti_foto_profil('b0000000-0000-4000-8000-0000000000ff', 'x/profil/x.jpg', null, current_date) $$,
  'P0002', null, 'an unknown lansia is refused'
);

-- -------------------------------------------------------------- hapus
select results_eq(
  $$ select * from hapus_foto_profil('b0000000-0000-4000-8000-000000000001') $$,
  $$ values ('b1/profil/b.jpg'::text, 'b1/profil/b_t.jpg'::text) $$,
  'removing returns the files to delete'
);
select is(
  (select coalesce(foto_path, foto_thumb_path, tanggal_foto::text) from lansia
   where id = 'b0000000-0000-4000-8000-000000000001'),
  null,
  'the profile photo columns are cleared'
);
select is_empty(
  $$ select * from hapus_foto_profil('b0000000-0000-4000-8000-000000000001') $$,
  'nothing to remove when there is no profile photo'
);
-- Consent withdrawn: the profile photo must still be removable.
update lansia set foto_path = 'b3/profil/lama.jpg' where id = 'b0000000-0000-4000-8000-000000000003';
select results_eq(
  $$ select * from hapus_foto_profil('b0000000-0000-4000-8000-000000000003') $$,
  $$ values ('b3/profil/lama.jpg'::text, null::text) $$,
  'removing works without consent (PRD 8.10 clean-up)'
);

select * from finish();
rollback;
