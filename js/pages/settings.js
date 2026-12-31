// ការកំណត់: ហាង Logo រូបិយប័ណ្ណ ភាសា ការជូនដំណឹង ឃ្លាំង គណនី ផ្ទៃក្រោយ Backup
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, num, L, lang, setLang, cfg, icon, toast, confirmBox, compressImage, pickFile, download, pref, cur, setCur, initials, avatarHTML, dt } from '../ui.js';
import { BGS, ACCENTS, look, applyLook } from '../look.js';
import { me, isOwner, isManager } from '../session.js';
import { pQty } from '../logic.js';
import * as lic from '../license.js';
import { planKey, planName, has, limit, FEATURE_NAMES, contactHTML, SELLER } from '../plan.js';

let el;
const saveShop = d => st.set('settings', 'shop', d, true);

export default {
  mount(root) { el = root; draw(); },
  update(ch) { if ((ch.has('settings') || ch.has('users')) && !el.contains(document.activeElement)) draw(); }
};

const chips = (arr, key) => `<div class="row" style="gap:6px">${arr.map((v, i) => `<span class="badge" style="font-size:14px;padding:6px 6px 6px 12px">${esc(v)}<button class="icon-btn sm" style="width:28px;height:28px;border:0" data-rm-${key}="${i}" aria-label="${L('ដកចេញ', 'Remove')}">${icon('close')}</button></span>`).join('')}</div>
  <div class="row" style="margin-top:8px;flex-wrap:nowrap"><input class="in" id="add-${key}" placeholder="${L('បន្ថែមថ្មី…', 'Add new…')}"><button class="btn" data-add="${key}">${icon('plus')}</button></div>`;

