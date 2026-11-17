# Atelier de Minamoto

ミナモトの作品・依頼案内を掲載する、無限スクロール式のポートフォリオサイトです。
React、React Three Fiber、Three.js、Viteで構成しています。

## 開発

```bash
npm ci
npm run dev
```

検証用コマンド:

```bash
npm run lint
npm run build
```

## 構成

- `src/App.tsx`: Canvasとモーダル状態の入口
- `src/components/Scene.tsx`: カメラ、照明、3Dシーン
- `src/components/InfiniteWall.tsx`: 壁面レイアウトと作品ブロック
- `src/components/SocialLinks.tsx`: SNSアクリルキーホルダーとリンク定義
- `src/components/PortfolioModal.tsx`: 作品・テキストのモーダル
- `src/components/MetalMaterial.tsx`: コンテンツブロック用シェーダー
- `src/components/PaperMaterial.tsx`: 背景ブロック用シェーダー
- `src/data.ts`: 作品、楽曲、案内文などの掲載データ
- `src/theme.ts`: 壁面の寸法、色、マテリアル設定

## 描画上の方針

- 背景ブロックは色ごとの `InstancedMesh` にまとめ、ドローコールを抑える。
- コンテンツブロックのアニメーションは、壁全体で一つのフレーム処理から更新する。
- SNS画像は `useTexture` のキャッシュを共有し、タイルごとの重複読み込みを避ける。
- 壁面レイアウトはシード付き乱数で生成し、再描画や画面幅の往復で配置が変わらないようにする。

## 残っている性能課題

- Three.jsを常時使う単一ページのため、JavaScriptは圧縮前で約1.16MBある。
- `public/illustrations/` と `public/Booth/` の掲載画像は合計約61MBある。作品画質に関わるため、WebP/AVIF化や表示解像度への縮小は画質を確認しながら別途行う。
