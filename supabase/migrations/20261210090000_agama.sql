-- Agama (issue #119, client 8 Dec 2026): one of the six religions recognised
-- in Indonesia. It may be skipped when saving, but complete data
-- (v_lansia.data_lengkap, PRD Revisi 1 §5.2) now needs it.

alter table public.lansia
  add column agama text
    check (agama in ('islam', 'kristen', 'katolik', 'hindu', 'buddha', 'konghucu'));

-- v_lansia expands l.*, so the new column changes its column order: drop and
-- recreate it, with the view built on it. Must match src/lib/kelengkapan.ts.
drop view public.v_lama_kunjungan;
drop view public.v_lansia;

create view public.v_lansia with (security_invoker = true) as
  select l.*,
    date_part('year', age(l.tanggal_lahir))::int as usia,
    (
      l.jenis_kelamin is not null
      and l.tanggal_lahir is not null
      and l.agama is not null
      and nullif(btrim(l.alamat), '') is not null
      and l.rt is not null
      and nullif(btrim(l.status_tinggal), '') is not null
      and l.tingkat_kondisi is not null
      and l.prioritas is not null
      and nullif(btrim(l.alasan_prioritas), '') is not null
      and exists (select 1 from public.kontak_darurat k where k.lansia_id = l.id and k.urutan = 1)
    ) as data_lengkap,
    f.path as foto_path,
    f.thumb_path as foto_thumb_path,
    f.tanggal_foto
  from public.lansia l
  left join lateral (
    select p.path, p.thumb_path, p.tanggal_foto
    from public.foto_lansia p
    where p.lansia_id = l.id
    order by p.created_at desc, p.id desc
    limit 1
  ) f on true;

-- Unchanged from 20261209090000_lama_kunjungan.sql.
create view public.v_lama_kunjungan with (security_invoker = true) as
  select
    id, nama_lengkap, rt, prioritas, foto_path, foto_thumb_path, setuju_difoto,
    ((now() at time zone 'Asia/Jakarta')::date - tanggal_kunjungan_terakhir)::int as hari
  from public.v_lansia
  where status = 'aktif';

-- [OWASP A01:2021] Same rule as the tables: browser roles get nothing.
revoke all on public.v_lansia from public, anon, authenticated;
revoke all on public.v_lama_kunjungan from public, anon, authenticated;
grant select on public.v_lansia to service_role;
grant select on public.v_lama_kunjungan to service_role;

-- ---------------------------------------------------------- simpan_lansia
-- Same as 20261206090000_foto_lansia.sql, plus agama.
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
      setuju_kontak, pemberi_persetujuan, agama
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
      coalesce(r.setuju_kontak, false), r.pemberi_persetujuan, r.agama
    )
    returning l.id, l.kode into v_id, v_kode;
  else
    -- photos live in foto_lansia and are never touched here.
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
      setuju_kontak, pemberi_persetujuan, agama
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
      coalesce(r.setuju_kontak, false), r.pemberi_persetujuan, r.agama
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
