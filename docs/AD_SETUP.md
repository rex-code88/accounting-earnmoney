# 導流廣告設定指南

當使用者點記帳本底部 **「預算」** 或 **「分析」** 時，會先經過 GitHub Pages 上的導流頁 `gate.html`，展示廣告後再返回記帳本。

---

## 流程

```
記帳本 → 點「預算/分析」→ gate.html（廣告 + 倒數）→ 返回記帳本對應頁面
```

記帳、歷史記錄 **不會** 經過導流頁。

---

## 第一步：設定廣告（編輯 gate.html）

開啟 `docs/gate.html`，找到 `AD_CONFIG`：

### 自訂廣告（圖片、連結、HTML）

```javascript
customAds: [
  {
    zone: 'primary',
    html: `
      <a class="ad-banner" href="https://你的連結" target="_blank" rel="noopener sponsored">
        <strong>廣告標題</strong>
        <span>副標題 →</span>
      </a>`
  },
  {
    zone: 'secondary',
    html: '<a href="https://..." target="_blank" rel="noopener sponsored"><img src="https://你的圖片網址/banner.jpg" alt="廣告"></a>'
  }
]
```

### Google AdSense

1. 至 [Google AdSense](https://www.google.com/adsense/) 申請並取得發布商 ID
2. 建立「展示廣告」單元，取得 slot ID
3. 設定：

```javascript
adsense: {
  enabled: true,
  client: 'ca-pub-1234567890123456',
  slot:   '1234567890'
}
```

### 倒數秒數

```javascript
countdownSeconds: 3  // 0 = 立即可點繼續
```

---

## 第二步：記帳本連結導流頁（index.html）

根目錄 `index.html` 的 `GATE` 設定需指向你的 Pages 網址：

```javascript
const GATE = {
  enabled: true,
  baseUrl: 'https://rex-code88.github.io/accounting-earnmoney/gate.html',
  pages: ['budget', 'analysis']
};
```

- `enabled: false` 可暫時關閉導流
- 更新後需在 Apps Script **重新部署新版本**，已安裝的朋友也要更新

---

## 第三步：更新主範本試算表

一鍵安裝複製的範本需包含最新 `index.html`，否則新用戶不會走導流。

1. 開啟你的 Google 試算表範本 → Apps Script
2. 更新 `index.html` 內容
3. 儲存（範本連結不變，新複製的副本會帶新程式）

---

## 部署

`gate.html` 放在 `docs/` 資料夾，隨 GitHub Pages 一起發布：

```
https://rex-code88.github.io/accounting-earnmoney/gate.html
```

修改 `docs/gate.html` 後 push 到 GitHub 即可，**不需** 朋友重新部署 GAS。

---

## 注意事項

- 導流頁必須在 **GitHub Pages 等公開網域**，GAS 無法代管廣告頁
- `return` 網址僅接受 `script.google.com/macros/` 開頭，防止惡意轉址
- 請遵守 AdSense 政策，避免誘導點擊
- 若 AdSense 未過審，可先用 `customAds` 放聯盟連結或自有產品
