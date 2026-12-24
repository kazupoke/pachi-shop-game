import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { decodeDoc, encodeDoc } from "../src/lib/codec.ts";
import { place, removeRow, shift, tierKeys, without } from "../src/lib/tier.ts";
import type { ShopDoc, TierDoc } from "../src/lib/types.ts";

const machines = JSON.parse(readFileSync(new URL("../src/data/machines.json", import.meta.url), "utf8"));
const tier: TierDoc = {
  kind: "tier", id: "abc12345", title: "2026年 本気のTier表🎰", by: "にと",
  rows: [{ label: "S", items: ["1", "300", "p:大海物語"] }, { label: "神", items: [] }, { label: "A", items: ["s:自作台"] }],
  tray: [],
};
const shop: ShopDoc = {
  kind: "shop", id: "zzz", title: "店", by: "", note: "改行\nあり", color: 5,
  items: [{ key: "551", count: 999 }, { key: "p:海", count: 1 }],
};

test("表・店が元に戻る", () => {
  assert.deepEqual(decodeDoc(encodeDoc(tier)), tier);
  assert.deepEqual(decodeDoc(encodeDoc(shop)), shop);
});
test("まだ決めていない機種はリンクに入れない", () => {
  assert.deepEqual((decodeDoc(encodeDoc({ ...tier, tray: ["9"] })) as TierDoc).tray, []);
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
  const items = machines.slice(-100).map((m: { n: number }) => ({ key: String(m.n), count: 20 }));
  assert.ok(encodeDoc({ ...shop, items }).length < 500);
});
test("機種の番号は 1 以上で重ならない", () => {
  const ns = machines.map((m: { n: number }) => m.n);
  assert.equal(new Set(ns).size, ns.length);
  assert.ok(ns.every((n: number) => Number.isInteger(n) && n > 0));
});
test("段の出し入れで機種が増えも減りもしない", () => {
  let d = place(tier, "1", 2);
  assert.deepEqual(d.rows[2].items, ["s:自作台", "1"]);
  d = shift(d, "1", -1);
  assert.deepEqual(d.rows[2].items, ["1", "s:自作台"]);
  assert.deepEqual(shift(d, "1", -1), d);
  d = removeRow(d, 2);
  assert.deepEqual(d.tray, ["1", "s:自作台"]);
  assert.deepEqual([...tierKeys(d)].sort(), [...tierKeys(tier)].sort());
  assert.ok(!tierKeys(without(d, "1")).includes("1"));
});
