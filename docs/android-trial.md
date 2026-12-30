# REPS Android 試用版と正式移行の条件

## 試用の範囲

Android 8 以上、更新済みの System WebView を使用。ID は `io.github.tkwebse.reps.trial`、0.1.0-trial (1)。本人用 Library の Reps-0.1.0-trial.apk を SHA-256 照合後、標準インストーラで開く。提供元の許可が必要なら対象を限定して導入後に戻す。既存のアプリや PWA を消す必要はない。別ビルドは署名が変わるので上書き不可。

`android/prepare.py` が選択した ES modules と CSS を加工して同梱する。公開版の db.js、ログイン、通知、Service Worker、外部フォントと CDN は含めない。WebView のローカル応答、通信ブロック、CSP、Android 権限なしを併用。設定とタイマーを含めてメモリ上のみ。過去7日分の架空の散歩・睡眠を生成し、終了・再起動で初期化。ホームに移動しただけでは残る場合がある。実記録には使わない。

SDK 35、Build Tools 35.0.0、JDK、Python 3、OpenSSL、zip を用意し ANDROID_HOME を指定して `bash android/build-trial.sh`。PR で web/、android/ または試用ワークフローが変わると Actions が APK を作成。DeployDock #28 の `80aa01557404ed36aa1b9f9cdba100a32f72efd3` に固定。正式証明書欄のゼロ列は合成比較用で、正式鍵との照合や配布承認は行わない。通常の CI は画面だけを短期保存する。

## 正式接続前の確認事項（全て未接続）

1. **認証経路**　現行 web/js/db.js は implicit、views/login.js はパスワードと既存ユーザー向けメールリンク。Android で OAuth を導入する場合はシステムブラウザと PKCE S256 を使う。管理下ドメインの HTTPS App Link を正式 ID と署名 SHA-256 で関連付け、Supabase の戻り先を完全一致に限定。プロバイダー側には Supabase の認証コールバックだけを登録。state、必要時 nonce、発行時刻、未使用の verifier と戻り先を検証し、一度だけ code を交換。キャンセル、再送、別端末・別アプリからの偽装を拒否。アクセストークンを URL、ログ、WebView に渡さず、更新トークンを Keystore 保護下に置く。ログアウト時にセッションを失効し、端末キャッシュも消す。クライアントには公開用キーのみ。
2. **所有権**　README の public.events 例は SELECT、INSERT、DELETE を本人に限定。編集には SELECT に加え UPDATE の USING と WITH CHECK の両方で user_id = (select auth.uid()) を保証する。実 DB のポリシー・GRANT・events_fill_owner の動作は未確認。所有者のない行を最初のユーザーへ割り当てる経路をアプリから呼べないようにする。隔離環境で未認証・本人・他人の CRUD、所有者変更、匿名サインイン、期限切れ、0件更新時のエラーを検査する。
3. **同期と重複防止**　現行 today.js は1タップごとに即時反映し失敗で戻す。取消は直近の ID に対して行う。歩行・睡眠は終了時に分数を確定し開始日の午前4時区切りで集計。現行の insert には再送を識別する ID がない。正式版では操作ごとに UUID を発行してユーザー別の暗号化キューに入れ、同じ操作の再送には同じ UUID を使い DB の (user_id, operation_id) 一意制約で重複を防ぐ。意図的な連打は別 ID。タイマーの終了とキュー追加を単一トランザクションにし、未送信取消と送信後削除を区別する。応答消失・同時終了・再起動・アカウント切替・日跨ぎ・競合を検査し、未同期を明示する。
4. **復旧と更新**　変更前に暗号化バックアップを取得し、隔離先への復元、所有者別件数と集計の照合、ロールバックを検証してから移行を承認する。Android の自動バックアップ・端末移行からトークンと記録を除外。正式版は INTERNET のみから開始し、通知は選択時のみ別途検討。正式 ID と証明書を確定し、保護された固定鍵と増加する versionCode、APK SHA-256 を検査。旧版から更新して未送信分が残ることを確認。試用データの移行は禁止。

[モバイルリンク](https://supabase.com/docs/guides/auth/native-mobile-deep-linking) · [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
