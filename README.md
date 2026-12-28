# 初春のひつじ ｜ FudeScript

[年賀状を再生する](https://web.fujimura.com/newyear2027/)

2027年の年賀状を使った [FudeScript](https://github.com/kofujimura/fudescript) の筆運びのデモです。PCでもスマートフォンでも、ネットワーク接続なしで再生できます。GitHubへのリンクをたどるときだけ通信します。

## 見る

`docs/index.html` を現在の Chrome、Safari、Firefox などで開きます。初回は10秒版を一度再生し、完成画を残します。OSで視差効果や動きを減らす設定の場合は完成画で待機します。

- 10秒・20秒では「迎春」の16画を順に描き、細部の塗りはまとまりごとに見せ、最後に年記と印を入れます。どちらも同じ91区間で構成しています。
- 全工程では下塗りを除いた 2,066 回の stroke / fill を原稿どおりに約6分1秒で再生します。左右ボタンと矢印キーで1命令ずつ、短縮版では1区間ずつ送れます。
- 「筆を試す・コードを見る」で書道筆と水彩筆のパラメーターを調整できます。試し書きは同梱の FudeScript がその場で描きます。各タブのソースを保存できます。
- 「完成画を保存」で再生の途中でも 800 × 1184 px の完成画をダウンロードできます。

## GitHub Pages

このリポジトリの main ブランチの `/docs` が公開対象です。HTMLに描画データ、スタイル、再生処理、試し書き用のエンジンを内蔵しています。

## 編集と再生成

同梱のソースは Node.js 22.18 以上で動作します。npm install は不要です。

```sh
cd build
node trace.cjs
node assemble.cjs
```

- `source/card.fude.js` が原稿、`source/sumi.fude.js` が自作の書道筆、`source/watercolor.fude.js` が付属水彩筆の閲覧用原文です。実際の水彩筆はライブラリに組み込まれています。
- `trace.cjs` は同梱版の FudeScript 内部に記録用の処理を加え、命令ごとに変わった画素と筆の軌道を取り出します。各画素を表示する時点を筆の経路から求め、再生用の painting.gz を作成します。年賀状のアニメーションはこの差分データを再生します。面の内部を塗る順番や、短縮版の複数の筆をまとめる動きは演出です。筆が触れる位置をすべて実測した記録ではありません。
- 短縮版の時間配分と経路は `trace.cjs` の scenes() で調整できます。原稿内の命令数や順番を変えた場合は `node trace.cjs --list` で marks.txt を作り、番号と件数チェックを更新します。解析は同梱の fude.js の実装に依存します。
- `page.html` と `player.js` が画面と再生処理です。`assemble.cjs` が素材をまとめ、`docs/index.html` を更新します。
- [FudeScript](https://github.com/kofujimura/fudescript/tree/3e52dcb) 0.1.0 の利用条件は `build/source/LICENSE` と `build/source/THIRD-PARTY-LICENSES` を参照してください。公開用HTMLにもライセンス文を含めました。

## ヘッダーのロゴ

書道風ロゴの原稿は `build/source/FudeScript-Shodo.fude.js` です。同名の透過PNGを assemble.cjs がHTMLに埋め込みます。元の墨色を保ったまま、暗い背景の上でCSSフィルターによって白く表示します。
