// ស្តុក និងឃ្លាំង: ចូល/ចេញ កែតម្រូវ ខូច/បាត់ ផ្ទេរ ប្រវត្តិ
import * as st from '../store.js';
import { S, INC } from '../store.js';
import { $, $$, esc, num, r2, L, cfg, icon, toast, money, dt, scanBarcode, thumb, opts, qty } from '../ui.js';
import { pQty, pWh, minOf, stockState, stockBadge, products, findByCode, MOVE, moveBadge, whName } from '../logic.js';
import { me, canProfit } from '../session.js';
import { has } from '../plan.js';

let el, tab = 'levels', q = '', wh = '', sf = '', hq = '', ht = '', pre = null;

export default {
  mount(root, param) {
    el = root; pre = param || null;
    if (pre && pre.tab) tab = pre.tab;
    el.innerHTML = `<div class="page-h"><div><h1>${L('ស្តុក និងឃ្លាំង', 'Inventory')}</h1><p id="iSum"></p></div>
      <button class="btn white" id="iIn">${icon('in')}${L('បញ្ចូលស្តុក', 'Stock in')}</button></div>
      <div class="tabs" id="iTabs">
        <button data-t="levels">${L('ស្តុកបច្ចុប្បន្ន', 'Stock levels')}</button>
        <button data-t="move">${L('ចូល / ចេញ / កែតម្រូវ', 'In / Out / Adjust')}</button>
        <button data-t="history">${L('ប្រវត្តិ', 'History')}</button></div>
      <div id="iBody"></div>`;
    $$('#iTabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; pre = null; drawTab(); });
    $('#iIn').onclick = () => { tab = 'move'; pre = { type: 'in' }; drawTab(); };
    drawTab();
  },
  update(ch) {
    if (!el) return;
    summary();
    if (tab === 'levels' && (ch.has('products') || ch.has('settings'))) drawLevels();
    if (tab === 'history' && ch.has('moves')) drawHistory();
    if (tab === 'move' && ch.has('products')) refreshMoveInfo();
  }
};

function summary() {
  const ps = products(), units = ps.reduce((s, p) => s + pQty(p), 0);
  const low = ps.filter(p => stockState(p) === 'low').length, out = ps.filter(p => stockState(p) === 'out').length;
  const e = $('#iSum'); if (e) e.textContent = `${qty(units)} ${L('គ្រឿង', 'pcs')} · ${low} ${L('ជិតអស់', 'low')} · ${out} ${L('អស់ស្តុក', 'out')}`;
}
function drawTab() {
  $$('#iTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  summary();
  const body = $('#iBody');
  if (tab === 'history') st.ensureFull('moves');
  if (tab === 'levels') {
    body.innerHTML = `<div class="glass card"><div class="row" style="margin-bottom:12px">
      <label class="search grow" style="background:rgba(255,255,255,.14)">${icon('search')}<input id="iq" type="search" placeholder="${L('ស្វែងរកផលិតផល ឬ SKU', 'Search product or SKU')}" value="${esc(q)}"></label>
      <select class="in" id="iwh" style="width:auto;flex:1 1 150px"><option value="">${L('គ្រប់ឃ្លាំង', 'All warehouses')}</option>${opts(cfg().warehouses, wh, 'id', 'name')}</select>
      <select class="in" id="isf" style="width:auto;flex:1 1 150px">${opts([['', L('ទាំងអស់', 'All')], ['low', L('ជិតអស់', 'Low')], ['out', L('អស់ស្តុក', 'Out')]], sf, 0, 1)}</select></div>
      <div id="iLevels"></div></div>`;
    $('#iq').oninput = e => { q = e.target.value; drawLevels(); };
    $('#iwh').onchange = e => { wh = e.target.value; drawLevels(); };
    $('#isf').onchange = e => { sf = e.target.value; drawLevels(); };
    drawLevels();
  } else if (tab === 'move') drawMove();
  else {
    body.innerHTML = `<div class="glass card"><div class="row" style="margin-bottom:12px">
      <label class="search grow" style="background:rgba(255,255,255,.14)">${icon('search')}<input id="hq" type="search" placeholder="${L('ស្វែងរកផលិតផល', 'Search product')}" value="${esc(hq)}"></label>
      <select class="in" id="ht" style="width:auto;flex:1 1 160px"><option value="">${L('គ្រប់ប្រភេទ', 'All types')}</option>${Object.entries(MOVE).map(([k, v]) => `<option value="${k}"${k === ht ? ' selected' : ''}>${L(v[0], v[1])}</option>`).join('')}</select></div>
      <div id="iHist"></div></div>`;
    $('#hq').oninput = e => { hq = e.target.value; drawHistory(); };
    $('#ht').onchange = e => { ht = e.target.value; drawHistory(); };
    drawHistory();
  }
}

function drawLevels() {
  const box = $('#iLevels'); if (!box) return;
  const c = cfg(), whs = wh ? c.warehouses.filter(w => w.id === wh) : c.warehouses, s = q.trim().toLowerCase(), prof = canProfit();
  const ps = products().filter(p => (!s || (p.name + ' ' + (p.sku || '')).toLowerCase().includes(s)) && (!sf || stockState(p) === sf))
    .sort((a, b) => ({ out: 0, low: 1, ok: 2 }[stockState(a)] - { out: 0, low: 1, ok: 2 }[stockState(b)]));
  if (!ps.length) { box.innerHTML = `<div class="empty">${L('គ្មានទិន្នន័យ', 'No data')}</div>`; return; }
  let tu = 0, tc = 0, tr = 0;
  const rows = ps.map(p => {
    const q2 = wh ? pWh(p, wh) : pQty(p); tu += q2; tc += q2 * num(p.cost); tr += q2 * num(p.price);
    return `<tr class="click" data-p="${esc(p.id)}"><td><div class="cell-flex">${thumb(p)}<div><b>${esc(p.name)}</b><div class="xs mut">${esc(p.sku || '')}</div></div></div></td>
      ${whs.length > 1 ? whs.map(w => `<td class="r num">${pWh(p, w.id)}</td>`).join('') : ''}
      <td class="r num b">${q2}</td><td class="r num mut">${minOf(p)}</td><td>${stockBadge(p)}</td>${prof ? `<td class="r num">${money(q2 * num(p.cost))}</td>` : ''}
      <td><button class="btn sm" data-mv="${esc(p.id)}">${L('កែ', 'Move')}</button></td></tr>`;
  }).join('');
  box.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('ផលិតផល', 'Product')}</th>${whs.length > 1 ? whs.map(w => `<th class="r">${esc(w.name)}</th>`).join('') : ''}<th class="r">${L('សរុប', 'Total')}</th><th class="r">${L('អប្បបរមា', 'Min')}</th><th>${L('ស្ថានភាព', 'Status')}</th>${prof ? `<th class="r">${L('តម្លៃស្តុក', 'Value')}</th>` : ''}<th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="row sm" style="margin-top:12px;gap:18px"><span>${L('សរុប', 'Total')}: <b>${qty(tu)}</b> ${L('គ្រឿង', 'pcs')}</span>${prof ? `<span>${L('តម្លៃតាមថ្លៃដើម', 'At cost')}: <b>${money(tc)}</b></span>` : ''}<span>${L('តម្លៃតាមតម្លៃលក់', 'At price')}: <b>${money(tr)}</b></span></div>`;
  $$('[data-mv]', box).forEach(b => b.onclick = e => { e.stopPropagation(); tab = 'move'; pre = { pid: b.dataset.mv, type: 'in' }; drawTab(); });
  $$('tr[data-p]', box).forEach(r => r.onclick = () => import('./products.js').then(m => m.openProduct(r.dataset.p)));
}

function drawMove() {
  const c = cfg(), body = $('#iBody'), p0 = pre || {}, sups = Object.values(S.suppliers);
  body.innerHTML = `<div class="grid g2"><form class="glass card stack" id="mvf">
    <h2>${L('កត់ត្រាស្តុក', 'Record stock movement')}</h2>
    <div class="row" style="gap:6px;flex-wrap:nowrap"><label class="f grow">${L('ផលិតផល', 'Product')}<select class="in" name="pid" required><option value="">${L('— ជ្រើសផលិតផល —', '— Choose product —')}</option>${products().map(p => `<option value="${esc(p.id)}"${p.id === p0.pid ? ' selected' : ''}>${esc(p.name)}${p.sku ? ' · ' + esc(p.sku) : ''}</option>`).join('')}</select></label>
      <button type="button" class="icon-btn" id="mvScan" style="align-self:flex-end" aria-label="${L('ស្កេន', 'Scan')}">${icon('scan')}</button></div>
    <div id="mvInfo" class="note info" hidden></div>
    <div class="tabs" id="mvType">${Object.entries(MOVE).filter(([k]) => has('damaged') || ['in', 'out', 'adjust'].includes(k)).filter(([k]) => k !== 'transfer' || c.warehouses.length > 1).map(([k, v]) => `<button type="button" data-k="${k}">${L(v[0], v[1])}</button>`).join('')}</div>
    <div class="form">
      <label class="f">${L('ឃ្លាំង', 'Warehouse')}<select class="in" name="wh">${opts(c.warehouses, p0.wh || c.warehouses[0].id, 'id', 'name')}</select></label>
      <label class="f" id="toWhL">${L('ផ្ទេរទៅឃ្លាំង', 'To warehouse')}<select class="in" name="toWh">${opts(c.warehouses, (c.warehouses[1] || c.warehouses[0]).id, 'id', 'name')}</select></label>
      <label class="f"><span id="qLbl">${L('ចំនួន', 'Quantity')}</span><input class="in" name="qty" type="number" step="1" min="0" inputmode="numeric" required></label>
      <label class="f" id="costL">${L('តម្លៃទិញ/គ្រឿង ($)', 'Unit cost ($)')}<input class="in" name="cost" type="number" step="0.01" min="0" inputmode="decimal" placeholder="${L('ទុកទទេ = មិនប្តូរ', 'blank = keep')}"></label>
      <label class="f" id="supL">${L('អ្នកផ្គត់ផ្គង់', 'Supplier')}<select class="in" name="supplierId"><option value="">—</option>${opts(sups, '', 'id', 'name')}</select></label>
      <label class="f full">${L('កំណត់ចំណាំ', 'Note')}<input class="in" name="note" placeholder="${L('ឧ. វិក្កយបត្រលេខ … / មូលហេតុខូច …', 'e.g. invoice no. / reason …')}"></label>
      <div class="full stack" id="payL" style="gap:6px"><label class="check"><input type="checkbox" name="pay"> ${L('កត់ចំណាយទិញទំនិញនេះក្នុងហិរញ្ញវត្ថុ', 'Record this purchase payment in Finance')}</label>
        <select class="in" name="acc" style="max-width:260px">${opts(c.accounts)}</select></div>
    </div>
    <p class="xs mut" id="mvHelp" style="margin:0"></p>
    <button class="btn pri" type="submit">${icon('check')}${L('រក្សាទុក', 'Save')}</button></form>
    <div class="glass card"><h2>${L('ចលនាចុងក្រោយ', 'Latest movements')}</h2><div id="mvLast"></div></div></div>`;
  const f = $('#mvf');
  let type = p0.type || 'in';
  const setType = t => {
    type = t; $$('#mvType button').forEach(b => b.classList.toggle('on', b.dataset.k === t));
    $('#toWhL').hidden = t !== 'transfer'; $('#costL').hidden = $('#supL').hidden = $('#payL').hidden = t !== 'in';
    $('#qLbl').textContent = t === 'adjust' ? L('ចំនួនរាប់ជាក់ស្តែង (ចំនួនថ្មី)', 'Counted quantity (new total)') : L('ចំនួន', 'Quantity');
    $('#mvHelp').textContent = { in: L('បន្ថែមទំនិញចូលស្តុក។ បើបញ្ចូលតម្លៃទិញថ្មី កម្មវិធីគណនាតម្លៃដើមជាមធ្យមដោយស្វ័យប្រវត្តិ។', 'Adds stock. A new unit cost updates the average cost automatically.'), out: L('ដកទំនិញចេញ (ឧ. យកប្រើ ឬឲ្យជាអំណោយ)។ ការលក់តាមកុម្មង់ កាត់ស្តុកដោយស្វ័យប្រវត្តិ។', 'Removes stock (e.g. own use, gifts). Orders deduct stock automatically.'), adjust: L('បញ្ចូលចំនួនដែលរាប់បានពិតប្រាកដ កម្មវិធីនឹងកែតម្រូវភាពខុសគ្នា។', 'Enter the real counted quantity; the difference is adjusted.'), damaged: L('កត់ទំនិញខូច ហើយដកចេញពីស្តុក។', 'Records damaged goods and removes them.'), lost: L('កត់ទំនិញបាត់ ហើយដកចេញពីស្តុក។', 'Records lost goods and removes them.'), transfer: L('ផ្ទេរទំនិញពីឃ្លាំងមួយទៅឃ្លាំងមួយទៀត។', 'Moves goods between warehouses.') }[t];
    refreshMoveInfo();
  };
  $$('#mvType button').forEach(b => b.onclick = () => setType(b.dataset.k));
  f.pid.onchange = f.wh.onchange = refreshMoveInfo;
  $('#mvScan').onclick = async () => { const v = await scanBarcode(); if (!v) return; const p = findByCode(v); if (p) { f.pid.value = p.id; refreshMoveInfo(); } else toast(L('រកមិនឃើញកូដ ', 'Code not found ') + v, 'err'); };
  setType(type);
  f.onsubmit = e => {
    e.preventDefault();
    const p = S.products[f.pid.value]; if (!p) return toast(L('សូមជ្រើសផលិតផល', 'Choose a product'), 'err');
    const w = f.wh.value, n = Math.round(num(f.qty.value)), now = Date.now(), ops = [];
    if (f.qty.value === '' || (type !== 'adjust' && n <= 0)) return toast(L('សូមបញ្ចូលចំនួន', 'Enter a quantity'), 'err');
    const cur = pWh(p, w), mv = { pid: p.id, pname: p.name, type, wh: w, note: f.note.value.trim(), by: me.name, at: now };
    const pu = { updatedAt: now };
    if (type === 'in') {
      pu['stock.' + w] = INC(n); mv.qty = n;
      if (f.cost.value !== '') {
        const tot = Math.max(0, pQty(p)), cost = num(f.cost.value);
        pu.cost = r2((tot * num(p.cost) + n * cost) / (tot + n)); mv.cost = cost;
        if (f.pay.checked) ops.push({ op: 'set', col: 'finance', id: st.newId(), data: { type: 'expense', cat: 'purchase', amount: r2(n * cost), account: f.acc.value, note: `${p.name} × ${n}`, at: now, by: me.name } });
      }
      if (f.supplierId.value) { mv.supplierId = f.supplierId.value; if (!p.supplierId) pu.supplierId = f.supplierId.value; }
    } else if (type === 'transfer') {
      if (f.toWh.value === w) return toast(L('ឃ្លាំងដើម និងឃ្លាំងទៅ ដូចគ្នា', 'Same warehouse'), 'err');
      if (n > cur) return toast(L('ស្តុកក្នុងឃ្លាំងនេះមិនគ្រប់', 'Not enough stock in this warehouse'), 'err');
      pu['stock.' + w] = INC(-n); pu['stock.' + f.toWh.value] = INC(n); mv.qty = n; mv.toWh = f.toWh.value;
    } else if (type === 'adjust') {
      const d = n - cur; if (!d) return toast(L('ចំនួនដូចគ្នា មិនមានអ្វីត្រូវកែ', 'Same quantity, nothing to adjust'));
      pu['stock.' + w] = INC(d); mv.qty = d; mv.from = cur; mv.to = n;
    } else {
      if (n > cur) return toast(L(`ស្តុកក្នុងឃ្លាំងនេះមានតែ ${cur}`, `Only ${cur} in this warehouse`), 'err');
      pu['stock.' + w] = INC(-n); mv.qty = n;
    }
    ops.push({ op: 'update', col: 'products', id: p.id, data: pu }, { op: 'set', col: 'moves', id: st.newId(), data: mv });
    st.batch(ops);
    toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok');
    f.qty.value = ''; f.cost.value = ''; f.note.value = ''; f.pay.checked = false;
  };
  drawLast();
}
function refreshMoveInfo() {
  const f = $('#mvf'); if (!f) return;
  const p = S.products[f.pid.value], box = $('#mvInfo');
  if (!p) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<div class="cell-flex">${thumb(p)}<div><b>${esc(p.name)}</b><div class="sm">${L('នៅឃ្លាំងនេះ', 'In this warehouse')}: <b>${pWh(p, f.wh.value)}</b> · ${L('សរុប', 'Total')}: <b>${pQty(p)}</b>${canProfit() ? ` · ${L('តម្លៃដើម', 'Cost')}: ${money(p.cost)}` : ''}</div></div></div>`;
  drawLast();
}
function drawLast() {
  const box = $('#mvLast'); if (!box) return;
  const ms = Object.values(S.moves).sort((a, b) => b.at - a.at).slice(0, 8);
  box.innerHTML = ms.length ? ms.map(m => `<div class="list-item"><div class="grow"><b>${esc(m.pname)}</b><div class="xs mut">${dt(m.at)} · ${esc(m.by || '')}</div></div>${moveBadge(m.type)}<b class="num">${m.type === 'adjust' ? (m.qty > 0 ? '+' : '') + m.qty : (m.type === 'in' ? '+' : m.type === 'transfer' ? '⇄' : '−') + Math.abs(m.qty)}</b></div>`).join('') : `<div class="empty">${L('មិនទាន់មានប្រវត្តិ', 'No history yet')}</div>`;
}
function drawHistory() {
  const box = $('#iHist'); if (!box) return;
  const s = hq.trim().toLowerCase();
  const ms = Object.values(S.moves).filter(m => (!ht || m.type === ht) && (!s || String(m.pname).toLowerCase().includes(s))).sort((a, b) => b.at - a.at).slice(0, 400);
  box.innerHTML = ms.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('ពេលវេលា', 'Time')}</th><th>${L('ផលិតផល', 'Product')}</th><th>${L('ប្រភេទ', 'Type')}</th><th class="r">${L('ចំនួន', 'Qty')}</th><th>${L('ឃ្លាំង', 'Warehouse')}</th>${canProfit() ? `<th class="r">${L('តម្លៃ/គ្រឿង', 'Unit cost')}</th>` : ''}<th>${L('អ្នកកត់', 'By')}</th><th>${L('ចំណាំ', 'Note')}</th></tr></thead><tbody>
    ${ms.map(m => `<tr><td class="num">${dt(m.at)}</td><td>${esc(m.pname)}</td><td>${moveBadge(m.type)}</td><td class="r num b">${m.type === 'adjust' ? `${m.from}→${m.to}` : m.qty}</td><td>${esc(whName(m.wh))}${m.toWh ? ' → ' + esc(whName(m.toWh)) : ''}</td>${canProfit() ? `<td class="r num">${m.cost !== undefined && m.cost !== null ? money(m.cost) : ''}</td>` : ''}<td>${esc(m.by || '')}</td><td class="sm">${esc(m.note || '')}${m.supplierId && S.suppliers[m.supplierId] ? ` <span class="mut">(${esc(S.suppliers[m.supplierId].name)})</span>` : ''}</td></tr>`).join('')}
    </tbody></table></div>` : `<div class="empty">${L('មិនទាន់មានប្រវត្តិ', 'No history yet')}</div>`;
}
