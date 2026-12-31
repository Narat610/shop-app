// ហិរញ្ញវត្ថុ: ចំណូល ចំណាយ សាច់ប្រាក់/ធនាគារ ប្រាក់ចំណេញ
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, num, r2, L, cfg, icon, toast, modal, confirmBox, money, dt, isoDay, parseDay, opts } from '../ui.js';
import { summary, rangeOf, RANGES, inR, balances, EXP_CATS, INC_CATS, catLabel } from '../logic.js';
import { me, isManager } from '../session.js';

let el, fr = 'month', ft = '';

export default {
  needFull: ['orders', 'finance'],
  mount(root) {
    el = root;
    el.innerHTML = `<div class="page-h"><div><h1>${L('ហិរញ្ញវត្ថុ', 'Finance')}</h1><p>${L('ចំណូល ចំណាយ និងប្រាក់ចំណេញ', 'Income, expenses and profit')}</p></div>
      <select class="in" id="fr" style="width:auto">${opts(RANGES(), fr, 0, 1)}</select>
      <button class="btn" id="fInc">${icon('plus')}${L('ចំណូល', 'Income')}</button>
      <button class="btn white" id="fExp">${icon('plus')}${L('ចំណាយ', 'Expense')}</button></div>
      <div class="grid g4" id="fKpi"></div>
      <div class="grid g2"><div class="glass card"><h2>${L('សាច់ប្រាក់ និងធនាគារ', 'Cash & bank')}</h2><div id="fAcc"></div></div>
        <div class="glass card"><h2>${L('ចំណាយតាមប្រភេទ', 'Expenses by category')}</h2><div class="bars" id="fCat"></div></div></div>
      <div class="glass card"><div class="card-h"><h2>${L('កំណត់ត្រាចំណូល និងចំណាយ', 'Income & expense records')}</h2>
        <select class="in" id="ft" style="width:auto">${opts([['', L('ទាំងអស់', 'All')], ['income', L('ចំណូល', 'Income')], ['expense', L('ចំណាយ', 'Expense')]], ft, 0, 1)}</select></div><div id="fList"></div></div>`;
    $('#fr').onchange = e => { fr = e.target.value; draw(); };
    $('#ft').onchange = e => { ft = e.target.value; draw(); };
    $('#fInc').onclick = () => openRecord('income');
    $('#fExp').onclick = () => openRecord('expense');
    draw();
  },
  update(ch) { if (ch.has('finance') || ch.has('orders') || ch.has('settings')) draw(); }
};

