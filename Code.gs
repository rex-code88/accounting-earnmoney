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
const SHEET_NAME = '記帳記錄';
const HEADERS   = ['日期', '分類', '子分類', '金額', '備註', '建立時間'];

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
  return { success: true };
}
