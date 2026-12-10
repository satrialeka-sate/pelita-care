-- Revisi 1 §6.6 (#98): the report photo lives in the gallery, so the 9-photo
-- limit or a manual delete can remove it. kunjungan.ada_foto remembers that
-- the report had one, so "Lihat Laporan" can say the photo has left the
-- gallery instead of "no photo".

alter table public.kunjungan add column ada_foto boolean not null default false;

update public.kunjungan k set ada_foto = true
where exists (select 1 from public.foto_lansia f where f.kunjungan_id = k.id);

-- ----------------------------------------------------- tambah_foto_lansia
-- Same as 20261206090000, plus marking the visit when the photo is a report's.
create or replace function public.tambah_foto_lansia(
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

  if p_kunjungan_id is not null then
    update public.kunjungan k set ada_foto = true where k.id = p_kunjungan_id;
  end if;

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

revoke execute on function public.tambah_foto_lansia(uuid, text, text, date, uuid) from public, anon, authenticated;
grant execute on function public.tambah_foto_lansia(uuid, text, text, date, uuid) to service_role;
