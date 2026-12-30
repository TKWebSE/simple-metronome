# Simple Metronome — 試作 v0.1

## 使い方
- リポジトリをクローンするか、Code → Download ZIPで取得・展開し、index.html をChrome等で開く。初期状態は「音 OFF」。端末音量を下げ、「音 OFF」を押して「音 ON」にしてから「開始」を押す。消音でも拍表示を使える。
- 30～300 BPM、初期80 BPM、数値入力、スライダー、±1でテンポ変更。
- 4/4固定、1拍目を強調。画面の1～4が音声の予定時刻に合わせて切り替わる。
- PCではボタンや入力にフォーカスがないときSpaceで開始/停止、←/→で±1。ボタンにフォーカスがあるときはSpace/Enterでボタンの標準操作。
- 画面が非表示になると停止・消音。戻って再開するには操作が必要。
- オフライン利用可、外部通信・録音・ログイン・永続保存なし。既存アプリには組み込まない。

## 技術仕様
Web Audio APIのオーディオクロックで、25msごとに120ms先まで単純なクリック音を先行予約。
テンポ変更は予約済みの拍を保持し、次の予約間隔から適用。描画はrequestAnimationFrameでオーディオクロックに追従。
停止時にはゲイン無効化と予約発振器停止を実行する。バックグラウンドや長い停止で過去の拍を連続再生しない。
PC/スマホ対応の画面設計。単一HTML、依存ライブラリなし。GitHub Pagesなどの公開ホスティングは未設定。


テンポ変更直後は、1拍分（低速時は最大約2秒）だけ以前のテンポが残ることがあります。

## 検証
- Node.jsで `node test-mock.cjs`：同じHTMLスクリプトに模擬DOM/Web Audioを接続し、上下限、120/60/300 BPMの時刻計算、4拍目周期、音の停止・再予約、視覚表示、キーボード、非表示・音声準備中の停止を検証。合格。
- 実ブラウザ用テスト `test.cjs` を同梱。Node.js環境でPlaywrightを導入し Chromium をインストール後、`node test.cjs` で実行可能。別のChromium利用は環境変数CHROMIUM_PATHを指定。

GitHub ActionsでNode模擬テストとChromiumのヘッドレスE2Eを実行します。E2E合格でも実機スピーカーの出音やBluetooth遅延の検証は別途必要です。

## Android 試用版

Android 8.0 以上と更新済みの Android System WebView を使用。本人用 Library の `SimpleMetronome-0.1.0-trial.apk` を保存し、通知された SHA-256 と照合後、標準インストーラで確認する。提供元の許可が必要な場合は今回使うアプリだけに限定し、導入後に戻す。既存アプリの削除は不要。

- 試用 ID は `io.github.tkwebse.simplemetronome.trial`、0.1.0-trial（1）。ビルドごとの使い捨てデバッグ鍵で署名するため、別ビルドでの上書き更新はできない。正式配布・自動更新は未接続。
- 同梱 HTML をオフラインで表示。権限要求なし。ホーム移動・消灯等で Activity が一時停止するかウィンドウがフォーカスを失うと停止・消音を要求する。自動再開やバックグラウンド演奏は行わない。
- Android 15 エミュレーターで初期消音 → 音 ON → 開始 → 再生中 → ホーム → 復帰後の停止・消音を確認。音声出力は無効。実機の消灯・着信、スピーカーや Bluetooth の遅延は未検証。
- PC Chromium の Web Audio 出力を 44.1 kHz で観測した一例では、120 BPM の連続7拍で間隔は 499.98～500.02 ms。初期消音と再消音後に閾値 0.001 を超えるクリックなし。端末の音響精度を保証する値ではない。

### 実行画面

| Android 15 起動時 | 再生中 | ホームから復帰後 |
|---|---|---|
| ![音 OFF](docs/android-trial/home.webp) | ![再生中](docs/android-trial/playing.webp) | ![停止中](docs/android-trial/returned.webp) |

![PC Chromium](docs/android-trial/desktop.webp)

### 試用ビルド

Android SDK 35、Build Tools 35.0.0 と JDK を用意し、ANDROID_HOME を設定してリポジトリ直下で `bash android/build-trial.sh` を実行。Android 関連ファイルまたは index.html を変更する PR では Simple Metronome trial がビルドし、DeployDock #28 の固定版 `80aa01557404ed36aa1b9f9cdba100a32f72efd3` で署名・識別情報・サイズ・ハッシュ等を記録する。正式鍵欄のゼロ列は比較用の合成値で、正式署名の証明ではない。通常の CI に保存する成果物は画面のみ。APK と鍵は公開しない。
