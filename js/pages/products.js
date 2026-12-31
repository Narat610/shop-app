// ផលិតផល: បន្ថែម កែ លុប រូបភាព ស្វែងរក ពេញនិយម
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, num, r2, L, cfg, icon, toast, modal, confirmBox, money, compressImage, pickFile, scanBarcode, thumb, opts, pref, initials } from '../ui.js';
import { pQty, pWh, minOf, stockState, stockBadge, products, findByCode, ACTIVE } from '../logic.js';
import { me, isManager, isOwner, canProfit } from '../session.js';

let el, q = '', cat = '', filt = '', view = pref.get('pview', 'grid');

export default {
  mount(root, param) {
    el = root;
    el.innerHTML = `<div class="page-h"><div><h1>${L('ផលិតផល', 'Products')}</h1><p id="pCount"></p></div>
      <button class="btn" id="pScan">${icon('scan')}${L('ស្កេន', 'Scan')}</button>
      <button class="btn white" id="pNew">${icon('plus')}${L('ផលិតផលថ្មី', 'New product')}</button></div>
      <div class="glass card"><div class="row">
        <label class="search grow" style="background:rgba(255,255,255,.14)">${icon('search')}<input id="pq" type="search" placeholder="${L('ស្វែងរកតាមឈ្មោះ ឬលេខកូដ SKU', 'Search by name or SKU')}" value="${esc(q)}"></label>
        <select class="in" id="pcat" style="width:auto;flex:1 1 160px"><option value="">${L('គ្រប់ប្រភេទ', 'All categories')}</option>${opts(cfg().categories, cat)}</select>
        <select class="in" id="pf" style="width:auto;flex:1 1 150px">${opts([['', L('ទាំងអស់', 'All')], ['popular', L('★ ពេញនិយម', '★ Popular')], ['low', L('ជិតអស់', 'Low stock')], ['out', L('អស់ស្តុក', 'Out of stock')]], filt, 0, 1)}</select>
        <div class="seg" id="pv"><button data-v="grid" aria-label="Grid">${icon('dashboard')}</button><button data-v="table" aria-label="Table">${icon('menu')}</button></div>
      </div></div>
      <div id="pList"></div>`;
    $('#pq').oninput = e => { q = e.target.value; draw(); };
    $('#pcat').onchange = e => { cat = e.target.value; draw(); };
    $('#pf').onchange = e => { filt = e.target.value; draw(); };
    $$('#pv button').forEach(b => b.onclick = () => { view = b.dataset.v; pref.set('pview', view); draw(); });
    $('#pNew').onclick = () => openProduct();
    $('#pScan').onclick = async () => { const c = await scanBarcode(); if (!c) return; const p = findByCode(c); if (p) openProduct(p.id); else { $('#pq').value = q = c; draw(); toast(L('រកមិនឃើញ — អាចបង្កើតថ្មីដោយកូដនេះ', 'Not found — you can create it with this code')); openProduct(null, { sku: c }); } };
    draw();
    if (param && param.open) openProduct(param.open);
  },
  update(ch) { if (ch.has('products') || ch.has('settings') || ch.has('orders')) draw(); }
};

