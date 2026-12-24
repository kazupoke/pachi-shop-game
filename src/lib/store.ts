/** 自分が作った物と、もらって入れた物。この端末のブラウザの中だけに保存する */
import { useSyncExternalStore } from "react";
import { KEY_BY_OLD_ID } from "../data/machines";
import { LEN, MAX_COUNT, type Doc, type ShopItem } from "./types";

export interface Saved {
  doc: Doc;
  mine: boolean;
  /** 最後に変えた時刻 */
  at: number;
}

interface State {
  saved: Saved[];
  /** 最後に使った自分の名前 */
  me: string;
}

const KEY = "pachi-docs-v1";
const OLD_KEY = "pachi-lite-v1";

function load(): State {
  try {
    const text = localStorage.getItem(KEY);
    if (text) {
      const s = JSON.parse(text) as State;
      if (Array.isArray(s.saved)) return s;
    }
    return { saved: migrateOld(), me: "" };
  } catch {
    return { saved: [], me: "" };
  }
}

/** 前の版の「理想のお店」を 1 軒だけ引き継ぐ。元の保存は消さない */
function migrateOld(): Saved[] {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null")?.state?.shop;
    if (!old?.entries) return [];
    const items: ShopItem[] = Object.entries(old.entries as Record<string, number>).flatMap(
      ([id, count]) => {
        const key = KEY_BY_OLD_ID.get(id);
        return key ? [{ key, count: Math.min(MAX_COUNT, Math.max(1, Math.floor(count))) }] : [];
      }
    );
    const title = String(old.name ?? "").slice(0, LEN.title);
    return [
      {
        mine: true,
        at: Date.now(),
        doc: { kind: "shop", id: newId(), title, by: "", note: "", color: 0, items },
      },
    ];
  } catch {
    return [];
  }
}

export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join("");
}

let state = load();
let failed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    state = load();
    emit();
  }
});

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    failed = false;
  } catch {
    failed = true;
  }
  emit();
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => failed);
export const findSaved = (id: string) => state.saved.find((s) => s.doc.id === id);

export function saveDoc(doc: Doc, mine: boolean) {
  const entry: Saved = { doc, mine, at: Date.now() };
  const exists = state.saved.some((s) => s.doc.id === doc.id);
  set({
    me: mine && doc.by ? doc.by : state.me,
    saved: exists
      ? state.saved.map((s) => (s.doc.id === doc.id ? entry : s))
      : [entry, ...state.saved],
  });
}

export function deleteDoc(id: string) {
  set({ ...state, saved: state.saved.filter((s) => s.doc.id !== id) });
}

export function createDoc(kind: Doc["kind"]): string {
  const base = { id: newId(), title: "", by: state.me };
  saveDoc(
    kind === "tier"
      ? { ...base, kind, tray: [], rows: ["S", "A", "B", "C", "D"].map((label) => ({ label, items: [] })) }
      : { ...base, kind, note: "", color: 0, items: [] },
    true
  );
  return base.id;
}

const isBlank = (d: Doc) =>
  !d.title && (d.kind === "shop" ? !d.items.length && !d.note : !d.tray.length && d.rows.every((r) => !r.items.length));

/** 作るを押しただけで何も入れなかった物を片付ける */
export function dropBlank() {
  if (state.saved.some((s) => s.mine && isBlank(s.doc)))
    set({ ...state, saved: state.saved.filter((s) => !(s.mine && isBlank(s.doc))) });
}
