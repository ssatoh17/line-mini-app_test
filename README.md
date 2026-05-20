# Mini Check-in for LINE MINI App

LINEミニアプリ向けのミニマムなLIFFスターターです。ローカルではデモモードで起動し、`VITE_LIFF_ID` を設定するとLIFF初期化、LINEログイン、プロフィール取得、チェックインコード共有を使えます。

## セットアップ

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.local` にLINE Developersコンソールで発行されたLIFF IDを設定します。

```bash
VITE_LIFF_ID=1234567890-AbCdEfGh
```

## コマンド

```bash
npm run dev      # ローカル開発
npm run build    # 本番ビルド
npm run preview  # ビルド後の確認
npm run lint     # ESLint
```

## LINE側の設定

1. LINE DevelopersでLINE MINI Appチャネルを作成します。
2. LIFF IDを取得し、`.env.local` の `VITE_LIFF_ID` に入れます。
3. Endpoint URLにデプロイ先のHTTPS URLを設定します。
4. プロフィール取得用に `profile` スコープを有効にします。
5. 共有機能を使う場合は、LIFFの機能設定と審査要件をLINE Developers側で確認します。

開発中にスマートフォンのLINEアプリで確認する場合は、ViteのローカルURLをHTTPSで外部公開できるトンネルに通し、そのURLをEndpoint URLに設定してください。

## 実装済み

- `@line/liff` による `liff.init({ liffId })`
- LINE内ブラウザ、外部ブラウザ、未設定ローカルデモの状態表示
- LINEログイン、ログアウト、プロフィール取得
- ローカル保存のチェックインコード作成
- `shareTargetPicker` によるチェックイン共有
- レスポンシブUIとダークモード

## 参照

- [LINE MINI App implementation overview](https://developers.line.biz/en/docs/line-mini-app/develop/web-to-mini-app/)
- [Developing a LIFF app](https://developers.line.biz/en/docs/liff/developing-liff-apps/)
