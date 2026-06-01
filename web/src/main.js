import { supabase, supabaseConfigured } from './supabase.js';
import { initGA, trackEvent } from './ga.js';
import {
  buildCompareHtml,
  renderBar,
  renderPie,
  renderSubcatAnalysis,
} from './analysis.js';
import {
  fetchBudgets,
  readBudgetFormValues,
  renderAnalysisBudgetEl,
  renderBudgetFormEl,
  renderBudgetProgressEl,
  saveBudgetsToDb,
} from './budgets.js';
import {
  CAT_HAS_SUBCAT,
  SUBCAT_CONFIG,
  escHtml,
  fmtAmt,
  formatDateLabel,
  formatBudgetMonthLabel,
  getAvailableMonths,
  getBudgetSelectableMonths,
  todayStr,
} from './config.js';

let allExpenses = [];
let allBudgets = {};
let currentUser = null;
let pendingEmail = '';

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function showLoading(on) {
  $('loading').classList.toggle('show', on);
}

function showLogin(show) {
  $('loginScreen').classList.toggle('hidden', !show);
  $('appRoot').classList.toggle('hidden', show);
}

function mapRow(row) {
  return {
    id: row.id,
    date: row.date,
    category: row.category,
    subCategory: row.sub_category || '',
    amount: Number(row.amount),
    notes: row.notes || '',
  };
}

async function fetchExpenses() {
  const { data, error } = await supabase
    .from('expenses')
    .select('id, date, category, sub_category, amount, notes')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  allExpenses = (data || []).map(mapRow);
}

async function loadBudgetsForMonth(month) {
  try {
    allBudgets = await fetchBudgets(supabase, month);
  } catch {
    allBudgets = {};
  }
}

function updateSummary() {
  const today = todayStr();
  const ym = today.slice(0, 7);
  const todayAmt = allExpenses.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
  const monthList = allExpenses.filter((e) => e.date.startsWith(ym));
  const monthAmt = monthList.reduce((s, e) => s + e.amount, 0);
  const totalBudget = Object.values(allBudgets).reduce((s, v) => s + v, 0);
  const remain = totalBudget > 0 ? totalBudget - monthAmt : null;

  $('todayTotal').textContent = fmtAmt(todayAmt);
  $('monthTotal').textContent = fmtAmt(monthAmt);
  $('monthCount').textContent = monthList.length;

  const remainEl = $('budgetRemain');
  remainEl.textContent = remain !== null
    ? (remain >= 0 ? fmtAmt(remain) : `-${fmtAmt(-remain)}`)
    : '-';
  remainEl.style.color = remain !== null && remain < 0 ? 'var(--danger)' : '';
}

function populateMonthSelectors() {
  const months = getAvailableMonths(allExpenses);
  ['historyMonth', 'analysisMonth', 'cmpA', 'cmpB'].forEach((id) => {
    const sel = $(id);
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML = months.map((m) => `<option value="${m}">${m}</option>`).join('');
    if (cur && months.includes(cur)) sel.value = cur;
  });
  if (months.length >= 2) $('cmpB').value = months[1];

  const budgetMonths = getBudgetSelectableMonths(allExpenses);
  const budgetSel = $('budgetMonth');
  if (budgetSel) {
    const cur = budgetSel.value;
    const thisMonth = todayStr().slice(0, 7);
    budgetSel.innerHTML = budgetMonths.map((m) =>
      `<option value="${m}">${formatBudgetMonthLabel(m)}</option>`
    ).join('');
    if (cur && budgetMonths.includes(cur)) budgetSel.value = cur;
    else if (budgetMonths.includes(thisMonth)) budgetSel.value = thisMonth;
  }
}

function renderSubcats(cat) {
  const section = $('subcatSection');
  const pillsEl = $('subcatPills');
  const customInput = $('subcatCustom');

  customInput.value = '';
  $('selectedSubcat').value = '';

  if (!CAT_HAS_SUBCAT.includes(cat)) {
    section.classList.remove('show');
    pillsEl.innerHTML = '';
    return;
  }

  section.classList.add('show');
  $('subcatLabel').textContent = `${cat} · 子分類`;
  const subcats = SUBCAT_CONFIG[cat] || [];

  if (subcats.length) {
    pillsEl.style.display = '';
    pillsEl.innerHTML = subcats
      .map((s, i) => `<div class="subcat-pill${i === 0 ? ' active' : ''}" data-subcat="${s}">${s}</div>`)
      .join('');
    customInput.placeholder = '自行輸入子分類名稱';
    pillsEl.querySelectorAll('.subcat-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        pillsEl.querySelectorAll('.subcat-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        customInput.value = '';
        $('selectedSubcat').value = pill.dataset.subcat;
      });
    });
    $('selectedSubcat').value = subcats[0];
  } else {
    pillsEl.innerHTML = '';
    pillsEl.style.display = 'none';
    customInput.placeholder = '請輸入子分類名稱';
  }
}

