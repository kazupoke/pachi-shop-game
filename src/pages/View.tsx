import { useEffect, useMemo } from "react";
import { Bar } from "../components/Bar";
import { Body } from "../components/Body";
import { nameOf, SharePanel } from "../components/Share";
import { renewKeys } from "../data/machines";
import { decodeDoc, encodeDoc } from "../lib/codec";
import { replace } from "../lib/nav";
import { deleteDoc, findSaved, newId, saveDoc, useStore, type Saved } from "../lib/store";
import type { Doc } from "../lib/types";

const kindName = (d: Doc) => (d.kind === "tier" ? "Tier表" : "店");

/** 同じ中身で自分の物を作る（機種を変えた端末で、自分のリンクから戻すときも使う） */
function CopyButton({ doc }: { doc: Doc }) {
  const { me } = useStore();
  return (
    <button
      className="btn wide"
      onClick={() => {
        const id = newId();
        saveDoc({ ...doc, id, by: me }, true);
        replace("e/" + id);
      }}
    >
      これを元に自分の{kindName(doc)}を作る
    </button>
  );
}

export function OpenLink({ text }: { text: string }) {
  const doc = useMemo(() => {
    const d = decodeDoc(text);
    return d && renewKeys(d);
  }, [text]);
  useStore(); // 入れた・入れ替えたあとに描き直す
  const name = doc && nameOf(doc);
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    document.title = name; // ブックマークや履歴で見分けられるように
    return () => void (document.title = before);
  }, [name]);
  if (!doc) return <Missing text="リンクが途中で切れているようです。送った人に、もう一度送ってもらってください。" />;
  const had = findSaved(doc.id);
  const same = had && encodeDoc(had.doc) === encodeDoc(doc);
  return (
    <>
      <Bar title={kindName(doc)}>
        {had?.mine && (
          <a className="btn" href={`#/e/${doc.id}`}>
            直す
          </a>
        )}
      </Bar>
      <main className="page">
        {had?.mine && (
          <SharePanel
            doc={doc}
            lead={
              same
                ? "この内容で確定しました。このリンクの中身はもう変わりません。直したら、もう一度「確定」で新しいリンクになります。"
                : "前に確定した内容です。いまの作りかけとは中身が違います。"
            }
          />
        )}
        <Body doc={doc} />
        <div className="actions">
          {had?.mine ? null : same ? (
            <p className="sub" role="status">
              一覧に入っています。
            </p>
          ) : (
            <button className="btn main wide" onClick={() => saveDoc(doc, false)}>
              {had ? "一覧の物をこれに入れ替える" : "自分の一覧に入れる"}
            </button>
          )}
          <CopyButton doc={doc} />
        </div>
      </main>
    </>
  );
}

export function OpenSaved({ saved: { doc } }: { saved: Saved }) {
  return (
    <>
      <Bar title={kindName(doc)} />
      <main className="page">
        <Body doc={doc} />
        <SharePanel doc={doc} lead="このリンクで、ほかの人にも同じ内容を見せられます。" />
        <div className="actions">
          <CopyButton doc={doc} />
          <DeleteButton doc={doc} />
        </div>
      </main>
    </>
  );
}

export function DeleteButton({ doc }: { doc: Doc }) {
  return (
    <button
      className="btn danger wide"
      onClick={() => {
        if (!confirm(`「${nameOf(doc)}」をこの端末から消します。元に戻せません。`)) return;
        replace("");
        deleteDoc(doc.id);
      }}
    >
      消す
    </button>
  );
}

export function Missing({ text }: { text: string }) {
  return (
    <>
      <Bar title="開けませんでした" />
      <main className="page">
        <p>{text}</p>
        <a className="btn main wide" href="#/">
          一覧へ
        </a>
      </main>
    </>
  );
}
