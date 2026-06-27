# KPT Weekly

週次KPT振り返り＆タスク管理Webアプリ（Next.js + SQLite + AI連携）

## セットアップ

```bash
# 依存関係インストール
npm install

# 開発サーバー起動（http://localhost:3000）
npm run dev
```

## 画面構成

| 画面 | パス | 説明 |
|------|------|------|
| ダッシュボード | `/` | 今週の進捗・過去振り返り一覧 |
| KPT入力 | `/kpt` | Keep / Problem / Try を入力・保存 |
| AIフィードバック | `/ai?id=<id>` | 清書・フィードバック・タスク生成 |
| タスク管理 | `/tasks` | ステータス変更・進捗確認 |
| 週末レビュー | `/review` | 達成度入力・週次サマリー生成 |

## AI連携の切り替え

現在はモックAIで動作します。OpenAI APIに切り替えるには：

1. `.env.local` を作成：
   ```
   USE_REAL_AI=true
   OPENAI_API_KEY=sk-...
   ```

2. `src/lib/ai.ts` の `polishKPT_openai` / `generateTasks_openai` / `generateSummary_openai` を確認・調整

## データモデル

- **WeekReflection**: 週ごとのKPTデータ（生データ + AI清書 + フィードバック）
- **Task**: 各振り返りに紐づくタスク（ステータス・達成度・レビューコメント）

データは `data/kpt.db`（SQLite）に保存されます。

## ディレクトリ構成

```
src/
├── app/
│   ├── api/               # REST APIルート
│   │   ├── reflections/   # 振り返りCRUD + AI処理
│   │   └── tasks/         # タスクCRUD
│   ├── kpt/               # KPT入力画面
│   ├── ai/                # AIフィードバック画面
│   ├── tasks/             # タスク管理画面
│   └── review/            # 週末レビュー画面
├── components/
│   └── Sidebar.tsx        # サイドバーナビゲーション
├── lib/
│   ├── db.ts              # SQLite操作（差し替え可能）
│   └── ai.ts              # AI処理（モック ↔ OpenAI 切り替え口）
└── types/                 # TypeScript型定義
```
