'use strict';
// HomeLedger: a working household budget planner. State lives in this page;
// every form, filter, checkbox and button updates the figures immediately.

const CATEGORIES = ['Groceries', 'Transport', 'Utilities', 'Dining', 'Health', 'Fun', 'Home'];
const COLORS = {
  Groceries: '#1e7a4f', Transport: '#2f6fb2', Utilities: '#d9930d', Dining: '#c23b2a',
  Health: '#7a4fa3', Fun: '#d1607a', Home: '#4f7a7a',
};

const state = {
  budgets: { Groceries: 450, Transport: 160, Utilities: 210, Dining: 180, Health: 120, Fun: 120, Home: 150 },
  tx: [
    { id: 1, date: '2026-11-01', type: 'income', cat: 'Salary', amount: 2850, note: 'Monthly salary' },
    { id: 2, date: '2026-11-03', type: 'expense', cat: 'Groceries', amount: 96.40, note: 'Weekly supermarket run' },
    { id: 3, date: '2026-11-05', type: 'expense', cat: 'Utilities', amount: 118.20, note: 'Electricity and water' },
    { id: 4, date: '2026-11-07', type: 'expense', cat: 'Transport', amount: 45.00, note: 'Fuel for the car' },
    { id: 5, date: '2026-11-09', type: 'expense', cat: 'Dining', amount: 38.75, note: 'Pizza night with the kids' },
    { id: 6, date: '2026-11-12', type: 'expense', cat: 'Groceries', amount: 88.15, note: 'Market and bakery' },
    { id: 7, date: '2026-11-14', type: 'income', cat: 'Freelance', amount: 320, note: 'Weekend design job' },
    { id: 8, date: '2026-11-16', type: 'expense', cat: 'Health', amount: 54.00, note: 'Pharmacy and vitamins' },
    { id: 9, date: '2026-11-19', type: 'expense', cat: 'Home', amount: 72.30, note: 'Light bulbs and cleaning supplies' },
    { id: 10, date: '2026-11-21', type: 'expense', cat: 'Fun', amount: 29.99, note: 'Cinema tickets' },
    { id: 11, date: '2026-11-24', type: 'expense', cat: 'Transport', amount: 38.50, note: 'Bus passes for December' },
    { id: 12, date: '2026-11-26', type: 'expense', cat: 'Groceries', amount: 102.60, note: 'Big shop before payday' },
    { id: 13, date: '2026-11-27', type: 'expense', cat: 'Dining', amount: 46.20, note: 'Lunch with parents' },
    { id: 14, date: '2026-11-28', type: 'expense', cat: 'Utilities', amount: 64.90, note: 'Internet bill' },
  ],
  bills: [
    { id: 1, name: 'Rent', amount: 950, due: 'Nov 1', paid: true },
    { id: 2, name: 'Electricity', amount: 118.20, due: 'Nov 5', paid: true },
    { id: 3, name: 'Internet', amount: 64.90, due: 'Nov 28', paid: true },
    { id: 4, name: 'Phone plan', amount: 35.00, due: 'Nov 30', paid: false },
    { id: 5, name: 'Home insurance', amount: 52.40, due: 'Nov 30', paid: false },
  ],
  goal: { target: 2400, saved: 1530 },
  nextId: 100,
};

const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const spentByCat = () => {
  const out = {};
  for (const t of state.tx) if (t.type === 'expense') out[t.cat] = (out[t.cat] || 0) + t.amount;
  return out;
};
const totals = () => {
  let inc = 0, exp = 0;
  for (const t of state.tx) { if (t.type === 'income') inc += t.amount; else exp += t.amount; }
  return { inc, exp, left: inc - exp, rate: inc ? Math.round((inc - exp) / inc * 100) : 0 };
};

const VIEWS = ['dashboard', 'transactions', 'budgets', 'bills'];
function showView(name) {
  if (!VIEWS.includes(name)) name = 'dashboard';
  for (const v of VIEWS) document.getElementById('view-' + v).hidden = v !== name;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === name));
  renderAll();
  window.__shotReady = true;
}
function route() { showView((location.hash || '#dashboard').slice(1)); }
addEventListener('hashchange', route);

