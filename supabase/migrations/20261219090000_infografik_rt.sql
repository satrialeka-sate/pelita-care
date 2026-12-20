-- Infografik revisi 2 (issue #138): age bands and needs of active lansia per
-- RT. Only counts leave the database, never names or birth dates (Revisi 1 §7.2).
-- Empty groups are left out; the app fills in every RT and band.
create view public.v_usia_rt with (security_invoker = true) as
  select
    rt,
    case
      when usia is null then 'belum'
      when usia < 70 then '60-69'
      when usia < 80 then '70-79'
      when usia < 90 then '80-89'
      else '90+'
    end as kategori,
    count(*)::int as jumlah
  from public.v_lansia
  where status = 'aktif'
  group by 1, 2;

create view public.v_kebutuhan_rt with (security_invoker = true) as
  select l.rt, n.kebutuhan, count(*)::int as jumlah
  from public.lansia l
  cross join lateral (
    values
      ('kesehatan', l.butuh_kesehatan),
      ('pendampingan', l.butuh_pendampingan),
      ('pangan', l.butuh_pangan),
      ('sosial', l.butuh_sosial),
      ('transportasi', l.butuh_transportasi),
      ('rumah', l.butuh_rumah)
  ) as n(kebutuhan, butuh)
  where l.status = 'aktif' and n.butuh
  group by l.rt, n.kebutuhan;

-- [OWASP A01:2021] Same rule as the tables: browser roles get nothing.
revoke all on public.v_usia_rt from public, anon, authenticated;
revoke all on public.v_kebutuhan_rt from public, anon, authenticated;
grant select on public.v_usia_rt to service_role;
grant select on public.v_kebutuhan_rt to service_role;