function draw() {
  const c = cfg(), o = isOwner(), lk = look();
  el.innerHTML = `<div class="page-h"><div><h1>${L('ការកំណត់', 'Settings')}</h1><p>${o ? L('ការកំណត់ហាងប្តូរសម្រាប់គ្រប់គ្នា ចំណែករូបរាងប្តូរតែលើឧបករណ៍នេះ', 'Shop settings apply to everyone; appearance applies to this device') : L('រូបរាង និងភាសា (សម្រាប់ឧបករណ៍នេះ)', 'Appearance and language (this device)')}</p></div></div>
  ${o ? planCard() : ''}
  ${o ? `<div class="glass card stack"><h2>${L('ហាង', 'Shop')}</h2>
    <div class="row" style="align-items:center"><div class="logo" style="width:80px;height:80px;font-size:28px" id="sLogo">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : initials(c.name)}</div>
      <div class="stack" style="gap:8px"><button class="btn" id="sLogoUp">${icon('upload')}${L('បញ្ចូល Logo', 'Upload logo')}</button>${c.logo ? `<button class="btn sm" id="sLogoDel">${icon('trash')}${L('ដក Logo ចេញ', 'Remove logo')}</button>` : ''}</div></div>
    <div class="form"><label class="f">${L('ឈ្មោះហាង', 'Shop name')}<input class="in" id="sName" value="${esc(c.name)}"></label>
      <label class="f">${L('អត្រាប្តូរប្រាក់ (៛ ក្នុង 1$)', 'Exchange rate (៛ per $1)')}<input class="in" id="sRate" type="number" step="1" min="1" inputmode="numeric" value="${c.rate}"></label>
      <label class="f">${L('រូបិយប័ណ្ណលំនាំដើម', 'Default currency')}<select class="in" id="sCur"><option value="USD"${c.currency === 'USD' ? ' selected' : ''}>USD ($)</option><option value="KHR"${c.currency === 'KHR' ? ' selected' : ''}>KHR (៛)</option></select></label></div>
    <label class="check"><input type="checkbox" id="sHide" ${c.hideProfit ? 'checked' : ''}> ${L('លាក់ថ្លៃដើម និងប្រាក់ចំណេញពីបុគ្គលិក (Staff)', 'Hide cost and profit from Staff')}</label>
    <p class="xs mut" style="margin:0">${L('តម្លៃទាំងអស់ត្រូវបានរក្សាទុកជាដុល្លារ ហើយបង្ហាញជារៀលតាមអត្រានេះ', 'All prices are stored in USD and shown in riel using this rate')}</p>
    <button class="btn pri" id="sSave" style="align-self:flex-start">${icon('check')}${L('រក្សាទុក', 'Save')}</button></div>

  <div class="glass card stack"><h2>${L('ការជូនដំណឹង', 'Notifications')}</h2>
    <label class="f" style="max-width:320px">${L('ជូនដំណឹងពេលស្តុកនៅសល់ ≤ (លំនាំដើម)', 'Low-stock alert when ≤ (default)')}<input class="in" id="nLow" type="number" min="0" step="1" inputmode="numeric" value="${c.lowDefault}"></label>
    <label class="check"><input type="checkbox" id="nL" ${c.notifyLow ? 'checked' : ''}> ${L('ជូនដំណឹងពេលទំនិញជិតអស់', 'Alert when stock is low')}</label>
    <label class="check"><input type="checkbox" id="nO" ${c.notifyOut ? 'checked' : ''}> ${L('ជូនដំណឹងពេលទំនិញអស់ពីស្តុក', 'Alert when out of stock')}</label>
    <label class="check"><input type="checkbox" id="nP" ${c.notifyOrders ? 'checked' : ''}> ${L('ជូនដំណឹងកុម្មង់ថ្មីដែលកំពុងរង់ចាំ', 'Alert for new pending orders')}</label>
    <p class="xs mut" style="margin:0">${L('អាចកំណត់ចំនួនផ្សេងសម្រាប់ផលិតផលនីមួយៗ ក្នុងទំព័រផលិតផល', 'Each product can have its own alert level')}</p></div>

  <div class="grid g2">
    <div class="glass card stack"><h2>${L('ឃ្លាំង', 'Warehouses')}</h2>
      ${c.warehouses.map((w, i) => `<div class="row" style="flex-wrap:nowrap"><input class="in" data-wh="${i}" value="${esc(w.name)}"><span class="badge">${Object.values(S.products).reduce((a, p) => a + num((p.stock || {})[w.id]), 0)}</span>${c.warehouses.length > 1 ? `<button class="icon-btn" data-whdel="${i}" aria-label="${L('លុប', 'Delete')}">${icon('trash')}</button>` : ''}</div>`).join('')}
      <div class="row">${c.warehouses.length < limit('warehouses') ? `<button class="btn" id="whAdd">${icon('plus')}${L('បន្ថែមឃ្លាំង', 'Add warehouse')}</button>` : `<span class="sm mut">🔒 ${L(`កញ្ចប់ ${planName()} ប្រើបាន ${limit('warehouses')} ឃ្លាំង`, `${planName()} plan: ${limit('warehouses')} warehouse(s)`)}</span>`}<button class="btn pri" id="whSave">${L('រក្សាទុកឈ្មោះ', 'Save names')}</button></div></div>
    <div class="glass card stack"><h2>${L('សាច់ប្រាក់ និងធនាគារ', 'Cash & bank accounts')}</h2>
      ${c.accounts.map((a, i) => `<div class="row" style="flex-wrap:nowrap"><b class="grow">${esc(a)}</b><label class="f" style="width:150px">${L('សមតុល្យដើម $', 'Opening $')}<input class="in" type="number" step="0.01" data-open="${esc(a)}" value="${num((c.opening || {})[a])}"></label>${c.accounts.length > 1 ? `<button class="icon-btn" data-accdel="${i}" style="align-self:flex-end" aria-label="${L('លុប', 'Delete')}">${icon('trash')}</button>` : ''}</div>`).join('')}
      <div class="row" style="flex-wrap:nowrap"><input class="in" id="accNew" placeholder="${L('ឧ. Wing', 'e.g. Wing')}"><button class="btn" id="accAdd">${icon('plus')}</button></div>
      <button class="btn pri" id="openSave" style="align-self:flex-start">${L('រក្សាទុកសមតុល្យដើម', 'Save opening balances')}</button></div>
    <div class="glass card"><h2 style="margin-bottom:10px">${L('ប្រភេទផលិតផល', 'Product categories')}</h2>${chips(c.categories, 'categories')}</div>
    <div class="glass card"><h2 style="margin-bottom:10px">${L('ប្រភពការកុម្មង់', 'Order sources')}</h2>${chips(c.channels, 'channels')}</div>
  </div>` : ''}

  <div class="glass card stack"><h2>${L('ភាសា និងរូបិយប័ណ្ណ', 'Language & currency')}</h2>
    <div class="row"><div class="seg" id="pLang"><button data-l="km">ខ្មែរ</button><button data-l="en">English</button></div>
    <div class="seg" id="pCur"><button data-c="USD">USD $</button><button data-c="KHR">KHR ៛</button></div></div></div>

  <div class="glass card stack"><h2>${L('ផ្ទៃក្រោយ និងកញ្ចក់', 'Background & glass')}</h2>
    <div class="swatches">${Object.entries(BGS).map(([k, v]) => `<button class="swatch ${lk.bg === k ? 'on' : ''}" data-bg="${k}" style="background-image:${v[1]}" aria-label="${v[0]()}" title="${v[0]()}"></button>`).join('')}
      <button class="swatch ${lk.bg === 'custom' ? 'on' : ''}" id="bgUp" style="${lk.img ? `background-image:url('${esc(lk.img)}')` : 'border-style:dashed'}" aria-label="${L('រូបផ្ទាល់ខ្លួន', 'Own photo')}" title="${L('រូបផ្ទាល់ខ្លួន', 'Own photo')}">${lk.img ? '' : icon('plus')}</button></div>
    <div class="row">${lk.img ? `<button class="btn sm" id="bgNew">${icon('upload')}${L('ប្តូររូប', 'Change photo')}</button><button class="btn sm" id="bgDel">${icon('trash')}${L('ដករូបចេញ', 'Remove photo')}</button>` : `<span class="sm mut">${L('ចុច + ដើម្បីដាក់រូបផ្ទាល់ខ្លួនជាផ្ទៃក្រោយ', 'Tap + to use your own photo')}</span>`}</div>
    <div class="form">
      <label class="f">${L('កម្រិតថ្លានៃកញ្ចក់', 'Glass opacity')} <input type="range" id="gOp" min="0.04" max="0.4" step="0.01" value="${lk.glass}"></label>
      <label class="f">${L('កម្រិតព្រាល', 'Blur')} <input type="range" id="gBl" min="0" max="40" step="1" value="${lk.blur}"></label>
      <label class="f">${L('ធ្វើឲ្យផ្ទៃក្រោយងងឹត', 'Darken background')} <input type="range" id="gSh" min="0" max="0.6" step="0.02" value="${lk.shade}"></label></div>
    <div><div class="sm mut" style="margin-bottom:6px">${L('ពណ៌សំខាន់', 'Accent colour')}</div><div class="swatches">${ACCENTS.map(a => `<button class="swatch ${lk.acc === a ? 'on' : ''}" data-acc="${a}" style="background:${a};width:44px;height:44px;border-radius:99px" aria-label="${a}"></button>`).join('')}</div></div></div>

  ${isManager() && has('backup') ? `<div class="glass card stack"><h2>${L('ទិន្នន័យបម្រុងទុក (Backup)', 'Backup')}</h2>
    <p class="sm mut" style="margin:0">${L('ទាញយកទិន្នន័យទាំងអស់ (ផលិតផល កុម្មង់ អតិថិជន ហិរញ្ញវត្ថុ ...) ជាឯកសារ JSON ទុកក្នុងកុំព្យូទ័រ។ គួរធ្វើរៀងរាល់សប្តាហ៍។', 'Download all data (products, orders, customers, finance …) as a JSON file. Do this weekly.')}</p>
    <button class="btn" id="bk" style="align-self:flex-start">${icon('download')}${L('ទាញយក Backup', 'Download backup')}</button></div>` : ''}

  <div class="glass card stack"><h2>${L('គណនី', 'Account')}</h2>
    <div class="row" style="align-items:center"><span class="avatar" id="meAv" style="width:80px;height:80px;font-size:28px">${avatarHTML({ ...(S.users[me.uid] || {}), name: me.name })}</span>
      <div class="stack" style="gap:8px"><button class="btn" id="meUp">${icon('camera')}${L('ដាក់រូបរបស់ខ្ញុំ', 'Upload my photo')}</button>${(S.users[me.uid] || {}).photo ? `<button class="btn sm" id="meDel">${icon('trash')}${L('ដករូបចេញ', 'Remove photo')}</button>` : ''}</div></div>
    <div class="row" style="flex-wrap:nowrap"><label class="f grow">${L('ឈ្មោះរបស់ខ្ញុំ', 'My name')}<input class="in" id="meName" value="${esc(me.name)}"></label><button class="btn pri" id="meSave" style="align-self:flex-end">${L('រក្សាទុក', 'Save')}</button></div>
    <div class="sm mut">${esc(me.email)}</div>
    <div class="row"><button class="btn" id="pwReset">${icon('key')}${L('ប្តូរពាក្យសម្ងាត់ (ផ្ញើអ៊ីមែល)', 'Change password (email link)')}</button><button class="btn" id="logout">${icon('logout')}${L('ចាកចេញ', 'Sign out')}</button></div></div>`;
  bind();
}

