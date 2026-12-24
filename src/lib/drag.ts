/**
 * 引っ張って置く動き。マウスはそのまま、指は少し長押しで持ち上がる（ふつうに動かすとスクロール）。
 * 目印: 持てる物に data-key、置ける段に data-row、棚に data-shelf、縦に動く盤面に data-scroll。
 */
import { useEffect, useRef, useState } from "react";
import type { ItemKey } from "./types";

const HOLD_MS = 180;
const SLOP = 8;
const EDGE_WAIT_MS = 350;

export interface Target {
  row: number;
  index: number;
}
/** "shelf" は棚の上（盤面から持ってきた物なら外す） */
export type Over = Target | "shelf" | null;

interface Handlers {
  onStart: () => void;
  onDrop: (key: ItemKey, over: Over, fromBoard: boolean) => void;
}

function targetAt(x: number, y: number, key: ItemKey): Over {
  const el = document.elementsFromPoint(x, y);
  if (el.some((e) => e.closest("[data-shelf]"))) return "shelf";
  const row = el.map((e) => e.closest<HTMLElement>("[data-row]")).find(Boolean);
  if (!row) return null;
  const items = [...row.querySelectorAll<HTMLElement>("[data-key]")].filter((e) => e.dataset.key !== key);
  let index = items.findIndex((e) => {
    const r = e.getBoundingClientRect();
    return y < r.top || (y < r.bottom && x < r.left + r.width / 2);
  });
  if (index < 0) index = items.length;
  return { row: Number(row.dataset.row), index };
}

const same = (a: Over, b: Over) =>
  a === b || (!!a && !!b && a !== "shelf" && b !== "shelf" && a.row === b.row && a.index === b.index);

export function useDrag(handlers: Handlers) {
  const [held, setHeld] = useState<ItemKey | null>(null);
  const [over, setOver] = useState<Over>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const latest = useRef(handlers);
  latest.current = handlers;

  useEffect(() => {
    let key: ItemKey | null = null;
    let fromBoard = false;
    let id = -1;
    let x = 0;
    let y = 0;
    let x0 = 0;
    let y0 = 0;
    let active = false;
    let timer = 0;
    let frame = 0;
    let now: Over = null;
    let blockClick = false;

    const update = () => {
      if (ghost.current) ghost.current.style.transform = `translate(${x}px, ${y}px)`;
      const next = targetAt(x, y, key!);
      if (!same(next, now)) setOver((now = next));
    };
    // 端で少し止めたら盤面を送る（棚から持ってくる途中で端を通っただけでは動かさない）
    let edgeSince = 0;
    const tick = (time: number) => {
      const box = document.querySelector("[data-scroll]");
      if (box) {
        const r = box.getBoundingClientRect();
        const edge = 44;
        const inside = x > r.left && x < r.right && y > r.top - 40 && y < r.bottom;
        const by = !inside ? 0 : y < r.top + edge ? -8 : y > r.bottom - edge ? 8 : 0;
        if (!by) edgeSince = 0;
        else if (!edgeSince) edgeSince = time;
        else if (time - edgeSince > EDGE_WAIT_MS) {
          box.scrollTop += by;
          update();
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const begin = () => {
      active = true;
      edgeSince = 0;
      navigator.vibrate?.(12);
      latest.current.onStart();
      setHeld(key);
      requestAnimationFrame(() => active && update());
      frame = requestAnimationFrame(tick);
    };
    const end = (drop: boolean) => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (active) {
        blockClick = true;
        setTimeout(() => (blockClick = false), 50);
        if (drop) latest.current.onDrop(key!, targetAt(x, y, key!), fromBoard);
        setHeld(null);
        setOver((now = null));
      }
      active = false;
      key = null;
      id = -1;
    };

    const down = (e: PointerEvent) => {
      if (key || !e.isPrimary || e.button !== 0) return;
      const el = (e.target as Element).closest<HTMLElement>("[data-key]");
      if (!el || (el as HTMLButtonElement).disabled) return;
      key = el.dataset.key!;
      fromBoard = !!el.closest("[data-row]");
      id = e.pointerId;
      x = x0 = e.clientX;
      y = y0 = e.clientY;
      if (e.pointerType !== "mouse") timer = window.setTimeout(begin, HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      if (!key || e.pointerId !== id) return;
      x = e.clientX;
      y = e.clientY;
      if (active) return update();
      if (Math.hypot(x - x0, y - y0) < SLOP) return;
      if (e.pointerType === "mouse") begin();
      else end(false);
    };
    const up = (e: PointerEvent) => e.pointerId === id && end(true);
    const cancel = (e: PointerEvent) => e.pointerId === id && end(false);
    const touchmove = (e: TouchEvent) => active && e.cancelable && e.preventDefault();
    const click = (e: MouseEvent) => {
      if (!blockClick) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const menu = (e: Event) => (e.target as Element).closest("[data-key]") && e.preventDefault();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && end(false);

    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("touchmove", touchmove, { passive: false });
    window.addEventListener("click", click, true);
    window.addEventListener("contextmenu", menu);
    window.addEventListener("keydown", esc);
    return () => {
      end(false);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("touchmove", touchmove);
      window.removeEventListener("click", click, true);
      window.removeEventListener("contextmenu", menu);
      window.removeEventListener("keydown", esc);
    };
  }, []);

  return { held, over, ghost };
}
