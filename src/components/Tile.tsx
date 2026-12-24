import { useState } from "react";
import { freshness, machine } from "../data/machines";
import type { ItemKey } from "../lib/types";

export function Picture({ k }: { k: ItemKey }) {
  const m = machine(k);
  const [broken, setBroken] = useState(false);
  if (!m.image || broken)
    return (
      <span className="pic plate" data-pachinko={m.pachinko}>
        {m.name}
      </span>
    );
  return (
    <span className="pic">
      <img
        src={m.image}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    </span>
  );
}

/** 画像と名前の 1 台分 */
export function Tile({ k, count = 1, fresh = false }: { k: ItemKey; count?: number; fresh?: boolean }) {
  const m = machine(k);
  const mark = fresh ? freshness(m) : "";
  return (
    <>
      <Picture k={k} />
      {count > 1 && <span className="count">{count}台</span>}
      {mark && <span className="fresh">{mark}</span>}
      <span className="name">{m.name}</span>
    </>
  );
}
