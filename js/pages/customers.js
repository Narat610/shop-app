// អតិថិជន: បញ្ជី ប្រវត្តិទិញ ទិញច្រើនជាងគេ ស្វែងរកតាមលេខទូរស័ព្ទ
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, L, icon, toast, modal, confirmBox, money, dd, dt, opts, initials } from '../ui.js';
import { customerStats, normPhone, findCustomerByPhone, orderTotals, orderNo, statusBadge, ACTIVE, rangeOf } from '../logic.js';
import { me, isManager } from '../session.js';

let el, q = '', sort = 'spent';

export default {
  needFull: ['orders'],
  mount(root, param) {
    el = root;
    el.innerHTML = `<div class="page-h"><div><h1>${L('អតិថិជន', 'Customers')}</h1><p id="cSum"></p></div>
      <button class="btn white" id="cNew">${icon('plus')}${L('អតិថិជនថ្មី', 'New customer')}</button></div>
      <div class="grid g3" id="cKpi"></div>
      <div class="glass card"><div class="row" style="margin-bottom:12px">
        <label class="search grow" style="background:rgba(255,255,255,.14)">${icon('phone')}<input id="cq" type="search" inputmode="search" placeholder="${L('ស្វែងរកតាមលេខទូរស័ព្ទ ឬឈ្មោះ', 'Search by phone or name')}" value="${esc(q)}"></label>
        <select class="in" id="cs" style="width:auto;flex:1 1 180px">${opts([['spent', L('ទិញច្រើនជាងគេ', 'Top spenders')], ['n', L('កុម្មង់ច្រើនជាងគេ', 'Most orders')], ['last', L('ទិញថ្មីៗ', 'Recent buyers')], ['name', L('តាមឈ្មោះ', 'By name')]], sort, 0, 1)}</select></div>
        <div id="cList"></div></div>`;
    $('#cNew').onclick = () => openCustomer();
    $('#cq').oninput = e => { q = e.target.value; draw(); };
    $('#cs').onchange = e => { sort = e.target.value; draw(); };
    draw();
    if (param && param.open) openCustomer(param.open);
  },
  update(ch) { if (ch.has('customers') || ch.has('orders')) draw(); }
};

