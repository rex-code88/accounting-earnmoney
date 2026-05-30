export const CATS = ['食', '衣', '住', '行', '娛樂', '其他'];
export const SUBCAT_CONFIG = {
  食: ['早餐', '午餐', '晚餐', '下午茶', '保健食品', '水果', '飲料', '其他'],
  住: ['電費', '水費', '瓦斯費', '網路電信費', '房貸', '稅費', '房租'],
  行: ['油費', '捷運', '公車', '計程車', '高鐵', '台鐵'],
  娛樂: ['美容保養', '健身', '電影票', '演唱會'],
  其他: [],
};
export const CAT_HAS_SUBCAT = ['食', '住', '行', '娛樂', '其他'];

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function fmtAmt(n) {
  return Number(n).toLocaleString('zh-TW', { maximumFractionDigits: 0 });
}

export function formatDateLabel(d) {
  const days = ['日', '一', '二', '三', '四', '五', '六'];
  return `${d}  星期${days[new Date(`${d}T00:00:00`).getDay()]}`;
}

export function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function getAvailableMonths(expenses) {
  const set = new Set(expenses.map((e) => e.date.slice(0, 7)));
  set.add(todayStr().slice(0, 7));
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}
