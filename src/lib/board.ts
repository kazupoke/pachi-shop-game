/** 盤面（段・コーナーと、その中の機種）を変える計算。元の値は書き換えない */
import { MAX_COUNT, MAX_ITEMS, MAX_ROWS, type Doc, type Item, type ItemKey } from "./types.ts";

export const allItems = (d: Doc): Item[] => d.rows.flatMap((r) => r.items);
export const totalCount = (d: Doc) => allItems(d).reduce((n, i) => n + i.count, 0);
export const rowOf = (d: Doc, key: ItemKey) => d.rows.findIndex((r) => r.items.some((i) => i.key === key));

const mapRows = (d: Doc, f: (items: Item[], row: number) => Item[]): Doc => ({
  ...d,
  rows: d.rows.map((r, i) => ({ ...r, items: f(r.items, i) })),
});

export const remove = (d: Doc, key: ItemKey): Doc => mapRows(d, (items) => items.filter((i) => i.key !== key));

/** 置く・動かす。index は「その機種を抜いた後の並び」での位置。同じ機種は 1 か所だけで、台数は引き継ぐ */
export function put(d: Doc, key: ItemKey, row: number, index = Infinity): Doc {
  if (!d.rows[row]) return d;
  const had = allItems(d).find((i) => i.key === key);
  if (!had && allItems(d).length >= MAX_ITEMS) return d;
  return mapRows(remove(d, key), (items, i) =>
    i === row ? [...items.slice(0, index), had ?? { key, count: 1 }, ...items.slice(index)] : items
  );
}

export const setCount = (d: Doc, key: ItemKey, count: number): Doc =>
  mapRows(d, (items) =>
    items.map((i) => (i.key === key ? { key, count: Math.min(MAX_COUNT, Math.max(1, Math.floor(count) || 1)) } : i))
  );

export const addRow = (d: Doc, label = ""): Doc =>
  d.rows.length >= MAX_ROWS ? d : { ...d, rows: [...d.rows, { label, items: [] }] };

export const renameRow = (d: Doc, row: number, label: string): Doc => ({
  ...d,
  rows: d.rows.map((r, i) => (i === row ? { ...r, label } : r)),
});

/** 段を消す。中の機種は隣の段へ移す（最後の 1 段は消せない） */
export function removeRow(d: Doc, row: number): Doc {
  if (d.rows.length < 2) return d;
  const to = row > 0 ? row - 1 : 1;
  const moved = d.rows[row].items;
  return {
    ...d,
    rows: d.rows
      .map((r, i) => (i === to ? { ...r, items: [...r.items, ...moved] } : r))
      .filter((_, i) => i !== row),
  };
}

export function moveRow(d: Doc, row: number, by: -1 | 1): Doc {
  const to = row + by;
  if (!d.rows[row] || !d.rows[to]) return d;
  const rows = [...d.rows];
  [rows[row], rows[to]] = [rows[to], rows[row]];
  return { ...d, rows };
}
