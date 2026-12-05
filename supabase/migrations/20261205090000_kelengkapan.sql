-- Revisi 1 R4.1 (issue #89): only the name is needed to save a lansia;
-- incomplete data is flagged by v_lansia.data_lengkap (PRD Revisi 1 §5).
-- Filled values keep their CHECKs; only the NOT NULLs are dropped.

alter table public.lansia
  alter column jenis_kelamin drop not null,
  alter column tanggal_lahir drop not null,
  alter column alamat drop not null,
  alter column rt drop not null,
  alter column status_tinggal drop not null,
  alter column tingkat_kondisi drop not null,
  alter column prioritas drop not null,
  alter column alasan_prioritas drop not null,
  -- a chosen priority still needs its reason (panduan database)
  add constraint lansia_prioritas_butuh_alasan
    check (prioritas is null or alasan_prioritas is not null);

-- Client decision §5.7: consent to be recorded is no longer required to
-- save (replaces rule 8.10); it stays a non-null flag, false until given.
alter table public.lansia drop constraint lansia_setuju_didata_check;
alter table public.lansia alter column setuju_didata set default false;

-- data_lengkap: the nine fields of §5.2. Must match src/lib/kelengkapan.ts.
create or replace view public.v_lansia with (security_invoker = true) as
  select l.*,
    date_part('year', age(l.tanggal_lahir))::int as usia,
    (
      l.jenis_kelamin is not null
      and l.tanggal_lahir is not null
      and nullif(btrim(l.alamat), '') is not null
      and l.rt is not null
      and nullif(btrim(l.status_tinggal), '') is not null
      and l.tingkat_kondisi is not null
      and l.prioritas is not null
      and nullif(btrim(l.alasan_prioritas), '') is not null
      and exists (select 1 from public.kontak_darurat k where k.lansia_id = l.id and k.urutan = 1)
    ) as data_lengkap
  from public.lansia l;

-- simpan_lansia: an unchecked consent box arrives as null -> store false.
-- Body otherwise unchanged from 20261202140000_simpan_lansia.sql.
create or replace function public.simpan_lansia(p_id uuid, p_lansia jsonb, p_kontak jsonb)
returns table (id uuid, kode text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.lansia := jsonb_populate_record(null::public.lansia, p_lansia);
  v_id uuid;
  v_kode text;
begin
  if p_id is null then
    insert into public.lansia as l (
      tanggal_pendataan, status, nama_lengkap, nama_panggilan,
      nik, jenis_kelamin, tanggal_lahir, alamat,
      rt, patokan_rumah, status_tinggal, tinggal_bersama,
      faskes_rujukan, status_jaminan, penyakit_kondisi, tingkat_kondisi,
      mobilitas, risiko_jatuh, alat_bantu, butuh_kesehatan,
      ket_kesehatan, butuh_pendampingan, ket_pendampingan, butuh_sosial,
      ket_sosial, butuh_pangan, ket_pangan, butuh_transportasi,
      ket_transportasi, butuh_rumah, ket_rumah, sumber_pendapatan_utama,
      sumber_pendapatan_tambahan, rentang_pendapatan, penanggung_biaya, kondisi_ekonomi,
      status_bansos, prioritas, alasan_prioritas, tanggal_kunjungan_terakhir,
      pic_relawan_id, catatan_terbatas, setuju_didata, setuju_difoto,
      setuju_kontak, pemberi_persetujuan, tanggal_foto
    ) values (
      coalesce(r.tanggal_pendataan, current_date), coalesce(r.status, 'aktif'), r.nama_lengkap, r.nama_panggilan,
      r.nik, r.jenis_kelamin, r.tanggal_lahir, r.alamat,
      r.rt, r.patokan_rumah, r.status_tinggal, r.tinggal_bersama,
      r.faskes_rujukan, r.status_jaminan, r.penyakit_kondisi, r.tingkat_kondisi,
      r.mobilitas, r.risiko_jatuh, coalesce(r.alat_bantu, '{}'), coalesce(r.butuh_kesehatan, false),
      r.ket_kesehatan, coalesce(r.butuh_pendampingan, false), r.ket_pendampingan, coalesce(r.butuh_sosial, false),
      r.ket_sosial, coalesce(r.butuh_pangan, false), r.ket_pangan, coalesce(r.butuh_transportasi, false),
      r.ket_transportasi, coalesce(r.butuh_rumah, false), r.ket_rumah, r.sumber_pendapatan_utama,
      r.sumber_pendapatan_tambahan, r.rentang_pendapatan, r.penanggung_biaya, r.kondisi_ekonomi,
      r.status_bansos, r.prioritas, r.alasan_prioritas, r.tanggal_kunjungan_terakhir,
      r.pic_relawan_id, r.catatan_terbatas, coalesce(r.setuju_didata, false), coalesce(r.setuju_difoto, false),
      coalesce(r.setuju_kontak, false), r.pemberi_persetujuan, r.tanggal_foto
    )
    returning l.id, l.kode into v_id, v_kode;
  else
    -- foto_path is left alone: photos are uploaded separately (M4.4).
    update public.lansia as l set (
      tanggal_pendataan, status, nama_lengkap, nama_panggilan,
      nik, jenis_kelamin, tanggal_lahir, alamat,
      rt, patokan_rumah, status_tinggal, tinggal_bersama,
      faskes_rujukan, status_jaminan, penyakit_kondisi, tingkat_kondisi,
      mobilitas, risiko_jatuh, alat_bantu, butuh_kesehatan,
      ket_kesehatan, butuh_pendampingan, ket_pendampingan, butuh_sosial,
      ket_sosial, butuh_pangan, ket_pangan, butuh_transportasi,
      ket_transportasi, butuh_rumah, ket_rumah, sumber_pendapatan_utama,
      sumber_pendapatan_tambahan, rentang_pendapatan, penanggung_biaya, kondisi_ekonomi,
      status_bansos, prioritas, alasan_prioritas, tanggal_kunjungan_terakhir,
      pic_relawan_id, catatan_terbatas, setuju_didata, setuju_difoto,
      setuju_kontak, pemberi_persetujuan, tanggal_foto
    ) = (
      coalesce(r.tanggal_pendataan, current_date), coalesce(r.status, 'aktif'), r.nama_lengkap, r.nama_panggilan,
      r.nik, r.jenis_kelamin, r.tanggal_lahir, r.alamat,
      r.rt, r.patokan_rumah, r.status_tinggal, r.tinggal_bersama,
      r.faskes_rujukan, r.status_jaminan, r.penyakit_kondisi, r.tingkat_kondisi,
      r.mobilitas, r.risiko_jatuh, coalesce(r.alat_bantu, '{}'), coalesce(r.butuh_kesehatan, false),
      r.ket_kesehatan, coalesce(r.butuh_pendampingan, false), r.ket_pendampingan, coalesce(r.butuh_sosial, false),
      r.ket_sosial, coalesce(r.butuh_pangan, false), r.ket_pangan, coalesce(r.butuh_transportasi, false),
      r.ket_transportasi, coalesce(r.butuh_rumah, false), r.ket_rumah, r.sumber_pendapatan_utama,
      r.sumber_pendapatan_tambahan, r.rentang_pendapatan, r.penanggung_biaya, r.kondisi_ekonomi,
      r.status_bansos, r.prioritas, r.alasan_prioritas, r.tanggal_kunjungan_terakhir,
      r.pic_relawan_id, r.catatan_terbatas, coalesce(r.setuju_didata, false), coalesce(r.setuju_difoto, false),
      coalesce(r.setuju_kontak, false), r.pemberi_persetujuan, r.tanggal_foto
    )
    where l.id = p_id
    returning l.id, l.kode into v_id, v_kode;

    if not found then
      raise exception 'lansia tidak ditemukan' using errcode = 'no_data_found';
    end if;

    delete from public.kontak_darurat as k where k.lansia_id = v_id;
  end if;

  insert into public.kontak_darurat (lansia_id, urutan, nama, hubungan, no_hp, terverifikasi)
  select v_id, k.urutan, k.nama, k.hubungan, k.no_hp, coalesce(k.terverifikasi, false)
  from jsonb_to_recordset(coalesce(p_kontak, '[]'::jsonb))
    as k(urutan smallint, nama text, hubungan text, no_hp text, terverifikasi boolean);

  return query select v_id, v_kode;
end
$$;
