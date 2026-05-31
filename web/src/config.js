export const CATS = ['食', '衣', '住', '行', '娛樂', '其他'];
export const CAT_COLORS = {
  食: '#c45c4a', 衣: '#9b6b9e', 住: '#5a8fc4', 行: '#4a9e8e', 娛樂: '#c45a82', 其他: '#c4924a',
};
export const SUBCAT_CONFIG = {
  食: ['早餐', '午餐', '晚餐', '下午茶', '保健食品', '水果', '飲料'],
  衣: ['衣服', '褲子', '裙子', '外套', '皮包', '其他'],
  住: ['電費', '水費', '瓦斯費', '網路電信費', '房貸', '稅費', '房租'],
  行: ['油費', '捷運', '公車', '計程車', '高鐵', '台鐵'],
  娛樂: ['美容保養', '健身', '電影票', '演唱會'],
  其他: [],
};
export const CAT_HAS_SUBCAT = ['食', '衣', '住', '行', '娛樂', '其他'];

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

export function getBudgetSelectableMonths(expenses) {
  const set = new Set(getAvailableMonths(expenses));
  const now = new Date();
  for (let i = 0; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function formatBudgetMonthLabel(ym) {
  const cur = todayStr().slice(0, 7);
  if (ym === cur) return `${ym}（本月）`;
  const [y, m] = ym.split('-').map(Number);
  const [cy, cm] = cur.split('-').map(Number);
  const diff = (y - cy) * 12 + (m - cm);
  if (diff === 1) return `${ym}（下月）`;
  if (diff === 2) return `${ym}（下下月）`;
  if (diff === 3) return `${ym}（+3 個月）`;
  if (diff > 0) return `${ym}（預先設定）`;
  return ym;
}

export function isFutureMonth(ym) {
  return ym > todayStr().slice(0, 7);
}

export function getSpentByCategory(list) {
  const totals = {};
  CATS.forEach((c) => { totals[c] = 0; });
  list.forEach((e) => { totals[e.category] = (totals[e.category] || 0) + e.amount; });
  return totals;
}

export function getLast6Months() {
  const result = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    result.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return result;
}
