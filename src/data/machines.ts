import { allItems } from "../lib/board";
import type { Doc, ItemKey } from "../lib/types";
import raw from "./machines.json";
import { getMakerGroup, MAKER_GROUPS } from "./makerGroups";
import old from "./old.json";

/**
 * machines.json: [番号, 名前, メーカー, 導入の年月 YYYYMM, 0=スロット 1=パチンコ, 画像 0/1]
 * - 番号はぱちタウンの機種番号。共有リンクには 1000 + 番号 で入る。勝手に付け替えない
 * - 作り直しは tools/build_machines.py
 */
export interface Machine {
  key: ItemKey;
  name: string;
  maker: string;
  group: string;
  /** YYYYMM。0 は不明 */
  ym: number;
  pachinko: boolean;
  /** 画像の住所。無ければ "" */
  image: string;
  search: string;
}

/** ひらがな・全角・記号・空白の違いを無視して探すための形 */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/[^\p{L}\p{N}ー]/gu, "");
}

const NOW = new Date();
const thisYm = NOW.getFullYear() * 100 + NOW.getMonth() + 1;

export const MACHINES: Machine[] = (raw as [number, string, string, number, number, number][])
  .map(([id, name, maker, ym, pachinko, image]) => ({
    key: String(1000 + id),
    name,
    maker,
    group: getMakerGroup(maker),
    ym,
    pachinko: pachinko === 1,
    image: image
      ? `https://cdn.p-town.dmm.com/machines/${id}/200x0/filters:format(webp):no_upscale()/image.jpg`
      : "",
    search: `${normalize(name)} ${normalize(maker)}`,
  }))
  // 出たばかりの台から古い順。まだ出ていない台は最後に、近い順で
  .sort((a, b) => Number(a.ym > thisYm) - Number(b.ym > thisYm) || (a.ym > thisYm ? a.ym - b.ym : b.ym - a.ym));

const BY_KEY = new Map(MACHINES.map((m) => [m.key, m]));

export function machine(key: ItemKey): Machine {
  const found = BY_KEY.get(key);
  if (found) return found;
  const custom = key[1] === ":";
  return {
    key,
    name: custom ? key.slice(2) : "（わからない機種）",
    maker: "",
    group: "その他",
    ym: 0,
    pachinko: key[0] === "p",
    image: "",
    search: "",
  };
}

/** 最初の版の番号・元のアプリの番号 → 今の番号 */
const OLD = old as [number, string, ItemKey][];
const RENEW = new Map(OLD.map(([n, , key]) => [String(n), key]));
export const KEY_BY_OLD_ID = new Map(OLD.map(([, id, key]) => [id, key]));

export function renewKeys(d: Doc): Doc {
  if (!allItems(d).some((i) => RENEW.has(i.key))) return d;
  const seen = new Set<ItemKey>();
  return {
    ...d,
    rows: d.rows.map((r) => ({
      ...r,
      items: r.items
        .map((i) => ({ ...i, key: RENEW.get(i.key) ?? i.key }))
        .filter((i) => !seen.has(i.key) && !!seen.add(i.key)),
    })),
  };
}

/** これから出る台・先月までに出た台 */
export function freshness(m: Machine): string {
  if (m.ym > thisYm) return "予定";
  return m.ym >= (thisYm % 100 === 1 ? thisYm - 89 : thisYm - 1) ? "新台" : "";
}

export interface Choice {
  id: string;
  test: (m: Machine) => boolean;
}

const thisYear = NOW.getFullYear();
const span = (from: number, to: number, id: string): Choice => ({
  id,
  test: (m) => m.ym >= from * 100 && m.ym < (to + 1) * 100,
});
const YEARS: Choice[] = [
  { id: "新台・予定", test: (m) => freshness(m) !== "" },
  ...Array.from({ length: 6 }, (_, i) => span(thisYear - i, thisYear - i, `${thisYear - i}年`)),
  span(2016, thisYear - 6, `2016〜${thisYear - 6}年`),
  span(2011, 2015, "2011〜15年"),
  span(2006, 2010, "2006〜10年"),
  span(1900, 2005, "2005年まで"),
];
const GROUPS: Choice[] = MAKER_GROUPS.map((g) => ({ id: g, test: (m) => m.group === g }));
const series = (id: string, ...words: string[]): Choice => {
  const keys = words.map(normalize);
  return { id, test: (m) => keys.some((k) => m.search.includes(k)) };
};
const SERIES: Choice[] = [
  series("ジャグラー"),
  series("ハナハナ"),
  series("沖ドキ"),
  series("北斗", "北斗の拳", "北斗無双"),
  series("エヴァ", "エヴァンゲリオン"),
  series("海物語", "海物語"),
  series("牙狼"),
  series("GOD", "ミリオンゴッド", "ハーデス", "アナザーゴッド"),
  series("番長"),
  series("モンキーターン"),
  series("バジリスク"),
  series("まどマギ", "まどか", "マギアレコード"),
  series("リゼロ", "Re:ゼロ", "リゼロ"),
  series("カバネリ"),
  series("からくり", "からくりサーカス"),
  series("東京喰種", "喰種", "グール"),
  series("ガンダム", "ガンダム", "ユニコーン"),
  series("シンフォギア"),
  series("戦国乙女"),
  series("バイオ", "バイオハザード"),
  series("モンハン", "モンスターハンター"),
  series("花の慶次", "慶次"),
  series("仕事人", "必殺仕事人"),
  series("吉宗"),
  series("秘宝伝"),
  series("鬼武者"),
  series("ルパン"),
  series("ガールズ&パンツァー", "ガールズ&パンツァー", "ガルパン"),
  series("ディスクアップ"),
  series("ハナビ", "ハナビ", "花火", "ドンちゃん"),
];
const used = (list: Choice[]) => list.filter((c) => MACHINES.some(c.test));

export const FILTERS = [
  { id: "年代", list: used(YEARS) },
  { id: "メーカー系統", list: used(GROUPS) },
  { id: "シリーズ", list: used(SERIES) },
] as const;
