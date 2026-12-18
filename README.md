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

## 公開前に差し替えるもの

`site/index.html` の App Store のボタン（2 か所）の `href="#"` は仮のリンクです。ストアのページができたら差し替えてください。

プライバシーポリシー（`site/privacy-policy/`）と利用規約（`site/terms-of-service/`）は、アプリの送信データや機能を変えたら合わせて更新してください。

## 画像の出典

`site/assets/hero.webp` は [Pexels の写真](https://www.pexels.com/photo/muscular-sportsman-training-with-heavy-barbell-during-weightlifting-workout-in-modern-gym-3837781/)を加工したものです（[Pexels License](https://www.pexels.com/license/)）。