function getSubCategoryValue() {
  const cat = $('selectedCat').value;
  const custom = $('subcatCustom').value.trim();
  if (custom) return custom;
  if (cat === '其他') return custom;
  return $('selectedSubcat').value;
}

function renderHistory() {
  const ym = $('historyMonth').value;
  const list = allExpenses
    .filter((e) => e.date.startsWith(ym))
    .sort((a, b) => b.date.localeCompare(a.date));

  $('historyCount').textContent = list.length;
  const el = $('historyList');

  if (!list.length) {
    el.innerHTML = '<div class="empty-hint">這個月還沒有記帳紀錄</div>';
    return;
  }

  el.innerHTML = list
    .map(
      (e) => `
    <div class="expense-item">
      <div class="cat-badge ${e.category}">${e.category}</div>
      <div class="expense-info">
        <div class="expense-notes">
          ${e.subCategory ? `<span class="subcat-tag">${escHtml(e.subCategory)}</span>` : ''}
          ${escHtml(e.notes) || '<span style="opacity:.6">（無備註）</span>'}
        </div>
        <div class="expense-date">${e.date}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
        <div class="expense-amount">$${fmtAmt(e.amount)}</div>
        <button class="btn btn-danger" type="button" data-delete="${e.id}">刪除</button>
      </div>
    </div>`
    )
    .join('');

  el.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => deleteExpense(btn.dataset.delete));
  });
}

async function renderAnalysisBudget(ym) {
  const month = ym || $('analysisMonth').value;
  try {
    const budgets = await fetchBudgets(supabase, month);
    renderAnalysisBudgetEl($('analysisBudget'), month, allExpenses, budgets);
  } catch {
    $('analysisBudget').innerHTML = '<div class="empty-hint">載入預算失敗</div>';
  }
}

function renderAnalysis() {
  const ym = $('analysisMonth').value;
  const list = allExpenses.filter((e) => e.date.startsWith(ym));
  renderAnalysisBudget(ym);
  renderPie(list);
  renderSubcatAnalysis(ym, $('subcatAnalysisCat').value, allExpenses);
  renderBar(allExpenses);
}

function renderCompare() {
  const mA = $('cmpA').value;
  const mB = $('cmpB').value;
  if (mA === mB) {
    showToast('請選擇不同月份');
    return;
  }
  $('compareResult').innerHTML = buildCompareHtml(mA, mB, allExpenses);
}

async function loadBudgetForm() {
  const month = $('budgetMonth').value || todayStr().slice(0, 7);
  await loadBudgetsForMonth(month);
  renderBudgetFormEl($('budgetForm'), allBudgets);
  renderBudgetProgressEl($('budgetProgress'), month, allExpenses, allBudgets);
}

async function saveBudgets() {
  const month = $('budgetMonth').value;
  const budgets = readBudgetFormValues();
  showLoading(true);
  try {
    await saveBudgetsToDb(supabase, currentUser.id, month, budgets);
    await loadBudgetsForMonth(month);
    if (month === todayStr().slice(0, 7)) updateSummary();
    renderBudgetProgressEl($('budgetProgress'), month, allExpenses, allBudgets);
    renderAnalysisBudget(month);
    showToast('預算已儲存');
  } catch (err) {
    showToast('儲存失敗：' + err.message);
  } finally {
    showLoading(false);
  }
}

async function loadAll() {
  showLoading(true);
  try {
    const ym = todayStr().slice(0, 7);
    await fetchExpenses();
    await loadBudgetsForMonth(ym);
    updateSummary();
    populateMonthSelectors();
    renderHistory();
    renderAnalysis();
    await loadBudgetForm();
  } catch (err) {
    showToast('載入失敗：' + err.message);
  } finally {
    showLoading(false);
  }
}

async function submitExpense() {
  const amount = parseFloat($('amount').value);
  if (!amount || amount <= 0) {
    showToast('請輸入有效金額');
    return;
  }

  const category = $('selectedCat').value;
  const subCategory = getSubCategoryValue();
  if (CAT_HAS_SUBCAT.includes(category) && !subCategory) {
    showToast(category === '其他' ? '請輸入子分類名稱' : '請選擇或輸入子分類');
    return;
  }

  const btn = $('submitBtn');
  btn.disabled = true;
  showLoading(true);

  const { error } = await supabase.from('expenses').insert({
    user_id: currentUser.id,
    date: $('expDate').value || todayStr(),
    category,
    sub_category: subCategory,
    amount,
    notes: $('notes').value.trim(),
  });

  btn.disabled = false;

  if (error) {
    showLoading(false);
    showToast('記帳失敗：' + error.message);
    return;
  }

  $('amount').value = '';
  $('notes').value = '';
  renderSubcats(category);
  trackEvent('add_expense', { category, amount });
  showToast('記帳成功');
  await loadAll();
}

