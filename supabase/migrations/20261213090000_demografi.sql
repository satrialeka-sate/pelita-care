-- Infografik charts (issue #133): age bands and gender of active lansia. Only
-- counts leave the database, never names or birth dates (Revisi 1 §7.2).
create view public.v_demografi_lansia with (security_invoker = true) as
  with aktif as (
    select
      case
        when usia is null then 'belum'
        when usia < 70 then '60-69'
        when usia < 80 then '70-79'
        when usia < 90 then '80-89'
        else '90+'
      end as usia,
      coalesce(jenis_kelamin, 'belum') as jenis_kelamin
    from public.v_lansia
    where status = 'aktif'
  )
  select 'usia'::text as dimensi, k.kategori, count(a.usia)::int as jumlah
  from (values ('60-69'), ('70-79'), ('80-89'), ('90+'), ('belum')) as k(kategori)
  left join aktif a on a.usia = k.kategori
  group by k.kategori
  union all
  select 'jenis_kelamin', k.kategori, count(a.jenis_kelamin)::int
  from (values ('P'), ('L'), ('belum')) as k(kategori)
  left join aktif a on a.jenis_kelamin = k.kategori
  group by k.kategori;

-- [OWASP A01:2021] Same rule as the tables: browser roles get nothing.
revoke all on public.v_demografi_lansia from public, anon, authenticated;
grant select on public.v_demografi_lansia to service_role;
