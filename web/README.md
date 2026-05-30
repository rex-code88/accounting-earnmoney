# 錢包日誌

集中式個人記帳（Supabase + Vite）。第一版：**記帳 + 歷史**。

## 本機開發

```bash
npm install
cp .env.example .env.local
npm run dev
```

完整部署步驟見 [DEPLOY.md](./DEPLOY.md)。

## 功能

- Google 一鍵登入或 Email 驗證碼登入
- 六大分類 + 子分類記帳
- 月份篩選歷史、刪除記錄
- 每人資料獨立（Supabase RLS）

## 目錄

| 路徑 | 說明 |
|------|------|
| `src/main.js` | 應用邏輯 |
| `supabase/schema.sql` | 資料表與權限 |
| `DEPLOY.md` | Supabase / Vercel / 網域設定 |
