# 一鍵安裝 — 管理者設定指南

朋友端只需點 **「一鍵建立我的記帳本」**；你需要先準備一份 **Google 試算表範本**（只需做一次）。

---

## 第一步：建立主範本（你做一次）

1. 新建 Google 試算表
2. **擴充功能 → Apps Script**
3. 貼上本專案所有檔案：
   - `Code.gs`
   - `index.html`
   - `InstallSidebar.html`（新增 HTML 檔案，名稱 `InstallSidebar`）
4. 在試算表按 **📒 個人記帳本 → ⚙️ 初始化工作表**（建立工作表結構）
5. 儲存 Apps Script 專案

---

## 第二步：取得「一鍵複製」連結

1. 開啟該試算表
2. **共用** → 一般存取設為 **「知道連結的任何人」→「檢視者」**
3. 複製網址中的試算表 ID：
   ```
   https://docs.google.com/spreadsheets/d/【這段就是ID】/edit
   ```
4. 組成複製連結：
   ```
   https://docs.google.com/spreadsheets/d/你的ID/copy
   ```

---

## 第三步：填入安裝頁

編輯 `website/install.html`：

```javascript
const INSTALL = {
  TEMPLATE_COPY_URL: 'https://docs.google.com/spreadsheets/d/你的ID/copy'
};
```

部署 `website/` 到 GitHub Pages / Netlify 後，分享：

```
https://你的網站/install.html
```

---

## 朋友安裝流程（自動）

| 步驟 | 朋友操作 | 系統行為 |
|------|----------|----------|
| 1 | 點「一鍵建立」 | 複製試算表 + 內建程式 |
| 2 | 開啟新試算表 | 自動彈出 **安裝側欄** |
| 3 | 依側欄部署 Web App | 取得專屬記帳 URL |
| 4 | 點「我已完成部署」 | 關閉教學，開始使用 |

試算表選單 **📒 個人記帳本** 可隨時重新開啟教學。

---

## 注意事項

- 範本試算表請勿刪除，朋友複製的是副本
- 若更新程式，需更新 **你的主範本**，並通知朋友「重新複製」或自行更新程式後重新部署
- Google 不允許完全跳過「部署 + 授權」，這是一鍵安裝能做到的最簡流程

---

## 檔案清單（Apps Script 專案需包含）

```
Code.gs
index.html
InstallSidebar.html
```
