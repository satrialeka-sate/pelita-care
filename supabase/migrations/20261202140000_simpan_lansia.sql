-- M4.2 (issue #55): save a lansia and its emergency contacts in one
-- transaction (PRD 5.5). Called only by the server with the secret key; the
-- payload has already been validated with zod (src/lib/lansia-schema.ts) and
-- the table CHECKs below are the last line of defence.
--
-- Only the 47 form columns are read from the payload, so id, kode, rw,
-- foto_path and the timestamps can never be set by a client. [OWASP A04]

create function public.simpan_lansia(p_id uuid, p_lansia jsonb, p_kontak jsonb)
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
      r.pic_relawan_id, r.catatan_terbatas, r.setuju_didata, coalesce(r.setuju_difoto, false),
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
      r.pic_relawan_id, r.catatan_terbatas, r.setuju_didata, coalesce(r.setuju_difoto, false),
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

comment on function public.simpan_lansia(uuid, jsonb, jsonb) is
  'Insert (p_id null) or update a lansia and replace its emergency contacts, atomically.';

-- Supabase grants new functions to anon/authenticated by default; only the
-- server may call this until login + RBAC exist. [OWASP A01]
revoke execute on function public.simpan_lansia(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.simpan_lansia(uuid, jsonb, jsonb) to service_role;
