import { Fragment, useMemo, useRef, useState } from "react";
import { Shelf } from "../components/Shelf";
import { Picture, Tile } from "../components/Tile";
import { machine } from "../data/machines";
import * as board from "../lib/board";
import { encodeDoc } from "../lib/codec";
import { useDrag, type Over } from "../lib/drag";
import { go } from "../lib/nav";
import { saveDoc } from "../lib/store";
import { LEN, MAX_COUNT, MAX_ITEMS, MAX_ROWS, SIGN_COLORS, type Doc, type ItemKey } from "../lib/types";
import { DeleteButton } from "./View";

const SIGN_NAMES = ["赤", "青", "緑", "黄", "紫", "黒"];
type Selected = { key: ItemKey } | { row: number } | null;

export function Edit({ doc }: { doc: Doc }) {
  const shop = doc.kind === "shop";
  const rowName = shop ? "コーナー" : "段";
  /** 棚を押したときに入る段。店は、選ぶまでは種類で自動 */
  const [target, setTarget] = useState<number | null>(shop ? null : 0);
  const [selected, setSelected] = useState<Selected>(null);
  const [wide, setWide] = useState(false);
  const [notice, setNotice] = useState("");
  const past = useRef<Doc[]>([]);

  const change = (next: Doc) => {
    if (next === doc) return;
    past.current = [...past.current.slice(-29), doc];
    setNotice("");
    saveDoc(next, true);
  };
  /** 文字を打つ所は 1 字ずつ「戻す」に積まない */
  const type = (next: Doc) => saveDoc(next, true);
  const undo = () => {
    const last = past.current.pop();
    if (!last) return;
    setSelected(null);
    setNotice("");
    if (target !== null && target >= last.rows.length) setTarget(shop ? null : 0);
    saveDoc({ ...last, title: doc.title, by: doc.by, note: doc.note }, true);
  };

  const autoRow = (key: ItemKey) => {
    if (target !== null && doc.rows[target]) return target;
    const word = machine(key).pachinko ? "パチンコ" : "スロット";
    return Math.max(0, doc.rows.findIndex((r) => r.label.includes(word)));
  };
  const tapShelf = (key: ItemKey) => {
    const at = board.rowOf(doc, key);
    if (at < 0) change(board.put(doc, key, autoRow(key)));
    if (at >= 0 || !shop) setWide(false);
    if (at >= 0) setSelected({ key });
  };

  const { held, over, ghost } = useDrag({
    onStart: () => {
      setWide(false);
      setSelected(null);
    },
    onDrop: (key: ItemKey, to: Over, fromBoard: boolean) => {
      if (to === "shelf") {
        if (fromBoard) change(board.remove(doc, key));
      } else if (to) change(board.put(doc, key, to.row, to.index));
    },
  });

  const counts = useMemo(() => new Map(board.allItems(doc).map((i) => [i.key, i.count])), [doc]);
  const item = selected && "key" in selected ? board.allItems(doc).find((i) => i.key === selected.key) : undefined;
  const removeRow = (i: number) => {
    const { label, items } = doc.rows[i];
    const to = doc.rows[i > 0 ? i - 1 : 1];
    change(board.removeRow(doc, i));
    setSelected(null);
    setTarget(shop ? null : 0);
    setNotice(
      `「${label || "名前なし"}」を消しました。` +
        (items.length ? `中の${items.length}機種は「${to.label || "名前なし"}」へ移しました。` : "") +
        "「1つ戻す」で元に戻せます。"
    );
  };
  const row = selected && "row" in selected && doc.rows[selected.row] ? selected.row : -1;

  return (
    <div className={`edit${wide ? " wide" : ""}${held ? " dragging" : ""}${item || row >= 0 ? " chosen" : ""}`}>
      <header className="bar">
        <a href="#/" className="bar-back">
          一覧
        </a>
        <button className="btn small" disabled={!past.current.length} onClick={undo}>
          1つ戻す
        </button>
        <div className="bar-right">
          <button className="btn main" disabled={!board.allItems(doc).length} onClick={() => go("v/" + encodeDoc(doc))}>
            確定
          </button>
        </div>
      </header>

      <main className="board" data-scroll>
        <div className="sign" data-sign={shop ? doc.color : undefined}>
          <input
            aria-label={shop ? "店の名前" : "題名"}
            value={doc.title}
            maxLength={LEN.title}
            placeholder={shop ? "店の名前を入れる" : "Tier表の題名を入れる"}
            onChange={(e) => type({ ...doc, title: e.target.value })}
          />
          <p>
            {shop && `${board.totalCount(doc)}台　`}
            {counts.size}機種
          </p>
        </div>

        <div className={shop ? "rows shop" : "rows tier"}>
          {doc.rows.map((r, i) => {
            const spot = over && over !== "shelf" && over.row === i ? over.index : -1;
            let n = 0;
            return (
              <section className="row" key={i} data-row={i} data-target={target === i} data-over={spot >= 0}>
                <div className="row-head">
                <button
                  className="row-label"
                  data-tone={shop ? undefined : i % 8}
                  aria-label={`${r.label || "名前なし"}の${rowName}を選ぶ`}
                  aria-pressed={row === i}
                  onClick={() => {
                    setTarget(i);
                    setSelected(target === i ? { row: i } : null);
                  }}
                >
                  <span>{r.label || "—"}</span>
                  {!shop && target === i && <small>変更・消す</small>}
                  {shop && <small>{r.items.reduce((a, x) => a + x.count, 0)}台</small>}
                </button>
                {shop && (
                  <>
                    <button
                      className="btn small"
                      aria-label={`${r.label || "名前なし"}の名前と並びを変える`}
                      onClick={() => {
                        setTarget(i);
                        setSelected({ row: i });
                      }}
                    >
                      変更
                    </button>
                    <button
                      className="btn small danger"
                      aria-label={`${r.label || "名前なし"}を消す`}
                      disabled={doc.rows.length < 2}
                      onClick={() => removeRow(i)}
                    >
                      消す
                    </button>
                  </>
                )}
                </div>
                <ul className="tiles">
                  {r.items.map((x) => {
                    const mark = x.key !== held && n++ === spot;
                    return (
                      <Fragment key={x.key}>
                        {mark && <li className="spot" aria-hidden />}
                        <li>
                          <button
                            className="tile"
                            data-key={x.key}
                            data-held={x.key === held}
                            aria-pressed={item?.key === x.key}
                            onClick={() => setSelected(item?.key === x.key ? null : { key: x.key })}
                          >
                            <Tile k={x.key} count={shop ? x.count : undefined} />
                          </button>
                        </li>
                      </Fragment>
                    );
                  })}
                  {spot >= 0 && spot >= n && <li className="spot" aria-hidden />}
                  {!r.items.length && spot < 0 && <li className="hint">ここへ引っ張って置く</li>}
                </ul>
              </section>
            );
          })}
        </div>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <button
          className="btn wide-btn"
          disabled={doc.rows.length >= MAX_ROWS}
          onClick={() => {
            change(board.addRow(doc));
            setTarget(doc.rows.length);
            setSelected({ row: doc.rows.length });
          }}
        >
          {rowName}を足す
        </button>

        <details className="more-info">
          <summary>{shop ? "店長・ひとこと・看板の色" : "作った人・ひとこと"}</summary>
          <label>
            {shop ? "店長" : "作った人"}
            <input value={doc.by} maxLength={LEN.by} onChange={(e) => type({ ...doc, by: e.target.value })} />
          </label>
          <label>
            ひとこと
            <textarea rows={2} value={doc.note} maxLength={LEN.note} onChange={(e) => type({ ...doc, note: e.target.value })} />
          </label>
          {shop && (
            <div className="signs" role="group" aria-label="看板の色">
              {Array.from({ length: SIGN_COLORS }, (_, i) => (
                <button
                  key={i}
                  data-sign={i}
                  aria-label={`看板を${SIGN_NAMES[i]}にする`}
                  aria-pressed={doc.color === i}
                  onClick={() => change({ ...doc, color: i })}
                />
              ))}
            </div>
          )}
          <DeleteButton doc={doc} />
        </details>
      </main>

      {item && (
        <section className="tray" aria-label={`${machine(item.key).name}の操作`}>
          <div className="tray-head">
            <Picture k={item.key} />
            <span className="grow">
              <b>{machine(item.key).name}</b>
              <small>
                {machine(item.key).maker}
                {machine(item.key).ym > 0 && `　${Math.floor(machine(item.key).ym / 100)}年${machine(item.key).ym % 100}月`}
              </small>
            </span>
            <button className="btn small danger" onClick={() => (change(board.remove(doc, item.key)), setSelected(null))}>
              外す
            </button>
            <button className="btn small" onClick={() => setSelected(null)}>
              閉じる
            </button>
          </div>
          {shop && (
            <div className="stepper">
              {[-10, -1].map((n) => (
                <button key={n} disabled={item.count <= 1} onClick={() => change(board.setCount(doc, item.key, item.count + n))}>
                  {n}
                </button>
              ))}
              <input
                inputMode="numeric"
                aria-label="台数"
                value={item.count}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  type(board.setCount(doc, item.key, Number(e.target.value.normalize("NFKC").replace(/\D/g, "").slice(0, 3))))
                }
              />
              {[1, 10].map((n) => (
                <button key={n} disabled={item.count >= MAX_COUNT} onClick={() => change(board.setCount(doc, item.key, item.count + n))}>
                  +{n}
                </button>
              ))}
            </div>
          )}
          <div className="to-rows">
            {doc.rows.map((r, i) => (
              <button
                key={i}
                data-tone={shop ? undefined : i % 8}
                aria-pressed={board.rowOf(doc, item.key) === i}
                onClick={() => change(board.put(doc, item.key, i))}
              >
                {r.label || "—"}
              </button>
            ))}
          </div>
        </section>
      )}
      {row >= 0 && (
        <section className="tray" aria-label={`${rowName}の操作`}>
          <div className="tray-head">
            <input
              aria-label={`${rowName}の名前`}
              value={doc.rows[row].label}
              maxLength={LEN.label}
              placeholder={shop ? "例: ジャグラーコーナー" : "例: 神"}
              onChange={(e) => type(board.renameRow(doc, row, e.target.value))}
            />
            <button className="btn small" onClick={() => setSelected(null)}>
              閉じる
            </button>
          </div>
          <div className="three">
            {([-1, 1] as const).map((by) => (
              <button
                key={by}
                className="btn small"
                disabled={!doc.rows[row + by]}
                onClick={() => {
                  change(board.moveRow(doc, row, by));
                  setSelected({ row: row + by });
                  setTarget(row + by);
                }}
              >
                {by < 0 ? "上へ" : "下へ"}
              </button>
            ))}
            <button
              className="btn small danger"
              disabled={doc.rows.length < 2}
              onClick={() => removeRow(row)}
            >
              {rowName}を消す
            </button>
          </div>
        </section>
      )}

      {/* 選んでいる間は棚の場所に操作欄を出す（盤面の位置を動かさない）。絞り込みを忘れないよう、棚は隠すだけ */}
      <Shelf counts={counts} full={counts.size >= MAX_ITEMS} wide={wide} setWide={setWide} onTap={tapShelf} />

      {held && (
        <div className="ghost" ref={ghost} aria-hidden>
          <Picture k={held} />
          {over === "shelf" && counts.has(held) && <b>外す</b>}
        </div>
      )}
    </div>
  );
}
