-- kunjungan.ada_foto: a report remembers that it had a photo, so "Lihat
-- Laporan" can tell "no photo" from "photo pushed out of the gallery"
-- (PRD Revisi 1 §6.6, issue #98).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(5);

select col_not_null('public', 'kunjungan', 'ada_foto', 'kunjungan.ada_foto is not null');
select col_default_is('public', 'kunjungan', 'ada_foto', 'false', 'a visit starts without a photo');

create temp table v as
  select id from kunjungan where lansia_id = 'b0000000-0000-4000-8000-000000000002' limit 1;
select is((select ada_foto from kunjungan where id = (select id from v)), false, 'seeded visit has no photo');

select tambah_foto_lansia('b0000000-0000-4000-8000-000000000002', 'b2/lap.jpg', null, current_date,
                          (select id from v));
select is((select ada_foto from kunjungan where id = (select id from v)), true, 'a report photo marks the visit');

-- The photo leaves the gallery; the visit still knows it had one.
select hapus_foto_lansia((select id from foto_lansia where path = 'b2/lap.jpg'));
select is((select ada_foto from kunjungan where id = (select id from v)), true, 'the mark stays after the photo is gone');

select * from finish();
rollback;
