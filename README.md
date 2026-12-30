# REPS

> **Android 試用版は架空データ専用です。保存・同期・ログインはできません。** 日々の記録には既存の Web 版を使ってください。[試用版の導入・正式移行の条件](docs/android-trial.md)

## Web 版

筋トレ・散歩・ランニング・睡眠を記録して振り返るアプリです。

- **今日**: スクワット・ダンベル・散歩・ランニング・睡眠をタップで記録します(押すとすぐ保存されます)
- **振り返り**: 週・月・年の棒グラフと、今月の運動した日のカレンダー
- **分析**: 散歩時間と睡眠時間の日別推移、散布図と相関係数
- **設定**: 1タップの回数、音のオン・オフ

## 画面

サンプルデータで表示した画面です(実際の記録ではありません)。

| 今日 | 振り返り | 分析 | 設定 |
|---|---|---|---|
| <img src="docs/images/today.png" width="200"> | <img src="docs/images/history.png" width="200"> | <img src="docs/images/analysis.png" width="200"> | <img src="docs/images/settings.png" width="200"> |

### 見た目の決まり

暗いガラス調です。色と面の値は `web/style.css` の先頭にまとめてあります。

- 記録するボタンはミントからシアンの光沢、計測中は黄色の縁と「散歩中 / 睡眠中」の文字で示す(色だけに頼らない)
- 触れると縁が光り、押すと少し沈む。選択中のタブや期間は緑の面にする
- 押す部分は44px以上(カレンダーの日付を除く)。連打しても1回ずつ数え、拡大表示にならない
- 端末の「動きを減らす」「透明度を下げる」設定に従う
- アイコンは自作のSVG。外部の部品は増やしていない(書体の M PLUS Rounded 1c は SIL Open Font License)

## 要件定義

### 目的

- 毎日の筋トレ(スクワット・ダンベル)、散歩、ランニング、睡眠を、片手で迷わず記録できるようにする
- 記録を週・月・年で振り返り、続けられているかをひと目で分かるようにする
- 散歩した日に睡眠が長くなるかなど、散歩と睡眠の関係を自分のデータで確かめる

### 利用者

- 自分ひとり(個人用)。スマホとPCの両方から使う

### 機能要件

**今日**

- スクワットは1タップで +50回、ダンベルは1タップで +5回 記録する(回数は設定で変更可)
- ランニングは1タップで +1周。今日の合計・週/月/年のグラフ・記録の修正/追加にも対応する。
- 散歩は「開始」と「終了」、睡眠は「寝る」と「起きた」で時間を測り、終わったときに分数で記録する
- タップした時点でDBに保存する(送信ボタンは置かない)
- 押し間違いは、直後に出る「取り消す」で消せる
- タップ時に「ポン」と短い音を鳴らす(設定でオフにできる)
- 今日の合計と、今日の記録一覧を表示する
- 1日の区切りは午前4時。4時より前のタップは前の日の記録になる(`web/js/util.js` の `DAY_START_HOUR`)。散歩と睡眠は始めた日の記録になる(夜中2時に寝ても、その前の日の夜の睡眠)

**振り返り**

- 週・月・年を切り替えて、種目ごとの合計を棒グラフで表示する
- 月ごとのカレンダーに運動した日を表示する。前の月にも戻れる
- カレンダーの日を押すと、その日の記録の一覧を出す

**記録の修正**

- 今日の記録と、振り返りで選んだ日の記録に「直す」ボタンを付け、時刻・回数・散歩や睡眠の開始と終了を直せる。削除もできる
- 押し忘れた記録は「記録をあとから追加」で入れられる。散歩と睡眠は開始と終了を入れると、時間を計算する

**分析**

- 昨日までの7・30・90日を散歩日基準で表示する。日別の未記録は「—」で示し、各種目の合計・平均・記録日数には実際の記録だけを使う。0分の記録も含める。
- 散歩した時間とその夜の睡眠時間を散布図で比べ、相関係数を表示する
- 「散歩日の前夜の睡眠」に切り替えると、散歩日の1日前に開始した睡眠を対応させる（日付の区切りは午前4時）
- 散布図・相関係数と20分以上・未満の比較では、対応する睡眠記録がある日を使い、散歩未記録を0分とする
- 20分以上歩いた日と、あまり歩かなかった日の平均睡眠を並べる
- 比べられる日が5日未満のときは、結果ではなく「データが足りない」と表示する

**設定**

- 1タップの回数(スクワット・ダンベル)、音のオン・オフ、計測中の通知のオン・オフ、再読み込み
- 散歩・睡眠の計測中は「散歩中 / 睡眠中」の通知を出す。スワイプで消せる通知で、経過時間は進まない。アプリを開き直すと出し直す
- スマホ・PCとも、ブラウザから「ホーム画面に追加」「インストール」でアプリとして入れられる(独立アプリ版)
- メールのリンクでログインし、ログアウトもできる(独立アプリ版)

