import type { ItemKey, TierDoc } from "./types.ts";

export const tierKeys = (d: TierDoc): ItemKey[] => [...d.rows.flatMap((r) => r.items), ...d.tray];

/** 機種を外す */
export function without(d: TierDoc, key: ItemKey): TierDoc {
  return {
    ...d,
    rows: d.rows.map((r) => ({ ...r, items: r.items.filter((k) => k !== key) })),
    tray: d.tray.filter((k) => k !== key),
  };
}

/** 段の末尾に入れる（row = null なら「まだ決めていない」に戻す） */
export function place(d: TierDoc, key: ItemKey, row: number | null): TierDoc {
  const base = without(d, key);
  if (row === null) return { ...base, tray: [...base.tray, key] };
  return {
    ...base,
    rows: base.rows.map((r, i) => (i === row ? { ...r, items: [...r.items, key] } : r)),
  };
}

/** 段の中で 1 つ左右に動かす */
export function shift(d: TierDoc, key: ItemKey, by: -1 | 1): TierDoc {
  return {
    ...d,
    rows: d.rows.map((r) => {
      const i = r.items.indexOf(key);
      const j = i + by;
      if (i < 0 || j < 0 || j >= r.items.length) return r;
      const items = [...r.items];
      [items[i], items[j]] = [items[j], items[i]];
      return { ...r, items };
    }),
  };
}

/** 段を消す。中の機種は「まだ決めていない」に戻す */
export function removeRow(d: TierDoc, row: number): TierDoc {
  return {
    ...d,
    rows: d.rows.filter((_, i) => i !== row),
    tray: [...d.tray, ...d.rows[row].items],
  };
}
