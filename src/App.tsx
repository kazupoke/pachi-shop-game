import { useEffect } from "react";
import { useRoute } from "./lib/nav";
import { dropBlank, useSaveFailed, useStore } from "./lib/store";
import { Edit } from "./pages/Edit";
import { Home } from "./pages/Home";
import { Missing, OpenLink, OpenSaved } from "./pages/View";

/**
 * #/            一覧
 * #/e/<id>      作る・直す
 * #/d/<id>      もらって入れた物を見る
 * #/v/<文字列>  リンクで送られてきた物を見る
 */
export function App() {
  const [page, arg = ""] = useRoute();
  const { saved } = useStore();
  const failed = useSaveFailed();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!page) dropBlank();
  }, [page, arg]);

  let body;
  if (!page) body = <Home />;
  else if (page === "v") body = <OpenLink key={arg} text={arg} />;
  else {
    const found = saved.find((s) => s.doc.id === arg);
    if (!found) body = <Missing text="この端末には保存されていません。" />;
    else if (page === "e" && found.mine) body = <Edit key={arg} doc={found.doc} />;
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
