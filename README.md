# kitaeyoo-ui

筋トレ記録アプリ KITAEYOO の Launch Page。ビルド不要の静的サイトで、`site/` がそのまま公開されます。

## ローカルで確認する

```sh
python3 -m http.server 8000 --directory site
```

## 公開

`main` に `site/` の変更を push すると、GitHub Actions（`.github/workflows/deploy.yml`）が GitHub Pages へデプロイします。

初回のみ、リポジトリの Settings > Pages > Build and deployment の Source を「GitHub Actions」にしてください。

公開先: https://ktateishi.github.io/kitaeyoo-ui/

## ストアへのリンクと更新が必要なもの

`site/index.html` と `site/en/index.html` の App Store のボタン（各 2 か所）は、ストアのページ（App Apple ID 6831078872）につないであります。日本語版は日本のストア、英語版は見る人の国のストアが開きます。

プライバシーポリシー（`site/privacy-policy/`）と利用規約（`site/terms-of-service/`）は、アプリの送信データや機能を変えたら合わせて更新してください。

## 英語版

`site/en/` が英語版です（トップ・プライバシーポリシー・利用規約）。各ページの右上の JP / EN で、同じページのもう一方の言語に移れます。日本語版を変えたら、英語版も合わせて更新してください。

- 用語はアプリの英語表示（`app_en.arb`）に合わせています
- デモの画面の文言は `site/assets/demo.js` の `TEXT` で、ページの `lang` によって切り替わります
- プライバシーポリシーと利用規約の英語版は参考訳で、日本語版が優先する旨を冒頭に書いています

## 画像の出典

`site/assets/hero.webp` は [Pexels の写真](https://www.pexels.com/photo/muscular-sportsman-training-with-heavy-barbell-during-weightlifting-workout-in-modern-gym-3837781/)を加工したものです（[Pexels License](https://www.pexels.com/license/)）。
