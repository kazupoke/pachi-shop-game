import { nameOf } from "../components/Share";
import { shopTotal } from "../components/Bodies";
import { go } from "../lib/nav";
import { createDoc, useStore, type Saved } from "../lib/store";
import { tierKeys } from "../lib/tier";
import type { Doc } from "../lib/types";

function List({ kind, title, make, empty }: { kind: Doc["kind"]; title: string; make: string; empty: string }) {
  const { saved } = useStore();
  const list = saved.filter((s) => s.doc.kind === kind).sort((a, b) => b.at - a.at);
  return (
    <section className="list">
      <div className="list-head">
        <h2>{title}</h2>
        <button className="btn main" onClick={() => go("e/" + createDoc(kind))}>
          {make}
        </button>
      </div>
      {list.length ? (
        <ul>
          {list.map((s) => (
            <li key={s.doc.id}>
              <Card s={s} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">{empty}</p>
      )}
    </section>
  );
}

function Card({ s }: { s: Saved }) {
  const d = s.doc;
  return (
    <a className="card" href={`#/${s.mine ? "e" : "d"}/${d.id}`}>
      <span className="swatch" {...(d.kind === "shop" ? { "data-sign": d.color } : { "data-tone": 0 })} aria-hidden />
      <span className="grow">
        <b>{nameOf(d)}</b>
        <small>
          {d.kind === "shop" ? `${d.items.length} 機種・${shopTotal(d)} 台` : `${tierKeys(d).length} 機種`}
          {"　"}
          {s.mine ? "自分" : d.by || "もらった物"}
        </small>
      </span>
    </a>
  );
}

export function Home() {
  return (
    <main className="page">
      <h1 className="brand">マイパチ店</h1>
      <List kind="shop" title="店" make="店を作る" empty="置きたい機種を並べて、自分の店を作れます。" />
      <List kind="tier" title="Tier表" make="Tier表を作る" empty="機種を選んで、S から順に分けられます。" />
      <p className="sub fine">
        作った物はこの端末の中だけに保存されます。長く開かないとブラウザに消される事があるので、「見せる」のリンクを控えておくと、そこから戻せます。
      </p>
      <p className="sub fine">個人が作った非公式のページです。機種名・メーカー名は各社のものです。</p>
    </main>
  );
}
