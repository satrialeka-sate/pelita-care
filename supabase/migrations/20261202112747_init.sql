-- M1.1 (#38): initial schema, PRD section 7 + business rules in section 8.
-- Differences from the PRD sketch are marked "PRD+" and explained inline.

create extension if not exists pgcrypto with schema extensions;

-- ------------------------------------------------------------- relawan
create table public.relawan (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  no_hp text check (no_hp ~ '^08[0-9]{8,11}$'),          -- PRD+ rule 8.12
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------- lansia
create sequence public.lansia_kode_seq;

-- PRD+: lpad(x, 4) truncates 10000 -> '1000' (duplicate kode). Pad only.
create function public.next_lansia_kode() returns text
language sql volatile set search_path = '' as $$
  select 'PC-RW03-' || case
    when length(n::text) >= 4 then n::text
    else lpad(n::text, 4, '0')
  end
  from (select nextval('public.lansia_kode_seq') as n) s
$$;

create table public.lansia (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique default public.next_lansia_kode(),
  tanggal_pendataan date not null default current_date,
  status text not null default 'aktif'
    check (status in ('aktif','pindah','meninggal','tidak_aktif')),
  nama_lengkap text not null check (char_length(btrim(nama_lengkap)) between 2 and 100),
  nama_panggilan text,
  nik text check (nik ~ '^[0-9]{16}$'),
  jenis_kelamin text not null check (jenis_kelamin in ('L','P')),
  tanggal_lahir date not null,
  alamat text not null,
  rt text not null check (rt ~ '^0[1-8]$'),               -- PRD+ "01-08"
  rw text not null default '03',
  patokan_rumah text,
  status_tinggal text not null,
  tinggal_bersama text,
  faskes_rujukan text,
  status_jaminan text,
  penyakit_kondisi text,
  tingkat_kondisi text not null check (tingkat_kondisi in ('ringan','sedang','berat')),
  mobilitas text,
  risiko_jatuh text,
  alat_bantu text[] not null default '{}',
  butuh_kesehatan boolean not null default false, ket_kesehatan text,
  butuh_pendampingan boolean not null default false, ket_pendampingan text,
  butuh_sosial boolean not null default false, ket_sosial text,
  butuh_pangan boolean not null default false, ket_pangan text,
  butuh_transportasi boolean not null default false, ket_transportasi text,
  butuh_rumah boolean not null default false, ket_rumah text,
  sumber_pendapatan_utama text,
  sumber_pendapatan_tambahan text,
  rentang_pendapatan text,
  penanggung_biaya text,
  kondisi_ekonomi text,
  status_bansos text,
  prioritas text not null check (prioritas in ('P1','P2','P3','P4')),
  alasan_prioritas text not null check (char_length(btrim(alasan_prioritas)) >= 10), -- PRD+ no. 42
  tanggal_kunjungan_terakhir date,
  pic_relawan_id uuid references public.relawan(id),
  catatan_terbatas text,
  foto_path text,
  tanggal_foto date,
  setuju_didata boolean not null check (setuju_didata),
  setuju_difoto boolean not null default false,
  setuju_kontak boolean not null default false,
  pemberi_persetujuan text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------ kontak_darurat
create table public.kontak_darurat (
  id uuid primary key default gen_random_uuid(),
  lansia_id uuid not null references public.lansia(id) on delete cascade,
  urutan smallint not null check (urutan in (1,2)),
  nama text not null,
  hubungan text not null,
  no_hp text not null check (no_hp ~ '^08[0-9]{8,11}$'),  -- PRD+ rule 8.12
  terverifikasi boolean not null default false,
  unique (lansia_id, urutan)
);

-- ----------------------------------------------------------- kunjungan
create table public.kunjungan (
  id uuid primary key default gen_random_uuid(),
  lansia_id uuid not null references public.lansia(id) on delete cascade,
  tanggal date not null,
  jam time not null,
  jenis text not null check (jenis in ('rutin','tindak_lanjut','antar_berobat','darurat')),
  rencana_kegiatan text[] not null default '{}',
  relawan_1_id uuid not null references public.relawan(id),
  relawan_2_id uuid references public.relawan(id),
  pengingat text[] not null default '{}',
  catatan_relawan text,
  status text not null default 'terjadwal' check (status in ('terjadwal','selesai','dibatalkan')),
  -- laporan
  kehadiran text check (kehadiran in ('bertemu','tidak_di_rumah','ditunda')),
  kondisi text check (kondisi in ('baik','perlu_perhatian','darurat')),
  kegiatan_dilakukan text[] not null default '{}',
  tekanan_darah text,
  gula_darah text,
  kebutuhan_baru text[] not null default '{}',
  rekomendasi_prioritas text check (rekomendasi_prioritas in ('tetap','naikkan','turunkan')),
  foto_path text,
  catatan_laporan text,
  dilaporkan_pada timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint relawan_berbeda check (relawan_2_id is null or relawan_2_id <> relawan_1_id) -- PRD+
);

create index lansia_prioritas_nama_idx on public.lansia (prioritas, nama_lengkap);
create index lansia_rt_idx on public.lansia (rt);
create index kunjungan_tanggal_jam_idx on public.kunjungan (tanggal, jam);
create index kunjungan_lansia_idx on public.kunjungan (lansia_id);           -- FK lookups
create index lansia_pic_relawan_idx on public.lansia (pic_relawan_id);

-- ---------------------------------------------------------- updated_at
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger lansia_updated_at before update on public.lansia
  for each row execute function public.set_updated_at();
create trigger kunjungan_updated_at before update on public.kunjungan
  for each row execute function public.set_updated_at();

-- --------------------------------------------------- v_lansia (rule 8.2)
create view public.v_lansia with (security_invoker = true) as
  select l.*, date_part('year', age(l.tanggal_lahir))::int as usia
  from public.lansia l;

-- -------------------------------------------- access [OWASP A01:2021]
-- RLS on with no policies + no grants: the browser roles (anon,
-- authenticated) cannot reach any row. Only the server, using the secret
-- key (service_role, bypasses RLS), can. Policies per role come with RBAC.
alter table public.relawan enable row level security;
alter table public.lansia enable row level security;
alter table public.kontak_darurat enable row level security;
alter table public.kunjungan enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon, authenticated, public;

-- ------------------------------------------ photo bucket (PRD 2, 9)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto-lansia', 'foto-lansia', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
