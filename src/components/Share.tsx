import { useEffect, useRef, useState } from "react";
import { encodeDoc } from "../lib/codec";
import type { Doc } from "../lib/types";

export const nameOf = (d: Doc) => d.title || (d.kind === "tier" ? "名前のないTier表" : "名前のない店");

export function ShareButton({ doc }: { doc: Doc }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn main" onClick={() => setOpen(true)}>
        見せる
      </button>
      {open && <ShareSheet doc={doc} onClose={() => setOpen(false)} />}
    </>
  );
}

function ShareSheet({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const base = location.origin + import.meta.env.BASE_URL;
  const hash = "#/v/" + encodeDoc(doc);
  const url = base + hash;
  const text = `${nameOf(doc)}${doc.by ? `（${doc.by}）` : ""}`;
  // LINE の中のブラウザは保存場所が別なので、いつものブラウザで開いてもらう
  const line =
    "https://line.me/R/share?text=" + encodeURIComponent(`${text}\n${base}?openExternalBrowser=1${hash}`);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("コピーしました。LINE などに貼って送ってください。");
    } catch {
      urlRef.current?.select();
      setMessage("自動でコピーできませんでした。下のリンクを長押しでコピーしてください。");
    }
  };

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="sheet-in">
        <h2>「{nameOf(doc)}」を見せる</h2>
        <p className="sub">リンクを開いた人は、ログインなしでそのまま見られます。後で直したら、もう一度送ってください。</p>
        <button className="btn main wide" onClick={copy}>
          リンクをコピー
        </button>
        <a className="btn wide" href={line} target="_blank" rel="noreferrer">
          LINE で送る
        </a>
        {"share" in navigator && (
          <button className="btn wide" onClick={() => navigator.share({ title: text, url }).catch(() => {})}>
            ほかのアプリで送る
          </button>
        )}
        <p role="status" className="sub">
          {message}
        </p>
        <input ref={urlRef} className="url" readOnly value={url} aria-label="リンク" onFocus={(e) => e.target.select()} />
        <button className="btn wide" onClick={() => ref.current?.close()}>
          閉じる
        </button>
      </div>
    </dialog>
  );
}
