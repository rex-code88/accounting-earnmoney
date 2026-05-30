# 錢包日誌 · 部署指南

集中式記帳網站（第一版：記帳 + 歷史）。朋友 **Google 登入即用**，每人資料獨立。

---

## 網域建議（品牌：錢包日誌）

中文無法直接當網域，建議拼音或英文：

| 候選 | 說明 |
|------|------|
| `qianbaoriji.com` | 錢包日誌拼音，最貼品牌 |
| `walletlog.tw` | 簡短好記 |
| `qbrjournal.com` | 縮寫 |

購買：Cloudflare Registrar、Namecheap 等（約 NT$300–500/年）。

---

## 架構

```
網域 → Vercel（網站）→ Supabase（登入 + 資料庫）
```

十幾位朋友：**免費方案足夠**。

---

## 第一步：Supabase 專案

1. 前往 [supabase.com](https://supabase.com) 註冊
2. **New project** → 取名 `qianbao-riji`
3. **SQL Editor** → 貼上 `supabase/schema.sql` → Run
4. **Authentication → Providers → Google** → 開啟（見下方 Google OAuth）
5. **Project Settings → API** → 複製：
   - Project URL → `VITE_SUPABASE_URL`
   - anon public key → `VITE_SUPABASE_ANON_KEY`

### Google 登入設定

**A. Google Cloud Console**

1. [console.cloud.google.com](https://console.cloud.google.com) → 建立專案
2. **APIs & Services → OAuth consent screen** → 設定（External）
3. **Credentials → Create OAuth Client ID** → Web application
4. Authorized redirect URIs 加入（Supabase 後台 Authentication → Google 會顯示）：
   ```
   https://你的專案ID.supabase.co/auth/v1/callback
   ```
5. 複製 Client ID、Client Secret

**B. Supabase**

Authentication → Providers → Google → 貼上 Client ID / Secret → Save

---

## 第二步：本機測試

```bash
cd web
npm install
cp .env.example .env.local
# 編輯 .env.local 填入 Supabase 值
npm run dev
```

瀏覽器開 `http://localhost:5173` → Google 登入 → 試記帳。

---

## 第三步：部署到 Vercel

1. 將專案 push 到 GitHub
2. [vercel.com](https://vercel.com) → Import 此 repo
3. **Root Directory** 設為 `web`
4. Environment Variables 加入：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy

### 綁定網域

Vercel 專案 → Settings → Domains → 加入 `qianbaoriji.com`（或你買的網域）  
依指示在網域 DNS 加 CNAME 指向 Vercel。

### Supabase 回調網址

Authentication → URL Configuration：

- **Site URL**：`https://你的網域.com`
- **Redirect URLs** 加入：
  - `https://你的網域.com`
  - `http://localhost:5173`（本機開發）

Google OAuth 的 Authorized JavaScript origins 也要加你的網域。

---

## 第四步：分享給朋友

```
https://你的網域.com
```

流程：**開啟 → Google 登入 → 記帳**（無需部署、無需試算表）。

---

## AdSense（選填）

網域上線後，用 **根網域**（如 `qianbaoriji.com`）在 AdSense 申請，比 GitHub Pages 順。

---

## 資料隱私

- 每筆記錄綁定 `user_id`，Row Level Security 確保只能讀寫自己的資料
- 其他使用者（含管理者）無法在 App 內看到他人帳目

---

## 常見問題

**Q：朋友要重新部署嗎？**  
不用。只要給網址。

**Q：和 GAS 版可以並存嗎？**  
可以。GAS 給進階用戶，錢包日誌給大多數朋友。

**Q：之後加預算、圖表？**  
在同一 `web/` 專案擴充即可。
