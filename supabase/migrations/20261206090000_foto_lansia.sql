-- Revisi 1 R5.1 (issue #93): a gallery of at most 9 photos per lansia,
-- newest first (PRD Revisi 1 §6.3). The newest photo is the profile photo.
-- Report photos join the gallery too (kunjungan_id set, 1 per report).

create table public.foto_lansia (
  id uuid primary key default gen_random_uuid(),
  lansia_id uuid not null references public.lansia(id) on delete cascade,
  kunjungan_id uuid references public.kunjungan(id) on delete set null,
  path text not null,
  thumb_path text,
  tanggal_foto date not null,
  -- clock_timestamp, not now(): uploads in one transaction keep their order
  created_at timestamptz not null default clock_timestamp()
);
create index foto_lansia_lansia_created_idx on public.foto_lansia (lansia_id, created_at desc);
create unique index foto_lansia_kunjungan_key on public.foto_lansia (kunjungan_id)
  where kunjungan_id is not null; -- 1 photo per report

-- [OWASP A01:2021] Same rule as the other tables: RLS on, no policies,
-- browser roles get nothing; only the server (service_role) reaches it.
alter table public.foto_lansia enable row level security;
revoke all on public.foto_lansia from public, anon, authenticated;
grant select, insert, update, delete on public.foto_lansia to service_role;

-- ------------------------------------------------- move the old photos
insert into public.foto_lansia (lansia_id, path, tanggal_foto, created_at)
  select l.id, l.foto_path, coalesce(l.tanggal_foto, l.updated_at::date), l.updated_at
  from public.lansia l where l.foto_path is not null;

insert into public.foto_lansia (lansia_id, kunjungan_id, path, tanggal_foto, created_at)
  select k.lansia_id, k.id, k.foto_path, k.tanggal, coalesce(k.dilaporkan_pada, k.updated_at)
  from public.kunjungan k where k.foto_path is not null;

-- Keep the 9 newest per lansia. (Files of trimmed rows stay private and
-- unseen; there were none in production when this ran.)
delete from public.foto_lansia f
  using (
    select id, row_number() over (partition by lansia_id order by created_at desc, id desc) as n
    from public.foto_lansia
  ) r
  where f.id = r.id and r.n > 9;

-- ------------------------------------------- drop the old photo columns
drop view public.v_lansia;
alter table public.lansia drop column foto_path, drop column tanggal_foto;
alter table public.kunjungan drop column foto_path;

-- v_lansia: as in 20261205090000_kelengkapan.sql, plus the newest photo
-- (foto_path, foto_thumb_path, tanggal_foto) as the profile photo (§3.1).
create view public.v_lansia with (security_invoker = true) as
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

revoke all on public.v_lansia from public, anon, authenticated;
grant select on public.v_lansia to service_role;

-- ----------------------------------------------------- tambah_foto_lansia
-- Adds one photo and returns the paths of the photos it removed, so the
-- server can delete those files from Storage:
--   * with p_kunjungan_id: the report's previous photo (1 per report);
--   * the photos beyond the 9 newest.
-- The lansia row is locked so two uploads at once still leave at most 9.
create function public.tambah_foto_lansia(
  p_lansia_id uuid, p_path text, p_thumb_path text, p_tanggal date, p_kunjungan_id uuid
)
returns table (path text, thumb_path text)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_setuju boolean;
begin
  select l.setuju_difoto into v_setuju from public.lansia l where l.id = p_lansia_id for update;
  if not found then
    raise exception 'lansia tidak ditemukan' using errcode = 'P0002';
  end if;
  -- PRD 8.10: never a photo without consent, whichever screen sent it.
  if not v_setuju then
    raise exception 'lansia tidak setuju difoto' using errcode = 'PC002';
  end if;
  if p_kunjungan_id is not null and not exists (
    select 1 from public.kunjungan k where k.id = p_kunjungan_id and k.lansia_id = p_lansia_id
  ) then
    raise exception 'kunjungan bukan milik lansia ini' using errcode = 'PC003';
  end if;

  if p_kunjungan_id is not null then
    return query
      delete from public.foto_lansia f where f.kunjungan_id = p_kunjungan_id
      returning f.path, f.thumb_path;
  end if;

  insert into public.foto_lansia (lansia_id, kunjungan_id, path, thumb_path, tanggal_foto)
    values (p_lansia_id, p_kunjungan_id, p_path, p_thumb_path, p_tanggal);

  return query
    delete from public.foto_lansia f
    where f.id in (
      select o.id from public.foto_lansia o
      where o.lansia_id = p_lansia_id
      order by o.created_at desc, o.id desc
      offset 9
    )
    returning f.path, f.thumb_path;
end
$$;

-- ------------------------------------------------------ hapus_foto_lansia
-- Manual delete from the photo viewer (§6.1 no. 8); returns the file paths.
create function public.hapus_foto_lansia(p_foto_id uuid)
returns table (path text, thumb_path text)
language sql
security invoker
set search_path = ''
as $$
  delete from public.foto_lansia f where f.id = p_foto_id returning f.path, f.thumb_path;
$$;

revoke execute on function public.tambah_foto_lansia(uuid, text, text, date, uuid) from public, anon, authenticated;
revoke execute on function public.hapus_foto_lansia(uuid) from public, anon, authenticated;
grant execute on function public.tambah_foto_lansia(uuid, text, text, date, uuid) to service_role;
grant execute on function public.hapus_foto_lansia(uuid) to service_role;

-- ---------------------------------------------------------- simpan_lansia
-- tanggal_foto is no longer a lansia column; a stray key in the payload is
-- ignored by jsonb_populate_record. Body otherwise unchanged.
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
      setuju_kontak, pemberi_persetujuan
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
      coalesce(r.setuju_kontak, false), r.pemberi_persetujuan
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
      setuju_kontak, pemberi_persetujuan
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
      coalesce(r.setuju_kontak, false), r.pemberi_persetujuan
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
