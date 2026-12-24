import { Bar } from "../components/Bar";
import { shopTotal } from "../components/Bodies";
import { Picker } from "../components/Picker";
import { nameOf, ShareButton } from "../components/Share";
import { itemInfo } from "../data/machines";
import { back, go } from "../lib/nav";
import { saveDoc } from "../lib/store";
import { LEN, MAX_COUNT, SIGN_COLORS, type ItemKey, type ShopDoc } from "../lib/types";
import { DeleteButton } from "./View";

const SIGN_NAMES = ["赤", "青", "緑", "黄", "紫", "黒"];

export function ShopEdit({ doc, picking }: { doc: ShopDoc; picking: boolean }) {
  const save = (d: ShopDoc) => saveDoc(d, true);
  const drop = (key: ItemKey) => save({ ...doc, items: doc.items.filter((i) => i.key !== key) });
  const setCount = (key: ItemKey, count: number) =>
    save({
      ...doc,
      items: doc.items.map((i) => (i.key === key ? { key, count: Math.min(MAX_COUNT, Math.max(1, count)) } : i)),
    });

  if (picking) {
    const selected = new Set(doc.items.map((i) => i.key));
    return (
      <Picker
        selected={selected}
        onToggle={(k) => (selected.has(k) ? drop(k) : save({ ...doc, items: [...doc.items, { key: k, count: 1 }] }))}
        onClose={() => back("e/" + doc.id)}
      />
    );
  }

  return (
    <>
      <Bar title="店を直す">
        <ShareButton doc={doc} />
      </Bar>
      <main className="page">
        <div className="sign" data-sign={doc.color}>
          <h2>{nameOf(doc)}</h2>
          <p>
            {doc.items.length} 機種・{shopTotal(doc)} 台
          </p>
        </div>
        <div className="fields">
          <label>
            店の名前
            <input
              value={doc.title}
              maxLength={LEN.title}
              placeholder="例: パーラーにとばつ"
              onChange={(e) => save({ ...doc, title: e.target.value })}
            />
          </label>
          <label>
            店長
            <input value={doc.by} maxLength={LEN.by} placeholder="名前" onChange={(e) => save({ ...doc, by: e.target.value })} />
          </label>
        </div>
        <label className="field">
          ひとこと
          <textarea
            rows={2}
            value={doc.note}
            maxLength={LEN.note}
            placeholder="店の売りや決まりなど"
            onChange={(e) => save({ ...doc, note: e.target.value })}
          />
        </label>
        <div className="signs" role="group" aria-label="看板の色">
          {Array.from({ length: SIGN_COLORS }, (_, i) => (
            <button
              key={i}
              data-sign={i}
              aria-label={`看板を${SIGN_NAMES[i]}にする`}
              aria-pressed={doc.color === i}
              onClick={() => save({ ...doc, color: i })}
            />
          ))}
        </div>

        <div className="list-head">
          <h3>置いている機種</h3>
          <button className="btn main" onClick={() => go(`e/${doc.id}/pick`)}>
            機種を選ぶ
          </button>
        </div>
        {doc.items.length ? (
          <ul className="lineup">
            {doc.items.map((i) => {
              const info = itemInfo(i.key);
              return (
                <li key={i.key}>
                  <span className="grow">
                    {info.name}
                    <small>{info.pachinko ? "パチンコ" : info.maker || "スロット"}</small>
                  </span>
                  <span className="stepper">
                    <button
                      aria-label={i.count === 1 ? `${info.name}を外す` : `${info.name}を1台減らす`}
                      onClick={() => (i.count === 1 ? drop(i.key) : setCount(i.key, i.count - 1))}
                    >
                      {i.count === 1 ? "×" : "−"}
                    </button>
                    <input
                      inputMode="numeric"
                      aria-label={`${info.name}の台数`}
                      value={i.count}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        setCount(i.key, Number(e.target.value.normalize("NFKC").replace(/\D/g, "").slice(0, 3)))
                      }
                    />
                    <button
                      aria-label={`${info.name}を1台増やす`}
                      disabled={i.count >= MAX_COUNT}
                      onClick={() => setCount(i.key, i.count + 1)}
                    >
                      ＋
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="empty">「機種を選ぶ」で、置きたい台を選んでください。</p>
        )}
        <div className="actions">
          <DeleteButton doc={doc} />
        </div>
      </main>
    </>
  );
}