async function deleteExpense(id) {
  if (!confirm('確定要刪除這筆記錄？')) return;
  showLoading(true);
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) {
    showLoading(false);
    showToast('刪除失敗');
    return;
  }
  showToast('已刪除');
  await loadAll();
}

function switchPage(name, btn) {
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  $(`page-${name}`).classList.add('active');
  btn.classList.add('active');
  if (name === 'history') renderHistory();
  if (name === 'analysis') renderAnalysis();
  if (name === 'budget') loadBudgetForm();
}

async function sendOtp() {
  const email = $('loginEmail').value.trim();
  if (!email || !email.includes('@')) {
    showToast('請輸入有效的 Email');
    return;
  }

  const btn = $('sendOtpBtn');
  btn.disabled = true;
  showLoading(true);

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: window.location.origin,
    },
  });

  btn.disabled = false;
  showLoading(false);

  if (error) {
    showToast('寄送失敗：' + error.message);
    return;
  }

  pendingEmail = email;
  $('otpEmailDisplay').textContent = email;
  $('emailStep').classList.add('hidden');
  $('otpStep').classList.remove('hidden');
  $('loginOtp').value = '';
  showToast('登入信已寄出，請到信箱點確認連結');
}

async function verifyOtp() {
  const token = $('loginOtp').value.trim();
  if (!token || token.length < 6) {
    showToast('請輸入 6 位數驗證碼');
    return;
  }

  const btn = $('verifyOtpBtn');
  btn.disabled = true;
  showLoading(true);

  const { error } = await supabase.auth.verifyOtp({
    email: pendingEmail,
    token,
    type: 'email',
  });

  btn.disabled = false;
  showLoading(false);

  if (error) showToast('驗證失敗：' + error.message);
}

function backToEmailStep() {
  $('otpStep').classList.add('hidden');
  $('emailStep').classList.remove('hidden');
  pendingEmail = '';
}

function switchLoginMethod(method) {
  document.querySelectorAll('.login-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.method === method);
  });
  $('passwordMethod').classList.toggle('hidden', method !== 'password');
  $('linkMethod').classList.toggle('hidden', method !== 'link');
}

async function passwordLogin() {
  const email = $('pwEmail').value.trim();
  const password = $('pwPassword').value;
  if (!email || !email.includes('@')) {
    showToast('請輸入有效的 Email');
    return;
  }
  if (!password) {
    showToast('請輸入密碼');
    return;
  }

  const btn = $('pwLoginBtn');
  btn.disabled = true;
  showLoading(true);

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  btn.disabled = false;
  showLoading(false);

  if (error) {
    showToast('登入失敗：帳號或密碼錯誤。首次使用請改用 Email 連結登入');
  }
}

function openAccountModal() {
  if (!currentUser) return;
  $('accountEmailLine').textContent = `目前登入：${currentUser.email}`;
  $('acctName').value = currentUser.user_metadata?.display_name || '';
  $('acctPassword').value = '';
  $('acctPassword2').value = '';
  $('accountModal').classList.remove('hidden');
}

function closeAccountModal() {
  $('accountModal').classList.add('hidden');
}

async function saveAccount() {
  const name = $('acctName').value.trim();
  const pw = $('acctPassword').value;
  const pw2 = $('acctPassword2').value;

  if (pw || pw2) {
    if (pw.length < 6) {
      showToast('密碼至少需 6 碼');
      return;
    }
    if (pw !== pw2) {
      showToast('兩次輸入的密碼不一致');
      return;
    }
  }

  const payload = { data: { display_name: name } };
  if (pw) {
    payload.password = pw;
    payload.data.has_password = true;
  }

  showLoading(true);
  const { data, error } = await supabase.auth.updateUser(payload);
  showLoading(false);

  if (error) {
    showToast('儲存失敗：' + error.message);
    return;
  }

  if (data?.user) currentUser = data.user;
  applyDisplayName();
  closeAccountModal();
  showToast(pw ? '已儲存，下次可用 Email + 密碼登入' : '已儲存');
}

function applyDisplayName() {
  const name = currentUser?.user_metadata?.display_name;
  const today = todayStr();
  $('headerDate').textContent = name
    ? `${name} · ${formatDateLabel(today)}`
    : formatDateLabel(today);
}

async function signOut() {
  await supabase.auth.signOut();
  currentUser = null;
  allExpenses = [];
  allBudgets = {};
  showLogin(true);
}

