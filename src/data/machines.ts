import raw from "./machines.json";
import { getMakerGroup } from "./makerGroups";
import type { ItemKey } from "../lib/types";

/**
 * machines.json の決まり
 * - n は共有リンクに入る番号。一度付けた番号は変えない・使い回さない。足すときは最大の次から
 * - 入れるのは機種名・メーカー・導入年だけ（画像・説明文・人気などは入れない）
 * - year が 0 は「確かめていない」
 */
export interface Machine {
  n: number;
  id: string;
  name: string;
  maker: string;
  year: number;
}

export const MACHINES: Machine[] = raw;
const BY_N = new Map(MACHINES.map((m) => [String(m.n), m]));
/** 前の版（ライトモード）で保存した店を引き継ぐため */
export const KEY_BY_OLD_ID = new Map(MACHINES.map((m) => [m.id, String(m.n)]));

export interface ItemInfo {
  name: string;
  maker: string;
  pachinko: boolean;
}

export function itemInfo(key: ItemKey): ItemInfo {
  if (key.startsWith("s:") || key.startsWith("p:"))
    return { name: key.slice(2), maker: "", pachinko: key[0] === "p" };
  const m = BY_N.get(key);
  return { name: m?.name ?? "（わからない機種）", maker: m?.maker ?? "", pachinko: false };
}

/** ひらがな・全角・記号・空白の違いを無視して探すための形 */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[^\p{L}\p{N}ー]/gu, "");
}

export interface Row extends Machine {
  key: ItemKey;
  group: string;
  search: string;
}

export const ROWS: Row[] = MACHINES.map((m) => ({
  ...m,
  key: String(m.n),
  group: getMakerGroup(m.maker),
  search: normalize(m.name) + " " + normalize(m.maker),
}));
export const YEARS = [...new Set(MACHINES.map((m) => m.year))].filter(Boolean).sort((a, b) => b - a);
export const GROUPS = [...new Set(ROWS.map((r) => r.group))];
