"""機種の一覧 src/data/machines.json を作り直す。

使い方: python -I tools/build_machines.py <メーカーの一覧 pt_makers.html> <集めた .jsonl ...>
  .jsonl は DMMぱちタウンのメーカー別ページ（/makers/<番号>?page=N）から
  Hub の tools/nitobrowser/nb.py crawl で集めた物（項目: _url, name, date, type, img, url）。
入れるのは名前・メーカー・導入の年月・種類・画像の有無だけ。画像そのものと説明文は入れない。
"""
import html
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).parent.parent / "src" / "data"


def main() -> None:
    page = Path(sys.argv[1]).read_text(encoding="utf-8")
    makers = {}
    for num, body in re.findall(r'href="[^"]*/makers/(\d+)"[^>]*>(.*?)</a>', page, re.S):
        name = html.unescape(re.sub(r"<[^>]+>", " ", body)).strip()
        if name:
            makers.setdefault(num, re.sub(r"\s+", " ", name))
    found = {}
    for path in sys.argv[2:]:
        for line in Path(path).read_text(encoding="utf-8").splitlines():
            r = json.loads(line)
            hit = re.search(r"/machines/(\d+)", r.get("url") or "")
            if not hit or not r.get("name"):
                continue
            day = re.search(r"(\d{4})年(\d{1,2})月", r.get("date") or "")
            maker = re.search(r"/makers/(\d+)", r["_url"])[1]
            img = r.get("img") or ""
            found[int(hit[1])] = [
                int(hit[1]),
                re.sub(r"\s+", " ", r["name"]).strip(),
                makers.get(maker, ""),
                int(day[1]) * 100 + int(day[2]) if day else 0,
                1 if r.get("type") == "パチンコ" else 0,
                0 if not img or "now_printing" in img else 1,
            ]
    rows = [found[k] for k in sorted(found, reverse=True)]
    text = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    (DATA / "machines.json").write_text(f"[\n{text}\n]\n", encoding="utf-8", newline="\n")
    print(len(rows), "機種 / メーカー名なし", sum(not r[2] for r in rows), "/ 年月なし", sum(not r[3] for r in rows))


main()
