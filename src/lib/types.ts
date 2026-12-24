/**
 * 機種の指し方（ItemKey）
 * - "6100"      … 1000 + ぱちタウンの機種番号（machines.json）。999 以下は最初の版の番号で、開くときに読み替える
 * - "s:名前"    … 自分で足したスロット
 * - "p:名前"    … 自分で足したパチンコ
 */
export type ItemKey = string;

export interface Item {
  key: ItemKey;
  /** 台数。Tier 表では使わない（1） */
  count: number;
}

/** Tier 表の段、店のコーナー */
export interface Row {
  label: string;
  items: Item[];
}

export interface Doc {
  kind: "tier" | "shop";
  id: string;
  title: string;
  /** 作った人の名前 */
  by: string;
  note: string;
  /** 看板の色の番号（店だけ） */
  color: number;
  rows: Row[];
}

export const MAX_ITEMS = 300;
export const MAX_COUNT = 999;
export const MAX_ROWS = 12;
export const SIGN_COLORS = 6;
export const LEN = { title: 40, by: 20, note: 200, label: 16, custom: 40 } as const;
