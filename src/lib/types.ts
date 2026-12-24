/**
 * 機種の指し方（ItemKey）
 * - "12"        … machines.json の番号 12
 * - "s:名前"    … 自分で足したスロット
 * - "p:名前"    … 自分で足したパチンコ
 */
export type ItemKey = string;

interface DocBase {
  id: string;
  title: string;
  /** 作った人の名前 */
  by: string;
}

export interface TierRow {
  label: string;
  items: ItemKey[];
}

export interface TierDoc extends DocBase {
  kind: "tier";
  rows: TierRow[];
  /** 選んだだけで、まだ段に入れていない機種（リンクには入れない） */
  tray: ItemKey[];
}

export interface ShopItem {
  key: ItemKey;
  count: number;
}

export interface ShopDoc extends DocBase {
  kind: "shop";
  note: string;
  /** 看板の色の番号 */
  color: number;
  items: ShopItem[];
}

export type Doc = TierDoc | ShopDoc;

export const MAX_ITEMS = 300;
export const MAX_COUNT = 999;
export const MAX_ROWS = 8;
export const SIGN_COLORS = 6;
export const LEN = { title: 40, by: 20, note: 200, label: 8, custom: 40 } as const;
