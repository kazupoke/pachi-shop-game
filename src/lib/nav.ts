/** # だけで画面を切り替える（GitHub Pages は # 以外の住所を直接開くと 404 になるため） */
import { useSyncExternalStore } from "react";

const subscribe = (f: () => void) => {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
};
export const useRoute = () =>
  useSyncExternalStore(subscribe, () => location.hash.replace(/^#\/?/, "")).split("/");

let depth = 0;
export function go(path: string) {
  depth++;
  location.hash = "/" + path;
}
/** 画面を残さずに移る */
export function replace(path: string) {
  location.replace("#/" + path);
}
/** 機種を選ぶ画面を閉じる。スマホの「戻る」と同じ動きにする */
export function back(fallback: string) {
  if (depth > 0) history.back();
  else replace(fallback);
}
