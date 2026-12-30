"""Package only selected views. Never copy the production web tree."""
import re
import sys
from pathlib import Path

web = Path("web")
out = Path(sys.argv[1])
(out / "js/views").mkdir(parents=True, exist_ok=True)


def read(path):
    return (web / path).read_text(encoding="utf8")


def emit(path, data):
    if re.search(r"supabase|https?://(?!www.w3.org/)|localStorage|serviceWorker|indexedDB|sb_publishable|fetch\s*\(", data, re.I):
        raise ValueError("Non-trial dependency in " + path)
    (out / path).write_text(data, encoding="utf8")


html = read("index.html")
html = re.sub(r'^<(?:link |script src=|meta name="description").*\n', '', html, flags=re.M)
html = re.sub(r'<form id="login".*?</form>', '', html, flags=re.S)
html = re.sub(r'<div class="row"><label for="notify".*?</section>',
              '</div><p>数値と設定は画面を閉じて再起動すると消えます。</p></section>', html, flags=re.S)
html = html.replace("つないでいます…", "同期なし").replace(">保存<", ">反映<")
html = html.replace('<h3 id="edTitle"', '<p>架空データのみ・保存なし</p><h3 id="edTitle"')
html = html.replace("<body>", '<body><aside>試用版 • 架空データ専用　保存・同期なし</aside>')
html = html.replace("</head>", """<meta http-equiv="Content-Security-Policy"
 content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<link rel="stylesheet" href="style.css"></head>""")
assert 'type="password"' not in html and 'id="login"' not in html
emit("index.html", html)
emit("style.css", read("style.css") + """
aside{position:sticky;top:0;z-index:100;background:#ffdd85;color:#201800;text-align:center;
font-size:13px;font-weight:800;padding:8px 2px}
""")
for name in ["config", "state", "ui", "views/history", "views/analysis", "views/today", "views/edit"]:
    path = "js/" + name + ".js"
    emit(path, read(path).replace("\"show\"), 6000);", "\"show\"), id ? 30000 : 6000);").replace("を保存しました", "を試用画面に反映しました")
         .replace("note, at); showToast(K.k", "note, at); renderToday(); showToast(K.k")
         .replace("を記録しました", "を試用画面に反映しました"))

# The existing views own S.rows and optimistically update it. Only issue ephemeral IDs.
emit("js/db.js", """let next = 100;
export async function insertEvent() { return next++; }
export async function updateEvent() {}
export async function deleteEvent() {}
""")
emit("js/notify.js", """export async function askPermission() { return false; }
export function showTimer() {}
export function clearTimer() {}
""")
emit("js/util.js", read("js/util.js").split("export const store =")[0] + """
const memory = new Map();
export const store = {
  get: (k, fallback) => memory.has(k) ? memory.get(k) : fallback,
  set: (k, value) => memory.set(k, value)
};
""")
settings = read("js/views/settings.js").split('$("notify")')[0]
emit("js/views/settings.js", re.sub(r'^import .*"(?:\.\./)(?:db|notify).js";', '', settings, flags=re.M))
main = read("js/main.js").split("async function connect()")[0]
main = re.sub(r'^import .*"(?:\./)(?:db|notify|views/login).js";', '', main, flags=re.M)
emit("js/main.js", main.replace("renderAnalysis, connect", "renderAnalysis") + """
S.ready = true;
for (let i = 1; i <= 7; i++) {
  const at = new Date();
  at.setDate(at.getDate() - i - 1);
  at.setHours(15, 0, 0, 0);
  S.rows.push({ id: i, kind: "散歩", value: 15 + 3*i, note: "", at },
              { id: i+10, kind: "睡眠", value: 400 + 9*i, note: "", at });
}
renderAll();
""")
