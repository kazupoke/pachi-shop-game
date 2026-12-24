import { nameOf } from "../components/Share";
import { Picture } from "../components/Tile";
import { MACHINES } from "../data/machines";
import { allItems, totalCount } from "../lib/board";
import { go } from "../lib/nav";
import { createDoc, useStore, type Saved } from "../lib/store";
import type { Doc } from "../lib/types";

const thisYm = new Date().getFullYear() * 100 + new Date().getMonth() + 1;
/** 何も作っていないときの見本に並べる、いま出たばかりの台 */
const showcase = (pachinko: boolean) => MACHINES.filter((m) => m.image && m.ym <= thisYm && m.pachinko === pachinko).slice(0, 3);
const SAMPLES = showcase(true).flatMap((m, i) => [m, showcase(false)[i]].filter(Boolean)).map((m) => m.key);

function List({ kind, title, make, lead }: { kind: Doc["kind"]; title: string; make: string; lead: string }) {
  const { saved } = useStore();
  const list = saved.filter((s) => s.doc.kind === kind).sort((a, b) => b.at - a.at);
  return (
    <section className="list">
      <button className="make" data-kind={kind} onClick={() => go("e/" + createDoc(kind))}>
        <span className="strip" aria-hidden>
          {(kind === "shop" ? SAMPLES : [...SAMPLES].reverse()).map((k) => (
            <Picture k={k} key={k} />
          ))}
        </span>
        <b>{make}</b>
        <small>{lead}</small>
      </button>
      {list.length > 0 && (
        <>
          <h2>{title}</h2>
          <ul>
            {list.map((s) => (
              <li key={s.doc.id}>
                <Card s={s} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Card({ s }: { s: Saved }) {
  const d = s.doc;
  const items = allItems(d);
  return (
    <a className="card" href={`#/${s.mine ? "e" : "d"}/${d.id}`}>
      <span className="card-head">
        <b>{nameOf(d)}</b>
        <small>
          {d.kind === "shop" && `${totalCount(d)}台　`}
          {items.length}機種　{s.mine ? "自分" : d.by || "もらった物"}
        </small>
      </span>
      {items.length > 0 && (
        <span className="strip" aria-hidden>
          {items.slice(0, 7).map((i) => (
            <Picture k={i.key} key={i.key} />
          ))}
        </span>
      )}
    </a>
  );
}

export function Home() {
  return (
    <main className="page">
      <h1 className="brand">マイパチ店</h1>
      <List kind="shop" title="店の一覧" make="自分の店を作る" lead="好きな台を並べて、理想のホールに" />
      <List kind="tier" title="Tier表の一覧" make="Tier表を作る" lead="台を S から順に並べて見せ合う" />
      <p className="sub fine">
        「確定」を押すと、その内容がそのままリンクになります。リンクを開けば、だれのどの端末でも同じ物が出ます。作りかけは、この端末の中だけに残ります。
      </p>
      <p className="sub fine">個人が作った非公式のページです。機種の名前・画像は各メーカーの物です。</p>
    </main>
  );
}
