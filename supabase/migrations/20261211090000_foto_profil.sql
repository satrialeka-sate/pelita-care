-- Profile photo apart from the gallery (issue #122, client 8 Dec 2026).
-- The profile photo is the KTP-like picture of the lansia; the gallery shows
-- the lansia, the house and their condition. A gallery upload never changes
-- the profile photo. Existing lansia start without one (client's choice).

alter table public.lansia
  add column foto_path text,
  add column foto_thumb_path text,
  add column tanggal_foto date;

-- v_lansia took its photo columns from the newest gallery row; now l.* brings
-- the profile photo under the same names, so every avatar follows. Drop and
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
    ) as data_lengkap
  from public.lansia l;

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

-- ---------------------------------------------------- ganti_foto_profil
-- Sets the profile photo and returns the old files, which the server then
-- deletes from Storage.
create function public.ganti_foto_profil(
  p_lansia_id uuid, p_path text, p_thumb_path text, p_tanggal date
)
returns table (path text, thumb_path text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_setuju boolean;
  v_path text;
  v_thumb text;
begin
  select l.setuju_difoto, l.foto_path, l.foto_thumb_path into v_setuju, v_path, v_thumb
    from public.lansia l where l.id = p_lansia_id for update;
  if not found then
    raise exception 'lansia tidak ditemukan' using errcode = 'P0002';
  end if;
  -- PRD 8.10: never a photo without consent.
  if not v_setuju then
    raise exception 'lansia tidak setuju difoto' using errcode = 'PC002';
  end if;

  update public.lansia l
    set foto_path = p_path, foto_thumb_path = p_thumb_path, tanggal_foto = p_tanggal
    where l.id = p_lansia_id;

  if v_path is not null then
    path := v_path;
    thumb_path := v_thumb;
    return next;
  end if;
end;
$$;

-- ---------------------------------------------------- hapus_foto_profil
-- Clears the profile photo (Detail page, or consent withdrawn) and returns
-- its files. No consent check: removing is always allowed.
create function public.hapus_foto_profil(p_lansia_id uuid)
returns table (path text, thumb_path text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_path text;
  v_thumb text;
begin
  select l.foto_path, l.foto_thumb_path into v_path, v_thumb
    from public.lansia l where l.id = p_lansia_id for update;
  if v_path is null then
    return;
  end if;

  update public.lansia l
    set foto_path = null, foto_thumb_path = null, tanggal_foto = null
    where l.id = p_lansia_id;

  path := v_path;
  thumb_path := v_thumb;
  return next;
end;
$$;

revoke execute on function public.ganti_foto_profil(uuid, text, text, date) from public, anon, authenticated;
grant execute on function public.ganti_foto_profil(uuid, text, text, date) to service_role;
revoke execute on function public.hapus_foto_profil(uuid) from public, anon, authenticated;
grant execute on function public.hapus_foto_profil(uuid) to service_role;
