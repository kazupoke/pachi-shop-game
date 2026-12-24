/** 見るだけの形。相手に見える画面 */
import { useState } from "react";
import { machine } from "../data/machines";
import { allItems, totalCount } from "../lib/board";
import type { Doc } from "../lib/types";
import { nameOf } from "./Share";
import { Tile } from "./Tile";

export function Body({ doc }: { doc: Doc }) {
  const shop = doc.kind === "shop";
  const [table, setTable] = useState(false);
  const items = allItems(doc);
  const pachinko = items.filter((i) => machine(i.key).pachinko).reduce((n, i) => n + i.count, 0);
  const total = totalCount(doc);
  return (
    <article>
      <div className="sign" data-sign={shop ? doc.color : undefined}>
        <h2>{nameOf(doc)}</h2>
        <p>
          {shop
            ? `${total}台　パチンコ ${pachinko}・スロット ${total - pachinko}`
            : `${items.length}機種${doc.by ? `　${doc.by}` : ""}`}
        </p>
      </div>
      {shop && doc.by && <p className="sub">店長: {doc.by}</p>}
      {doc.note && <p className="note">{doc.note}</p>}
      {shop && items.length > 0 && (
        <div className="look" role="group" aria-label="見え方">
          <button aria-pressed={!table} onClick={() => setTable(false)}>
            画像で見る
          </button>
          <button aria-pressed={table} onClick={() => setTable(true)}>
            機種名と台数で見る
          </button>
        </div>
      )}
      {table ? (
        <MachineTable doc={doc} />
      ) : (
      <div className={shop ? "rows shop" : "rows tier"}>
        {doc.rows
          .map((r, i) => ({ ...r, i }))
          .filter((r) => !shop || r.items.length)
          .map((r) => (
            <section className="row" key={r.i}>
              <h3 className="row-label" data-tone={shop ? undefined : r.i % 8}>
                <span>{r.label || "—"}</span>
                {shop && <small>{r.items.reduce((n, i) => n + i.count, 0)}台</small>}
              </h3>
              <ul className="tiles">
                {r.items.map((i) => (
                  <li className="tile" key={i.key}>
                    <Tile k={i.key} count={shop ? i.count : undefined} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
      )}
      {!items.length && <p className="sub">まだ機種がありません。</p>}
      <p className="sub fine">
        {shop && "仲間内の遊びで作った架空の店です。"}画像の表示元:{" "}
        <a href="https://p-town.dmm.com/machines" target="_blank" rel="noreferrer">
          DMMぱちタウン
        </a>
      </p>
    </article>
  );
}

/** 店の設置機種を、機種名と台数の行で並べる */
function MachineTable({ doc }: { doc: Doc }) {
  return (
    <div className="tables">
      {doc.rows
        .filter((r) => r.items.length)
        .map((r, n) => (
          <table key={n}>
            <caption>
              <span>{r.label || "—"}</span>
              <small>
                {r.items.length}機種　{r.items.reduce((a, i) => a + i.count, 0)}台
              </small>
            </caption>
            <thead>
              <tr>
                <th scope="col">機種名</th>
                <th scope="col">台数</th>
              </tr>
            </thead>
            <tbody>
              {r.items.map((i) => {
                const m = machine(i.key);
                return (
                  <tr key={i.key}>
                    <th scope="row">
                      {m.name}
                      <small>
                        {m.pachinko ? "パチンコ" : "スロット"}
                        {m.maker && `　${m.maker}`}
                      </small>
                    </th>
                    <td>
                      <b>{i.count}</b>台
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
    </div>
  );
}
