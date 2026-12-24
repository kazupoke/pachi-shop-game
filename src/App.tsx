import { useEffect } from "react";
import { useRoute } from "./lib/nav";
import { dropBlank, useSaveFailed, useStore } from "./lib/store";
import { Home } from "./pages/Home";
import { ShopEdit } from "./pages/ShopEdit";
import { TierEdit } from "./pages/TierEdit";
import { Missing, OpenLink, OpenSaved } from "./pages/View";

/**
 * #/            一覧
 * #/e/<id>      直す（#/e/<id>/pick は機種を選ぶ）
 * #/d/<id>      もらって入れた物を見る
 * #/v/<文字列>  リンクで送られてきた物を見る
 */
export function App() {
  const [page, arg = "", sub] = useRoute();
  const { saved } = useStore();
  const failed = useSaveFailed();
  const path = `${page}/${arg}/${sub ?? ""}`;

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!page) dropBlank();
  }, [path, page]);

  let body;
  if (!page) body = <Home />;
  else if (page === "v") body = <OpenLink key={arg} text={arg} />;
  else {
    const found = saved.find((s) => s.doc.id === arg);
    if (!found) body = <Missing text="この端末には保存されていません。" />;
    else if (page === "e" && found.mine)
      body =
        found.doc.kind === "tier" ? (
          <TierEdit key={arg} doc={found.doc} picking={sub === "pick"} />
        ) : (
          <ShopEdit key={arg} doc={found.doc} picking={sub === "pick"} />
        );
    else body = <OpenSaved key={arg} saved={found} />;
  }
  return (
    <>
      {failed && (
        <p className="warn" role="alert">
          この端末に保存できませんでした。閉じる前に「見せる」でリンクを控えてください。
        </p>
      )}
      {body}
    </>
  );
}
