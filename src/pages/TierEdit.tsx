import { useState } from "react";
import { Bar } from "../components/Bar";
import { rowTone } from "../components/Bodies";
import { Picker } from "../components/Picker";
import { ShareButton } from "../components/Share";
import { itemInfo } from "../data/machines";
import { back, go } from "../lib/nav";
import { saveDoc } from "../lib/store";
import { place, removeRow, shift, tierKeys, without } from "../lib/tier";
import { LEN, MAX_ROWS, type ItemKey, type TierDoc } from "../lib/types";
import { DeleteButton } from "./View";

export function TierEdit({ doc, picking }: { doc: TierDoc; picking: boolean }) {
  const [picked, setPicked] = useState<ItemKey | null>(null);
  const [editRows, setEditRows] = useState(false);
  const save = (d: TierDoc) => saveDoc(d, true);
  const keys = tierKeys(doc);
  // 何も触っていないときは、まだ決めていない先頭の機種を選んでおく（段を続けて押すだけで分けられる）
  const current = picked && keys.includes(picked) ? picked : (doc.tray[0] ?? null);
  const currentRow = current ? doc.rows.findIndex((r) => r.items.includes(current)) : -1;

  if (picking) {
    const selected = new Set(keys);
    return (
      <Picker
        selected={selected}
        onToggle={(k) => save(selected.has(k) ? without(doc, k) : place(doc, k, null))}
        onClose={() => back("e/" + doc.id)}
      />
    );
  }

  const put = (row: number | null) => {
    if (!current) return;
    save(place(doc, current, row));
    setPicked(row === null ? current : null);
  };
  const chip = (k: ItemKey) => (
    <li key={k}>
      <button className="chip" aria-pressed={k === current} onClick={() => setPicked(k)}>
        {itemInfo(k).name}
      </button>
    </li>
  );

  return (
    <>
      <Bar title="Tier表を直す">
        <ShareButton doc={doc} />
      </Bar>
      <main className={current ? "page with-dock" : "page"}>
        <div className="fields">
          <label>
            題名
            <input
              value={doc.title}
              maxLength={LEN.title}
              placeholder="例: 今年打った台"
              onChange={(e) => save({ ...doc, title: e.target.value })}
            />
          </label>
          <label>
            作った人
            <input value={doc.by} maxLength={LEN.by} placeholder="名前" onChange={(e) => save({ ...doc, by: e.target.value })} />
          </label>
        </div>

        <div className="tier">
          {doc.rows.map((r, i) => (
            <section className="tier-row" key={i}>
              {editRows ? (
                <div className="row-edit" {...rowTone(i)}>
                  <input
                    aria-label={`${i + 1}段目の名前`}
                    value={r.label}
                    maxLength={LEN.label}
                    onChange={(e) =>
                      save({ ...doc, rows: doc.rows.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })
                    }
                  />
                  {doc.rows.length > 1 && <button onClick={() => save(removeRow(doc, i))}>消す</button>}
                </div>
              ) : (
                <h3 {...rowTone(i)}>{r.label || "—"}</h3>
              )}
              <ul>{r.items.map(chip)}</ul>
            </section>
          ))}
        </div>
        <div className="two">
          <button className="btn" aria-pressed={editRows} onClick={() => setEditRows(!editRows)}>
            {editRows ? "段を直し終わった" : "段の名前・数"}
          </button>
          {editRows ? (
            <button
              className="btn"
              disabled={doc.rows.length >= MAX_ROWS}
              onClick={() => save({ ...doc, rows: [...doc.rows, { label: "", items: [] }] })}
            >
              段を足す
            </button>
          ) : (
            <button className="btn main" onClick={() => go(`e/${doc.id}/pick`)}>
              機種を選ぶ
            </button>
          )}
        </div>

        {doc.tray.length > 0 && (
          <section className="tray">
            <h3>まだ決めていない（{doc.tray.length}）</h3>
            <ul>{doc.tray.map(chip)}</ul>
          </section>
        )}
        {!keys.length && <p className="empty">「機種を選ぶ」で台を選ぶと、ここから段に分けられます。</p>}
        <div className="actions">
          <DeleteButton doc={doc} />
        </div>
      </main>

      {current && (
        <footer className="dock">
          <div className="dock-row">
            <b className="grow clip">{itemInfo(current).name}</b>
            {currentRow >= 0 && (
              <>
                <button className="btn small" aria-label="左へ" onClick={() => (save(shift(doc, current, -1)), setPicked(current))}>
                  ←
                </button>
                <button className="btn small" aria-label="右へ" onClick={() => (save(shift(doc, current, 1)), setPicked(current))}>
                  →
                </button>
                <button className="btn small" onClick={() => put(null)}>
                  戻す
                </button>
              </>
            )}
            <button className="btn small" onClick={() => save(without(doc, current))}>
              外す
            </button>
          </div>
          <div className="tones">
            {doc.rows.map((r, i) => (
              <button key={i} {...rowTone(i)} aria-pressed={i === currentRow} onClick={() => put(i)}>
                {r.label || "—"}
              </button>
            ))}
          </div>
        </footer>
      )}
    </>
  );
}
