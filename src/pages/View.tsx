import { useMemo } from "react";
import { Bar } from "../components/Bar";
import { ShopBody, TierBody } from "../components/Bodies";
import { nameOf, ShareButton } from "../components/Share";
import { decodeDoc, encodeDoc } from "../lib/codec";
import { replace } from "../lib/nav";
import { deleteDoc, findSaved, newId, saveDoc, useStore, type Saved } from "../lib/store";
import type { Doc } from "../lib/types";

const Body = ({ doc }: { doc: Doc }) => (doc.kind === "tier" ? <TierBody doc={doc} /> : <ShopBody doc={doc} />);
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
  const doc = useMemo(() => decodeDoc(text), [text]);
  useStore(); // 入れた・入れ替えたあとに描き直す
  if (!doc) return <Missing text="リンクが途中で切れているようです。送った人に、もう一度送ってもらってください。" />;
  const had = findSaved(doc.id);
  const same = had && encodeDoc(had.doc) === text;
  return (
    <>
      <Bar title={kindName(doc)} />
      <main className="page">
        <Body doc={doc} />
        <div className="actions">
          {had?.mine ? (
            <a className="btn main wide" href={`#/e/${doc.id}`}>
              自分が作った物です。直す
            </a>
          ) : same ? (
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
      <Bar title={kindName(doc)}>
        <ShareButton doc={doc} />
      </Bar>
      <main className="page">
        <Body doc={doc} />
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
