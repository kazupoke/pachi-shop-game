/** 見るだけの形。相手に見える画面 */
import { itemInfo } from "../data/machines";
import type { ShopDoc, TierDoc } from "../lib/types";
import { nameOf } from "./Share";

export const rowTone = (i: number) => ({ "data-tone": i }) as const;

export function TierBody({ doc }: { doc: TierDoc }) {
  return (
    <article>
      <h2 className="doc-title">{nameOf(doc)}</h2>
      {doc.by && <p className="sub">作った人: {doc.by}</p>}
      <div className="tier">
        {doc.rows.map((r, i) => (
          <section className="tier-row" key={i}>
            <h3 {...rowTone(i)}>{r.label || "—"}</h3>
            <ul>
              {r.items.map((k) => (
                <li className="chip" key={k}>
                  {itemInfo(k).name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}

export const shopTotal = (d: ShopDoc) => d.items.reduce((n, i) => n + i.count, 0);

export function ShopBody({ doc }: { doc: ShopDoc }) {
  const items = doc.items.map((i) => ({ ...i, info: itemInfo(i.key) }));
  const groups = [
    { label: "パチンコ", list: items.filter((i) => i.info.pachinko) },
    { label: "スロット", list: items.filter((i) => !i.info.pachinko) },
  ].filter((g) => g.list.length);
  return (
    <article>
      <div className="sign" data-sign={doc.color}>
        <h2>{nameOf(doc)}</h2>
        <p>
          {doc.items.length} 機種・{shopTotal(doc)} 台
        </p>
      </div>
      {doc.by && <p className="sub">店長: {doc.by}</p>}
      {doc.note && <p className="note">{doc.note}</p>}
      {groups.map((g) => (
        <section key={g.label}>
          <h3 className="group">
            {g.label}
            <small>{g.list.reduce((n, i) => n + i.count, 0)} 台</small>
          </h3>
          <ul className="lineup">
            {[...g.list]
              .sort((a, b) => b.count - a.count)
              .map((i) => (
                <li key={i.key}>
                  <span className="grow">
                    {i.info.name}
                    {i.info.maker && <small>{i.info.maker}</small>}
                  </span>
                  <span className="count">{i.count}台</span>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {!doc.items.length && <p className="sub">まだ機種がありません。</p>}
      <p className="sub fine">仲間内の遊びで作った架空の店です。</p>
    </article>
  );
}
