// Semua pilihan dropdown + label Indonesia ada di file ini (PRD bagian 7).
// Pilihan lain ditambahkan di milestone yang memakainya.

export const PRIORITAS = [
  { value: "P1", label: "Sangat Tinggi" },
  { value: "P2", label: "Tinggi" },
  { value: "P3", label: "Sedang" },
  { value: "P4", label: "Pantau Rutin" },
] as const;

export type Prioritas = (typeof PRIORITAS)[number]["value"];

export function prioritasLabel(value: Prioritas): string {
  const item = PRIORITAS.find((p) => p.value === value)!;
  return `${item.value} · ${item.label}`;
}
