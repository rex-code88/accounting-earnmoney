# 私人入口網站部署說明

這是「方案三」的入口頁：朋友從這個網站了解記帳本，並依步驟各自建立專屬 GAS 記帳 App。

## 自訂設定

編輯 `index.html` 最下方的 `CONFIG`：

```javascript
const CONFIG = {
  codeDownloadUrl: 'https://github.com/你的帳號/accounting',  // 程式碼下載/GitHub 連結（選填）
  authorName: '你的名字'  // 選填
};
```

## 部署方式（擇一）

### A. GitHub Pages（免費、有固定網址）

1. 將整個 `accounting` 專案推到 GitHub
2. Repository → **Settings → Pages**
3. Source 選 **Deploy from a branch**
4. Branch 選 `main`，資料夾選 **`/website`**
5. 儲存後取得網址，例如：`https://你的帳號.github.io/accounting/`

### B. Netlify（免費、可自訂網域）

1. 前往 [netlify.com](https://netlify.com) 註冊
2. **Add new site → Deploy manually**
3. 將 `website` 資料夾拖曳上傳
4. 取得 `https://xxx.netlify.app` 網址

### C. 任何虛擬主機

將 `website/index.html` 上傳到主機根目錄即可。

## 分享給朋友

把入口網站網址傳給朋友，例如：

```
https://你的帳號.github.io/accounting/
```

朋友流程：
1. 開啟入口頁 → 點「建立我的記帳本」
2. 依步驟部署自己的 GAS
3. 將專屬 URL 貼到「快速進入」並儲存

## 注意

- 入口頁 **不含登入系統**，僅為說明與導流
- 記帳功能仍在各人的 `script.google.com` 網址
- 程式碼更新時，朋友需自行重新部署 GAS 新版本
