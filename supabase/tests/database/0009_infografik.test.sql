-- Infografik Data Lansia (PRD Revisi 1 §7.3, §7.5, issue #100): only counts
-- of active lansia leave the database, matching a manual count of the seed.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

select columns_are('public', 'v_ringkasan_lansia', array['total', 'p1', 'p2', 'tinggal_sendiri'],
  'card A exposes only counts');
select columns_are('public', 'v_kebutuhan', array['kebutuhan', 'jumlah'], 'card C exposes only counts');

select ok(not has_table_privilege('anon', 'public.v_ringkasan_lansia', 'select'), 'anon cannot read card A [OWASP A01]');
select ok(not has_table_privilege('authenticated', 'public.v_kebutuhan', 'select'), 'authenticated cannot read card C [OWASP A01]');
select ok(has_table_privilege('service_role', 'public.v_ringkasan_lansia', 'select'), 'the server can read card A');
select ok(has_table_privilege('service_role', 'public.v_kebutuhan', 'select'), 'the server can read card C');

-- Seed: 7 active lansia (1 moved away), P1 x2, P2 x1, one living alone.
select results_eq(
  $$ select total, p1, p2, tinggal_sendiri from v_ringkasan_lansia $$,
  $$ values (7, 2, 1, 1) $$,
  'card A matches the seed'
);

select results_eq(
  $$ select kebutuhan, jumlah from v_kebutuhan order by kebutuhan $$,
  $$ values ('kesehatan', 3), ('pangan', 2), ('pendampingan', 1), ('rumah', 0), ('sosial', 2), ('transportasi', 1) $$,
  'card C: six needs, zero included, matching the seed'
);

-- Corner: an inactive lansia is not counted.
create temp table one as
  select id from lansia where status = 'aktif' and prioritas = 'P1' and butuh_kesehatan limit 1;
update lansia set status = 'meninggal' where id = (select id from one);
select is((select total from v_ringkasan_lansia), 6, 'inactive lansia leave the total');
select is((select p1 from v_ringkasan_lansia), 1, 'inactive lansia leave the P1 count');
select is((select jumlah from v_kebutuhan where kebutuhan = 'kesehatan'), 2, 'inactive lansia leave the needs');

-- Corner: no active lansia at all still gives one row of zeros.
update lansia set status = 'pindah';
select results_eq($$ select total, p1, p2, tinggal_sendiri from v_ringkasan_lansia $$, $$ values (0, 0, 0, 0) $$,
  'empty data gives zeros, not no row');

select * from finish();
rollback;
