# 錢包日誌 · 設定進度清單

照順序打勾，每步約 5–15 分鐘。

---

## ☐ 步驟 1：購買網域

1. 前往 [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/) 或 [Namecheap](https://www.namecheap.com/)
2. 搜尋 **`qianbaoriji.com`**（錢包日誌拼音）
3. 若已被註冊，改試：`walletlog.tw`、`qbrjournal.com`
4. 購買後先不用改 DNS（步驟 4 再綁 Vercel）

> 網域可以先買，Supabase / Vercel 可先用免費網址測試。

---

## ☐ 步驟 2：建立 Supabase 專案

1. 開啟 [https://supabase.com/dashboard](https://supabase.com/dashboard) → **New project**
2. 專案名稱：`qianbao-riji`
3. 設定 Database 密碼（請存到密碼管理器）
4. Region 選 **Northeast Asia (Tokyo)** 或 **Southeast Asia (Singapore)**（離台灣較近）
5. 等專案建立完成（約 2 分鐘）

### 建立資料表

1. 左側 **SQL Editor** → **New query**
2. 複製貼上 `web/supabase/schema.sql` 全部內容
3. 按 **Run** → 應顯示 Success

### 複製 API 金鑰

左側最下方點 **⚙️ Project Settings**（齒輪，不是 Organization Settings）。

**① Project URL**

`Project Settings` → **Data API** → 找到 **Project URL**  
格式：`https://xxxxx.supabase.co` → 點右側複製圖示  
→ 貼到 `.env.local` 的 `VITE_SUPABASE_URL`

**② API Key（二選一，擇一貼到 `VITE_SUPABASE_ANON_KEY`）**

`Project Settings` → **API Keys**：

| 選項 | 長相 | 說明 |
|------|------|------|
| **Publishable key**（新專案） | `sb_publishable_...` | 預設分頁就有，複製這個 |
| **anon public**（舊版） | `eyJhbGci...` 很長 | 切到 **Legacy** 分頁才看得到 |

⚠️ 不要複製 **Secret key** / **service_role**（那是後台用的，不能放前端）。

**快速入口**：專案首頁右上角 **Connect** 按鈕 → 也會顯示 URL 與 Publishable key。

---

## ☐ 步驟 3：開啟 Email 登入（比 Google Cloud 簡單）

**不用 Google Cloud**，只要在 Supabase 後台開關即可。

1. Supabase → **Authentication** → **Providers** → **Email**
2. 確認 **Enable Email provider** 是開啟的
3. **Authentication** → **URL Configuration**：
   - Site URL：`http://localhost:5173`
   - Redirect URLs 加入：
     ```
     http://localhost:5173
     http://localhost:5173/**
     ```
4. **Save**

### 測試登入

1. `npm.cmd run dev` → 開 http://localhost:5173
2. 輸入 Email → **寄送驗證碼**
3. 到信箱收 **6 位數驗證碼**（可能在垃圾郵件）
4. 輸入驗證碼 → **確認登入**

> 免費版 Supabase 寄信有速率限制（約每小時數封）。十幾位朋友日常使用通常夠用；若常收不到信，之後可接 Resend 等 SMTP。

---

<details>
<summary>（選填）改用 Google 登入 — 需 Google Cloud，設定較繁</summary>

若之後想加 Google 一鍵登入，才需要 Google Cloud Console + OAuth Client。
詳見舊版步驟或詢問助手。
</details>

---

## ☐ 步驟 4：本機測試

在專案根目錄：

```powershell
cd web
npm install
copy .env.example .env.local
```

編輯 `.env.local`：

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

啟動：

```powershell
npm run dev
```

瀏覽器開 **http://localhost:5173**：

- [ ] 看到「錢包日誌」登入頁
- [ ] Google 登入成功
- [ ] 記一筆帳
- [ ] 歷史記錄看得到、可刪除

---

## ☐ 步驟 5：部署 Vercel

1. 將 `web/` push 到 GitHub（見下方指令）
2. [vercel.com](https://vercel.com) → **Add New Project** → Import 你的 repo
3. **Root Directory** 設為 **`web`**
4. Environment Variables 加入（與 `.env.local` 相同）：
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy → 取得 `https://xxx.vercel.app`

### 更新 Supabase / Google OAuth

部署成功後，把 **正式網址** 加入：

**Supabase → Authentication → URL Configuration**

- Site URL：`https://xxx.vercel.app`（或你的自訂網域）
- Redirect URLs 追加：
  ```
  https://xxx.vercel.app
  https://xxx.vercel.app/**
  ```

**Google Cloud → OAuth Client → Authorized JavaScript origins**

```
https://xxx.vercel.app
```

（若已買網域，也加上 `https://qianbaoriji.com`）

---

## ☐ 步驟 6：綁定自訂網域（已買網域時）

**Vercel → Project → Settings → Domains** → 加入 `qianbaoriji.com`

依 Vercel 指示在 Cloudflare / Namecheap 加 DNS 記錄（通常是 CNAME）。

綁定成功後，記得更新 Supabase Site URL 和 Google OAuth origins 為正式網域。

---

## ☐ 步驟 7：分享給朋友

傳給朋友：

```
https://qianbaoriji.com
（或你的 Vercel 網址）
```

說明：**開啟 → Google 登入 → 開始記帳**，無需部署。

---

## 需要協助時

完成 **步驟 2** 後，可把你的 Supabase Project URL（可遮部分）告訴我，我幫你確認設定是否正確。

若某步卡住，告訴我卡在哪一步、畫面顯示什麼錯誤。
