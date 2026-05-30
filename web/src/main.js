import { supabase, supabaseConfigured } from './supabase.js';
import {
  CAT_HAS_SUBCAT,
  SUBCAT_CONFIG,
  escHtml,
  fmtAmt,
  formatDateLabel,
  getAvailableMonths,
  todayStr,
} from './config.js';

let allExpenses = [];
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

function updateSummary() {
  const today = todayStr();
  const ym = today.slice(0, 7);
  const todayAmt = allExpenses.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
  const monthList = allExpenses.filter((e) => e.date.startsWith(ym));
  $('todayTotal').textContent = fmtAmt(todayAmt);
  $('monthTotal').textContent = fmtAmt(monthList.reduce((s, e) => s + e.amount, 0));
  $('monthCount').textContent = monthList.length;
}

function populateMonthSelector() {
  const months = getAvailableMonths(allExpenses);
  const sel = $('historyMonth');
  const cur = sel.value;
  sel.innerHTML = months.map((m) => `<option value="${m}">${m}</option>`).join('');
  if (cur && months.includes(cur)) sel.value = cur;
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

async function loadAll() {
  showLoading(true);
  try {
    await fetchExpenses();
    updateSummary();
    populateMonthSelector();
    renderHistory();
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
    options: { shouldCreateUser: true },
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
  $('loginOtp').focus();
  showToast('驗證碼已寄出，請查收 Email');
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

async function signOut() {
  await supabase.auth.signOut();
  currentUser = null;
  allExpenses = [];
  showLogin(true);
}

async function onAuthReady(session) {
  if (!session?.user) {
    showLogin(true);
    return;
  }

  currentUser = session.user;
  showLogin(false);

  const today = todayStr();
  $('expDate').value = today;
  $('headerDate').textContent = formatDateLabel(today);
  renderSubcats('食');
  await loadAll();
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
  $('logoutBtn').addEventListener('click', signOut);
  $('submitBtn').addEventListener('click', submitExpense);
  $('historyMonth').addEventListener('change', renderHistory);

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
  $('emailStep').classList.add('hidden');
  $('otpStep').classList.add('hidden');
  $('loginDesc').classList.add('hidden');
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

async function init() {
  bindEvents();

  if (!supabaseConfigured) {
    showSetupError();
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  await onAuthReady(session);

  supabase.auth.onAuthStateChange((_event, session) => {
    onAuthReady(session);
  });
}

init();
