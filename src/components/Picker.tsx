import { useDeferredValue, useMemo, useState } from "react";
import { GROUPS, ROWS, YEARS, normalize } from "../data/machines";
import { LEN, MAX_ITEMS, type ItemKey } from "../lib/types";

interface Props {
  selected: ReadonlySet<ItemKey>;
  onToggle: (key: ItemKey) => void;
  onClose: () => void;
}

export function Picker({ selected, onToggle, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState(0);
  const [group, setGroup] = useState("");
  const q = useDeferredValue(query);

  const rows = useMemo(() => {
    const words = q.split(/\s+/).map(normalize).filter(Boolean);
    return ROWS.filter(
      (r) =>
        (!year || r.year === year) && (!group || r.group === group) && words.every((w) => r.search.includes(w))
    );
  }, [q, year, group]);

  const custom = query.trim().slice(0, LEN.custom);
  const full = selected.size >= MAX_ITEMS;
  const add = (kind: "s" | "p") => {
    const key = `${kind}:${custom}`;
    if (!selected.has(key)) onToggle(key);
    setQuery("");
  };

  return (
    <main className="picker">
      <div className="picker-head">
        <input
          type="search"
          placeholder="機種名・メーカーで探す"
          aria-label="機種名・メーカーで探す"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="two">
          <select aria-label="導入年" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            <option value={0}>すべての年</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}年
              </option>
            ))}
          </select>
          <select aria-label="メーカー" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">すべてのメーカー</option>
            {GROUPS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
      </div>
      {custom ? (
        <div className="custom">
          <p>一覧に無ければ「{custom}」を自分で足す</p>
          <div className="two">
            <button className="btn" disabled={full} onClick={() => add("p")}>
              パチンコで足す
            </button>
            <button className="btn" disabled={full} onClick={() => add("s")}>
              スロットで足す
            </button>
          </div>
        </div>
      ) : (
        <p className="sub pad">一覧はスロットだけです。パチンコや載っていない機種は、名前を打つと自分で足せます。</p>
      )}
      <ul className="picks">
        {rows.map((r) => {
          const on = selected.has(r.key);
          return (
            <li key={r.key}>
              <button aria-pressed={on} disabled={full && !on} onClick={() => onToggle(r.key)}>
                <span className="tick" aria-hidden />
                <span className="grow">
                  {r.name}
                  <small>
                    {r.maker}
                    {r.year ? `　${r.year}年` : ""}
                  </small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {!rows.length && <p className="sub pad">見つかりませんでした。</p>}
      <footer className="dock dock-row">
        <span className="grow">
          <b>{selected.size}</b> 機種{full && "（ここまで）"}
        </span>
        <button className="btn main" onClick={onClose}>
          選び終わった
        </button>
      </footer>
    </main>
  );
}