async function onAuthReady(session) {
  if (!session?.user) {
    showLogin(true);
    return;
  }

  const firstThisSession = !currentUser;
  currentUser = session.user;
  showLogin(false);
  if (firstThisSession) trackEvent('login', { method: 'supabase' });

  const today = todayStr();
  $('expDate').value = today;
  $('expDate').max = today;
  $('expDate').removeAttribute('min');
  applyDisplayName();
  renderSubcats('食');
  await loadAll();

  if (!currentUser.user_metadata?.has_password) {
    showToast('建議到右上角「帳號」設定密碼，下次可直接登入');
  }
}

function bindEvents() {
  $('sendOtpBtn').addEventListener('click', sendOtp);
  $('verifyOtpBtn').addEventListener('click', verifyOtp);
  $('backEmailBtn').addEventListener('click', backToEmailStep);
  $('loginEmail').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendOtp();
  });
  $('loginOtp').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') verifyOtp();
  });

  document.querySelectorAll('.login-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchLoginMethod(tab.dataset.method));
  });
  $('toLinkBtn').addEventListener('click', () => switchLoginMethod('link'));
  $('pwLoginBtn').addEventListener('click', passwordLogin);
  $('pwPassword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') passwordLogin();
  });

  $('accountBtn').addEventListener('click', openAccountModal);
  $('closeAccountBtn').addEventListener('click', closeAccountModal);
  $('saveAccountBtn').addEventListener('click', saveAccount);
  $('accountModal').addEventListener('click', (e) => {
    if (e.target === $('accountModal')) closeAccountModal();
  });

  $('logoutBtn').addEventListener('click', signOut);
  $('submitBtn').addEventListener('click', submitExpense);

  const expDate = $('expDate');
  const openDatePicker = () => {
    try {
      if (typeof expDate.showPicker === 'function') expDate.showPicker();
    } catch {
      // 部分瀏覽器需使用者手勢，失敗時忽略，仍可用原生點擊
    }
  };
  expDate.addEventListener('click', openDatePicker);
  expDate.addEventListener('focus', openDatePicker);
  $('historyMonth').addEventListener('change', renderHistory);
  $('analysisMonth').addEventListener('change', renderAnalysis);
  $('subcatAnalysisCat').addEventListener('change', () => {
    renderSubcatAnalysis($('analysisMonth').value, $('subcatAnalysisCat').value, allExpenses);
  });
  $('compareBtn').addEventListener('click', renderCompare);
  $('budgetMonth').addEventListener('change', loadBudgetForm);
  $('saveBudgetBtn').addEventListener('click', saveBudgets);

  document.querySelectorAll('#catPills .cat-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#catPills .cat-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      $('selectedCat').value = pill.dataset.cat;
      renderSubcats(pill.dataset.cat);
    });
  });

  $('subcatCustom').addEventListener('input', () => {
    if ($('subcatCustom').value.trim()) {
      document.querySelectorAll('.subcat-pill').forEach((p) => p.classList.remove('active'));
      $('selectedSubcat').value = '';
    }
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchPage(btn.dataset.page, btn));
  });
}

function showSetupError() {
  showLogin(true);
  $('loginTabs').classList.add('hidden');
  $('passwordMethod').classList.add('hidden');
  $('linkMethod').classList.add('hidden');
  $('setupError').classList.remove('hidden');
  $('setupError').innerHTML = `
    <strong>尚未設定 Supabase</strong><br><br>
    1. 複製 <code>.env.example</code> 為 <code>.env.local</code><br>
    2. 填入 Supabase URL 與 anon key<br>
    3. 在 Supabase SQL Editor 執行 <code>supabase/schema.sql</code><br>
    4. 執行 <code>npm run dev</code> 重新啟動<br><br>
    詳見 <code>web/DEPLOY.md</code>
  `;
}

function getUrlAuthError() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(window.location.search);
  const raw = hash.get('error_description') || query.get('error_description')
    || hash.get('error') || query.get('error');
  return raw ? decodeURIComponent(raw.replace(/\+/g, ' ')) : null;
}

function clearUrlParams() {
  const clean = window.location.href.split('#')[0].split('?')[0];
  window.history.replaceState({}, '', clean);
}

async function init() {
  initGA();
  bindEvents();

  if (!supabaseConfigured) {
    showSetupError();
    return;
  }

  const urlErr = getUrlAuthError();
  if (urlErr) {
    clearUrlParams();
    switchLoginMethod('link');
    showToast(`登入連結失效：${urlErr}。請重新寄送登入連結`);
  }

  const { data: { session } } = await supabase.auth.getSession();
  await onAuthReady(session);

  supabase.auth.onAuthStateChange((_event, session) => {
    onAuthReady(session);
  });
}

init();
