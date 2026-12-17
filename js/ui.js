// ឧបករណ៍ជំនួយ UI: ភាសា, ទឹកប្រាក់, Modal, Toast, រូបភាព, ស្កេនបាកូដ
import { S } from './store.js';

/* ---------- ភាសា ---------- */
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
export const pref = ls;
export let lang = ls.get('lang', 'km');
export const setLang = l => { lang = l; ls.set('lang', l); document.documentElement.lang = l; };
export const L = (km, en) => (lang === 'en' && en !== undefined ? en : km);

/* ---------- ទូទៅ ---------- */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };
export const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
export const pad = n => String(n).padStart(2, '0');

/* ---------- ការកំណត់ហាង ---------- */
export const DEFAULTS = {
  name: 'ហាងរបស់ខ្ញុំ', logo: '', rate: 4100, currency: 'USD',
  lowDefault: 5, notifyLow: true, notifyOut: true, notifyOrders: true, hideProfit: false,
  warehouses: [{ id: 'main', name: 'ហាង' }],
  categories: ['ទូរស័ព្ទ', 'កាស/សំឡេង', 'សាកថ្ម/Power bank', 'ខ្សែសាក', 'នាឡិកាឆ្លាត', 'កុំព្យូទ័រ', 'គ្រឿងបន្លាស់', 'ផ្សេងៗ'],
  accounts: ['សាច់ប្រាក់', 'ABA', 'ACLEDA'],
  channels: ['Facebook', 'TikTok', 'Telegram', 'ហាងផ្ទាល់'],
  opening: {}
};
export const cfg = () => {
  const s = S.settings.shop || {};
  const c = { ...DEFAULTS, ...s };
  if (!Array.isArray(c.warehouses) || !c.warehouses.length) c.warehouses = DEFAULTS.warehouses;
  if (!Array.isArray(c.accounts) || !c.accounts.length) c.accounts = DEFAULTS.accounts;
  if (!Array.isArray(c.categories)) c.categories = DEFAULTS.categories;
  if (!Array.isArray(c.channels) || !c.channels.length) c.channels = DEFAULTS.channels;
  return c;
};

/* ---------- ទឹកប្រាក់ ---------- */
export const cur = () => ls.get('cur', cfg().currency || 'USD');
export const setCur = c => ls.set('cur', c);
export function money(usd, forceCur) {
  const c = forceCur || cur(); const n = Number(usd) || 0;
  if (c === 'KHR') return (n < 0 ? '-' : '') + '៛' + (Math.round(Math.abs(n) * cfg().rate / 100) * 100).toLocaleString('en-US');
  return (n < 0 ? '-' : '') + '$' + Math.abs(r2(n)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export const riel = usd => '៛' + (Math.round((Number(usd) || 0) * cfg().rate / 100) * 100).toLocaleString('en-US');
export const qty = n => (Number(n) || 0).toLocaleString('en-US');

/* ---------- កាលបរិច្ឆេទ ---------- */
export const dt = t => { if (!t) return ''; const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const dd = t => { if (!t) return ''; const d = new Date(t); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const isoDay = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const isoMonth = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const parseDay = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1).getTime(); };
export const startOfDay = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const DAY = 864e5;
export const KM_MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
export const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = (y, m) => (lang === 'en' ? EN_MONTHS[m] : KM_MONTHS[m]) + ' ' + y;

/* ---------- Icons ---------- */
const P = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  warehouse: '<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8M7 17h10"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12L22 7H6"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 8M22 21c0-3-2-5-4-5.5"/>',
  wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20M16 15h2M6 6V4h12v2"/>',
  truck: '<path d="M1 4h13v12H1zM14 9h5l4 4v3h-9"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  calc: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h8"/>',
  member: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
  scan: '<path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M17 8v8"/>',
  bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V4H3v13h5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  logout: '<path d="M9 21H4V3h5M16 17l5-5-5-5M21 12H9"/>',
  in: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  out: '<path d="M12 15V3M7 8l5-5 5 5M4 21h16"/>',
  swap: '<path d="M7 4l-4 4 4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  phone: '<path d="M5 3h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4a2 2 0 01-2 2A18 18 0 013 5a2 2 0 012-2z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>'
};
export const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
export const fillIcons = (root = document) => $$('[data-icon]', root).forEach(e => { if (!e.querySelector('svg')) e.insertAdjacentHTML('afterbegin', icon(e.dataset.icon)); });

/* ---------- Toast ---------- */
export function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), type === 'err' ? 5000 : 2600);
}

/* ---------- Modal ---------- */
export function modal({ title, body = '', foot = '', wide = false, onClose }) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal glass ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="modal-h"><h2>${title}</h2><button class="icon-btn sm" data-x aria-label="${L('បិទ', 'Close')}">${icon('close')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
  $('#modals').appendChild(bg);
  const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); onClose && onClose(); };
  const onKey = e => { if (e.key === 'Escape' && $('#modals').lastElementChild === bg) close(); };
  document.addEventListener('keydown', onKey);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-x]')) close(); });
  const first = bg.querySelector('.modal-b input:not([type=hidden]):not([type=file]),.modal-b select,.modal-b textarea');
  if (first && window.innerWidth > 900) setTimeout(() => first.focus(), 30);
  return { el: bg, close, $: s => bg.querySelector(s), $$: s => [...bg.querySelectorAll(s)] };
}
export function confirmBox(msg, okText) {
  return new Promise(res => {
    let done = false;
    const m = modal({ title: L('បញ្ជាក់', 'Confirm'), body: `<p style="margin:0">${msg}</p>`, foot: `<span class="spacer"></span><button class="btn" data-x>${L('ទេ', 'No')}</button><button class="btn danger" data-ok>${okText || L('បាទ/ចាស', 'Yes')}</button>`, onClose: () => { if (!done) res(false); } });
    m.$('[data-ok]').onclick = () => { done = true; res(true); m.close(); };
  });
}

