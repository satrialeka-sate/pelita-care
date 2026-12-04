-- M6 (issue #74): save a visit report (PRD 6.4). Called only by the server
-- with the secret key; the payload has already been validated with zod
-- (src/lib/laporan-schema.ts) and the table CHECKs stay the last defence.
--
-- p_kirim = false: Simpan Draf, the status stays 'terjadwal'.
-- p_kirim = true : Kirim Laporan, status 'selesai', dilaporkan_pada = now()
--                  and the lansia's last-visit date, in one transaction.
--
-- Only report columns are read from the payload: status, foto_path,
-- lansia_id and the schedule can never be set this way. [OWASP A04]

create function public.kirim_laporan(p_id uuid, p_laporan jsonb, p_kirim boolean, p_today date)
returns table (id uuid, tanggal date, lansia_id uuid)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v public.kunjungan;
begin
  select * into v from public.kunjungan k where k.id = p_id for update;
  -- A sent (or cancelled) report cannot be changed again.
  if not found or v.status <> 'terjadwal' then
    raise exception 'kunjungan tidak dapat dilaporkan' using errcode = 'P0002';
  end if;
  if p_kirim and v.tanggal > p_today then
    raise exception 'kunjungan belum terjadi' using errcode = 'PC001';
  end if;

  update public.kunjungan k set
    kehadiran = p_laporan->>'kehadiran',
    kondisi = p_laporan->>'kondisi',
    kegiatan_dilakukan = array(select jsonb_array_elements_text(coalesce(p_laporan->'kegiatan_dilakukan', '[]'))),
    tekanan_darah = p_laporan->>'tekanan_darah',
    gula_darah = p_laporan->>'gula_darah',
    kebutuhan_baru = array(select jsonb_array_elements_text(coalesce(p_laporan->'kebutuhan_baru', '[]'))),
    rekomendasi_prioritas = p_laporan->>'rekomendasi_prioritas',
    catatan_laporan = p_laporan->>'catatan_laporan',
    status = case when p_kirim then 'selesai' else k.status end,
    dilaporkan_pada = case when p_kirim then now() else k.dilaporkan_pada end
  where k.id = p_id;

  -- PRD 6.4; an older visit reported late never moves the date back.
  -- The priority advice is only stored for the coordinator to review.
  if p_kirim then
    update public.lansia l
      set tanggal_kunjungan_terakhir = greatest(l.tanggal_kunjungan_terakhir, v.tanggal)
      where l.id = v.lansia_id;
  end if;

  return query select v.id, v.tanggal, v.lansia_id;
end
$$;

comment on function public.kirim_laporan(uuid, jsonb, boolean, date) is
  'Save a visit report as a draft, or send it and update the lansia''s last visit, atomically.';

-- Only the server may call this until login + RBAC exist. [OWASP A01]
revoke execute on function public.kirim_laporan(uuid, jsonb, boolean, date) from public, anon, authenticated;
grant execute on function public.kirim_laporan(uuid, jsonb, boolean, date) to service_role;
