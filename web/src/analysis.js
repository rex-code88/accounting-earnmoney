import Chart from 'chart.js/auto';
import {
  CATS, CAT_COLORS, escHtml, fmtAmt, getLast6Months, getSpentByCategory,
} from './config.js';

Chart.defaults.color = '#8a8278';
Chart.defaults.borderColor = 'rgba(201,162,39,0.1)';

let pieChartInst = null;
let barChartInst = null;
let subcatChartInst = null;

export function renderPie(list) {
  const totals = getSpentByCategory(list);
  const labels = CATS.filter((c) => totals[c] > 0);
  const values = labels.map((c) => totals[c]);
  const colors = labels.map((c) => CAT_COLORS[c]);
  const total = values.reduce((a, b) => a + b, 0);

  if (pieChartInst) pieChartInst.destroy();
  pieChartInst = null;
  if (!labels.length) return;

  pieChartInst = new Chart(document.getElementById('pieChart'), {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data: values, backgroundColor: colors, borderWidth: 2, borderColor: '#000000' }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { size: 12, family: "'Cormorant Garamond', serif" }, padding: 12, color: '#8a8278' },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}  $${fmtAmt(ctx.raw)}  (${total ? ((ctx.raw / total) * 100).toFixed(1) : 0}%)`,
          },
        },
      },
    },
  });
}

export function renderSubcatAnalysis(ym, cat, allExpenses) {
  const list = allExpenses.filter((e) => e.date.startsWith(ym) && e.category === cat && e.subCategory);

  const totals = {};
  list.forEach((e) => { totals[e.subCategory] = (totals[e.subCategory] || 0) + e.amount; });
  const labels = Object.keys(totals).sort((a, b) => totals[b] - totals[a]);
  const values = labels.map((l) => totals[l]);
  const total = values.reduce((a, b) => a + b, 0);

  if (subcatChartInst) subcatChartInst.destroy();
  subcatChartInst = null;

  const tableEl = document.getElementById('subcatTable');
  if (!labels.length) {
    tableEl.innerHTML = '<div class="empty-hint">此分類本月尚無子分類資料</div>';
    return;
  }

  const colors = labels.map((_, i) => `hsl(43, ${58 - i * 3}%, ${48 - i * 4}%)`);

  subcatChartInst = new Chart(document.getElementById('subcatChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: `${cat} 子分類`,
        data: values,
        backgroundColor: colors,
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { callback: (v) => `$${fmtAmt(v)}`, color: '#8a8278' }, grid: { color: 'rgba(201,162,39,0.08)' } },
        y: { ticks: { color: '#8a8278' }, grid: { display: false } },
      },
    },
  });

  tableEl.innerHTML = `
    <table class="subcat-table">
      <thead><tr><th>子分類</th><th>金額</th><th>佔比</th></tr></thead>
      <tbody>
        ${labels.map((l) => `<tr>
          <td>${escHtml(l)}</td>
          <td>$${fmtAmt(totals[l])}</td>
          <td>${total ? ((totals[l] / total) * 100).toFixed(1) : 0}%</td>
        </tr>`).join('')}
        <tr><td>合計</td><td>$${fmtAmt(total)}</td><td>100%</td></tr>
      </tbody>
    </table>`;
}

export function renderBar(allExpenses) {
  const months = getLast6Months();
  const datasets = CATS.map((cat) => ({
    label: cat,
    data: months.map((m) => allExpenses
      .filter((e) => e.date.startsWith(m) && e.category === cat)
      .reduce((s, e) => s + e.amount, 0)),
    backgroundColor: CAT_COLORS[cat],
    borderRadius: 4,
    borderSkipped: false,
  }));

  if (barChartInst) barChartInst.destroy();
  barChartInst = new Chart(document.getElementById('barChart'), {
    type: 'bar',
    data: { labels: months.map((m) => `${m.slice(5)}月`), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { size: 10, family: "'Cormorant Garamond', serif" }, padding: 8, color: '#8a8278' },
        },
      },
      scales: {
        x: { stacked: true, ticks: { color: '#8a8278' }, grid: { color: 'rgba(201,162,39,0.08)' } },
        y: { stacked: true, ticks: { callback: (v) => `$${fmtAmt(v)}`, color: '#8a8278' }, grid: { color: 'rgba(201,162,39,0.06)' } },
      },
    },
  });
}

export function buildCompareHtml(mA, mB, allExpenses) {
  const totA = getSpentByCategory(allExpenses.filter((e) => e.date.startsWith(mA)));
  const totB = getSpentByCategory(allExpenses.filter((e) => e.date.startsWith(mB)));
  const sumA = Object.values(totA).reduce((a, b) => a + b, 0);
  const sumB = Object.values(totB).reduce((a, b) => a + b, 0);

  const rows = CATS.map((c) => {
    const diff = totA[c] - totB[c];
    const arrow = diff > 0
      ? `<span style="color:var(--danger)">▲ $${fmtAmt(diff)}</span>`
      : diff < 0
        ? `<span style="color:var(--success)">▼ $${fmtAmt(-diff)}</span>`
        : '<span style="opacity:.5">─</span>';
    return `<tr>
      <td><span style="color:${CAT_COLORS[c]}">●</span> ${c}</td>
      <td>$${fmtAmt(totA[c])}</td>
      <td>$${fmtAmt(totB[c])}</td>
      <td>${arrow}</td>
    </tr>`;
  }).join('');

  const totalDiff = sumA - sumB;
  const totalArrow = totalDiff > 0
    ? `<span style="color:var(--danger)">▲ $${fmtAmt(totalDiff)}</span>`
    : totalDiff < 0
      ? `<span style="color:var(--success)">▼ $${fmtAmt(-totalDiff)}</span>`
      : '<span style="opacity:.5">─</span>';

  return `
    <table class="compare-table">
      <thead><tr><th>分類</th><th>${mA}</th><th>${mB}</th><th>差異</th></tr></thead>
      <tbody>${rows}
        <tr><td>合計</td><td>$${fmtAmt(sumA)}</td><td>$${fmtAmt(sumB)}</td><td>${totalArrow}</td></tr>
      </tbody>
    </table>`;
}