/* ---------- រូបភាព ---------- */
export function compressImage(file, max = 480, quality = 0.78) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      let { width: w, height: h } = img; const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      let out = c.toDataURL('image/webp', quality);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', quality);
      res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });
}
export const pickFile = (accept = 'image/*', capture) => new Promise(res => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; if (capture) i.setAttribute('capture', capture);
  i.onchange = () => res(i.files[0] || null); i.click();
});
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
export const abbr = s => { const t = String(s || '?').trim() || '?'; const g = seg ? [...seg.segment(t)].map(x => x.segment) : [...t]; return /[\u1780-\u17FF]/.test(g[0]) ? g[0] : g.slice(0, 2).join(''); };
export const initials = s => esc(abbr(s));
export const avatarHTML = u => u && u.photo ? `<img src="${esc(u.photo)}" alt="">` : initials(u && u.name);
export const thumb = (p, cls = '') => `<div class="thumb ${cls}">${p && p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : initials(p && p.name)}</div>`;

/* ---------- ស្កេនបាកូដ (កាមេរ៉ា / រូបថត / Paste) ---------- */
export function scanBarcode() {
  return new Promise(resolve => {
    let done = false, cam = null;
    const finish = v => { if (done) return; done = true; stopCam().then(() => { m.close(); resolve(v); }); };
    const stopCam = async () => { if (cam) { try { if (cam.isScanning) await cam.stop(); cam.clear(); } catch (e) {} cam = null; } };
    const m = modal({
      title: L('ស្កេនបាកូដ', 'Scan barcode'),
      body: `<div class="stack">
        <div id="scanCam" class="scan-box"></div>
        <div class="row"><button class="btn pri grow" data-cam>${icon('camera')}${L('បើកកាមេរ៉ា', 'Open camera')}</button><button class="btn grow" data-file>${icon('image')}${L('ជ្រើសរូបថត', 'Choose photo')}</button></div>
        <div class="note info">${L('អាច Paste រូបភាព (Ctrl+V) ដែលមានបាកូដ ឬវាយលេខកូដខាងក្រោម', 'You can paste an image (Ctrl+V) with a barcode, or type the code below')}</div>
        <div class="row"><input class="in grow" id="scanManual" placeholder="${L('វាយលេខកូដ / SKU', 'Type code / SKU')}"><button class="btn" data-manual>${L('យល់ព្រម', 'OK')}</button></div>
        <div id="scanMsg" class="sm mut"></div></div>`,
      onClose: () => { stopCam(); if (!done) { done = true; resolve(null); } document.removeEventListener('paste', onPaste); }
    });
    const msg = t => m.$('#scanMsg').textContent = t;
    const lib = () => window.Html5Qrcode ? true : (msg(L('កម្មវិធីស្កេនមិនទាន់ផ្ទុករួច សូមពិនិត្យអ៊ីនធឺណិត', 'Scanner not loaded, check internet')), false);
    const fromFile = async f => {
      if (!f || !lib()) return; msg(L('កំពុងអាន…', 'Reading…'));
      await stopCam();
      try { const s = new Html5Qrcode('scanCam'); const v = await s.scanFile(f, false); s.clear(); finish(v.trim()); }
      catch (e) { msg(L('អានបាកូដមិនចេញ សូមសាករូបដែលច្បាស់ជាងនេះ', 'Could not read a barcode. Try a clearer photo.')); }
    };
    const onPaste = e => { const it = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/')); if (it) { e.preventDefault(); fromFile(it.getAsFile()); } };
    document.addEventListener('paste', onPaste);
    m.$('[data-file]').onclick = async () => fromFile(await pickFile('image/*'));
    m.$('[data-manual]').onclick = () => { const v = m.$('#scanManual').value.trim(); if (v) finish(v); };
    m.$('#scanManual').onkeydown = e => { if (e.key === 'Enter') m.$('[data-manual]').click(); };
    m.$('[data-cam]').onclick = async () => {
      if (!lib()) return; await stopCam();
      cam = new Html5Qrcode('scanCam');
      try { await cam.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 260, height: 160 } }, txt => finish(txt.trim())); msg(L('ដាក់បាកូដក្នុងប្រអប់', 'Point at the barcode')); }
      catch (e) { msg(L('បើកកាមេរ៉ាមិនបាន។ សូមអនុញ្ញាតកាមេរ៉ា ឬប្រើរូបថតជំនួស', 'Camera unavailable. Allow camera access or use a photo.')); }
    };
  });
}

/* ---------- ចម្លង និងទាញយក ---------- */
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast(L('បានចម្លង ✓', 'Copied ✓'), 'ok'); }
  catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast(L('បានចម្លង ✓', 'Copied ✓'), 'ok'); } catch (x) {} a.remove(); }
}
export function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
export function printHTML(html) {
  $('#printArea').innerHTML = html;
  setTimeout(() => { window.print(); }, 80);
}
export const opts = (arr, sel, valKey, labKey) => arr.map(o => {
  const v = valKey !== undefined ? o[valKey] : o, l = labKey !== undefined ? o[labKey] : o;
  return `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`;
}).join('');