function renderAll() {
  const t = totals();
  document.getElementById('summary-cards').innerHTML =
    '<div class="kpi in"><div class="v">' + money(t.inc) + '</div><div class="l">Income</div><div class="n">Salary and freelance</div></div>' +
    '<div class="kpi out"><div class="v">' + money(t.exp) + '</div><div class="l">Spent</div><div class="n">' + state.tx.filter((x) => x.type === 'expense').length + ' expenses logged</div></div>' +
    '<div class="kpi"><div class="v">' + money(t.left) + '</div><div class="l">Left to spend</div><div class="n">Before December bills</div></div>' +
    '<div class="kpi"><div class="v">' + t.rate + '%</div><div class="l">Savings rate</div><div class="n">Share of income kept</div></div>';
  drawDonut();
  renderWatch();
  renderRecent();
  renderTx();
  renderBudgets();
  renderBills();
  renderGoal();
}

function drawDonut() {
  const cv = document.getElementById('chart-donut');
  if (!cv || cv.offsetParent === null) return;
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || 480, h = 250;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const spent = spentByCat();
  const cats = CATEGORIES.filter((k) => spent[k]);
  const total = cats.reduce((s, k) => s + spent[k], 0);
  let a = -Math.PI / 2;
  const cx = w / 2, cy = h / 2, r = 92;
  for (const k of cats) {
    const sweep = total ? (spent[k] / total) * Math.PI * 2 : 0;
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, r, a, a + sweep);
    c.closePath();
    c.fillStyle = COLORS[k]; c.fill();
    a += sweep;
  }
  c.beginPath(); c.arc(cx, cy, 52, 0, 7); c.fillStyle = '#fff'; c.fill();
  c.fillStyle = '#1c2430'; c.font = 'bold 17px sans-serif'; c.textAlign = 'center';
  c.fillText(money(total), cx, cy + 2);
  c.fillStyle = '#61707e'; c.font = '12px sans-serif';
  c.fillText('spent', cx, cy + 20);
  document.getElementById('donut-legend').innerHTML = cats.map((k) =>
    '<span><span class="sw" style="background:' + COLORS[k] + '"></span>' + k + ' ' + money(spent[k]) + '</span>').join('');
}

function barClass(pct) { return pct > 100 ? 'over' : pct >= 80 ? 'warn' : ''; }
function renderWatch() {
  const spent = spentByCat();
  const rows = CATEGORIES.map((k) => ({ k, s: spent[k] || 0, b: state.budgets[k] }))
    .sort((a, b2) => (b2.s / b2.b) - (a.s / a.b)).slice(0, 3);
  document.getElementById('watch-list').innerHTML = rows.map((r) => {
    const pct = Math.min(100, r.s / r.b * 100);
    return '<div class="watch-row"><div class="watch-top"><span>' + r.k + '</span>' +
      '<span class="amt">' + money(r.s) + ' of ' + money(r.b) + '</span></div>' +
      '<div class="bar"><div class="bar-fill ' + barClass(r.s / r.b * 100) + '" style="width:' + pct + '%"></div></div></div>';
  }).join('');
}

function txLine(t) {
  const sign = t.type === 'income' ? '+' : '-';
  const cls = t.type === 'income' ? 'amt-in' : 'amt-out';
  return '<div class="tx-row"><div><div>' + t.note + '</div><div class="meta">' +
    t.date + ' · ' + t.cat + '</div></div><div class="' + cls + '">' + sign + money(t.amount).slice(0) + '</div></div>';
}
function renderRecent() {
  const rows = [...state.tx].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 5);
  document.getElementById('recent-list').innerHTML = rows.map(txLine).join('');
}

function renderTx() {
  const filter = document.getElementById('tx-filter').value;
  const rows = [...state.tx]
    .filter((t) => !filter || t.cat === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  document.getElementById('tx-body').innerHTML = rows.map((t) =>
    '<tr><td>' + t.date + '</td><td>' + t.note + '</td><td>' + t.cat + '</td>' +
    '<td class="num">' + (t.type === 'income' ? '+' : '-') + money(t.amount) + '</td>' +
    '<td><button class="del" data-del="' + t.id + '" type="button">Delete</button></td></tr>').join('');
  document.getElementById('tx-count').textContent = rows.length + ' transactions shown';
  document.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tx = state.tx.filter((t) => t.id !== Number(btn.dataset.del));
      renderAll();
    });
  });
}

