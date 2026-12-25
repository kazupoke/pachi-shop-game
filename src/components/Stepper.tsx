import { useEffect, useLayoutEffect, useRef } from "react";

const HOLD_MS = 400;
const REPEAT_MS = 90;

/** 押した台のすぐ下に出す「− 台数 ＋」。押し続けると続けて増減する */
export function Stepper({ name, count, onChange }: { name: string; count: number; onChange: (n: number) => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const repeated = useRef(false);
  const step = useRef((_by: number) => {});
  step.current = (by) => onChange(Math.max(0, count + by));

  // 端の台でも画面からはみ出さないように寄せ、隠れていれば盤面を送る
  useLayoutEffect(() => {
    const el = bar.current!;
    const r = el.getBoundingClientRect();
    const area = el.closest(".row")!.getBoundingClientRect();
    const shift = Math.max(area.left + 4 - r.left, 0) + Math.min(area.right - 4 - r.right, 0);
    el.style.marginLeft = `${shift * 2}px`;
    el.scrollIntoView({ block: "nearest" });
  }, []);

  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const hold = (by: number) => {
    const again = () => {
      repeated.current = true;
      step.current(by);
      timer.current = window.setTimeout(again, REPEAT_MS);
    };
    stop();
    repeated.current = false;
    timer.current = window.setTimeout(again, HOLD_MS);
  };
  const button = (by: number, label: string, text: string) => (
    <button
      aria-label={label}
      onPointerDown={() => hold(by)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!repeated.current) step.current(by);
        repeated.current = false;
      }}
    >
      {text}
    </button>
  );

  return (
    <div className="pop">
      <div className="pop-bar" ref={bar} role="group" aria-label={`${name}の台数`}>
        {button(-1, "1台減らす", "−")}
        <input
          inputMode="numeric"
          aria-label="台数"
          value={count}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(Number(e.target.value.normalize("NFKC").replace(/\D/g, "").slice(0, 3)))}
        />
        {button(1, "1台増やす", "＋")}
      </div>
    </div>
  );
}