function list() {
  const s = q.trim().toLowerCase();
  return products().filter(p => (!cat || p.cat === cat)
    && (!s || (p.name + ' ' + (p.sku || '') + ' ' + (p.barcode || '')).toLowerCase().includes(s))
    && (!filt || (filt === 'popular' ? p.popular : stockState(p) === filt)))
    .sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
}
function draw() {
  if (!el || !$('#pList')) return;
  const all = Object.keys(S.products).length, ps = list();
  $('#pCount').textContent = `${all} ${L('មុខ', 'items')}${ps.length !== all ? ` · ${L('បង្ហាញ', 'showing')} ${ps.length}` : ''}`;
  $$('#pv button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  const box = $('#pList');
  if (!ps.length) { box.innerHTML = `<div class="glass card empty">${all ? L('រកមិនឃើញផលិតផល', 'No products found') : L('មិនទាន់មានផលិតផល — ចុច «ផលិតផលថ្មី»', 'No products yet — tap “New product”')}</div>`; return; }
  const prof = canProfit();
  if (view === 'grid') {
    box.innerHTML = `<div class="pgrid">${ps.map(p => `<div class="glass pcard" data-id="${esc(p.id)}" tabindex="0" role="button">
      <div class="img">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : initials(p.name)}
        <button class="icon-btn sm star" data-star="${esc(p.id)}" aria-label="${L('ពេញនិយម', 'Popular')}" style="${p.popular ? 'background:#f59e0b;border-color:#f59e0b' : ''}">${icon('star')}</button></div>
      <div class="nm">${esc(p.name)}</div>
      <div class="row xs mut"><span>${esc(p.sku || '—')}</span><span class="spacer"></span><span>${esc(p.cat || '')}</span></div>
      <div class="row"><b class="num" style="font-size:18px">${money(p.price)}</b><span class="spacer"></span>${stockBadge(p)}</div></div>`).join('')}</div>`;
  } else {
    box.innerHTML = `<div class="glass card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('ផលិតផល', 'Product')}</th><th>SKU</th><th>${L('ប្រភេទ', 'Category')}</th>${prof ? `<th class="r">${L('តម្លៃដើម', 'Cost')}</th>` : ''}<th class="r">${L('តម្លៃលក់', 'Price')}</th>${prof ? `<th class="r">${L('ចំណេញ', 'Margin')}</th>` : ''}<th class="r">${L('ស្តុក', 'Stock')}</th><th></th></tr></thead><tbody>
      ${ps.map(p => { const m = num(p.price) - num(p.cost); return `<tr class="click" data-id="${esc(p.id)}"><td><div class="cell-flex">${thumb(p)}<div><b>${esc(p.name)}</b>${p.popular ? ' <span class="badge b-orange">★</span>' : ''}</div></div></td><td>${esc(p.sku || '')}</td><td>${esc(p.cat || '')}</td>${prof ? `<td class="r num">${money(p.cost)}</td>` : ''}<td class="r num">${money(p.price)}</td>${prof ? `<td class="r num">${money(m)} <small class="mut">${num(p.cost) ? r2(m / num(p.cost) * 100) + '%' : ''}</small></td>` : ''}<td class="r">${stockBadge(p)}</td><td><button class="icon-btn sm" data-star="${esc(p.id)}" aria-label="★" style="${p.popular ? 'background:#f59e0b;border-color:#f59e0b' : ''}">${icon('star')}</button></td></tr>`; }).join('')}
      </tbody></table></div></div>`;
  }
  $$('[data-star]', box).forEach(b => b.onclick = e => { e.stopPropagation(); const p = S.products[b.dataset.star]; st.update('products', p.id, { popular: !p.popular }); });
  $$('[data-id]', box).forEach(r => { r.onclick = () => openProduct(r.dataset.id); r.onkeydown = e => { if (e.key === 'Enter') openProduct(r.dataset.id); }; });
}

