// ចំណុចចាប់ផ្តើមកម្មវិធី: ចូលគណនី ប្លង់ ម៉ឺនុយ ការជូនដំណឹង
import * as st from './store.js';
import { S } from './store.js';
import { $, $$, esc, L, lang, setLang, cfg, icon, fillIcons, toast, money, cur, setCur, initials, avatarHTML, scanBarcode, modal } from './ui.js';
import { me, isOwner, isManager, setGo } from './session.js';
import { applyLook } from './look.js';
import * as lic from './license.js';
import { alerts, findByCode, orders, orderNo, normPhone } from './logic.js';
import { has, planKey, lockedHTML } from './plan.js';

import dashboard from './pages/dashboard.js';
import productsPg, { openProduct } from './pages/products.js';
import inventory from './pages/inventory.js';
import ordersPg, { openOrder } from './pages/orders.js';
import customers, { openCustomer } from './pages/customers.js';
import finance from './pages/finance.js';
import suppliers from './pages/suppliers.js';
import reports from './pages/reports.js';
import calc from './pages/calc.js';
import members from './pages/members.js';
import settings from './pages/settings.js';

const PAGES = [
  { id: 'dashboard', icon: 'dashboard', t: () => L('ផ្ទាំងសង្ខេប', 'Dashboard'), mod: dashboard },
  { id: 'products', icon: 'box', t: () => L('ផលិតផល', 'Products'), mod: productsPg },
  { id: 'inventory', icon: 'warehouse', t: () => L('ស្តុក និងឃ្លាំង', 'Inventory'), mod: inventory },
  { id: 'orders', icon: 'cart', t: () => L('ការកុម្មង់', 'Orders'), mod: ordersPg },
  { id: 'customers', icon: 'users', t: () => L('អតិថិជន', 'Customers'), mod: customers },
  { id: 'finance', icon: 'wallet', t: () => L('ហិរញ្ញវត្ថុ', 'Finance'), mod: finance, feat: 'finance', need: () => isManager() || !cfg().hideProfit },
  { id: 'suppliers', icon: 'truck', t: () => L('អ្នកផ្គត់ផ្គង់', 'Suppliers'), mod: suppliers, feat: 'suppliers' },
  { id: 'reports', icon: 'chart', t: () => L('របាយការណ៍', 'Reports'), mod: reports, feat: 'reports', need: () => isManager() || !cfg().hideProfit },
  { id: 'calc', icon: 'calc', t: () => L('គណនាតម្លៃ', 'Price calculator'), mod: calc },
  { id: 'members', icon: 'member', t: () => L('បុគ្គលិក', 'Members'), mod: members, need: () => isOwner() },
  { id: 'settings', icon: 'settings', t: () => L('ការកំណត់', 'Settings'), mod: settings }
];
const visible = () => PAGES.filter(p => !p.need || p.need());
let current = null, currentId = '', param = null;

/* ---------- ចាប់ផ្តើម ---------- */
applyLook();
setLang(lang);
document.body.classList.add('plan-' + planKey);
if (!has('scan')) document.body.classList.add('no-scan');
st.setErrorHandler(e => {
  console.error(e);
  const c = e && e.code || '';
  if (c.includes('permission')) toast(L('គ្មានសិទ្ធិធ្វើការនេះទេ', 'You do not have permission for this'), 'err');
  else toast(L('មានបញ្ហា៖ ', 'Error: ') + (e.message || c), 'err');
});
boot();

async function boot() {
  if (!await lic.gate()) return;
  try { await st.init(); }
  catch (e) { $('#bootMsg').innerHTML = L('មិនអាចភ្ជាប់ Firebase បានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយបើកម្តងទៀត។', 'Cannot connect to Firebase. Check your internet and reload.') + `<br><button class="btn" style="margin-top:12px" onclick="location.reload()">${L('បើកម្តងទៀត', 'Reload')}</button>`; return; }
  st.auth.onChange(async u => {
    if (!u) { st.stopSync(); showAuth('login'); return; }
    try { await afterLogin(u); }
    catch (e) { console.error(e); showMsg(L('មានបញ្ហាក្នុងការចូល៖ ', 'Sign-in problem: ') + esc(e.message || e.code), true); }
  });
}

