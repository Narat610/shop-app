// អ្នកផ្គត់ផ្គង់
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, num, L, icon, toast, modal, confirmBox, money, dt, initials, thumb } from '../ui.js';
import { isManager, canProfit } from '../session.js';

let el, q = '';
const purchases = id => Object.values(S.moves).filter(m => m.supplierId === id && m.type === 'in').sort((a, b) => b.at - a.at);

export default {
  needFull: ['moves'],
  mount(root) {
    el = root;
    el.innerHTML = `<div class="page-h"><div><h1>${L('អ្នកផ្គត់ផ្គង់', 'Suppliers')}</h1><p id="sSum"></p></div>
      <button class="btn white" id="sNew">${icon('plus')}${L('អ្នកផ្គត់ផ្គង់ថ្មី', 'New supplier')}</button></div>
      <div class="glass card"><div class="row" style="margin-bottom:12px"><label class="search grow" style="background:rgba(255,255,255,.14)">${icon('search')}<input id="sq" type="search" placeholder="${L('ស្វែងរក', 'Search')}" value="${esc(q)}"></label></div><div id="sList"></div></div>`;
    $('#sNew').onclick = () => openSupplier();
    $('#sq').oninput = e => { q = e.target.value; draw(); };
    draw();
  },
  update(ch) { if (ch.has('suppliers') || ch.has('moves') || ch.has('products')) draw(); }
};

