// តក្កវិជ្ជាអាជីវកម្ម: ស្តុក កុម្មង់ ប្រាក់ចំណេញ ហិរញ្ញវត្ថុ
import { S, INC } from './store.js';
import { L, cfg, num, startOfDay, DAY } from './ui.js';

export const STATUS = {
  pending: ['កំពុងរង់ចាំ', 'Pending', 'b-orange'],
  packing: ['កំពុងវេចខ្ចប់', 'Packing', 'b-purple'],
  shipping: ['កំពុងដឹកជញ្ជូន', 'Shipping', 'b-blue'],
  completed: ['បានបញ្ចប់', 'Completed', 'b-green'],
  cancelled: ['បានបោះបង់', 'Cancelled', 'b-red'],
  returned: ['ប្រគល់ត្រឡប់', 'Returned', 'b-gray']
};
export const statusLabel = s => { const x = STATUS[s] || STATUS.pending; return L(x[0], x[1]); };
export const statusBadge = s => `<span class="badge ${(STATUS[s] || STATUS.pending)[2]}">${statusLabel(s)}</span>`;
export const ACTIVE = s => s !== 'cancelled' && s !== 'returned';
export const OPEN = s => s === 'pending' || s === 'packing' || s === 'shipping';

export const MOVE = {
  in: ['ចូលស្តុក', 'Stock in', 'b-green'],
  out: ['ដកចេញ', 'Stock out', 'b-orange'],
  adjust: ['កែតម្រូវ', 'Adjust', 'b-blue'],
  damaged: ['ខូច', 'Damaged', 'b-red'],
  lost: ['បាត់បង់', 'Lost', 'b-red'],
  transfer: ['ផ្ទេរឃ្លាំង', 'Transfer', 'b-purple']
};
export const moveBadge = t => { const x = MOVE[t] || MOVE.in; return `<span class="badge ${x[2]}">${L(x[0], x[1])}</span>`; };

export const EXP_CATS = {
  ads: ['ផ្សាយពាណិជ្ជកម្ម Facebook Ads', 'Facebook Ads'],
  shipping: ['ថ្លៃដឹកជញ្ជូន', 'Shipping'],
  packing: ['ថ្លៃវេចខ្ចប់', 'Packaging'],
  rent: ['ថ្លៃជួលកន្លែង', 'Rent'],
  salary: ['ប្រាក់ខែបុគ្គលិក', 'Salaries'],
  utility: ['ទឹក ភ្លើង អ៊ីនធឺណិត', 'Utilities'],
  purchase: ['ទិញទំនិញចូលស្តុក', 'Stock purchase'],
  other: ['ចំណាយផ្សេងៗ', 'Other expense']
};
export const INC_CATS = { sales: ['ចំណូលលក់ក្រៅកម្មវិធី', 'Other sales'], other: ['ចំណូលផ្សេងៗ', 'Other income'], capital: ['ដាក់ដើមទុន', 'Capital added'] };
export const catLabel = (type, c) => { const x = (type === 'income' ? INC_CATS : EXP_CATS)[c]; return x ? L(x[0], x[1]) : c; };

/* ---------- ផលិតផល និងស្តុក ---------- */
export const pQty = p => Object.values((p && p.stock) || {}).reduce((s, v) => s + num(v), 0);
export const pWh = (p, wh) => num(p && p.stock && p.stock[wh]);
export const minOf = p => (p && p.min !== undefined && p.min !== '' && p.min !== null ? num(p.min) : cfg().lowDefault);
export const stockState = p => { const q = pQty(p); return q <= 0 ? 'out' : q <= minOf(p) ? 'low' : 'ok'; };
export const stockBadge = p => { const q = pQty(p), s = stockState(p); return s === 'out' ? `<span class="badge b-gray">${L('អស់ស្តុក', 'Out of stock')}</span>` : `<span class="badge ${s === 'low' ? 'b-red' : 'b-green'}">${q} ${L('គ្រឿង', 'pcs')}</span>`; };
export const products = () => Object.values(S.products).sort((a, b) => String(a.name).localeCompare(String(b.name)));
export const findByCode = code => { const c = String(code || '').trim().toLowerCase(); if (!c) return null; return Object.values(S.products).find(p => String(p.sku || '').toLowerCase() === c || String(p.barcode || '').toLowerCase() === c) || null; };
export const whName = id => (cfg().warehouses.find(w => w.id === id) || { name: id || '—' }).name;

/* ---------- កុម្មង់ ---------- */
export function orderTotals(o) {
  const items = o.items || [];
  const sub = items.reduce((s, l) => s + num(l.qty) * num(l.price), 0);
  let disc = o.discType === '%' ? sub * num(o.discVal) / 100 : num(o.discVal);
  disc = Math.min(Math.max(disc, 0), sub);
  const shipFee = num(o.shipFee);
  const cogs = items.reduce((s, l) => s + num(l.qty) * num(l.cost), 0);
  const shipCost = num(o.shipCost), packCost = num(o.packCost);
  const total = sub - disc + shipFee;
  return { sub, disc, shipFee, total, cogs, shipCost, packCost, revenue: sub - disc, profit: sub - disc + shipFee - cogs - shipCost - packCost };
}
export const orders = () => Object.values(S.orders).sort((a, b) => (b.at || 0) - (a.at || 0));
export const orderNo = o => '#' + String(o.no || 0).padStart(4, '0');