function show(id) { ['boot', 'auth', 'app'].forEach(x => $('#' + x).hidden = x !== id); }
function showMsg(html, withLogout) {
  show('auth');
  $('#auth').innerHTML = `<div class="glass auth-card"><div class="logo">${icon('alert')}</div><p>${html}</p>
    <button class="btn pri" onclick="location.reload()">${L('ពិនិត្យម្តងទៀត', 'Check again')}</button>
    ${withLogout ? `<button class="btn" id="msgOut">${L('ចាកចេញ', 'Sign out')}</button>` : ''}</div>`;
  const b = $('#msgOut'); if (b) b.onclick = () => st.auth.logout();
}

/* ---------- ផ្ទាំងចូលគណនី ---------- */
function showAuth(mode) {
  show('auth');
  const shop = localStorage.getItem('shopName') || L('គ្រប់គ្រងហាង', 'Shop manager');
  const logo = localStorage.getItem('shopLogo');
  const T = {
    login: [L('ចូលគណនី', 'Sign in'), L('ចូល', 'Sign in')],
    register: [L('បង្កើតគណនីថ្មី', 'Create account'), L('បង្កើតគណនី', 'Create account')],
    reset: [L('ភ្លេចពាក្យសម្ងាត់', 'Forgot password'), L('ផ្ញើតំណកំណត់ថ្មី', 'Send reset link')]
  }[mode];
  $('#auth').innerHTML = `<form class="glass auth-card" id="authForm" novalidate>
    <div class="logo">${logo ? `<img src="${esc(logo)}" alt="">` : initials(shop)}</div>
    <h1>${esc(shop)}</h1><p>${T[0]}</p>
    ${mode === 'register' ? `<label class="f">${L('ឈ្មោះរបស់អ្នក', 'Your name')}<input class="in" name="name" required autocomplete="name"></label>` : ''}
    <label class="f">${L('អ៊ីមែល', 'Email')}<input class="in" name="email" type="email" required autocomplete="email"></label>
    ${mode !== 'reset' ? `<label class="f">${L('ពាក្យសម្ងាត់', 'Password')}<input class="in" name="pw" type="password" required minlength="6" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"></label>` : ''}
    <div id="authErr" class="note bad" hidden></div>
    <button class="btn pri" type="submit">${T[1]}</button>
    <div class="row" style="justify-content:center">
      ${mode !== 'login' ? `<button type="button" class="linkbtn" data-m="login">${L('មានគណនីហើយ? ចូល', 'Have an account? Sign in')}</button>` : `<button type="button" class="linkbtn" data-m="register">${L('បង្កើតគណនីថ្មី', 'Create account')}</button><button type="button" class="linkbtn" data-m="reset">${L('ភ្លេចពាក្យសម្ងាត់?', 'Forgot password?')}</button>`}
    </div>
    <button type="button" class="linkbtn" id="authLang">${lang === 'km' ? 'English' : 'ខ្មែរ'}</button>
  </form>`;
  $$('[data-m]').forEach(b => b.onclick = () => showAuth(b.dataset.m));
  $('#authLang').onclick = () => { setLang(lang === 'km' ? 'en' : 'km'); showAuth(mode); };
  $('#authForm').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = $('#authErr'), btn = f.querySelector('[type=submit]');
    err.hidden = true; btn.disabled = true;
    const email = f.email.value.trim(), pw = f.pw ? f.pw.value : '';
    try {
      if (mode === 'login') await st.auth.login(email, pw);
      else if (mode === 'register') {
        if (pw.length < 6) throw { code: 'auth/weak-password' };
        sessionStorage.setItem('regName', f.name.value.trim());
        await st.auth.register(email, pw);
      } else { await st.auth.reset(email); err.className = 'note good'; err.textContent = L('បានផ្ញើតំណទៅអ៊ីមែលរបស់អ្នកហើយ', 'Reset link sent to your email'); err.hidden = false; }
    } catch (x) {
      const c = x.code || '';
      err.className = 'note bad';
      err.textContent = c.includes('invalid') || c.includes('wrong-password') || c.includes('user-not-found') ? L('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ', 'Wrong email or password')
        : c.includes('email-already') ? L('អ៊ីមែលនេះមានគណនីរួចហើយ', 'This email already has an account')
        : c.includes('weak-password') ? L('ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួ', 'Password needs at least 6 characters')
        : c.includes('network') ? L('គ្មានអ៊ីនធឺណិត', 'No internet connection')
        : c.includes('too-many') ? L('ព្យាយាមច្រើនដងពេក សូមរង់ចាំបន្តិច', 'Too many attempts, wait a moment')
        : (x.message || c);
      err.hidden = false;
    }
    btn.disabled = false;
  };
}

/* ---------- ក្រោយចូលគណនី ---------- */
async function afterLogin(u) {
  show('boot'); $('#bootMsg').textContent = L('កំពុងផ្ទុកទិន្នន័យ…', 'Loading data…');
  me.uid = u.uid; me.email = u.email || '';
  const owner = await st.get('meta', 'owner');
  let ud = await st.get('users', u.uid);
  if (!owner) return showSetup(u);
  if (!ud) {
    const name = sessionStorage.getItem('regName') || (u.email || '').split('@')[0];
    await st.set('users', u.uid, { name, email: u.email || '', role: 'pending', at: Date.now() });
    ud = { role: 'pending', name };
  }
  if (ud.role === 'pending') return showMsg(L('គណនីរបស់អ្នកកំពុងរង់ចាំម្ចាស់ហាងអនុម័ត។ សូមប្រាប់ម្ចាស់ហាងឲ្យចូល «បុគ្គលិក» ហើយចុចអនុម័ត។', 'Your account is waiting for the owner to approve it. Ask the owner to open Members and approve you.') + `<br><small>${esc(u.email)}</small>`, true);
  if (ud.role === 'disabled') return showMsg(L('គណនីនេះត្រូវបានបិទ', 'This account has been disabled'), true);
  me.name = ud.name || u.email; me.role = ud.role;
  startApp();
}

function showSetup(u) {
  show('auth');
  $('#auth').innerHTML = `<form class="glass auth-card" id="setupForm">
    <div class="logo">${icon('settings')}</div>
    <h1>${L('រៀបចំហាងថ្មី', 'Set up your shop')}</h1>
    <p>${L('អ្នកជាអ្នកប្រើដំបូង ដូច្នេះអ្នកនឹងក្លាយជា «ម្ចាស់ហាង» ដែលមានសិទ្ធិពេញលេញ។', 'You are the first user, so you will become the shop owner with full rights.')}</p>
    <label class="f">${L('ឈ្មោះហាង', 'Shop name')}<input class="in" name="shop" required></label>
    <label class="f">${L('ឈ្មោះរបស់អ្នក', 'Your name')}<input class="in" name="name" required value="${esc(sessionStorage.getItem('regName') || '')}"></label>
    <button class="btn pri" type="submit">${L('ចាប់ផ្តើម', 'Start')}</button>
    <button class="linkbtn" type="button" id="setupOut">${L('ចាកចេញ', 'Sign out')}</button></form>`;
  $('#setupOut').onclick = () => st.auth.logout();
  $('#setupForm').onsubmit = async e => {
    e.preventDefault(); const f = e.target; f.querySelector('[type=submit]').disabled = true;
    try {
      await st.set('meta', 'owner', { uid: u.uid, at: Date.now() });
      await st.set('users', u.uid, { name: f.name.value.trim(), email: u.email || '', role: 'owner', at: Date.now() });
      await st.set('settings', 'shop', { name: f.shop.value.trim() }, true);
      location.reload();
    } catch (x) { toast(x.message || x.code, 'err'); f.querySelector('[type=submit]').disabled = false; }
  };
}

/* ---------- កម្មវិធី ---------- */
let started = false;
function startApp() {
  show('app');
  if (!started) { started = true; bindChrome(); }
  st.startSync();
  renderChrome();
  route();
}
st.onData(ch => {
  if (!me.uid) return;
  const mine = S.users[me.uid];
  if (ch.has('users') && mine && mine.role !== me.role) {
    if (mine.role === 'disabled' || mine.role === 'pending') { location.reload(); return; }
    me.role = mine.role; me.name = mine.name || me.name;
  }
  if (mine && mine.name) me.name = mine.name;
  if (ch.has('settings')) { const c = cfg(); try { localStorage.setItem('shopName', c.name); c.logo ? localStorage.setItem('shopLogo', c.logo) : localStorage.removeItem('shopLogo'); } catch (e) {} }
  renderChrome();
  if (current && current.update) { try { current.update(ch); } catch (e) { console.error(e); } }
  partialNote();
});

function renderChrome() {
  const c = cfg();
  $('#brandName').textContent = c.name;
  $('#brandSub').textContent = L('គ្រប់គ្រងហាងអនឡាញ', 'Online shop manager');
  $('#brandLogo').innerHTML = c.logo ? `<img src="${esc(c.logo)}" alt="">` : initials(c.name);
  document.title = c.name;
  const pend = orders().filter(o => o.status === 'pending').length;
  $('#nav').innerHTML = visible().map(p => `<a href="#${p.id}" class="${p.id === currentId ? 'on' : ''}">${icon(p.icon)}<span>${p.t()}</span>${p.feat && !has(p.feat) ? '<span style="margin-left:auto;opacity:.8">🔒</span>' : ''}${p.id === 'orders' && pend ? `<span class="badge">${pend}</span>` : ''}</a>`).join('');
  $('#bottom').innerHTML = `<a href="#dashboard" class="${currentId === 'dashboard' ? 'on' : ''}">${icon('dashboard')}${L('ផ្ទាំង', 'Home')}</a>
    <a href="#orders" class="${currentId === 'orders' ? 'on' : ''}">${icon('cart')}${L('កុម្មង់', 'Orders')}</a>
    <a href="#" class="plus" id="bPlus" aria-label="${L('កុម្មង់ថ្មី', 'New order')}">${icon('plus')}</a>
    <a href="#products" class="${currentId === 'products' ? 'on' : ''}">${icon('box')}${L('ទំនិញ', 'Products')}</a>
    <a href="#" id="bMenu">${icon('menu')}${L('ម៉ឺនុយ', 'Menu')}</a>`;
  $('#bPlus').onclick = e => { e.preventDefault(); openOrder(); };
  $('#bMenu').onclick = e => { e.preventDefault(); openSide(true); };
  $('#userName').textContent = me.name;
  $('#userRole').textContent = roleName(me.role);
  const mu = { ...(S.users[me.uid] || {}), name: me.name };
  $('#userAv').innerHTML = avatarHTML(mu);
  $('#sideUser').innerHTML = `<span class="avatar">${avatarHTML(mu)}</span><span class="user-txt" style="display:flex"><b>${esc(me.name)}</b><small>${roleName(me.role)} · ${L('ប្តូររូប និងឈ្មោះ', 'Edit profile')}</small></span>`;
  $('#langBtn').textContent = lang === 'km' ? 'ខ្មែរ / EN' : 'EN / ខ្មែរ';
  $('#gSearch').placeholder = L('ស្វែងរកផលិតផល SKU អតិថិជន ឬលេខទូរស័ព្ទ…', 'Search products, SKU, customers or phone…');
  $$('#curSeg button').forEach(b => b.classList.toggle('on', b.dataset.cur === cur()));
  $('#gScan').setAttribute('aria-label', L('ស្កេនបាកូដ', 'Scan barcode'));
  $('#bellBtn').setAttribute('aria-label', L('ការជូនដំណឹង', 'Notifications'));
  const a = alerts(), n = a.stock.length + a.pending.length;
  $('#bellCount').hidden = !n; $('#bellCount').textContent = n > 99 ? '99+' : n;
  if (!$('#bellList').hidden) renderBell();
}
export const roleName = r => ({ owner: L('ម្ចាស់ហាង', 'Owner'), manager: L('អ្នកគ្រប់គ្រង', 'Manager'), staff: L('បុគ្គលិក', 'Staff'), pending: L('រង់ចាំអនុម័ត', 'Pending'), disabled: L('បានបិទ', 'Disabled') }[r] || r);

function renderBell() {
  const a = alerts();
  const items = [
    ...a.pending.slice(0, 8).map(o => `<button class="item" data-o="${esc(o.id)}">${icon('cart')}<span class="grow"><b>${L('កុម្មង់ថ្មីរង់ចាំ', 'New order waiting')} ${orderNo(o)}</b><br><small class="mut">${esc(o.customer?.name || '')} · ${esc(o.channel || '')}</small></span></button>`),
    ...a.stock.slice(0, 20).map(x => `<button class="item" data-p="${esc(x.p.id)}">${icon('alert')}<span class="grow"><b>${esc(x.p.name)}</b><br><small class="mut">${x.type === 'out' ? L('អស់ពីស្តុក', 'Out of stock') : L('ជិតអស់ស្តុក', 'Low stock')} · ${L('នៅសល់', 'Left')} ${Object.values(x.p.stock || {}).reduce((s, v) => s + (+v || 0), 0)}</small></span></button>`)
  ];
  $('#bellList').innerHTML = items.length ? items.join('') : `<div class="empty">${L('គ្មានការជូនដំណឹង', 'No notifications')}</div>`;
  $$('#bellList [data-o]').forEach(b => b.onclick = () => { closeDrops(); openOrder(b.dataset.o); });
  $$('#bellList [data-p]').forEach(b => b.onclick = () => { closeDrops(); openProduct(b.dataset.p); });
}
function closeDrops(except) { ['#bellList', '#userMenu', '#gResults'].forEach(s => { if (s !== except) $(s).hidden = true; }); }
function openSide(on) { $('#side').classList.toggle('open', on); $('#scrim').classList.toggle('on', on); }

function bindChrome() {
  $('#menuBtn').innerHTML = icon('menu'); $('#sideClose').innerHTML = icon('close');
  fillIcons(document);
  $('#menuBtn').onclick = () => openSide(true);
  $('#sideClose').onclick = $('#scrim').onclick = () => openSide(false);
  $('#sideUser').onclick = () => openSide(false);
  $('#nav').addEventListener('click', e => { if (e.target.closest('a')) openSide(false); });
  window.addEventListener('hashchange', route);
  $('#langBtn').onclick = () => { setLang(lang === 'km' ? 'en' : 'km'); renderChrome(); route(true); };
  $$('#curSeg button').forEach(b => b.onclick = () => { setCur(b.dataset.cur); renderChrome(); route(true); });
  $('#bellBtn').onclick = e => { e.stopPropagation(); const l = $('#bellList'); closeDrops('#bellList'); l.hidden = !l.hidden; if (!l.hidden) renderBell(); };
  $('#userBtn').onclick = e => {
    e.stopPropagation(); const m = $('#userMenu'); closeDrops('#userMenu'); m.hidden = !m.hidden;
    m.innerHTML = `<div style="padding:10px"><b>${esc(me.name)}</b><br><small class="mut">${esc(me.email)} · ${roleName(me.role)}</small></div>
      <button class="item" data-lang>${icon('swap')}${lang === 'km' ? 'English' : 'ខ្មែរ'}</button>
      <a href="#settings">${icon('member')}${L('ប្តូររូប និងឈ្មោះ', 'Edit photo & name')}</a>
      <a href="#settings">${icon('settings')}${L('ការកំណត់', 'Settings')}</a>
      <button class="item" data-out>${icon('logout')}${L('ចាកចេញ', 'Sign out')}</button>`;
    $$('a', m).forEach(a => a.onclick = () => { m.hidden = true; });
    m.querySelector('[data-out]').onclick = () => { st.auth.logout(); };
    m.querySelector('[data-lang]').onclick = () => $('#langBtn').click();
  };
  document.addEventListener('click', e => { if (!e.target.closest('.dropdown') && !e.target.closest('.search-wrap')) closeDrops(); });
  $('#gSearch').addEventListener('input', globalSearch);
  $('#gSearch').addEventListener('focus', globalSearch);
  $('#gScan').onclick = async () => {
    const code = await scanBarcode(); if (!code) return;
    const p = findByCode(code);
    if (p) openProduct(p.id);
    else { toast(L('រកមិនឃើញផលិតផលដែលមានកូដ ', 'No product with code ') + code); openProduct(null, { sku: code }); }
  };
  setGo((page, p) => { param = p || null; if (location.hash === '#' + page) route(true); else location.hash = '#' + page; });
}

function globalSearch() {
  const q = $('#gSearch').value.trim().toLowerCase(), box = $('#gResults');
  if (q.length < 1) { box.hidden = true; return; }
  const ph = normPhone(q);
  const ps = Object.values(S.products).filter(p => (p.name + ' ' + (p.sku || '') + ' ' + (p.barcode || '')).toLowerCase().includes(q)).slice(0, 6);
  const cs = Object.values(S.customers).filter(c => (c.name || '').toLowerCase().includes(q) || (ph.length > 2 && normPhone(c.phone).includes(ph))).slice(0, 5);
  const os = orders().filter(o => orderNo(o).toLowerCase().includes(q) || (o.customer?.name || '').toLowerCase().includes(q) || (ph.length > 2 && normPhone(o.customer?.phone).includes(ph))).slice(0, 5);
  const sec = (t, h) => h ? `<div class="xs mut" style="padding:6px 10px 2px">${t}</div>${h}` : '';
  const html = sec(L('ផលិតផល', 'Products'), ps.map(p => `<button class="item" data-p="${esc(p.id)}">${icon('box')}<span>${esc(p.name)} <small class="mut">${esc(p.sku || '')}</small></span></button>`).join(''))
    + sec(L('អតិថិជន', 'Customers'), cs.map(c => `<button class="item" data-c="${esc(c.id)}">${icon('users')}<span>${esc(c.name)} <small class="mut">${esc(c.phone || '')}</small></span></button>`).join(''))
    + sec(L('កុម្មង់', 'Orders'), os.map(o => `<button class="item" data-o="${esc(o.id)}">${icon('cart')}<span>${orderNo(o)} ${esc(o.customer?.name || '')}</span></button>`).join(''));
  box.innerHTML = html || `<div class="empty">${L('រកមិនឃើញ', 'Nothing found')}${st.isFull('orders') ? '' : `<div class="xs mut">${L(`កុម្មង់ចាស់ជាង ${st.WINDOW_DAYS} ថ្ងៃ៖ សូមរកក្នុង «ការកុម្មង់» › ទាំងអស់`, `Orders older than ${st.WINDOW_DAYS} days: search in Orders › All`)}</div>`}</div>`;
  box.hidden = false;
  const done = () => { box.hidden = true; $('#gSearch').value = ''; };
  $$('[data-p]', box).forEach(b => b.onclick = () => { done(); openProduct(b.dataset.p); });
  $$('[data-c]', box).forEach(b => b.onclick = () => { done(); openCustomer(b.dataset.c); });
  $$('[data-o]', box).forEach(b => b.onclick = () => { done(); openOrder(b.dataset.o); });
}

// ប្រាប់អ្នកប្រើ ពេលតួលេខមិនទាន់គ្រប់ ព្រោះប្រវត្តិចាស់កំពុងទាញ
function partialNote() {
  const need = current && current.needFull, old = $('#partial');
  if (!need || st.ready(need)) { if (old) old.remove(); return; }
  if (!old) $('#page').insertAdjacentHTML('afterbegin', `<div class="note info" id="partial" role="status">${L('កំពុងទាញប្រវត្តិទាំងអស់… តួលេខអាចមិនទាន់គ្រប់។ បើគ្មានអ៊ីនធឺណិត សូមភ្ជាប់សិន។', 'Loading full history… figures may be incomplete. Connect to the internet if you are offline.')}</div>`);
}

function route(force) {
  let id = (location.hash || '#dashboard').slice(1);
  if (!visible().some(p => p.id === id)) id = 'dashboard';
  const pg = PAGES.find(p => p.id === id);
  if (force !== true && id === currentId && !param) return;
  if (current && current.unmount) { try { current.unmount(); } catch (e) {} }
  currentId = id; current = pg.mod;
  const el = $('#page'); el.innerHTML = '';
  if (pg.feat && !has(pg.feat)) { current = null; el.innerHTML = `<div class="page-h"><div><h1>${pg.t()}</h1></div></div>` + lockedHTML(pg.feat); param = null; renderChrome(); return; }
  if (pg.mod.needFull) st.ensureFull(pg.mod.needFull);
  try { pg.mod.mount(el, param); } catch (e) { console.error(e); el.innerHTML = `<div class="glass card note bad">${esc(e.message)}</div>`; }
  param = null;
  partialNote();
  renderChrome();
  if (force !== true) window.scrollTo(0, 0);
}

if ('serviceWorker' in navigator && !st.isDemo && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