function renderBudgets() {
  const spent = spentByCat();
  document.getElementById('budget-list').innerHTML = CATEGORIES.map((k) => {
    const s = spent[k] || 0, b = state.budgets[k], pctRaw = s / b * 100;
    const pct = Math.min(100, pctRaw);
    const status = pctRaw > 100 ? 'Over by ' + money(s - b) : money(b - s) + ' left';
    return '<div class="card budget-row"><div class="budget-top"><span><strong>' + k + '</strong></span>' +
      '<span class="amt">' + money(s) + ' of ' + money(b) + ' · ' + status + '</span></div>' +
      '<div class="bar"><div class="bar-fill ' + barClass(pctRaw) + '" style="width:' + pct + '%"></div></div>' +
      '<div class="budget-edit"><label>Monthly limit ($) <input type="number" min="1" step="1" value="' + b + '" id="lim-' + k + '"></label>' +
      '<button class="btn" data-save="' + k + '" type="button">Save limit</button></div></div>';
  }).join('');
  document.querySelectorAll('[data-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = Number(document.getElementById('lim-' + btn.dataset.save).value);
      if (v > 0) { state.budgets[btn.dataset.save] = v; renderAll(); }
    });
  });
}

function renderBills() {
  document.getElementById('bill-list').innerHTML = state.bills.map((b) =>
    '<div class="bill-row' + (b.paid ? ' paid' : '') + '">' +
    '<input type="checkbox" data-bill="' + b.id + '"' + (b.paid ? ' checked' : '') + ' aria-label="Mark ' + b.name + ' paid">' +
    '<span class="name">' + b.name + '</span><span class="due">due ' + b.due + '</span>' +
    '<span class="amt">' + money(b.amount) + '</span></div>').join('');
  const due = state.bills.filter((b) => !b.paid).reduce((s, b) => s + b.amount, 0);
  document.getElementById('bills-total').textContent = due ? money(due) + ' still due' : 'All paid';
  document.querySelectorAll('[data-bill]').forEach((box) => {
    box.addEventListener('change', () => {
      const bill = state.bills.find((b) => b.id === Number(box.dataset.bill));
      bill.paid = box.checked;
      renderBills();
    });
  });
}

function renderGoal() {
  const g = state.goal;
  document.getElementById('goal-figure').textContent = money(g.saved);
  document.getElementById('goal-bar').style.width = Math.min(100, g.saved / g.target * 100) + '%';
  document.getElementById('goal-note').textContent =
    Math.round(g.saved / g.target * 100) + '% of the ' + money(g.target) + ' goal · ' +
    money(g.target - g.saved) + ' to go. Three months of essential bills, the household rule.';
}

// ---------- forms ----------
const catSelect = document.getElementById('tx-cat');
const filterSelect = document.getElementById('tx-filter');
function syncCategoryOptions() {
  const cats = [...CATEGORIES, 'Salary', 'Freelance'];
  catSelect.innerHTML = cats.map((k) => '<option>' + k + '</option>').join('');
  filterSelect.innerHTML = '<option value="">All categories</option>' + cats.map((k) => '<option>' + k + '</option>').join('');
}
syncCategoryOptions();
document.getElementById('tx-type').addEventListener('change', (e) => {
  catSelect.innerHTML = (e.target.value === 'income' ? ['Salary', 'Freelance'] : CATEGORIES)
    .map((k) => '<option>' + k + '</option>').join('');
});
filterSelect.addEventListener('change', renderTx);
document.getElementById('tx-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const amount = Number(document.getElementById('tx-amount').value);
  if (!(amount > 0)) return;
  state.tx.push({
    id: state.nextId++,
    date: document.getElementById('tx-date').value || '2026-11-29',
    type: document.getElementById('tx-type').value,
    cat: catSelect.value,
    amount,
    note: document.getElementById('tx-note').value.trim() || catSelect.value,
  });
  document.getElementById('tx-msg').textContent = 'Added. The dashboard, budgets and totals now include it.';
  document.getElementById('tx-amount').value = '';
  document.getElementById('tx-note').value = '';
  renderAll();
});
document.getElementById('goal-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const amount = Number(document.getElementById('goal-amount').value);
  if (!(amount > 0)) return;
  state.goal.saved = Math.min(state.goal.target, state.goal.saved + amount);
  document.getElementById('goal-msg').textContent = 'Added ' + money(amount) + ' to the emergency fund.';
  document.getElementById('goal-amount').value = '';
  renderGoal();
});

const startView = new URLSearchParams(location.search).get('view');
if (startView) location.hash = '#' + startView;
route();
addEventListener('resize', () => drawDonut());