export function openProduct(id, preset = {}) {
  const ex = id ? S.products[id] : null;
  if (id && !ex) return toast(L('រកមិនឃើញផលិតផល', 'Product not found'), 'err');
  const c = cfg();
  const p = ex ? { ...ex } : { name: '', sku: '', cat: '', cost: '', price: '', min: '', desc: '', img: '', popular: false, supplierId: '', ...preset };
  const sold = ex ? Object.values(S.orders).filter(o => ACTIVE(o.status)).reduce((s, o) => s + (o.items || []).filter(l => l.pid === id).reduce((a, l) => a + num(l.qty), 0), 0) : 0;
  const sups = Object.values(S.suppliers).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const prof = canProfit();
  const m = modal({
    wide: true,
    title: ex ? L('កែប្រែផលិតផល', 'Edit product') : L('ផលិតផលថ្មី', 'New product'),
    body: `<form id="pfm" class="stack">
      <div class="row" style="align-items:flex-start">
        <div class="stack" style="gap:8px;align-items:center">
          <div id="pImg" class="thumb lg">${p.img ? `<img src="${esc(p.img)}" alt="">` : icon('image')}</div>
          <div class="row" style="gap:6px"><button type="button" class="btn sm" id="imgUp">${icon('upload')}${L('រូបភាព', 'Photo')}</button><button type="button" class="icon-btn sm" id="imgDel" aria-label="${L('ដករូបចេញ', 'Remove photo')}">${icon('trash')}</button></div>
        </div>
        <div class="form grow" style="flex:1 1 300px">
          <label class="f full">${L('ឈ្មោះផលិតផល *', 'Product name *')}<input class="in" name="name" required value="${esc(p.name)}"></label>
          <label class="f">${L('លេខកូដ (SKU / បាកូដ)', 'Code (SKU / barcode)')}<div class="row" style="gap:6px;flex-wrap:nowrap"><input class="in" name="sku" value="${esc(p.sku)}"><button type="button" class="icon-btn" id="skuScan" aria-label="${L('ស្កេន', 'Scan')}">${icon('scan')}</button></div></label>
          <label class="f">${L('ប្រភេទ', 'Category')}<input class="in" name="cat" list="catList" value="${esc(p.cat)}"><datalist id="catList">${c.categories.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>
        </div>
      </div>
      <div class="form">
        ${prof ? `<label class="f">${L('តម្លៃដើម ($)', 'Cost ($)')}<input class="in" name="cost" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(p.cost)}"></label>
        <label class="f">${L('ចំណេញចង់បាន (%)', 'Desired profit (%)')}<input class="in" name="pct" type="number" step="0.1" min="0" inputmode="decimal" placeholder="${L('គណនាតម្លៃលក់', 'calc price')}"></label>` : ''}
        <label class="f">${L('តម្លៃលក់ ($) *', 'Selling price ($) *')}<input class="in" name="price" type="number" step="0.01" min="0" inputmode="decimal" required value="${esc(p.price)}"></label>
        <label class="f">${L('ជូនដំណឹងពេលនៅសល់ ≤', 'Alert when stock ≤')}<input class="in" name="min" type="number" step="1" min="0" inputmode="numeric" placeholder="${c.lowDefault}" value="${esc(p.min)}"></label>
        <label class="f">${L('អ្នកផ្គត់ផ្គង់', 'Supplier')}<select class="in" name="supplierId"><option value="">—</option>${opts(sups, p.supplierId, 'id', 'name')}</select></label>
        ${!ex ? `<label class="f">${L('ចំនួនស្តុកដំបូង', 'Opening stock')}<input class="in" name="qty0" type="number" step="1" min="0" inputmode="numeric" value="0"></label>
        <label class="f">${L('ឃ្លាំង', 'Warehouse')}<select class="in" name="wh0">${opts(c.warehouses, c.warehouses[0].id, 'id', 'name')}</select></label>` : ''}
        <label class="f full">${L('ព័ត៌មានពិពណ៌នា', 'Description')}<textarea class="in" name="desc" placeholder="${L('ពណ៌ ទំហំ ការធានា …', 'Colour, size, warranty …')}">${esc(p.desc)}</textarea></label>
        <label class="check full"><input type="checkbox" name="popular" ${p.popular ? 'checked' : ''}> ★ ${L('កំណត់ជាផលិតផលពេញនិយម', 'Mark as popular product')}</label>
      </div>
      <div id="pHint" class="note info" hidden></div>
      ${ex ? `<div class="glass card" style="padding:14px"><h3 style="margin-bottom:6px">${L('ស្តុកតាមឃ្លាំង', 'Stock by warehouse')}</h3>
        ${c.warehouses.map(w => `<div class="row sm"><span class="grow">${esc(w.name)}</span><b class="num">${pWh(ex, w.id)}</b></div>`).join('')}
        <div class="row sm" style="margin-top:6px"><span class="grow">${L('សរុប', 'Total')}</span><b>${pQty(ex)}</b></div>
        <div class="row sm mut"><span class="grow">${st.isFull('orders') ? L('លក់បានសរុប', 'Total sold') : L(`លក់បាន (${st.WINDOW_DAYS} ថ្ងៃចុងក្រោយ)`, `Sold (last ${st.WINDOW_DAYS} days)`)}</span><span>${sold}</span></div>
        <p class="xs mut" style="margin:6px 0 0">${L('ដើម្បីប្តូរចំនួនស្តុក សូមប្រើ «ស្តុក និងឃ្លាំង» ដើម្បីឲ្យមានប្រវត្តិត្រឹមត្រូវ', 'To change stock, use Inventory so history stays correct')}</p></div>` : ''}
    </form>`,
    foot: `${ex && isManager() ? `<button class="btn danger" id="pDel">${icon('trash')}${L('លុប', 'Delete')}</button>` : ''}${ex ? `<a class="btn" href="#inventory" id="pInv">${icon('warehouse')}${L('កែស្តុក', 'Adjust stock')}</a>` : ''}<span class="spacer"></span><button class="btn" data-x>${L('បោះបង់', 'Cancel')}</button><button class="btn pri" id="pSave">${icon('check')}${L('រក្សាទុក', 'Save')}</button>`
  });
  const f = m.$('#pfm');
  let img = p.img || '';
  const hint = () => {
    if (!prof) return; const cost = num(f.cost.value), pr = num(f.price.value), h = m.$('#pHint');
    if (cost && pr) { h.hidden = false; h.className = 'note ' + (pr < cost ? 'bad' : 'info'); h.textContent = `${L('ចំណេញ', 'Profit')} ${money(pr - cost)} / ${L('គ្រឿង', 'pc')} · ${r2((pr - cost) / cost * 100)}% ${L('លើតម្លៃដើម', 'on cost')}${pr < cost ? ' ⚠ ' + L('ខាត!', 'loss!') : ''}`; }
    else h.hidden = true;
  };
  if (prof) { f.pct.oninput = () => { if (f.pct.value !== '' && f.cost.value !== '') f.price.value = r2(num(f.cost.value) * (1 + num(f.pct.value) / 100)).toFixed(2); hint(); }; f.cost.oninput = () => { if (f.pct.value !== '') f.pct.oninput(); else hint(); }; }
  f.price.oninput = hint; hint();
  m.$('#imgUp').onclick = async () => { const file = await pickFile('image/*'); if (!file) return; try { img = await compressImage(file, 480, .78); m.$('#pImg').innerHTML = `<img src="${img}" alt="">`; } catch (e) { toast(L('អានរូបមិនបាន', 'Cannot read image'), 'err'); } };
  m.$('#imgDel').onclick = () => { img = ''; m.$('#pImg').innerHTML = icon('image'); };
  m.$('#skuScan').onclick = async () => { const v = await scanBarcode(); if (v) f.sku.value = v; };
  if (m.$('#pInv')) m.$('#pInv').onclick = () => m.close();
  if (m.$('#pDel')) m.$('#pDel').onclick = async () => { if (await confirmBox(L(`លុបផលិតផល «${esc(p.name)}»? ប្រវត្តិកុម្មង់ចាស់នៅដដែល។`, `Delete “${esc(p.name)}”? Old orders stay.`), L('លុប', 'Delete'))) { st.del('products', id); m.close(); toast(L('បានលុប', 'Deleted')); } };
  m.$('#pSave').onclick = () => {
    if (!f.name.value.trim()) { f.name.focus(); return toast(L('សូមបញ្ចូលឈ្មោះ', 'Enter a name'), 'err'); }
    const sku = f.sku.value.trim();
    if (sku) { const dup = Object.values(S.products).find(x => x.id !== id && String(x.sku || '').toLowerCase() === sku.toLowerCase()); if (dup) return toast(L('លេខកូដនេះប្រើរួចហើយ៖ ', 'Code already used by: ') + dup.name, 'err'); }
    const d = { name: f.name.value.trim(), sku, cat: f.cat.value.trim(), price: num(f.price.value), min: f.min.value === '' ? '' : num(f.min.value), supplierId: f.supplierId.value, desc: f.desc.value.trim(), popular: f.popular.checked, img, updatedAt: Date.now() };
    if (prof) d.cost = num(f.cost.value);
    if (ex) { st.update('products', id, d); }
    else {
      const nid = st.newId(), q0 = Math.max(0, Math.round(num(f.qty0.value))), wh = f.wh0.value;
      const ops = [{ op: 'set', col: 'products', id: nid, data: { ...d, cost: d.cost || 0, stock: { [wh]: q0 }, createdAt: Date.now(), by: me.name } }];
      if (q0) ops.push({ op: 'set', col: 'moves', id: st.newId(), data: { pid: nid, pname: d.name, type: 'in', qty: q0, wh, cost: d.cost || 0, note: L('ស្តុកដំបូង', 'Opening stock'), by: me.name, at: Date.now() } });
      st.batch(ops);
    }
    if (d.cat && !cfg().categories.includes(d.cat) && isOwner()) st.set('settings', 'shop', { categories: [...cfg().categories, d.cat] }, true);
    m.close(); toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok');
  };
}
