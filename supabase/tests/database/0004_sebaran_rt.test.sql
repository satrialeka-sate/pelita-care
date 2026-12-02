-- v_sebaran_rt: aggregate counts for the temporary infographic (PRD 5.7,
-- M5.2, issue #66). Only numbers leave the database: no names or addresses.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(8);

select has_view('public', 'v_sebaran_rt', 'the aggregate view exists');
select columns_are('public', 'v_sebaran_rt', array['rt', 'prioritas', 'jumlah'],
  'exposes only RT, priority and a count (no personal data)');
select ok(not has_table_privilege('anon', 'public.v_sebaran_rt', 'select'),
  'anon cannot read the aggregates [OWASP A01]');
select ok(not has_table_privilege('authenticated', 'public.v_sebaran_rt', 'select'),
  'authenticated cannot read the aggregates yet (no RBAC) [OWASP A01]');
select ok(has_table_privilege('service_role', 'public.v_sebaran_rt', 'select'),
  'the server (service_role) can read the aggregates');

select results_eq(
  $$ select rt, prioritas, jumlah from v_sebaran_rt order by rt, prioritas $$,
  $$ select rt, prioritas, count(*)::int from lansia where status = 'aktif'
     group by rt, prioritas order by rt, prioritas $$,
  'one row per RT and priority, counting active lansia'
);

-- Corner: a lansia who moved away no longer counts.
create temp table moved as
  select id, rt, prioritas from lansia where status = 'aktif' limit 1;
select lives_ok(
  $$ update lansia set status = 'pindah' where id = (select id from moved) $$,
  'mark one lansia as moved'
);
select is(
  (select coalesce(sum(jumlah), 0)::int from v_sebaran_rt),
  (select count(*)::int from lansia where status = 'aktif'),
  'inactive lansia are left out of the totals'
);

select * from finish();
rollback;