function draw() {
  if (!el || !$('#cList')) return;
  const stats = customerStats(), all = Object.values(S.customers), s = q.trim().toLowerCase(), ph = normPhone(q);
  const [m0] = rangeOf('month');
  const top = all.map(c => ({ c, x: stats[c.id] || { n: 0, spent: 0, last: 0 } })).sort((a, b) => b.x.spent - a.x.spent)[0];
  $('#cSum').textContent = `${all.length} ${L('នាក់', 'people')}`;
  $('#cKpi').innerHTML = `<div class="glass kpi"><div class="l">${L('អតិថិជនសរុប', 'Total customers')}</div><div class="v">${all.length}</div></div>
    <div class="glass kpi"><div class="l">${L('អតិថិជនថ្មីខែនេះ', 'New this month')}</div><div class="v">${all.filter(c => (c.createdAt || 0) >= m0).length}</div></div>
    <div class="glass kpi"><div class="l">${L('ទិញច្រើនជាងគេ', 'Top customer')}</div><div class="v" style="font-size:20px">${top && top.x.spent ? esc(top.c.name || top.c.phone) : '—'}</div><div class="s">${top && top.x.spent ? money(top.x.spent) : ''}</div></div>`;
  let rows = all.filter(c => !s || String(c.name || '').toLowerCase().includes(s) || (ph.length > 1 && normPhone(c.phone).includes(ph)))
    .map(c => ({ c, x: stats[c.id] || { n: 0, spent: 0, last: 0 } }));
  rows.sort((a, b) => sort === 'name' ? String(a.c.name).localeCompare(String(b.c.name)) : b.x[sort] - a.x[sort]);
  const box = $('#cList');
  if (!rows.length) { box.innerHTML = `<div class="empty">${all.length ? L('រកមិនឃើញ', 'Not found') : L('អតិថិជននឹងត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិ ពេលអ្នកបង្កើតកុម្មង់', 'Customers are saved automatically when you create orders')}</div>`; return; }
  box.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>${L('ឈ្មោះ', 'Name')}</th><th>${L('ទូរស័ព្ទ', 'Phone')}</th><th class="hide-m">${L('អាសយដ្ឋាន', 'Address')}</th><th class="r">${L('កុម្មង់', 'Orders')}</th><th class="r">${L('ទិញសរុប', 'Total spent')}</th><th class="hide-m">${L('ទិញចុងក្រោយ', 'Last order')}</th></tr></thead><tbody>
    ${rows.slice(0, 500).map((r, i) => `<tr class="click" data-id="${esc(r.c.id)}"><td class="mut">${i + 1}</td><td><div class="cell-flex"><span class="avatar" style="width:34px;height:34px;font-size:13px">${initials(r.c.name)}</span><b>${esc(r.c.name || '—')}</b></div></td><td class="num">${esc(r.c.phone || '')}</td><td class="hide-m sm">${esc(r.c.addr || '')}</td><td class="r num">${r.x.n}</td><td class="r num b">${money(r.x.spent)}</td><td class="hide-m num sm">${r.x.last ? dd(r.x.last) : '—'}</td></tr>`).join('')}
    </tbody></table></div>`;
  $$('tr[data-id]', box).forEach(r => r.onclick = () => openCustomer(r.dataset.id));
}

export function openCustomer(id) {
  st.ensureFull('orders');
  const ex = id ? S.customers[id] : null;
  const c = ex ? { ...ex } : { name: '', phone: '', addr: '', note: '' };
  const os = ex ? Object.values(S.orders).filter(o => o.customerId === id).sort((a, b) => b.at - a.at) : [];
  const act = os.filter(o => ACTIVE(o.status)), spent = act.reduce((s, o) => s + orderTotals(o).total, 0);
  const m = modal({
    wide: !!ex, title: ex ? esc(c.name || c.phone) : L('អតិថិជនថ្មី', 'New customer'),
    body: `<form id="cfm" class="stack"><div class="form">
      <label class="f">${L('ឈ្មោះ', 'Name')}<input class="in" name="name" value="${esc(c.name)}"></label>
      <label class="f">${L('លេខទូរស័ព្ទ', 'Phone')}<input class="in" name="phone" type="tel" inputmode="tel" value="${esc(c.phone)}"></label>
      <label class="f full">${L('អាសយដ្ឋាន', 'Address')}<input class="in" name="addr" value="${esc(c.addr)}"></label>
      <label class="f full">${L('កំណត់ចំណាំ', 'Note')}<input class="in" name="note" value="${esc(c.note)}"></label></div>
      ${ex ? `<div class="grid g3"><div class="glass kpi"><div class="l">${L('កុម្មង់', 'Orders')}</div><div class="v">${act.length}</div></div><div class="glass kpi"><div class="l">${L('ទិញសរុប', 'Total spent')}</div><div class="v">${money(spent)}</div></div><div class="glass kpi"><div class="l">${L('មធ្យម/កុម្មង់', 'Average')}</div><div class="v">${money(act.length ? spent / act.length : 0)}</div></div></div>
      <h3>${L('ប្រវត្តិការទិញ', 'Purchase history')}</h3>
      ${os.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('លេខ', 'No.')}</th><th>${L('ថ្ងៃ', 'Date')}</th><th>${L('ទំនិញ', 'Items')}</th><th class="r">${L('សរុប', 'Total')}</th><th>${L('ស្ថានភាព', 'Status')}</th></tr></thead><tbody>${os.map(o => `<tr class="click" data-o="${esc(o.id)}"><td>${orderNo(o)}</td><td class="num">${dt(o.at)}</td><td class="sm">${(o.items || []).map(l => esc(l.name) + ' ×' + l.qty).join(', ')}</td><td class="r num">${money(orderTotals(o).total)}</td><td>${statusBadge(o.status)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${L('មិនទាន់មានកុម្មង់', 'No orders yet')}</div>`}` : ''}
    </form>`,
    foot: `${ex && isManager() ? `<button class="btn danger" id="cDel">${icon('trash')}${L('លុប', 'Delete')}</button>` : ''}${ex ? `<button class="btn" id="cOrder">${icon('cart')}${L('កុម្មង់ថ្មី', 'New order')}</button>` : ''}<span class="spacer"></span><button class="btn" data-x>${L('បោះបង់', 'Cancel')}</button><button class="btn pri" id="cSave">${icon('check')}${L('រក្សាទុក', 'Save')}</button>`
  });
  const f = m.$('#cfm');
  m.$$('[data-o]').forEach(r => r.onclick = () => { m.close(); import('./orders.js').then(x => x.openOrder(r.dataset.o)); });
  if (m.$('#cOrder')) m.$('#cOrder').onclick = () => { m.close(); import('./orders.js').then(x => { x.openOrder(); setTimeout(() => { const ph = document.querySelector('#ofm [name=phone]'); if (ph) { ph.value = c.phone || ''; ph.dispatchEvent(new Event('input')); } }, 50); }); };
  if (m.$('#cDel')) m.$('#cDel').onclick = async () => { if (await confirmBox(L('លុបអតិថិជននេះ? កុម្មង់ចាស់នៅដដែល។', 'Delete this customer? Orders stay.'), L('លុប', 'Delete'))) { st.del('customers', id); m.close(); } };
  m.$('#cSave').onclick = () => {
    const d = { name: f.name.value.trim(), phone: f.phone.value.trim(), addr: f.addr.value.trim(), note: f.note.value.trim() };
    if (!d.name && !d.phone) return toast(L('សូមបញ្ចូលឈ្មោះ ឬលេខទូរស័ព្ទ', 'Enter a name or phone'), 'err');
    const dup = d.phone && findCustomerByPhone(d.phone);
    if (dup && dup.id !== id) return toast(L('លេខនេះមានរួចហើយ៖ ', 'Phone already used by: ') + (dup.name || ''), 'err');
    if (ex) st.update('customers', id, d); else st.set('customers', st.newId(), { ...d, createdAt: Date.now(), by: me.name });
    m.close(); toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok');
  };
}