function planCard() {
  const lim = v => v === Infinity ? L('គ្មានដែនកំណត់', 'Unlimited') : v;
  const users = Object.values(S.users).filter(u => ['owner', 'manager', 'staff'].includes(u.role)).length;
  const c = contactHTML();
  return `<div class="glass card stack"><div class="card-h"><h2>${L('កញ្ចប់របស់ហាង', 'Your plan')}</h2><span class="plan-badge">★ ${planName()}</span></div>
    <div class="grid g3">
      <div class="glass kpi"><div class="l">${L('អ្នកប្រើ', 'Users')}</div><div class="v" style="font-size:22px">${users} / ${lim(limit('users'))}</div></div>
      <div class="glass kpi"><div class="l">${L('ឃ្លាំង', 'Warehouses')}</div><div class="v" style="font-size:22px">${cfg().warehouses.length} / ${lim(limit('warehouses'))}</div></div>
      <div class="glass kpi"><div class="l">${L('មុខងារបន្ថែម', 'Extra features')}</div><div class="v" style="font-size:22px">${Object.keys(FEATURE_NAMES).filter(has).length} / ${Object.keys(FEATURE_NAMES).length}</div></div></div>
    <div class="row sm" style="gap:8px 16px">${Object.entries(FEATURE_NAMES).map(([k, n]) => `<span>${has(k) ? '✅' : '🔒'} ${L(n[0], n[1])}</span>`).join('')}</div>
    ${planKey !== 'pro' ? `<div class="note info">${L('ចង់បានមុខងារបន្ថែម? សូមទាក់ទង', 'Want more features? Contact')} <b>${esc(SELLER.name)}</b>${c ? ' · ' + c : ''}</div>` : ''}
    ${st.isDemo ? '' : `<div class="row sm"><span class="mut grow">License Key: ${esc(String(lic.read().key || '').slice(0, 8))}… · ${L('ឧបករណ៍អតិបរមា', 'Max devices')}: ${limit('devices')}</span><a class="btn sm" href="activate.html">${icon('key')}${L('ប្តូរ License Key', 'Change license key')}</a></div>`}</div>`;
}

