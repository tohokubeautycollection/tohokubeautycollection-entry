# 東北ビューティーコレクション エントリーフォーム

[tohokubeautycollection-entry.netlify.app](https://tohokubeautycollection-entry.netlify.app/) のソースコードです。

## ファイル構成

- `index.html` - 東北ビューティーコレクション2027 エントリーフォーム（送信先：Google Apps Script「TBC2027エントリー受付」→ スプレッドシート「東北ビューティーコレクション2027_エントリー管理」）
- `bc-instructor/index.html` - 東北ビューティーコレクション2027 BC講師登録フォーム（Netlifyプロジェクト tohokubeautycollection-instructor が、このフォルダを公開ディレクトリとして配信。エントリーサイト側の /instructor/ などは `_redirects` で instructor サイトへ転送）（送信先：Google Apps Script「TBC2027 BC講師登録 受付」→ スプレッドシート「東北ビューティーコレクション2027_BC講師登録管理」）
- `manager/index.html` - 東北ビューティーコレクション マネージャー登録フォーム（Netlifyプロジェクト tohokubeautycollection-manager が、このフォルダを公開ディレクトリとして配信。エントリーサイト側の /manager/ は `_redirects` で manager サイトへ転送）（送信先：Google Apps Script `manager/Code.gs` → スプレッドシート「TBC2027_マネージャー登録管理」）

## デプロイ

Netlify経由で自動デプロイされます。このリポジトリの `main` ブランチにpushされた内容が、本番サイトに反映されます。

## 主催

東北ビューティーコレクション実行委員会
