-- kirim_laporan: save a visit report as a draft, or send it in one
-- transaction with the lansia's last-visit date (PRD 6.4, issue #74).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(19);

-- ------------------------------------------------------------- access
select has_function('public', 'kirim_laporan', array['uuid', 'jsonb', 'boolean', 'date']);
select ok(
  not has_function_privilege('anon', 'public.kirim_laporan(uuid, jsonb, boolean, date)', 'execute'),
  'anon cannot call kirim_laporan [OWASP A01]'
);
select ok(
  not has_function_privilege('authenticated', 'public.kirim_laporan(uuid, jsonb, boolean, date)', 'execute'),
  'authenticated cannot call kirim_laporan yet (no RBAC) [OWASP A01]'
);
select ok(
  has_function_privilege('service_role', 'public.kirim_laporan(uuid, jsonb, boolean, date)', 'execute'),
  'the server (service_role) can call kirim_laporan'
);
select is((select prosecdef from pg_proc where proname = 'kirim_laporan'), false, 'security invoker');
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc where proname = 'kirim_laporan'),
  'pins an empty search_path'
);

-- -------------------------------------------------------------- setup
-- Seed: lansia ...02 has one overdue scheduled visit (current_date - 3).
create temp table v as
  select id from kunjungan
  where lansia_id = 'b0000000-0000-4000-8000-000000000002' and status = 'terjadwal';
create temp table p as
  select prioritas from lansia where id = 'b0000000-0000-4000-8000-000000000002';
update lansia set tanggal_kunjungan_terakhir = current_date - 10
  where id = 'b0000000-0000-4000-8000-000000000002';

-- --------------------------------------------------------------- draft
select kirim_laporan(
  (select id from v),
  '{"kehadiran":"bertemu","kondisi":"baik","kegiatan_dilakukan":["ngobrol"],"tekanan_darah":"120/80",
    "gula_darah":null,"kebutuhan_baru":["pangan"],"rekomendasi_prioritas":"tetap","catatan_laporan":"Draf",
    "status":"dibatalkan","foto_path":"x/y.jpg","lansia_id":"b0000000-0000-4000-8000-000000000001"}',
  false, current_date
);
select results_eq(
  $$ select status, dilaporkan_pada is null, kehadiran, kondisi, kegiatan_dilakukan, tekanan_darah,
            kebutuhan_baru, catatan_laporan
     from kunjungan where id = (select id from v) $$,
  $$ values ('terjadwal', true, 'bertemu', 'baik', '{ngobrol}'::text[], '120/80', '{pangan}'::text[], 'Draf') $$,
  'a draft stores the report and keeps the status'
);
select results_eq(
  $$ select not exists (select 1 from foto_lansia f where f.kunjungan_id = k.id), lansia_id from kunjungan k where id = (select id from v) $$,
  $$ values (true, 'b0000000-0000-4000-8000-000000000002'::uuid) $$,
  'status, foto_path and lansia_id in the payload are ignored [OWASP A04]'
);
select is(
  (select tanggal_kunjungan_terakhir from lansia where id = 'b0000000-0000-4000-8000-000000000002'),
  current_date - 10,
  'a draft does not touch the last-visit date'
);

-- ----------------------------------------------------------------- send
select results_eq(
  $$ select id, tanggal, lansia_id from kirim_laporan(
       (select id from v),
       '{"kehadiran":"tidak_di_rumah","kegiatan_dilakukan":[],"kebutuhan_baru":[],"rekomendasi_prioritas":"naikkan"}',
       true, current_date) $$,
  $$ select id, current_date - 3, 'b0000000-0000-4000-8000-000000000002'::uuid from v $$,
  'sending returns the visit'
);
select results_eq(
  $$ select status, dilaporkan_pada is not null, kehadiran, kondisi, rekomendasi_prioritas
     from kunjungan where id = (select id from v) $$,
  $$ values ('selesai', true, 'tidak_di_rumah', null::text, 'naikkan') $$,
  'sending marks the visit done and replaces the draft'
);
select is(
  (select tanggal_kunjungan_terakhir from lansia where id = 'b0000000-0000-4000-8000-000000000002'),
  current_date - 3,
  'sending sets the lansia''s last visit to the visit date'
);
select is(
  (select prioritas from lansia where id = 'b0000000-0000-4000-8000-000000000002'),
  (select prioritas from p),
  'the priority recommendation does not change the lansia (PRD 6.4)'
);

select throws_ok(
  $$ select kirim_laporan((select id from v), '{"kehadiran":"bertemu","kondisi":"baik"}', true, current_date) $$,
  'P0002', null, 'a sent report cannot be sent or changed again'
);
select throws_ok(
  $$ select kirim_laporan('d0000000-0000-4000-8000-0000000000ff', '{}', false, current_date) $$,
  'P0002', null, 'an unknown visit is not found'
);

-- An older visit sent later must not move the last-visit date back.
insert into kunjungan (id, lansia_id, tanggal, jam, jenis, relawan_1_id)
values ('d0000000-0000-4000-8000-000000000010', 'b0000000-0000-4000-8000-000000000002',
        current_date - 20, '09:00', 'rutin', 'a0000000-0000-4000-8000-000000000001');
select kirim_laporan('d0000000-0000-4000-8000-000000000010', '{"kehadiran":"ditunda"}', true, current_date);
select is(
  (select tanggal_kunjungan_terakhir from lansia where id = 'b0000000-0000-4000-8000-000000000002'),
  current_date - 3,
  'an older visit does not move the last-visit date back'
);

-- A visit in the future can be drafted but not sent.
insert into kunjungan (id, lansia_id, tanggal, jam, jenis, relawan_1_id)
values ('d0000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000002',
        current_date + 1, '09:00', 'rutin', 'a0000000-0000-4000-8000-000000000001');
select lives_ok(
  $$ select kirim_laporan('d0000000-0000-4000-8000-000000000011', '{"kehadiran":"bertemu"}', false, current_date) $$,
  'a future visit can be drafted'
);
select throws_ok(
  $$ select kirim_laporan('d0000000-0000-4000-8000-000000000011', '{"kehadiran":"bertemu","kondisi":"baik"}', true, current_date) $$,
  'PC001', null, 'a future visit cannot be sent yet'
);
select is(
  (select status from kunjungan where id = 'd0000000-0000-4000-8000-000000000011'),
  'terjadwal',
  'the refused send changed nothing'
);

select * from finish();
rollback;
