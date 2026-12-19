# AGENTS.md

REPS は筋トレ・散歩・睡眠を記録する個人用のWebアプリです。要件は README.md の「要件定義」にあります。

## まず読むところ

- どのファイルに何があるかは README.md の「構成」を見る。直したい画面のファイルだけ開けばよい
  - ボタンや今日の記録 → `web/js/views/today.js`
  - グラフ → `web/js/views/history.js`、`web/js/views/analysis.js`
  - 記録の修正・あとから追加 → `web/js/views/edit.js`
  - 保存・読み込み・ログイン → `web/js/db.js`
  - 種目を増やす → `web/js/config.js`(`KINDS`)
- 見た目は `web/style.css`、画面の骨組みは `web/index.html`

## 作り

- ビルドなし。素のHTML・CSS・JavaScript(ESモジュール)。npm パッケージや TypeScript は入れない
- 画面どうしの共有状態は `state.js` の `S`。別の画面を描き直したいときは、その画面を import せず `hooks.renderAll()` などを呼ぶ(循環 import を避けるため)
- Supabase のクライアントは `index.html` で読み込む UMD 版(`window.supabase`)を `db.js` で使う
- 記録はタップした瞬間に `public.events` に1件追加する。散歩・睡眠は終わったときに分数で1件

## 守ること

- 秘密の鍵(service_role など)をコードに書かない。置いてよいのは公開用キーだけ
- `public.events` は行レベルセキュリティで本人の行だけ読み書きできる。ポリシーをゆるめない
- データベースや Supabase から来た文字を HTML に入れるときは `esc()` を通す
- 1ファイルが300行を超えそうなら分ける
- `web/` にファイルを足したら `web/sw.js` の `SHELL` に足し、`CACHE` の番号を上げる

## 確かめ方

`cd web && python3 -m http.server` で開いて、4つの画面とタブのスワイプが動くこと、ボタンで記録・取り消しができることを確かめる。