function draw() {
  if (!el || !$('#fKpi')) return;
  const rg = rangeOf(fr), s = summary(rg);
  const k = (l, v, sub, cls = '') => `<div class="glass kpi"><div class="l">${l}</div><div class="v ${cls}">${v}</div>${sub ? `<div class="s mut">${sub}</div>` : ''}</div>`;
  $('#fKpi').innerHTML = k(L('ចំណូលពីការលក់', 'Sales revenue'), money(s.revenue + s.shipFee), `${s.n} ${L('កុម្មង់', 'orders')}`)
    + k(L('ថ្លៃដើមទំនិញ', 'Cost of goods'), money(s.cogs), L('ថ្លៃដើមនៃទំនិញដែលបានលក់', 'Cost of items sold'))
    + k(L('ចំណាយសរុប', 'Total expenses'), money(s.expenses + s.shipCost + s.packCost), L('រួមទាំងថ្លៃដឹក និងវេចខ្ចប់', 'incl. delivery & packaging'))
    + k(L('ប្រាក់ចំណេញសុទ្ធ', 'Net profit'), money(s.net), `${L('ចំណេញដុល', 'Gross')}: ${money(s.gross + s.shipCost + s.packCost)}`, s.net < 0 ? 'down' : '');
  const b = balances(), c = cfg();
  $('#fAcc').innerHTML = Object.entries(b).map(([a, v]) => `<div class="list-item"><span class="thumb">${icon(a === c.accounts[0] ? 'wallet' : 'key')}</span><b class="grow">${esc(a)}</b><b class="num ${v < 0 ? 'down' : ''}" style="font-size:18px">${money(v)}</b></div>`).join('')
    + `<p class="xs mut" style="margin:8px 0 0">${L('គណនាពីកុម្មង់ដែលបានបង់ + ចំណូល − ចំណាយ + សមតុល្យដើម (កំណត់ក្នុង ការកំណត់)។ COD ចូលគណនីទីមួយ។', 'From paid orders + income − expenses + opening balance (set in Settings). COD goes to the first account.')}</p>`;
  const cats = { ...s.byCat }; if (s.shipCost) cats.shipping = (cats.shipping || 0) + s.shipCost; if (s.packCost) cats.packing = (cats.packing || 0) + s.packCost;
  const rows = Object.entries(cats).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...rows.map(r => r[1]));
  $('#fCat').innerHTML = rows.length ? rows.map(([k2, v]) => `<div class="br"><span>${esc(catLabel('expense', k2))}</span><div class="bar"><i style="width:${v / max * 100}%"></i></div><b class="num">${money(v)}</b></div>`).join('') : `<div class="empty">${L('មិនមានចំណាយ', 'No expenses')}</div>`;
  const fs = Object.values(S.finance).filter(f => inR(f.at, rg) && (!ft || f.type === ft)).sort((a, b) => b.at - a.at);
  $('#fList').innerHTML = fs.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('ថ្ងៃ', 'Date')}</th><th>${L('ប្រភេទ', 'Category')}</th><th>${L('គណនី', 'Account')}</th><th>${L('ចំណាំ', 'Note')}</th><th class="r">${L('ទឹកប្រាក់', 'Amount')}</th><th>${L('អ្នកកត់', 'By')}</th></tr></thead><tbody>
    ${fs.map(f => `<tr class="click" data-id="${esc(f.id)}"><td class="num">${dt(f.at)}</td><td>${f.type === 'income' ? '<span class="badge b-green">+</span>' : '<span class="badge b-red">−</span>'} ${esc(catLabel(f.type, f.cat))}</td><td>${esc(f.account || '')}</td><td class="sm">${esc(f.note || '')}</td><td class="r num b ${f.type === 'income' ? 'up' : 'down'}">${f.type === 'income' ? '+' : '−'}${money(f.amount)}</td><td class="sm">${esc(f.by || '')}</td></tr>`).join('')}
    </tbody></table></div>` : `<div class="empty">${L('មិនមានកំណត់ត្រា — ចុច «ចំណាយ» ដើម្បីកត់ Facebook Ads ថ្លៃដឹក ...', 'No records — tap “Expense” to log Facebook Ads, delivery …')}</div>`;
  $$('#fList tr[data-id]').forEach(r => r.onclick = () => openRecord(null, r.dataset.id));
}

export function openRecord(type, id) {
  const ex = id ? S.finance[id] : null; if (ex) type = ex.type;
  const c = cfg(), cats = type === 'income' ? INC_CATS : EXP_CATS;
  const r = ex ? { ...ex } : { cat: type === 'income' ? 'other' : 'ads', amount: '', account: c.accounts[0], note: '', at: Date.now() };
  const m = modal({
    title: (ex ? L('កែ', 'Edit') + ' ' : '') + (type === 'income' ? L('ចំណូល', 'Income') : L('ចំណាយ', 'Expense')),
    body: `<form id="ffm" class="form">
      <label class="f full">${L('ប្រភេទ', 'Category')}<select class="in" name="cat">${Object.entries(cats).map(([k, v]) => `<option value="${k}"${k === r.cat ? ' selected' : ''}>${L(v[0], v[1])}</option>`).join('')}</select></label>
      <label class="f">${L('ទឹកប្រាក់ ($)', 'Amount ($)')}<input class="in" name="amount" type="number" step="0.01" min="0" inputmode="decimal" required value="${esc(r.amount)}"></label>
      <label class="f">${type === 'income' ? L('ចូលគណនី', 'Into account') : L('បង់ពីគណនី', 'Paid from')}<select class="in" name="account">${opts(c.accounts, r.account)}</select></label>
      <label class="f">${L('ថ្ងៃ', 'Date')}<input class="in" name="day" type="date" value="${isoDay(r.at)}"></label>
      <label class="f full">${L('កំណត់ចំណាំ', 'Note')}<input class="in" name="note" value="${esc(r.note)}" placeholder="${type === 'expense' ? L('ឧ. Boost post ថ្ងៃទី ១–៧', 'e.g. Boost post 1–7') : ''}"></label></form>`,
    foot: `${ex && isManager() ? `<button class="btn danger" id="frDel">${icon('trash')}${L('លុប', 'Delete')}</button>` : ''}<span class="spacer"></span><button class="btn" data-x>${L('បោះបង់', 'Cancel')}</button><button class="btn pri" id="frSave">${icon('check')}${L('រក្សាទុក', 'Save')}</button>`
  });
  const f = m.$('#ffm');
  if (m.$('#frDel')) m.$('#frDel').onclick = async () => { if (await confirmBox(L('លុបកំណត់ត្រានេះ?', 'Delete this record?'), L('លុប', 'Delete'))) { st.del('finance', id); m.close(); } };
  m.$('#frSave').onclick = () => {
    const amt = r2(num(f.amount.value)); if (amt <= 0) return toast(L('សូមបញ្ចូលទឹកប្រាក់', 'Enter an amount'), 'err');
    const day = f.day.value ? parseDay(f.day.value) : Date.now(), now = new Date();
    const at = day + (now.getHours() * 3600 + now.getMinutes() * 60) * 1000;
    const d = { type, cat: f.cat.value, amount: amt, account: f.account.value, note: f.note.value.trim(), at: ex && isoDay(ex.at) === f.day.value ? ex.at : at };
    if (ex) st.update('finance', id, d); else st.set('finance', st.newId(), { ...d, by: me.name });
    m.close(); toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok');
  };
}
