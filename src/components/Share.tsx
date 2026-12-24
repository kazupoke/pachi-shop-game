import { useRef, useState } from "react";
import { encodeDoc } from "../lib/codec";
import type { Doc } from "../lib/types";

export const nameOf = (d: Doc) => d.title || (d.kind === "tier" ? "名前のないTier表" : "名前のない店");

/** 確定した中身のリンクを送るためのボタン。中身はリンクの文字そのものなので、後から変わらない */
export function SharePanel({ doc, lead }: { doc: Doc; lead: string }) {
  const urlRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const base = location.origin + import.meta.env.BASE_URL;
  const hash = "#/v/" + encodeDoc(doc);
  const url = base + hash;
  const text = `${nameOf(doc)}${doc.by ? `（${doc.by}）` : ""}`;
  // LINE の中のブラウザは保存場所が別なので、いつものブラウザで開いてもらう
  const line =
    "https://line.me/R/share?text=" + encodeURIComponent(`${text}\n${base}?openExternalBrowser=1${hash}`);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("コピーしました。");
    } catch {
      urlRef.current?.select();
      setMessage("自動でコピーできませんでした。上のリンクを長押しでコピーしてください。");
    }
  };

  return (
    <section className="share" aria-label="リンクを送る">
      <p>{lead}</p>
      <input ref={urlRef} className="url" readOnly value={url} aria-label="リンク" onFocus={(e) => e.target.select()} />
      <div className="share-buttons">
        <button className="btn main" onClick={copy}>
          リンクをコピー
        </button>
        <a className="btn" href={line} target="_blank" rel="noreferrer">
          LINE で送る
        </a>
        {"share" in navigator && (
          <button className="btn" onClick={() => navigator.share({ title: text, url }).catch(() => {})}>
            ほかで送る
          </button>
        )}
      </div>
      {message && (
        <p role="status" className="sub">
          {message}
        </p>
      )}
    </section>
  );
}
