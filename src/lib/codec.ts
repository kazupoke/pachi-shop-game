/**
 * 表・店を短い文字列にして、リンクの # の後ろに入れる。
 * サーバーは無し。# の後ろはサーバーに送られないので、中身は受け取った人にしか見えない。
 *
 * 並び: 版(1) 種類 id 題名 名前 … 機種は番号（可変長の整数）で 1〜2 バイト。
 * 形を変えるときは VERSION を上げ、古い版も読めるようにする（送ったリンクは残り続けるため）。
 */
import {
  LEN,
  MAX_COUNT,
  MAX_ITEMS,
  MAX_ROWS,
  SIGN_COLORS,
  type Doc,
  type Item,
  type ItemKey,
  type Row,
} from "./types.ts";

const VERSION = 2;

class Writer {
  bytes: number[] = [];
  int(n: number) {
    while (n > 127) {
      this.bytes.push((n & 127) | 128);
      n >>>= 7;
    }
    this.bytes.push(n);
  }
  str(s: string) {
    const b = new TextEncoder().encode(s);
    this.int(b.length);
    for (const x of b) this.bytes.push(x);
  }
  item(key: ItemKey) {
    if (key.startsWith("s:") || key.startsWith("p:")) {
      this.int(0);
      this.int(key[0] === "p" ? 1 : 0);
      this.str(key.slice(2));
    } else {
      this.int(Number(key));
    }
  }
}

class Reader {
  private pos = 0;
  private readonly bytes: Uint8Array;
  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }
  int(max: number): number {
    let n = 0;
    for (let shift = 0; shift < 28; shift += 7) {
      if (this.pos >= this.bytes.length) throw new Error("短すぎる");
      const b = this.bytes[this.pos++];
      n |= (b & 127) << shift;
      if (b < 128) {
        if (n > max) throw new Error("大きすぎる");
        return n;
      }
    }
    throw new Error("整数が長すぎる");
  }
  str(maxChars: number): string {
    const len = this.int(maxChars * 4);
    if (this.pos + len > this.bytes.length) throw new Error("短すぎる");
    const s = new TextDecoder("utf-8", { fatal: true }).decode(
      this.bytes.subarray(this.pos, this.pos + len)
    );
    this.pos += len;
    if (s.length > maxChars) throw new Error("長すぎる");
    return s;
  }
  item(): ItemKey {
    const n = this.int(1_000_000);
    if (n > 0) return String(n);
    const kind = this.int(1) === 1 ? "p" : "s";
    return `${kind}:${this.str(LEN.custom)}`;
  }
  end() {
    if (this.pos !== this.bytes.length) throw new Error("余りがある");
  }
}

export function encodeDoc(doc: Doc): string {
  const w = new Writer();
  w.int(VERSION);
  w.int(doc.kind === "tier" ? 0 : 1);
  w.str(doc.id);
  w.str(doc.title);
  w.str(doc.by);
  w.str(doc.note);
  w.int(doc.color);
  w.int(doc.rows.length);
  for (const row of doc.rows) {
    w.str(row.label);
    w.int(row.items.length);
    for (const it of row.items) {
      w.item(it.key);
      if (doc.kind === "shop") w.int(it.count);
    }
  }
  let bin = "";
  for (const b of w.bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 読めないとき（途中で切れた・別の物）は null */
export function decodeDoc(text: string): Doc | null {
  try {
    const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const r = new Reader(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const version = r.int(VERSION);
    if (version < 1) return null;
    const kind = r.int(1) === 0 ? "tier" : "shop";
    const id = r.str(16);
    const title = r.str(LEN.title);
    const by = r.str(LEN.by);
    if (!id) return null;

    const seen = new Set<ItemKey>();
    const readItems = (): Item[] => {
      const items: Item[] = [];
      for (let n = r.int(MAX_ITEMS); n > 0; n--) {
        const key = r.item();
        const count = kind === "shop" ? Math.max(1, r.int(MAX_COUNT)) : 1;
        if (!seen.has(key)) items.push({ key, count });
        seen.add(key);
      }
      return items;
    };

    // 版 1（2026-12-25 の最初の版）は、Tier 表にひとことと色が無く、店にコーナーが無い
    const plain = version === 1 && kind === "tier";
    const note = plain ? "" : r.str(LEN.note);
    const color = plain ? 0 : r.int(SIGN_COLORS - 1);
    const rows: Row[] = [];
    if (version === 1 && kind === "shop") rows.push({ label: "置いている台", items: readItems() });
    else for (let n = r.int(MAX_ROWS); n > 0; n--) rows.push({ label: r.str(LEN.label), items: readItems() });
    r.end();
    return { kind, id, title, by, note, color, rows };
  } catch {
    return null;
  }
}
