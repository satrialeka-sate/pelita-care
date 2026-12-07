-- Infografik Kunjungan, card D (PRD Revisi 1 §7.6, issue #101): days since
-- the last visit of each active lansia, counted from today in Jakarta.
-- Null = never visited. Only what a row shows: name, RT, priority, photo.
create view public.v_lama_kunjungan with (security_invoker = true) as
  select
    id, nama_lengkap, rt, prioritas, foto_path, foto_thumb_path, setuju_difoto,
    ((now() at time zone 'Asia/Jakarta')::date - tanggal_kunjungan_terakhir)::int as hari
  from public.v_lansia
  where status = 'aktif';

-- [OWASP A01:2021] Same rule as the tables: browser roles get nothing.
revoke all on public.v_lama_kunjungan from public, anon, authenticated;
grant select on public.v_lama_kunjungan to service_role;