**操作**

- スマホは画面下のタブ(PCでは上のタブ)、または左右のスワイプで画面を切り替える
- 画面ごとにURL(`#today` `#history` `#analysis` `#settings`)があり、直接開ける

### 非機能要件

- 記録はSupabaseのテーブル `public.events` に1件1行で保存する。どこから記録しても同じ表に入る(将来ウィジェットや他のエージェントから書いても揃う)
- 独立アプリ版はGitHub Pagesで動き、Supabaseに直接つなぐ。コードに置くのは公開用キーだけで、秘密の鍵やパスワードは書かない
- テーブルは行レベルセキュリティを有効にし、ログインした本人の行だけを読み書きできるようにする
- 散歩・睡眠のタイマーの途中経過は端末ごとに保存する(別の端末では引き継がない)
- 無料プランの範囲で動かす

### 対象外

- 他人との共有、ランキング、レベルや経験値などのゲーム要素
- 通知、自動での日次送信

## 構成

ビルドなしで動く、素のHTML・CSS・JavaScript(ESモジュール)のSPAです。`web/` をそのままGitHub Pagesで公開します。

```
web/
├─ index.html          画面の骨組み(4つの画面とログイン欄)
├─ style.css           見た目
├─ manifest.webmanifest, sw.js, icon-*   ホーム画面に入れるためのファイル
└─ js/
   ├─ main.js          起動、タブ切り替え(#hash とスワイプ)、ログイン状態と読み込み
   ├─ db.js            Supabase(ログイン、記録の読み込み・追加・削除、エラーの日本語化)
   ├─ state.js         画面どうしで共有する状態(記録、つながっているか、タイマー)
   ├─ config.js        記録する種目と、1タップで増える回数
   ├─ ui.js            接続表示、お知らせ、トースト、タップ音
   ├─ notify.js        散歩・睡眠の計測中の通知
   ├─ util.js          日付・数値の整形、端末への保存
   └─ views/
      ├─ today.js      今日(ボタン、散歩・睡眠タイマー、今日の記録)
      ├─ history.js    振り返り(週・月・年のグラフ、カレンダー)
      ├─ analysis.js   分析(散歩と睡眠の相関)
      ├─ edit.js       記録の修正・追加・削除(1日分の一覧と編集画面)
      ├─ settings.js   設定(回数、音、パスワード、ログアウト)
      └─ login.js      ログイン
```

- `docs/images/`: READMEの画面キャプチャ
- `.github/workflows/pages.yml`: `main` に `web/` の変更が入ると、GitHub Pagesに公開する
- データ: Supabase のテーブル `public.events`
- ローカルで試すとき: `cd web && python3 -m http.server` で開く(ESモジュールなので、ファイルを直接開くと動きません)

### 独立アプリ版を動かすための設定(最初の1回)

1. GitHub の Settings → Pages で、Source を「GitHub Actions」にする
2. Supabase の Authentication → URL Configuration で、Site URL と Redirect URLs に公開URL(例: `https://tkwebse.github.io/reps/`)を入れる。リポジトリ名を変えたらここも変える

アプリに書いてあるSupabaseのキーは公開用(publishable)のものです。表は行レベルセキュリティで守られていて、ログインした本人の行しか読み書きできません。

## テーブル

```sql
create table public.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),   -- 記録した日時(散歩・睡眠は終了時刻)
  kind text not null,                       -- スクワット / ダンベル / 散歩 / ランニング / 睡眠
  value numeric not null,                   -- 回数、周回数、または分
  unit text,                                -- 回 / 周 / 分
  source text,                              -- アプリ / ウィジェット
  note text,                                -- 開始時刻、取り消し など
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid()  -- 記録した本人
);
create index events_kind_at_idx on public.events (kind, at);
alter table public.events enable row level security;
-- ログインした本人の行だけ読み・書き・削除できる
create policy "own rows select" on public.events for select to authenticated using (user_id = (select auth.uid()));
create policy "own rows insert" on public.events for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own rows delete" on public.events for delete to authenticated using (user_id = (select auth.uid()));
-- Claude経由(ログインなし)で書いた行は、最初に登録したユーザーの行にする(トリガー events_fill_owner)
```

## Android 試用版の実行画面

Android 15 エミュレーターで同梱の画面から「+50回」を押し、「取り消す」で0回に戻す。試用版は取消を30秒表示し、記録直後から「直す」を使える。Web 版の挙動は変更していない。

| 起動 | 50回を反映 | 取消後 |
|---|---|---|
| ![起動](docs/images/trial-home.webp) | ![試用中](docs/images/trial-recorded.webp) | ![取消](docs/images/trial-undone.webp) |

同じ試用モジュールを PC Chromium で表示した画面

![試用版のPC表示](docs/images/trial-desktop.webp)
