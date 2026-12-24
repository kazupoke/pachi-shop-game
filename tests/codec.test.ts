import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as board from "../src/lib/board.ts";
import { decodeDoc, encodeDoc } from "../src/lib/codec.ts";
import type { Doc } from "../src/lib/types.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), "utf8"));
const machines: [number, string, string, number, number, number][] = read("machines.json");
const one = (...keys: string[]) => keys.map((key) => ({ key, count: 1 }));
const tier: Doc = {
  kind: "tier", id: "abc12345", title: "2026年 本気のTier表🎰", by: "にと", note: "", color: 0,
  rows: [{ label: "S", items: one("6100", "1300", "p:大海物語") }, { label: "神", items: [] }, { label: "A", items: one("s:自作台") }],
};
const shop: Doc = {
  kind: "shop", id: "zzz", title: "店", by: "", note: "改行\nあり", color: 5,
  rows: [{ label: "甘デジ", items: [{ key: "6186", count: 999 }] }, { label: "", items: one("p:海") }],
};

test("表・店が元に戻る", () => {
  assert.deepEqual(decodeDoc(encodeDoc(tier)), tier);
  assert.deepEqual(decodeDoc(encodeDoc(shop)), shop);
});
test("最初の版で送ったリンクも読める", () => {
  // 2026-12-25 に公開した版で実際に作ったリンク
  const s = decodeDoc("AQEIMXFnMTFna2cP5YWs6ZaL44Gu56K66KqNAAAAAQEB");
  assert.equal(s?.title, "公開の確認");
  assert.deepEqual(s?.rows, [{ label: "置いている台", items: one("1") }]);
  const t = decodeDoc("AQAIN3lybjgxMDEP5YWs6ZaL44Gu56K66KqNAAUBUwEBAUEAAUIAAUMAAUQA");
  assert.deepEqual(t?.rows.map((r) => r.label), ["S", "A", "B", "C", "D"]);
  assert.deepEqual(t?.rows[0].items, one("1"));
});
test("途中で切れた・余分が付いた・でたらめは null", () => {
  for (const d of [tier, shop]) {
    const s = encodeDoc(d);
    for (let i = 0; i < s.length; i++) assert.equal(decodeDoc(s.slice(0, i)), null, `${i} 文字`);
    assert.equal(decodeDoc(s + "AAAA"), null);
  }
  for (const s of ["", "%%%", "あ", "AAAAAAAA", "_____w"]) assert.equal(decodeDoc(s), null);
});
test("100 機種の店でもリンクは短い（Discord の 2000 字に収まる）", () => {
  const items = machines.slice(0, 100).map((m) => ({ key: String(1000 + m[0]), count: 20 }));
  assert.ok(encodeDoc({ ...shop, rows: [{ label: "全部", items }] }).length < 600);
});
test("機種の一覧が正しい形", () => {
  assert.equal(new Set(machines.map((m) => m[0])).size, machines.length);
  for (const [id, name, maker, ym] of machines) {
    assert.ok(Number.isInteger(id) && id > 0 && name && maker, String(id));
    assert.ok(ym === 0 || (ym > 195000 && ym % 100 >= 1 && ym % 100 <= 12), `${id} ${ym}`);
  }
});
test("最初の版の番号は、全部どこかの機種か名前に読み替えられる", () => {
  const keys = new Set(machines.map((m) => String(1000 + m[0])));
  const old: [number, string, string][] = read("old.json");
  assert.equal(old.length, 544);
  for (const [n, , key] of old) assert.ok(keys.has(key) || key.startsWith("s:"), `${n} ${key}`);
});
test("置く・動かす・段を消すで、機種も台数も増減しない", () => {
  const all = (d: Doc) => board.allItems(d).map((i) => `${i.key}x${i.count}`).sort();
  let d = board.put(shop, "6186", 1, 1);
  assert.deepEqual(d.rows[1].items.map((i) => i.key), ["p:海", "6186"]);
  assert.deepEqual(all(d), all(shop));
  d = board.put(d, "6186", 1, 0);
  assert.deepEqual(d.rows[1].items.map((i) => i.key), ["6186", "p:海"]);
  assert.equal(d.rows[1].items[0].count, 999);
  d = board.removeRow(board.moveRow(d, 1, -1), 0);
  assert.equal(d.rows.length, 1);
  assert.deepEqual(all(d), all(shop));
  assert.equal(board.removeRow(d, 0), d);
  assert.equal(board.put(d, "9", 5), d);
  assert.equal(board.allItems(board.remove(d, "p:海")).length, 1);
});