function bind() {
  const c = cfg();
  const on = (s, ev, f) => { const e = $(s); if (e) e[ev] = f; };
  on('#sLogoUp', 'onclick', async () => { const f = await pickFile('image/*'); if (!f) return; try { const img = await compressImage(f, 256, .85); saveShop({ logo: img }); toast(L('បានប្តូរ Logo ✓', 'Logo updated ✓'), 'ok'); } catch (e) { toast(L('អានរូបមិនបាន', 'Cannot read image'), 'err'); } });
  on('#sLogoDel', 'onclick', () => saveShop({ logo: '' }));
  on('#sSave', 'onclick', () => {
    const name = $('#sName').value.trim(); if (!name) return toast(L('សូមបញ្ចូលឈ្មោះហាង', 'Enter a shop name'), 'err');
    saveShop({ name, rate: Math.max(1, num($('#sRate').value)) || 4100, currency: $('#sCur').value, hideProfit: $('#sHide').checked });
    toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok');
  });
  ['#nLow', '#nL', '#nO', '#nP'].forEach(s => on(s, 'onchange', () => saveShop({ lowDefault: Math.max(0, num($('#nLow').value)), notifyLow: $('#nL').checked, notifyOut: $('#nO').checked, notifyOrders: $('#nP').checked })));
  on('#whAdd', 'onclick', () => saveShop({ warehouses: [...c.warehouses, { id: 'w' + Date.now().toString(36), name: L('ឃ្លាំងថ្មី', 'New warehouse') }] }));
  on('#whSave', 'onclick', () => { saveShop({ warehouses: c.warehouses.map((w, i) => ({ ...w, name: ($(`[data-wh="${i}"]`).value.trim() || w.name) })) }); toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok'); });
  $$('[data-whdel]').forEach(b => b.onclick = async () => {
    const w = c.warehouses[+b.dataset.whdel], n = Object.values(S.products).reduce((a, p) => a + num((p.stock || {})[w.id]), 0);
    if (n) return toast(L(`ឃ្លាំងនេះនៅមានទំនិញ ${n} គ្រឿង។ សូមផ្ទេរចេញសិន។`, `This warehouse still has ${n} items. Transfer them first.`), 'err');
    if (await confirmBox(L(`លុបឃ្លាំង «${esc(w.name)}»?`, `Delete “${esc(w.name)}”?`))) saveShop({ warehouses: c.warehouses.filter(x => x.id !== w.id) });
  });
  on('#accAdd', 'onclick', () => { const v = $('#accNew').value.trim(); if (v && !c.accounts.includes(v)) saveShop({ accounts: [...c.accounts, v] }); });
  $$('[data-accdel]').forEach(b => b.onclick = async () => { const a = c.accounts[+b.dataset.accdel]; if (await confirmBox(L(`ដកគណនី «${esc(a)}»?`, `Remove “${esc(a)}”?`))) saveShop({ accounts: c.accounts.filter(x => x !== a) }); });
  on('#openSave', 'onclick', () => { const op = {}; $$('[data-open]').forEach(i => op[i.dataset.open] = num(i.value)); saveShop({ opening: op }); toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok'); });
  ['categories', 'channels'].forEach(k => {
    $$(`[data-rm-${k}]`).forEach(b => b.onclick = () => saveShop({ [k]: c[k].filter((_, i) => i !== +b.getAttribute(`data-rm-${k}`)) }));
    const add = () => { const i = $('#add-' + k), v = i.value.trim(); if (v && !c[k].includes(v)) saveShop({ [k]: [...c[k], v] }); i.value = ''; };
    on(`[data-add="${k}"]`, 'onclick', add); on('#add-' + k, 'onkeydown', e => { if (e.key === 'Enter') add(); });
  });
  $$('#pLang button').forEach(b => { b.classList.toggle('on', b.dataset.l === lang); b.onclick = () => { if (b.dataset.l !== lang) document.getElementById('langBtn').click(); }; });
  $$('#pCur button').forEach(b => { b.classList.toggle('on', b.dataset.c === cur()); b.onclick = () => { setCur(b.dataset.c); document.querySelector(`#curSeg [data-cur="${b.dataset.c}"]`).click(); }; });
  $$('[data-bg]').forEach(b => b.onclick = () => { pref.set('bg', b.dataset.bg); applyLook(); draw(); });
  const upBg = async () => { const f = await pickFile('image/*'); if (!f) return; try { const img = await compressImage(f, 1600, .8); pref.set('bgImg', img); pref.set('bg', 'custom'); applyLook(); draw(); } catch (e) { toast(L('រូបធំពេក ឬអានមិនបាន', 'Image too large or unreadable'), 'err'); } };
  on('#bgUp', 'onclick', () => { const l = look(); if (l.img) { pref.set('bg', 'custom'); applyLook(); draw(); } else upBg(); });
  on('#bgNew', 'onclick', upBg);
  on('#bgDel', 'onclick', () => { pref.set('bgImg', ''); if (look().bg === 'custom') pref.set('bg', 'forest'); applyLook(); draw(); });
  on('#gOp', 'oninput', e => { pref.set('glass', e.target.value); applyLook(); });
  on('#gBl', 'oninput', e => { pref.set('blur', e.target.value); applyLook(); });
  on('#gSh', 'oninput', e => { pref.set('shade', e.target.value); applyLook(); });
  $$('[data-acc]').forEach(b => b.onclick = () => { pref.set('acc', b.dataset.acc); applyLook(); draw(); });
  on('#bk', 'onclick', async () => {
    const btn = $('#bk'), data = { app: 'shop-stock', exportedAt: new Date().toISOString(), by: me.email };
    btn.disabled = true; toast(L('កំពុងទាញទិន្នន័យទាំងអស់…', 'Downloading all data…'));
    try { await Promise.all(st.COLS.map(async k => { data[k] = await st.fetchAll(k); })); }
    catch (e) { console.error(e); toast(L('ធ្វើ Backup មិនបាន។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត។', 'Backup failed. Check your internet and try again.'), 'err'); return; }
    finally { btn.disabled = false; }
    const d = new Date();
    download(`backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    toast(L('បានទាញយក Backup ✓', 'Backup downloaded ✓'), 'ok');
  });
  on('#pwReset', 'onclick', async () => { try { await st.auth.reset(me.email); toast(L('បានផ្ញើតំណប្តូរពាក្យសម្ងាត់ទៅអ៊ីមែលរបស់អ្នក', 'Password link sent to your email'), 'ok'); } catch (e) { toast(e.message, 'err'); } });
  on('#logout', 'onclick', () => st.auth.logout());
  on('#meUp', 'onclick', async () => { const f = await pickFile('image/*'); if (!f) return; try { const img = await compressImage(f, 200, .82); await st.update('users', me.uid, { photo: img }); toast(L('បានប្តូររូប ✓', 'Photo updated ✓'), 'ok'); } catch (e) { if (!e.code) toast(L('អានរូបមិនបាន', 'Cannot read image'), 'err'); } });
  on('#meDel', 'onclick', () => st.update('users', me.uid, { photo: '' }));
  on('#meSave', 'onclick', async () => { const n = $('#meName').value.trim(); if (!n) return toast(L('សូមបញ្ចូលឈ្មោះ', 'Enter a name'), 'err'); try { await st.update('users', me.uid, { name: n }); me.name = n; toast(L('បានរក្សាទុក ✓', 'Saved ✓'), 'ok'); } catch (e) {} });
}