export function stockEffect(o) {
  const m = {};
  if (!o || !ACTIVE(o.status)) return m;
  for (const l of o.items || []) if (l.pid) { const k = l.pid + '|' + (l.wh || 'main'); m[k] = (m[k] || 0) + num(l.qty); }
  return m;
}
/* ops: បង្វិលស្តុកចាស់ចូលវិញ ហើយកាត់ស្តុកថ្មី */
export function stockOps(oldO, newO) {
  const a = stockEffect(oldO), b = stockEffect(newO), keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const per = {};
  for (const k of keys) {
    const d = (a[k] || 0) - (b[k] || 0); if (!d) continue;
    const [pid, wh] = k.split('|'); if (!S.products[pid]) continue;
    (per[pid] = per[pid] || {})['stock.' + wh] = INC(d);
  }
  return Object.entries(per).map(([pid, data]) => ({ op: 'update', col: 'products', id: pid, data: { ...data, updatedAt: Date.now() } }));
}

/* ---------- រយៈពេល ---------- */
export function rangeOf(key) {
  const now = new Date(), t0 = startOfDay(now);
  switch (key) {
    case 'today': return [t0, t0 + DAY];
    case 'yesterday': return [t0 - DAY, t0];
    case '7': return [t0 - 6 * DAY, t0 + DAY];
    case '30': return [t0 - 29 * DAY, t0 + DAY];
    case '90': return [t0 - 89 * DAY, t0 + DAY];
    case '365': return [t0 - 364 * DAY, t0 + DAY];
    case 'month': return [new Date(now.getFullYear(), now.getMonth(), 1).getTime(), new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime()];
    case 'lastmonth': return [new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), new Date(now.getFullYear(), now.getMonth(), 1).getTime()];
    case 'year': return [new Date(now.getFullYear(), 0, 1).getTime(), new Date(now.getFullYear() + 1, 0, 1).getTime()];
    default: return [0, Infinity];
  }
}
export const RANGES = () => [['today', L('ថ្ងៃនេះ', 'Today')], ['7', L('៧ ថ្ងៃ', '7 days')], ['30', L('៣០ ថ្ងៃ', '30 days')], ['90', L('៩០ ថ្ងៃ', '90 days')], ['365', L('១ ឆ្នាំ', '1 year')], ['month', L('ខែនេះ', 'This month')], ['lastmonth', L('ខែមុន', 'Last month')], ['all', L('ទាំងអស់', 'All time')]];
export const inR = (t, [a, b]) => (t || 0) >= a && (t || 0) < b;

export function summary(range) {
  const os = orders().filter(o => ACTIVE(o.status) && inR(o.at, range));
  const s = { n: os.length, items: 0, sub: 0, disc: 0, revenue: 0, shipFee: 0, cogs: 0, shipCost: 0, packCost: 0, gross: 0, expenses: 0, purchases: 0, otherIncome: 0, net: 0, byCat: {} };
  for (const o of os) {
    const t = orderTotals(o);
    s.sub += t.sub; s.disc += t.disc; s.revenue += t.revenue; s.shipFee += t.shipFee; s.cogs += t.cogs; s.shipCost += t.shipCost; s.packCost += t.packCost; s.gross += t.profit;
    s.items += (o.items || []).reduce((a, l) => a + num(l.qty), 0);
  }
  for (const f of Object.values(S.finance)) {
    if (!inR(f.at, range)) continue;
    if (f.type === 'expense') {
      if (f.cat === 'purchase') { s.purchases += num(f.amount); continue; }
      s.expenses += num(f.amount); s.byCat[f.cat] = (s.byCat[f.cat] || 0) + num(f.amount);
    } else if (f.cat !== 'capital') s.otherIncome += num(f.amount);
  }
  s.net = s.gross - s.expenses + s.otherIncome;
  return s;
}

/* ---------- អតិថិជន ---------- */
export const normPhone = p => String(p || '').replace(/[^\d+]/g, '').replace(/^\+?855/, '0');
export function customerStats() {
  const m = {};
  for (const o of Object.values(S.orders)) {
    if (!o.customerId || !ACTIVE(o.status)) continue;
    const x = m[o.customerId] = m[o.customerId] || { n: 0, spent: 0, last: 0 };
    x.n++; x.spent += orderTotals(o).total; x.last = Math.max(x.last, o.at || 0);
  }
  return m;
}
export const findCustomerByPhone = ph => { const n = normPhone(ph); if (!n) return null; return Object.values(S.customers).find(c => normPhone(c.phone) === n) || null; };

/* ---------- សាច់ប្រាក់ និងធនាគារ ---------- */
export function balances() {
  const c = cfg(), acc = {};
  c.accounts.forEach(a => acc[a] = num((c.opening || {})[a]));
  const first = c.accounts[0];
  for (const o of Object.values(S.orders)) {
    if (!o.paid || !ACTIVE(o.status)) continue;
    const a = acc[o.payAcc] !== undefined ? o.payAcc : first;
    acc[a] += orderTotals(o).total;
  }
  for (const f of Object.values(S.finance)) {
    const a = acc[f.account] !== undefined ? f.account : first;
    acc[a] += f.type === 'income' ? num(f.amount) : -num(f.amount);
  }
  return acc;
}

/* ---------- ការជូនដំណឹង ---------- */
export function alerts() {
  const c = cfg(), list = [];
  for (const p of products()) {
    const s = stockState(p);
    if (s === 'out' && c.notifyOut) list.push({ type: 'out', p });
    else if (s === 'low' && c.notifyLow) list.push({ type: 'low', p });
  }
  list.sort((a, b) => (a.type === 'out' ? 0 : 1) - (b.type === 'out' ? 0 : 1));
  const pend = orders().filter(o => o.status === 'pending');
  return { stock: list, pending: c.notifyOrders ? pend : [] };
}
