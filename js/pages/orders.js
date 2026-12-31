// ការកុម្មង់: បង្កើត កែ ស្ថានភាព វិក្កយបត្រ
import * as st from '../store.js';
import { S, ensureFull } from '../store.js';
import { $, $$, esc, num, r2, L, cfg, icon, toast, modal, confirmBox, money, riel, dt, scanBarcode, opts, copyText, printHTML } from '../ui.js';
import { STATUS, statusBadge, statusLabel, ACTIVE, orderTotals, orders, orderNo, stockOps, pQty, pWh, products, findByCode, findCustomerByPhone, normPhone, rangeOf, RANGES, inR, whName } from '../logic.js';
import { me, isManager, canProfit } from '../session.js';

let el, q = '', fs = '', fc = '', fr = '30';

export default {
  mount(root, param) {
    el = root;
    el.innerHTML = `<div class="page-h"><div><h1>${L('ការកុម្មង់', 'Orders')}</h1><p id="oSum"></p></div>
      <button class="btn white" id="oNew">${icon('plus')}${L('កុម្មង់ថ្មី', 'New order')}</button></div>
      <div class="tabs" id="oTabs"></div>
      <div class="glass card"><div class="row" style="margin-bottom:12px">
        <label class="search grow" style="background:rgba(255,255,255,.14)">${icon('search')}<input id="oq" type="search" placeholder="${L('ស្វែងរកលេខកុម្មង់ ឈ្មោះ ឬលេខទូរស័ព្ទ', 'Search order no., name or phone')}" value="${esc(q)}"></label>
        <select class="in" id="ofc" style="width:auto;flex:1 1 140px"><option value="">${L('គ្រប់ប្រភព', 'All channels')}</option>${opts(cfg().channels, fc)}</select>
        <select class="in" id="ofr" style="width:auto;flex:1 1 140px">${opts(RANGES(), fr, 0, 1)}</select></div>
        <div id="oList"></div></div>`;
    $('#oNew').onclick = () => openOrder();
    $('#oq').oninput = e => { q = e.target.value; draw(); };
    $('#ofc').onchange = e => { fc = e.target.value; draw(); };
    $('#ofr').onchange = e => { fr = e.target.value; if (['365', 'year', 'all'].includes(fr)) ensureFull('orders'); draw(); };
    draw();
    if (param && param.open) openOrder(param.open);
    if (param && param.new) openOrder();
  },
  update(ch) { if (ch.has('orders') || ch.has('products') || ch.has('settings')) draw(); }
};

