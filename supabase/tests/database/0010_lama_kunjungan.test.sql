-- v_lama_kunjungan: days since the last visit of each active lansia, in
-- Jakarta time, for Infografik Kunjungan (PRD Revisi 1 §7.6, issue #101).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(6);

select columns_are('public', 'v_lama_kunjungan',
  array['id', 'nama_lengkap', 'rt', 'prioritas', 'foto_path', 'foto_thumb_path', 'setuju_difoto', 'hari'],
  'only what a row of card D shows');
select ok(not has_table_privilege('anon', 'public.v_lama_kunjungan', 'select'), 'anon cannot read it [OWASP A01]');
select ok(not has_table_privilege('authenticated', 'public.v_lama_kunjungan', 'select'), 'authenticated cannot read it [OWASP A01]');
select ok(has_table_privilege('service_role', 'public.v_lama_kunjungan', 'select'), 'the server can read it');

select results_eq(
  $$ select id, hari from v_lama_kunjungan order by id $$,
  $$ select id, ((now() at time zone 'Asia/Jakarta')::date - tanggal_kunjungan_terakhir)::int
     from lansia where status = 'aktif' order by id $$,
  'one row per active lansia; days counted from today in Jakarta, null when never visited'
);
select is((select count(*)::int from v_lama_kunjungan where hari is null), 3, 'seed: three lansia never visited');

select * from finish();
rollback;
