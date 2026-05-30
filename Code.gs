// ============================================================
//  個人記帳本 – Google Apps Script 後端
// ============================================================

/**
 * 網頁應用程式入口：部署為 Web App 後以 GET 請求載入 UI
 */
function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('個人記帳本')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** 用於在 HTML template 中 <?!= include('...') ?> 引入子檔案 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ------------------------------------------------------------
//  工作表初始化
// ------------------------------------------------------------
const SHEET_NAME   = '記帳記錄';
const BUDGET_SHEET = '月預算';
const HEADERS      = ['日期', '分類', '子分類', '金額', '備註', '建立時間'];
const BUDGET_HEADERS = ['月份', '分類', '預算金額'];

function getSheet() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    // 格式化標題列
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setBackground('#1a237e');
    headerRange.setFontColor('#ffffff');
    headerRange.setFontWeight('bold');
    sheet.setColumnWidth(1, 110);  // A 日期
    sheet.setColumnWidth(2, 80);   // B 分類
    sheet.setColumnWidth(3, 90);   // C 子分類
    sheet.setColumnWidth(4, 90);   // D 金額
    sheet.setColumnWidth(5, 220);  // E 備註
    sheet.setColumnWidth(6, 160);  // F 建立時間
  }
  return sheet;
}

// ------------------------------------------------------------
//  新增支出
// ------------------------------------------------------------
function addExpense(data) {
  try {
    const sheet = getSheet();
    const now   = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    sheet.appendRow([
      data.date,
      data.category,
      data.subCategory || '',
      parseFloat(data.amount),
      data.notes || '',
      now
    ]);
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ------------------------------------------------------------
//  讀取所有支出（前端自行過濾月份）
// ------------------------------------------------------------
function getAllExpenses() {
  try {
    const sheet = getSheet();
    const data  = sheet.getDataRange().getValues();
    if (data.length <= 1) return [];

    return data.slice(1)
      .map((row, i) => ({
        rowIndex    : i + 2,           // 實際工作表列號（1-indexed，含標題）
        date        : row[0] ? Utilities.formatDate(new Date(row[0]), Session.getScriptTimeZone(), 'yyyy-MM-dd') : '',
        category    : row[1] || '',
        subCategory : row[2] || '',   // C欄，緊接分類後
        amount      : parseFloat(row[3]) || 0,
        notes       : row[4] || ''
      }))
      .filter(r => r.date !== '');
  } catch (e) {
    return [];
  }
}

// ------------------------------------------------------------
//  刪除支出
// ------------------------------------------------------------
function deleteExpense(rowIndex) {
  try {
    const sheet = getSheet();
    sheet.deleteRow(parseInt(rowIndex));
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ------------------------------------------------------------
//  初始化：確保工作表存在（供首次開啟前端時呼叫）
// ------------------------------------------------------------
function initSheet() {
  getSheet();
  getBudgetSheet();
  return { success: true };
}

// ------------------------------------------------------------
//  一鍵安裝／首次設定（試算表選單 + 側欄精靈）
// ------------------------------------------------------------
function onOpen() {
  buildAppMenu();
  const props = PropertiesService.getDocumentProperties();
  if (!props.getProperty('SETUP_DONE')) {
    try { showInstallSidebar(); } catch (e) { /* 首次授權前可能失敗 */ }
  }
}

function buildAppMenu() {
  SpreadsheetApp.getUi()
    .createMenu('📒 個人記帳本')
    .addItem('🚀 安裝／部署教學', 'showInstallSidebar')
    .addItem('⚙️ 初始化工作表', 'runFirstSetup')
    .addSeparator()
    .addItem('✅ 我已完成部署', 'markSetupComplete')
    .addToUi();
}

function runFirstSetup() {
  initSheet();
  SpreadsheetApp.getUi().alert(
    '✅ 工作表已就緒！\n\n下一步：請依側欄說明「部署為網頁應用程式」，取得專屬記帳網址。'
  );
  showInstallSidebar();
}

function markSetupComplete() {
  PropertiesService.getDocumentProperties().setProperty('SETUP_DONE', '1');
  SpreadsheetApp.getUi().alert('太好了！請將記帳網址加入書籤或手機主畫面。');
}

function getInstallInfo() {
  const id = ScriptApp.getScriptId();
  return {
    scriptId        : id,
    scriptUrl       : 'https://script.google.com/home/projects/' + id + '/edit',
    spreadsheetName : SpreadsheetApp.getActiveSpreadsheet().getName()
  };
}

function showInstallSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('InstallSidebar')
    .setTitle('安裝記帳本')
    .setWidth(380);
  SpreadsheetApp.getUi().showSidebar(html);
}

// ------------------------------------------------------------
//  月預算
// ------------------------------------------------------------
function getBudgetSheet() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(BUDGET_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(BUDGET_SHEET);
    sheet.getRange(1, 1, 1, BUDGET_HEADERS.length).setValues([BUDGET_HEADERS]);
    sheet.setFrozenRows(1);
    const headerRange = sheet.getRange(1, 1, 1, BUDGET_HEADERS.length);
    headerRange.setBackground('#1a2332');
    headerRange.setFontColor('#d4af37');
    headerRange.setFontWeight('bold');
    sheet.setColumnWidth(1, 110);
    sheet.setColumnWidth(2, 80);
    sheet.setColumnWidth(3, 100);
  }
  return sheet;
}

/** 讀取指定月份的各分類預算 { 食: 5000, 衣: 2000, ... } */
function getBudgets(month) {
  try {
    const sheet = getBudgetSheet();
    const data  = sheet.getDataRange().getValues();
    const result = {};
    data.slice(1).forEach(row => {
      if (String(row[0]) === month && row[1]) {
        result[row[1]] = parseFloat(row[2]) || 0;
      }
    });
    return result;
  } catch (e) {
    return {};
  }
}

/** 儲存指定月份的各分類預算（空值或 0 表示不設預算） */
function saveBudgets(month, budgets) {
  try {
    const sheet = getBudgetSheet();
    const data  = sheet.getDataRange().getValues();

    // 從後往前刪除該月份舊資料
    for (let i = data.length - 1; i >= 1; i--) {
      if (String(data[i][0]) === month) {
        sheet.deleteRow(i + 1);
      }
    }

    // 寫入有設定的預算
    Object.keys(budgets).forEach(cat => {
      const amt = parseFloat(budgets[cat]);
      if (amt > 0) {
        sheet.appendRow([month, cat, amt]);
      }
    });

    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}