function draw() {
  if (!el || !$('#oList')) return;
  const rg = rangeOf(fr), s = q.trim().toLowerCase(), ph = normPhone(q);
  const base = orders().filter(o => inR(o.at, rg) && (!fc || o.channel === fc) && (!s || orderNo(o).toLowerCase().includes(s) || String(o.customer?.name || '').toLowerCase().includes(s) || (ph.length > 2 && normPhone(o.customer?.phone).includes(ph))));
  const cnt = k => base.filter(o => o.status === k).length;
  $('#oTabs').innerHTML = `<button data-s="" class="${fs === '' ? 'on' : ''}">${L('ទាំងអស់', 'All')} (${base.length})</button>` + Object.keys(STATUS).map(k => `<button data-s="${k}" class="${fs === k ? 'on' : ''}">${statusLabel(k)} (${cnt(k)})</button>`).join('');
  $$('#oTabs button').forEach(b => b.onclick = () => { fs = b.dataset.s; draw(); });
  const os = base.filter(o => !fs || o.status === fs), prof = canProfit();
  const tot = os.filter(o => ACTIVE(o.status)).reduce((a, o) => a + orderTotals(o).total, 0);
  $('#oSum').textContent = `${os.length} ${L('កុម្មង់', 'orders')} · ${money(tot)}`;
  const box = $('#oList');
  if (!os.length) { box.innerHTML = `<div class="empty">${L('មិនមានកុម្មង់', 'No orders')}</div>`; return; }
  box.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('លេខ / ថ្ងៃ', 'No. / date')}</th><th>${L('អតិថិជន', 'Customer')}</th><th class="hide-m">${L('ទំនិញ', 'Items')}</th><th>${L('ប្រភព', 'Channel')}</th><th class="r">${L('ត្រូវបង់', 'Total')}</th>${prof ? `<th class="r hide-m">${L('ចំណេញ', 'Profit')}</th>` : ''}<th>${L('ទូទាត់', 'Payment')}</th><th>${L('ស្ថានភាព', 'Status')}</th><th></th></tr></thead><tbody>
    ${os.slice(0, 300).map(o => { const t = orderTotals(o); return `<tr class="click" data-id="${esc(o.id)}">
      <td><b>${orderNo(o)}</b><div class="xs mut num">${dt(o.at)}</div></td>
      <td>${esc(o.customer?.name || '—')}<div class="xs mut">${esc(o.customer?.phone || '')}</div></td>
      <td class="hide-m sm">${(o.items || []).slice(0, 3).map(l => esc(l.name) + ' ×' + num(l.qty)).join('<br>')}${(o.items || []).length > 3 ? '<br>…' : ''}</td>
      <td>${esc(o.channel || '')}<div class="xs mut">${esc(o.by || '')}</div></td>
      <td class="r num b">${money(t.total)}</td>${prof ? `<td class="r num hide-m ${t.profit < 0 ? 'down' : ''}">${money(t.profit)}</td>` : ''}
      <td>${o.paid ? `<span class="badge b-green">${L('បានបង់', 'Paid')}</span>` : `<span class="badge b-gray">${L('មិនទាន់', 'Unpaid')}</span>`}<div class="xs mut">${esc(o.payAcc || '')}</div></td>
      <td><select class="in" data-st="${esc(o.id)}" style="min-height:38px;padding:4px 8px;font-size:13px;width:auto" aria-label="${L('ស្ថានភាព', 'Status')}">${Object.keys(STATUS).map(k => `<option value="${k}"${k === o.status ? ' selected' : ''}>${statusLabel(k)}</option>`).join('')}</select></td>
      <td><button class="icon-btn sm" data-inv="${esc(o.id)}" aria-label="${L('វិក្កយបត្រ', 'Invoice')}">${icon('print')}</button></td></tr>`; }).join('')}
    </tbody></table></div>${os.length > 300 ? `<p class="sm mut">${L('បង្ហាញ ៣០០ ដំបូង', 'Showing first 300')}</p>` : ''}`;
  $$('tr[data-id]', box).forEach(r => r.onclick = e => { if (e.target.closest('select,button')) return; openOrder(r.dataset.id); });
  $$('[data-inv]', box).forEach(b => b.onclick = () => openInvoice(b.dataset.inv));
  $$('[data-st]', box).forEach(sel => sel.onchange = () => setStatus(sel.dataset.st, sel.value));
}

export function setStatus(id, status) {
  const o = S.orders[id]; if (!o || o.status === status) return;
  const n = { ...o, status, updatedAt: Date.now() };
  if (status === 'completed' && o.payAcc === 'COD') n.paid = true;
  const ops = stockOps(o, n);
  ops.push({ op: 'update', col: 'orders', id, data: { status, paid: !!n.paid, updatedAt: n.updatedAt, history: [...(o.history || []), { s: status, at: n.updatedAt, by: me.name }] } });
  st.batch(ops);
  toast(`${orderNo(o)} → ${statusLabel(status)}`, 'ok');
}

const blankLine = () => ({ pid: '', name: '', sku: '', qty: 1, price: 0, cost: 0, wh: cfg().warehouses[0].id });

export function openOrder(id) {
  const ex = id ? S.orders[id] : null;
  if (id && !ex) return toast(L('រកមិនឃើញកុម្មង់', 'Order not found'), 'err');
  const c = cfg(), prof = canProfit(), multiWh = c.warehouses.length > 1;
  const o = ex ? JSON.parse(JSON.stringify(ex)) : { customer: { name: '', phone: '', addr: '' }, customerId: '', channel: c.channels[0], payAcc: c.accounts[0], paid: false, status: 'pending', items: [], discType: '%', discVal: 0, shipFee: 0, shipCost: 0, packCost: 0, note: '', by: me.name };
  let lines = o.items.length ? o.items : [blankLine()];
  let custId = o.customerId || '';
  const staff = Object.values(S.users).filter(u => u.role && u.role !== 'pending' && u.role !== 'disabled').map(u => u.name);
  if (!staff.includes(o.by)) staff.push(o.by);
  const m = modal({
    wide: true,
    title: ex ? `${L('កុម្មង់', 'Order')} ${orderNo(ex)}` : L('កុម្មង់ថ្មី', 'New order'),
    body: `<form id="ofm" class="stack">
      <div class="glass card" style="padding:14px"><h3 style="margin-bottom:10px">${L('អតិថិជន', 'Customer')}</h3><div class="form">
        <label class="f">${L('លេខទូរស័ព្ទ', 'Phone')}<input class="in" name="phone" type="tel" inputmode="tel" value="${esc(o.customer?.phone)}" list="custList" autocomplete="off"><datalist id="custList">${Object.values(S.customers).map(x => `<option value="${esc(x.phone)}">${esc(x.name)}</option>`).join('')}</datalist></label>
        <label class="f">${L('ឈ្មោះ', 'Name')}<input class="in" name="cname" value="${esc(o.customer?.name)}"></label>
        <label class="f full">${L('អាសយដ្ឋានដឹកជញ្ជូន', 'Delivery address')}<input class="in" name="addr" value="${esc(o.customer?.addr)}"></label>
        <div id="custHint" class="full xs mut"></div></div></div>
      <div class="form">
        <label class="f">${L('ប្រភពការកុម្មង់', 'Order source')}<select class="in" name="channel">${opts(c.channels, o.channel)}</select></label>
        <label class="f">${L('ស្ថានភាព', 'Status')}<select class="in" name="status">${Object.keys(STATUS).map(k => `<option value="${k}"${k === o.status ? ' selected' : ''}>${statusLabel(k)}</option>`).join('')}</select></label>
        <label class="f">${L('ការទូទាត់', 'Payment')}<select class="in" name="payAcc">${opts([...c.accounts, 'COD'], o.payAcc)}</select></label>
        <label class="f">${L('អ្នកលក់', 'Seller')}<select class="in" name="by">${opts(staff, o.by)}</select></label>
        <label class="check full"><input type="checkbox" name="paid" ${o.paid ? 'checked' : ''}> ${L('អតិថិជនបានបង់ប្រាក់រួច', 'Customer has paid')}</label>
      </div>
      <div><div class="row" style="margin-bottom:8px"><h3 class="grow">${L('ទំនិញ', 'Items')}</h3><button type="button" class="btn sm" id="oScan">${icon('scan')}${L('ស្កេនបន្ថែម', 'Scan to add')}</button><button type="button" class="btn sm" id="oAdd">${icon('plus')}${L('បន្ថែមទំនិញ', 'Add item')}</button></div>
        <div class="lines" id="oLines"></div></div>
      <div class="form">
        <label class="f">${L('បញ្ចុះតម្លៃ', 'Discount')}<div class="row" style="gap:6px;flex-wrap:nowrap"><input class="in" name="discVal" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(o.discVal)}"><select class="in" name="discType" style="width:80px">${opts([['%', '%'], ['$', '$']], o.discType, 0, 1)}</select></div></label>
        <label class="f">${L('ថ្លៃដឹក (គិតពីអតិថិជន $)', 'Delivery fee charged ($)')}<input class="in" name="shipFee" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(o.shipFee)}"></label>
        ${prof ? `<label class="f">${L('ថ្លៃដឹកដែលហាងបង់ ($)', 'Delivery cost paid ($)')}<input class="in" name="shipCost" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(o.shipCost)}"></label>
        <label class="f">${L('ថ្លៃវេចខ្ចប់ ($)', 'Packaging cost ($)')}<input class="in" name="packCost" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(o.packCost)}"></label>` : ''}
        <label class="f full">${L('កំណត់ចំណាំ', 'Note')}<input class="in" name="note" value="${esc(o.note)}"></label>
      </div>
      <div class="totals" id="oTot"></div>
      ${ex && ex.history && ex.history.length ? `<div class="xs mut">${ex.history.slice(-5).map(h => `${dt(h.at)} · ${statusLabel(h.s)} · ${esc(h.by || '')}`).join('<br>')}</div>` : ''}
    </form>`,
    foot: `${ex && isManager() ? `<button class="btn danger" id="oDel">${icon('trash')}${L('លុប', 'Delete')}</button>` : ''}${ex ? `<button class="btn" id="oInv">${icon('print')}${L('វិក្កយបត្រ', 'Invoice')}</button>` : ''}<span class="spacer"></span><button class="btn" data-x>${L('បោះបង់', 'Cancel')}</button><button class="btn pri" id="oSave">${icon('check')}${L('រក្សាទុក', 'Save')}</button>`
  });
  const f = m.$('#ofm');
  const reserved = (pid, wh) => ex && ACTIVE(ex.status) ? (ex.items || []).filter(x => x.pid === pid && (x.wh || 'main') === wh).reduce((a, x) => a + num(x.qty), 0) : 0;
  const drawLines = () => {
    const ps = products();
    m.$('#oLines').innerHTML = lines.map((l, i) => {
      const p = S.products[l.pid];
      return `<div class="line" style="${multiWh ? 'grid-template-columns:minmax(0,1fr) 120px 80px 110px 44px' : ''}">
        <label class="f">${L('ផលិតផល', 'Product')}<select class="in" data-i="${i}" data-k="pid"><option value="">${L('— ជ្រើស —', '— Choose —')}</option>${ps.map(x => `<option value="${esc(x.id)}"${x.id === l.pid ? ' selected' : ''}>${esc(x.name)} (${pQty(x)})</option>`).join('')}${l.pid && !p ? `<option value="${esc(l.pid)}" selected>${esc(l.name)}</option>` : ''}</select></label>
        ${multiWh ? `<label class="f">${L('ឃ្លាំង', 'WH')}<select class="in" data-i="${i}" data-k="wh">${c.warehouses.map(w => `<option value="${esc(w.id)}"${w.id === l.wh ? ' selected' : ''}>${esc(w.name)}${p ? ' (' + pWh(p, w.id) + ')' : ''}</option>`).join('')}</select></label>` : ''}
        <label class="f">${L('ចំនួន', 'Qty')}<input class="in" type="number" min="1" step="1" inputmode="numeric" data-i="${i}" data-k="qty" value="${esc(l.qty)}"></label>
        <label class="f">${L('តម្លៃ/គ្រឿង', 'Unit price')}<input class="in" type="number" min="0" step="0.01" inputmode="decimal" data-i="${i}" data-k="price" value="${esc(l.price)}"></label>
        <button type="button" class="icon-btn" data-rm="${i}" aria-label="${L('ដកចេញ', 'Remove')}">${icon('trash')}</button></div>`;
    }).join('');
    calc();
  };
  const calc = () => {
    const tmp = { items: lines, discType: f.discType.value, discVal: f.discVal.value, shipFee: f.shipFee.value, shipCost: prof ? f.shipCost.value : o.shipCost, packCost: prof ? f.packCost.value : o.packCost };
    const t = orderTotals(tmp);
    const warn = lines.filter(l => { const p = S.products[l.pid]; return p && num(l.qty) > pWh(p, l.wh || 'main') + reserved(l.pid, l.wh || 'main'); }).map(l => l.name);
    m.$('#oTot').innerHTML = `<span>${L('សរុបរង', 'Subtotal')}</span><b>${money(t.sub)}</b>
      ${t.disc ? `<span>${L('បញ្ចុះតម្លៃ', 'Discount')}</span><b>-${money(t.disc)}</b>` : ''}
      ${t.shipFee ? `<span>${L('ថ្លៃដឹក', 'Delivery')}</span><b>${money(t.shipFee)}</b>` : ''}
      <span class="grand b">${L('អតិថិជនត្រូវបង់', 'Customer pays')}</span><b class="grand">${money(t.total)}</b>
      <span></span><b class="sm mut">${money(t.total, 'USD')} ≈ ${riel(t.total)}</b>
      ${prof ? `<span>${L('ចំណេញ', 'Profit')}</span><b class="${t.profit < 0 ? 'down' : 'up'}">${money(t.profit)}${t.profit < 0 ? ' ⚠' : ''}</b>` : ''}
      ${warn.length ? `<span style="grid-column:1/-1" class="note bad">⚠ ${L('ស្តុកមិនគ្រប់៖ ', 'Not enough stock: ')}${warn.map(esc).join(', ')}</span>` : ''}`;
  };
  const addProduct = p => {
    const ex2 = lines.find(l => l.pid === p.id);
    if (ex2) ex2.qty = num(ex2.qty) + 1;
    else { const blank = lines.find(l => !l.pid); const nl = { ...blankLine(), pid: p.id, name: p.name, sku: p.sku || '', price: num(p.price), cost: num(p.cost) }; if (blank) Object.assign(blank, nl); else lines.push(nl); }
    drawLines();
  };
  drawLines();
  const box = m.$('#oLines');
  box.addEventListener('change', e => {
    const i = e.target.dataset.i, k = e.target.dataset.k; if (i === undefined) return;
    if (k === 'pid') { const p = S.products[e.target.value]; lines[i] = { ...lines[i], pid: e.target.value, name: p ? p.name : '', sku: p ? p.sku || '' : '', price: p ? num(p.price) : 0, cost: p ? num(p.cost) : 0 }; drawLines(); }
    else if (k === 'wh') { lines[i].wh = e.target.value; calc(); }
  });
  box.addEventListener('input', e => { const i = e.target.dataset.i, k = e.target.dataset.k; if (i === undefined || k === 'pid' || k === 'wh') return; lines[i][k] = num(e.target.value); calc(); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; lines.splice(+b.dataset.rm, 1); if (!lines.length) lines.push(blankLine()); drawLines(); });
  m.$('#oAdd').onclick = () => { lines.push(blankLine()); drawLines(); };
  m.$('#oScan').onclick = async () => { const v = await scanBarcode(); if (!v) return; const p = findByCode(v); if (p) addProduct(p); else toast(L('រកមិនឃើញកូដ ', 'Code not found ') + v, 'err'); };
  ['discVal', 'shipFee', 'shipCost', 'packCost'].forEach(k => f[k] && (f[k].oninput = calc));
  f.discType.onchange = calc;
  const lookup = () => {
    const cu = findCustomerByPhone(f.phone.value), hint = m.$('#custHint');
    if (cu) {
      custId = cu.id;
      if (!f.cname.value.trim()) f.cname.value = cu.name || '';
      if (!f.addr.value.trim()) f.addr.value = cu.addr || '';
      const n = Object.values(S.orders).filter(x => x.customerId === cu.id && ACTIVE(x.status)).length;
      hint.innerHTML = `✓ ${L('អតិថិជនចាស់', 'Returning customer')} · ${n} ${L('កុម្មង់មុន', 'previous orders')}${st.isFull('orders') ? '' : L(` (${st.WINDOW_DAYS} ថ្ងៃចុងក្រោយ)`, ` (last ${st.WINDOW_DAYS} days)`)}`;
    } else { custId = ex && normPhone(ex.customer?.phone) === normPhone(f.phone.value) ? ex.customerId : ''; hint.textContent = f.phone.value.trim() ? L('អតិថិជនថ្មី — នឹងរក្សាទុកដោយស្វ័យប្រវត្តិ', 'New customer — will be saved automatically') : ''; }
  };
  f.phone.addEventListener('input', lookup); f.phone.addEventListener('change', lookup);
  if (f.phone.value) lookup();
  if (m.$('#oInv')) m.$('#oInv').onclick = () => openInvoice(id);
  if (m.$('#oDel')) m.$('#oDel').onclick = async () => {
    if (!(await confirmBox(L('លុបកុម្មង់នេះ? ស្តុកនឹងត្រូវបង្វិលត្រឡប់វិញ។', 'Delete this order? Stock will be returned.'), L('លុប', 'Delete')))) return;
    const ops = stockOps(S.orders[id], null); ops.push({ op: 'delete', col: 'orders', id }); st.batch(ops); m.close(); toast(L('បានលុប', 'Deleted'));
  };
  m.$('#oSave').onclick = async () => {
    const items = lines.filter(l => l.pid).map(l => ({ pid: l.pid, name: l.name, sku: l.sku || '', qty: Math.max(1, Math.round(num(l.qty))), price: num(l.price), cost: num(l.cost), wh: l.wh || c.warehouses[0].id }));
    if (!items.length) return toast(L('សូមជ្រើសទំនិញយ៉ាងហោចណាស់ ១', 'Add at least one item'), 'err');
    const status = f.status.value;
    if (ACTIVE(status)) {
      const short = items.filter(l => { const p = S.products[l.pid]; return p && l.qty > pWh(p, l.wh) + reserved(l.pid, l.wh); });
      if (short.length && !(await confirmBox(L('ស្តុកមិនគ្រប់សម្រាប់៖ ', 'Not enough stock for: ') + short.map(x => esc(x.name)).join(', ') + '<br>' + L('នៅតែរក្សាទុក? (ស្តុកនឹងក្លាយជាអវិជ្ជមាន)', 'Save anyway? (stock goes negative)'), L('រក្សាទុក', 'Save')))) return;
    }
    const now = Date.now(), cust = { name: f.cname.value.trim(), phone: f.phone.value.trim(), addr: f.addr.value.trim() };
    const ops = [];
    let cid = custId;
    if (!cid && (cust.phone || cust.name)) { cid = st.newId(); ops.push({ op: 'set', col: 'customers', id: cid, data: { ...cust, createdAt: now, by: me.name } }); }
    else if (cid && S.customers[cid]) ops.push({ op: 'update', col: 'customers', id: cid, data: { name: cust.name || S.customers[cid].name, phone: cust.phone || S.customers[cid].phone, addr: cust.addr || S.customers[cid].addr || '' } });
    const n = {
      customer: cust, customerId: cid || '', channel: f.channel.value, payAcc: f.payAcc.value, paid: f.paid.checked, status, items,
      discType: f.discType.value, discVal: num(f.discVal.value), shipFee: num(f.shipFee.value), shipCost: prof ? num(f.shipCost.value) : num(o.shipCost), packCost: prof ? num(f.packCost.value) : num(o.packCost),
      note: f.note.value.trim(), by: f.by.value, updatedAt: now
    };
    if (status === 'completed' && n.payAcc === 'COD') n.paid = true;
    const oid = id || st.newId();
    if (ex) { n.no = ex.no; n.at = ex.at; n.history = ex.history || []; if (ex.status !== status) n.history = [...n.history, { s: status, at: now, by: me.name }]; }
    else { n.no = Math.max(1000, ...Object.values(S.orders).map(x => num(x.no))) + 1; n.at = now; n.history = [{ s: status, at: now, by: me.name }]; }
    ops.push(...stockOps(ex, n));
    ops.push({ op: 'set', col: 'orders', id: oid, data: n });
    st.batch(ops);
    m.close(); toast(L('បានរក្សាទុកកុម្មង់ ✓', 'Order saved ✓'), 'ok');
  };
}

/* ---------- វិក្កយបត្រ ---------- */
export function invoiceHTML(o) {
  const c = cfg(), t = orderTotals(o);
  return `<div class="inv"><div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">
    ${c.logo ? `<img src="${esc(c.logo)}" alt="" style="width:60px;height:60px;border-radius:12px;object-fit:cover">` : ''}
    <div style="flex:1"><h2>${esc(c.name)}</h2><div>${L('វិក្កយបត្រ', 'Invoice')} ${orderNo(o)} · ${dt(o.at)}</div></div></div>
    <div style="margin-bottom:12px"><b>${L('អតិថិជន', 'Customer')}:</b> ${esc(o.customer?.name || '—')} · ${esc(o.customer?.phone || '')}<br>${o.customer?.addr ? `<b>${L('អាសយដ្ឋាន', 'Address')}:</b> ${esc(o.customer.addr)}` : ''}</div>
    <table><thead><tr><th>${L('ទំនិញ', 'Item')}</th><th class="r">${L('ចំនួន', 'Qty')}</th><th class="r">${L('តម្លៃ', 'Price')}</th><th class="r">${L('សរុប', 'Total')}</th></tr></thead><tbody>
    ${(o.items || []).map(l => `<tr><td>${esc(l.name)}</td><td class="r">${num(l.qty)}</td><td class="r">${money(l.price)}</td><td class="r">${money(num(l.qty) * num(l.price))}</td></tr>`).join('')}</tbody></table>
    <table style="margin-top:10px;width:auto;margin-left:auto"><tbody>
      <tr><td>${L('សរុបរង', 'Subtotal')}</td><td class="r">${money(t.sub)}</td></tr>
      ${t.disc ? `<tr><td>${L('បញ្ចុះតម្លៃ', 'Discount')}${o.discType === '%' ? ` (${num(o.discVal)}%)` : ''}</td><td class="r">-${money(t.disc)}</td></tr>` : ''}
      ${t.shipFee ? `<tr><td>${L('ថ្លៃដឹក', 'Delivery')}</td><td class="r">${money(t.shipFee)}</td></tr>` : ''}
      <tr><td><b>${L('ត្រូវបង់', 'Total')}</b></td><td class="r"><b>${money(t.total, 'USD')}</b><br>≈ ${riel(t.total)}</td></tr></tbody></table>
    <div style="margin-top:14px">${L('ការទូទាត់', 'Payment')}: ${esc(o.payAcc || '')} · ${o.paid ? L('បានបង់រួច', 'Paid') : L('មិនទាន់បង់', 'Not paid')}</div>
    <p style="text-align:center;margin-top:18px">${L('សូមអរគុណដែលបានគាំទ្រ 🙏', 'Thank you for your purchase 🙏')}</p></div>`;
}
export function invoiceText(o) {
  const c = cfg(), t = orderTotals(o);
  return `🧾 ${c.name}\n${L('វិក្កយបត្រ', 'Invoice')} ${orderNo(o)} — ${dt(o.at)}\n${L('អតិថិជន', 'Customer')}: ${o.customer?.name || '—'} ${o.customer?.phone || ''}${o.customer?.addr ? '\n' + L('អាសយដ្ឋាន', 'Address') + ': ' + o.customer.addr : ''}\n────────────\n${(o.items || []).map(l => `• ${l.name}\n   ${num(l.qty)} × ${money(l.price, 'USD')} = ${money(num(l.qty) * num(l.price), 'USD')}`).join('\n')}\n────────────\n${L('សរុបរង', 'Subtotal')}: ${money(t.sub, 'USD')}${t.disc ? `\n${L('បញ្ចុះតម្លៃ', 'Discount')}: -${money(t.disc, 'USD')}` : ''}${t.shipFee ? `\n${L('ថ្លៃដឹក', 'Delivery')}: ${money(t.shipFee, 'USD')}` : ''}\n${L('ត្រូវបង់', 'Total')}: ${money(t.total, 'USD')} (≈ ${riel(t.total)})\n${L('ការទូទាត់', 'Payment')}: ${o.payAcc || ''}\n\n${L('សូមអរគុណដែលបានគាំទ្រ 🙏', 'Thank you 🙏')}`;
}
export function openInvoice(id) {
  const o = S.orders[id]; if (!o) return;
  const m = modal({ title: L('វិក្កយបត្រ', 'Invoice') + ' ' + orderNo(o), body: invoiceHTML(o), foot: `<span class="spacer"></span><button class="btn" id="ivCopy">${icon('copy')}${L('ចម្លងជាអក្សរ', 'Copy as text')}</button><button class="btn pri" id="ivPrint">${icon('print')}${L('បោះពុម្ព', 'Print')}</button>` });
  m.$('#ivCopy').onclick = () => copyText(invoiceText(o));
  m.$('#ivPrint').onclick = () => printHTML(invoiceHTML(o));
}
