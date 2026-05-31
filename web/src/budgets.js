import {
  CATS, CAT_COLORS, fmtAmt, getSpentByCategory, isFutureMonth,
} from './config.js';

export async function fetchBudgets(supabase, month) {
  const { data, error } = await supabase
    .from('budgets')
    .select('category, amount')
    .eq('month', month);

  if (error) throw error;
  const obj = {};
  (data || []).forEach((r) => { obj[r.category] = Number(r.amount); });
  return obj;
}

export async function saveBudgetsToDb(supabase, userId, month, budgets) {
  const { error: delError } = await supabase.from('budgets').delete().eq('month', month);
  if (delError) throw delError;

  const rows = Object.entries(budgets)
    .filter(([, v]) => v > 0)
    .map(([category, amount]) => ({
      user_id: userId,
      month,
      category,
      amount,
    }));

  if (rows.length) {
    const { error } = await supabase.from('budgets').insert(rows);
    if (error) throw error;
  }
}

export function renderBudgetFormEl(formEl, budgets) {
  formEl.innerHTML = CATS.map((cat) => `
    <div class="budget-row">
      <div class="budget-cat ${cat}">${cat}</div>
      <div class="budget-info">
        <div class="budget-name">${cat} 類預算</div>
      </div>
      <input type="number" class="budget-input" id="budget-${cat}"
        placeholder="選填" min="0" step="1"
        value="${budgets[cat] ? budgets[cat] : ''}">
    </div>
  `).join('');
}

export function renderBudgetProgressEl(el, month, allExpenses, budgets) {
  const list = allExpenses.filter((e) => e.date.startsWith(month));
  const spent = getSpentByCategory(list);
  const hasBudget = CATS.some((c) => budgets[c] > 0);
  const future = isFutureMonth(month);

  if (!hasBudget) {
    el.innerHTML = '<div class="empty-hint">尚未設定預算，可在上方輸入各分類預算</div>';
    return;
  }

  const futureNote = future
    ? '<p class="hint-text" style="margin-bottom:12px">此月份尚未到來，以下為預先設定的預算。</p>'
    : '';

  el.innerHTML = futureNote + CATS.filter((c) => budgets[c] > 0).map((cat) => {
    const budget = budgets[cat];
    const used = spent[cat] || 0;
    const pct = budget > 0 ? Math.min((used / budget) * 100, 100) : 0;
    const over = !future && used > budget;
    const warn = !future && !over && pct >= 80;
    const barCls = over ? 'over' : (warn ? 'warn' : '');
    const pctLabel = future ? '預設' : `${Math.round((used / budget) * 100)}%`;
    const boom = over ? '<span class="budget-boom" title="已超出預算">💥</span>' : '';
    return `
      <div class="budget-row${over ? ' is-over' : ''}" style="flex-direction:column;align-items:stretch;padding:12px 0">
        <div style="display:flex;align-items:center;gap:10px">
          <div class="budget-cat ${cat}">${cat}</div>
          <div class="budget-info">
            <div class="budget-name">${cat}${boom}</div>
            <div class="budget-meta">
              <span>已用 $${fmtAmt(used)}</span>
              <span>預算 $${fmtAmt(budget)}</span>
            </div>
          </div>
          <div style="font-size:.85rem;font-weight:700;color:${over ? 'var(--danger)' : 'var(--gold-l)'}">
            ${over ? '💥 ' : ''}${pctLabel}
          </div>
        </div>
        <div class="budget-progress-wrap">
          <div class="budget-bar-bg">
            <div class="budget-bar-fill ${barCls}" style="width:${pct}%"></div>
          </div>
        </div>
      </div>`;
  }).join('');
}

export function renderAnalysisBudgetEl(el, month, allExpenses, budgets) {
  const list = allExpenses.filter((e) => e.date.startsWith(month));
  const spent = getSpentByCategory(list);
  const hasBudget = CATS.some((c) => budgets[c] > 0);

  if (!hasBudget) {
    el.innerHTML = '<div class="empty-hint">尚未設定預算，可至「預算」頁面設定</div>';
    return;
  }

  el.innerHTML = CATS.filter((c) => budgets[c] > 0).map((cat) => {
    const budget = budgets[cat];
    const used = spent[cat] || 0;
    const pct = Math.min((used / budget) * 100, 100);
    const over = used > budget;
    const barCls = over ? 'over' : (pct >= 80 ? 'warn' : '');
    return `
      <div style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:4px">
          <span><span style="color:${CAT_COLORS[cat]}">●</span> ${cat}</span>
          <span style="color:${over ? 'var(--danger)' : 'var(--text-muted)'}">$${fmtAmt(used)} / $${fmtAmt(budget)}</span>
        </div>
        <div class="budget-bar-bg"><div class="budget-bar-fill ${barCls}" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');
}

export function readBudgetFormValues() {
  const budgets = {};
  CATS.forEach((cat) => {
    const val = document.getElementById(`budget-${cat}`)?.value;
    if (val !== '' && val != null) budgets[cat] = parseFloat(val) || 0;
  });
  return budgets;
}