function draw() {
  if (!el || !$('#sList')) return;
  const s = q.trim().toLowerCase(), all = Object.values(S.suppliers);
  const list = all.filter(x => !s || (x.name + ' ' + (x.phone || '') + ' ' + (x.items || '')).toLowerCase().includes(s)).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  $('#sSum').textContent = `${all.length} ${L('អ្នកផ្គត់ផ្គង់', 'suppliers')}`;
  const box = $('#sList'), prof = canProfit();
  if (!list.length) { box.innerHTML = `<div class="empty">${L('មិនទាន់មានអ្នកផ្គត់ផ្គង់', 'No suppliers yet')}</div>`; return; }
  box.innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('ឈ្មោះ', 'Name')}</th><th>${L('ទូរស័ព្ទ', 'Phone')}</th><th class="hide-m">${L('ទំនិញដែលផ្គត់ផ្គង់', 'Supplies')}</th><th class="r">${L('ផលិតផល', 'Products')}</th>${prof ? `<th class="r">${L('ទិញសរុប', 'Purchased')}</th>` : ''}<th class="hide-m">${L('ទិញចុងក្រោយ', 'Last purchase')}</th></tr></thead><tbody>
    ${list.map(x => { const ps = purchases(x.id), tot = ps.reduce((a, m) => a + num(m.qty) * num(m.cost), 0), np = Object.values(S.products).filter(p => p.supplierId === x.id).length; return `<tr class="click" data-id="${esc(x.id)}"><td><div class="cell-flex"><span class="avatar" style="width:34px;height:34px;font-size:13px">${initials(x.name)}</span><b>${esc(x.name)}</b></div></td><td class="num">${esc(x.phone || '')}</td><td class="hide-m sm">${esc(x.items || '')}</td><td class="r">${np}</td>${prof ? `<td class="r num">${money(tot)}</td>` : ''}<td class="hide-m num sm">${ps[0] ? dt(ps[0].at) : '—'}</td></tr>`; }).join('')}
    </tbody></table></div>`;
  $$('tr[data-id]', box).forEach(r => r.onclick = () => openSupplier(r.dataset.id));
}

export function openSupplier(id) {
  const ex = id ? S.suppliers[id] : null;
  const x = ex ? { ...ex } : { name: '', phone: '', addr: '', contact: '', items: '', note: '' };
  const ps = ex ? purchases(id) : [], prods = ex ? Object.values(S.products).filter(p => p.supplierId === id) : [], prof = canProfit();
  const m = modal({
    wide: !!ex, title: ex ? esc(x.name) : L('អ្នកផ្គត់ផ្គង់ថ្មី', 'New supplier'),
    body: `<form id="sfm" class="stack"><div class="form">
      <label class="f">${L('ឈ្មោះ *', 'Name *')}<input class="in" name="name" required value="${esc(x.name)}"></label>
      <label class="f">${L('លេខទូរស័ព្ទ', 'Phone')}<input class="in" name="phone" type="tel" value="${esc(x.phone)}"></label>
      <label class="f">${L('អ្នកទំនាក់ទំនង / Telegram', 'Contact / Telegram')}<input class="in" name="contact" value="${esc(x.contact)}"></label>
      <label class="f">${L('អាសយដ្ឋាន', 'Address')}<input class="in" name="addr" value="${esc(x.addr)}"></label>
      <label class="f full">${L('ទំនិញដែលផ្គត់ផ្គង់', 'What they supply')}<input class="in" name="items" value="${esc(x.items)}" placeholder="${L('ឧ. កាស ខ្សែសាក Power bank', 'e.g. earbuds, cables')}"></label>
      <label class="f full">${L('កំណត់ចំណាំ', 'Note')}<input class="in" name="note" value="${esc(x.note)}"></label></div>
      ${ex ? `<h3>${L('ផលិតផលពីអ្នកផ្គត់ផ្គង់នេះ', 'Products from this supplier')} (${prods.length})</h3>
      ${prods.length ? prods.map(p => `<div class="list-item">${thumb(p)}<b class="grow">${esc(p.name)}</b>${prof ? `<span class="num">${money(p.cost)}</span>` : ''}</div>`).join('') : `<div class="mut sm">—</div>`}
      <h3>${L('ប្រវត្តិទិញចូល', 'Purchase history')}</h3>
      ${ps.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('ថ្ងៃ', 'Date')}</th><th>${L('ផលិតផល', 'Product')}</th><th class="r">${L('ចំនួន', 'Qty')}</th>${prof ? `<th class="r">${L('តម្លៃ/គ្រឿង', 'Unit')}</th><th class="r">${L('សរុប', 'Total')}</th>` : ''}</tr></thead><tbody>${ps.map(mv => `<tr><td class="num">${dt(mv.at)}</td><td>${esc(mv.pname)}</td><td class="r">${mv.qty}</td>${prof ? `<td class="r num">${money(mv.cost)}</td><td class="r num">${money(num(mv.qty) * num(mv.cost))}</td>` : ''}</tr>`).join('')}</tbody></table></div>` : `<div class="mut sm">${L('ជ្រើសអ្នកផ្គត់ផ្គង់ ពេលបញ្ចូលស្តុកក្នុង «ស្តុក និងឃ្លាំង»', 'Pick the supplier when doing Stock in')}</div>`}` : ''}
    </form>`,
    foot: `${ex && isManager() ? `<button class="btn danger" id="sDel">${icon('trash')}${L('លុប', 'Delete')}</button>` : ''}<span class="spacer"></span><button class="btn" data-x>${L('បោះបង់', 'Cancel')}</button><button class="btn pri" id="sSave">${icon('check')}${L('រក្សាទុក', 'Save')}</button>`
  });
  const f = m.$('#sfm');
  if (m.$('#sDel')) m.$('#sDel').onclick = async () => { if (await confirmBox(L('លុបអ្នកផ្គត់ផ្គង់នេះ?', 'Delete this supplier?'), L('លុប', 'Delete'))) { st.del('suppliers', id); m.close(); } };
  m.$('#sSave').onclick = () => {
    if (!f.name.value.trim()) return toast(L('សូមបញ្ចូលឈ្មោះ', 'Enter a name'), 'err');
    const d = { name: f.name.value.trim(), phone: f.phone.value.trim(), contact: f.contact.value.trim(), addr: f.addr.value.trim(), items: f.items.value.trim(), note: f.note.value.trim() };
    if (ex) st.update('suppliers', id, d); else st.set('suppliers', st.newId(), { ...d, createdAt: Date.now() });
    m.close(); toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok');
  };
}
