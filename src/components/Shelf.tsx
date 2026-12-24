/** 機種の棚。画像を並べ、年代・メーカー系統・シリーズで絞る。押すと置く、長押しで引っ張る */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { FILTERS, MACHINES, normalize } from "../data/machines";
import { LEN, type ItemKey } from "../lib/types";
import { Tile } from "./Tile";

interface Props {
  counts: ReadonlyMap<ItemKey, number>;
  full: boolean;
  wide: boolean;
  setWide: (v: boolean) => void;
  onTap: (key: ItemKey) => void;
}

const KINDS = ["すべて", "パチンコ", "スロット"] as const;
const PAGE = 60;

export function Shelf({ counts, full, wide, setWide, onTap }: Props) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("すべて");
  const [tab, setTab] = useState(0);
  const [chosen, setChosen] = useState<(string | null)[]>([null, null, null]);
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(query);
  const list = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);

  const found = useMemo(() => {
    const words = q.split(/\s+/).map(normalize).filter(Boolean);
    const tests = FILTERS.map((f, i) => f.list.find((c) => c.id === chosen[i])?.test).filter((t) => !!t);
    return MACHINES.filter(
      (m) =>
        (kind === "すべて" || m.pachinko === (kind === "パチンコ")) &&
        tests.every((t) => t(m)) &&
        words.every((w) => m.search.includes(w))
    );
  }, [q, kind, chosen]);

  useEffect(() => {
    setLimit(PAGE);
    list.current?.scrollTo(0, 0);
  }, [found]);

  const rest = found.length > limit;
  useEffect(() => {
    if (!rest || !more.current) return;
    const watch = new IntersectionObserver(
      (e) => e.some((x) => x.isIntersecting) && setLimit((n) => n + PAGE),
      { root: list.current, rootMargin: "400px" }
    );
    watch.observe(more.current);
    return () => watch.disconnect();
  }, [rest, limit]);

  const choose = (id: string) => setChosen(chosen.map((c, i) => (i === tab ? (c === id ? null : id) : c)));
  const custom = query.trim().slice(0, LEN.custom);
  const addCustom = (k: "s" | "p") => {
    onTap(`${k}:${custom}`);
    setQuery("");
  };
  const narrowed = chosen.some(Boolean) || kind !== "すべて" || !!query;

  return (
    <section className="shelf" data-shelf aria-label="機種の棚">
      <div className="shelf-head">
        <div className="shelf-line">
          <input
            type="search"
            placeholder="機種名で探す"
            aria-label="機種名で探す"
            value={query}
            onFocus={() => setWide(true)}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="seg" role="group" aria-label="種類">
            {KINDS.map((k) => (
              <button key={k} aria-pressed={kind === k} aria-label={k} onClick={() => setKind(k)}>
                {{ すべて: "全部", パチンコ: "パチ", スロット: "スロ" }[k]}
              </button>
            ))}
          </div>
        </div>
        <div className="shelf-line">
          <div className="tabs" role="group" aria-label="絞り方">
            {FILTERS.map((f, i) => (
              <button key={f.id} aria-pressed={tab === i} onClick={() => setTab(i)}>
                {chosen[i] ?? f.id}
                {chosen[i] && <i aria-hidden />}
              </button>
            ))}
          </div>
          <button className="btn small shelf-size" onClick={() => setWide(!wide)}>
            {wide ? "棚を縮める" : "棚を広げる"}
          </button>
        </div>
        <div className="chips" key={tab}>
          {FILTERS[tab].list.map((c) => (
            <button key={c.id} aria-pressed={chosen[tab] === c.id} onClick={() => choose(c.id)}>
              {c.id}
            </button>
          ))}
        </div>
      </div>
      <div className="shelf-list" ref={list}>
        <p className="hits">
          {found.length}機種
          {narrowed && (
            <button
              className="link"
              onClick={() => {
                setChosen([null, null, null]);
                setKind("すべて");
                setQuery("");
              }}
            >
              絞り込みを解除
            </button>
          )}
        </p>
        <ul className="tiles">
          {found.slice(0, limit).map((m) => {
            const n = counts.get(m.key) ?? 0;
            return (
              <li key={m.key}>
                <button className="tile" data-key={m.key} data-on={n > 0} disabled={full && !n} onClick={() => onTap(m.key)}>
                  <Tile k={m.key} count={n > 1 ? n : undefined} fresh />
                  {n > 0 && <span className="on">置いた</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {rest && <div ref={more} className="more" />}
        {custom && !rest && (
          <div className="custom">
            <p>無ければ「{custom}」を自分で足す（画像なし）</p>
            <div className="two">
              <button className="btn small" disabled={full} onClick={() => addCustom("p")}>
                パチンコで足す
              </button>
              <button className="btn small" disabled={full} onClick={() => addCustom("s")}>
                スロットで足す
              </button>
            </div>
          </div>
        )}
        {!found.length && !custom && <p className="sub pad">当てはまる機種がありません。</p>}
      </div>
    </section>
  );
}
