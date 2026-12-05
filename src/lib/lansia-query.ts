import { PRIORITAS, RT, type Prioritas } from "@/lib/options";

/** Filters of the lansia list, kept in the URL (?cari=&p=&rt=&lengkap=belum). */
export type ListFilter = { search?: string; prioritas?: Prioritas; rt?: string; belumLengkap?: true };

type SearchParams = Record<string, string | string[] | undefined>;

const LIST_PATH = "/database/lansia";
const MAX_SEARCH = 100;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const isPrioritas = (v: string | undefined): v is Prioritas => PRIORITAS.some((p) => p.value === v);
const isRt = (v: string | undefined): v is string => RT.some((r) => r.value === v);

/** URL params are user input: only known priorities and RTs become filters. */
export function parseLansiaQuery(params: SearchParams): ListFilter {
  const filter: ListFilter = {};
  const search = first(params.cari)?.trim().slice(0, MAX_SEARCH);
  if (search) filter.search = search;
  const p = first(params.p);
  if (isPrioritas(p)) filter.prioritas = p;
  const rt = first(params.rt);
  if (isRt(rt)) filter.rt = rt;
  if (first(params.lengkap) === "belum") filter.belumLengkap = true;
  return filter;
}

/** List URL for the current filter with some changes applied. */
export function lansiaListHref(current: ListFilter, changes: Partial<ListFilter> = {}): string {
  const next = { ...current, ...changes };
  const params = new URLSearchParams();
  if (next.search) params.set("cari", next.search);
  if (next.prioritas) params.set("p", next.prioritas);
  if (next.rt) params.set("rt", next.rt);
  if (next.belumLengkap) params.set("lengkap", "belum");
  const query = params.toString();
  return query ? `${LIST_PATH}?${query}` : LIST_PATH;
}
