// ផ្ទាំងសង្ខេប
import { S, ensureFull, isFull, WINDOW_DAYS } from '../store.js';
import { $, $$, esc, num, L, cfg, icon, money, dt, isoDay, isoMonth, startOfDay, DAY, monthName, thumb, qty } from '../ui.js';
import { summary, rangeOf, orders, orderTotals, orderNo, statusBadge, ACTIVE, products, pQty, stockState, alerts, customerStats, inR } from '../logic.js';
import { canProfit, go } from '../session.js';
import { has } from '../plan.js';
import { openOrder } from './orders.js';
import { openProduct } from './products.js';
import { openCustomer } from './customers.js';

let el, rk = '30', chart = null;

export default {
  mount(root) {
    el = root;
    if (rk === '365' || rk === '90') ensureFull(['orders', 'finance']);
    const c = cfg();
    el.innerHTML = `<div class="page-h"><div><h1 id="dName">${esc(c.name)}</h1><p>${L('ផ្ទាំងសង្ខេប', 'Dashboard')} · <span id="dRangeTxt"></span></p></div>
      <div class="tabs" id="dRange">${[['7', L('៧ ថ្ងៃ', '7D')], ['30', L('៣០ ថ្ងៃ', '30D')], ['90', L('៩០ ថ្ងៃ', '90D')], ['365', L('១ ឆ្នាំ', '1Y')]].map(r => `<button data-r="${r[0]}">${r[1]}</button>`).join('')}</div>
      <button class="btn white" id="dNew">${icon('plus')}${L('កុម្មង់ថ្មី', 'New order')}</button></div>
      <div class="grid g4" id="dKpi"></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
        <div class="glass card"><div class="card-h"><h2>${L('ការលក់ និងប្រាក់ចំណេញ', 'Sales & profit')}</h2></div><div class="chart-box"><canvas id="dChart"></canvas></div></div>
        <div class="glass card"><div class="card-h"><h2>${L('ទំនិញជិតអស់ស្តុក', 'Low stock')}</h2><a href="#inventory" class="sm">${L('មើលទាំងអស់', 'View all')}</a></div><div id="dLow"></div></div>
      </div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
        <div class="glass card"><div class="card-h"><h2>${L('កុម្មង់ថ្មីៗ', 'Recent orders')}</h2><a href="#orders" class="sm">${L('មើលទាំងអស់', 'View all')}</a></div><div id="dOrders"></div></div>
        <div class="glass card stack"><h2>${L('គណនាតម្លៃលក់រហ័ស', 'Quick price')}</h2>
          <div class="form"><label class="f">${L('តម្លៃនាំចូល ($)', 'Cost ($)')}<input class="in" id="qc" type="number" step="0.01" min="0" inputmode="decimal" value="10"></label><label class="f">${L('ចំណេញចង់បាន (%)', 'Profit (%)')}<input class="in" id="qp" type="number" step="0.1" min="0" inputmode="decimal" value="20"></label></div>
          <div class="result"><div class="f">${L('តម្លៃត្រូវលក់', 'Selling price')}</div><div class="big" id="qo"></div><div class="f" id="qf"></div></div>
          <a href="#calc" class="btn sm" style="align-self:flex-start">${icon('calc')}${L('ម៉ាស៊ីនគណនាពេញលេញ', 'Full calculator')}</a></div>
      </div>
      <div class="grid g3">
        <div class="glass card" id="dFinBox"><h2>${L('ចំណូល និងចំណាយ', 'Income & expenses')}</h2><div class="bars" id="dFin"></div></div>
        <div class="glass card"><h2>${L('ការលក់តាមប្រភព', 'Sales by channel')}</h2><div class="bars" id="dCh"></div></div>
        <div class="glass card"><h2>${L('អតិថិជនទិញច្រើនជាងគេ', 'Top customers')} <small class="mut" id="dTopN"></small></h2><div id="dTop"></div></div>
      </div>
      <div class="glass card"><h2>${L('ផលិតផលលក់ដាច់ជាងគេ', 'Best sellers')}</h2><div class="bars" id="dBest"></div></div>`;
    $$('#dRange button').forEach(b => b.onclick = () => { rk = b.dataset.r; if (rk === '365' || rk === '90') ensureFull(['orders', 'finance']); draw(); });
    $('#dNew').onclick = () => openOrder();
    const q = () => { const c2 = num($('#qc').value), p = num($('#qp').value); const v = c2 * (1 + p / 100); $('#qo').textContent = money(v, 'USD'); $('#qf').textContent = `${money(c2, 'USD')} × (1 + ${p}%) · ${L('ចំណេញ', 'profit')} ${money(v - c2, 'USD')}`; };
    $('#qc').oninput = $('#qp').oninput = q; q();
    draw();
  },
  unmount() { if (chart) { chart.destroy(); chart = null; } },
  update() { draw(); }
};

function draw() {
  if (!el || !$('#dKpi')) return;
  const c = cfg(), prof = canProfit(), rg = rangeOf(rk), s = summary(rg);
  const days = { '7': 7, '30': 30, '90': 90, '365': 365 }[rk];
  const prev = summary([rg[0] - days * DAY, rg[0]]);
  const pct = (a, b) => b ? Math.round((a - b) / Math.abs(b) * 100) : null;
  const chg = (a, b) => { const p = pct(a, b); return p === null ? '' : `<span class="${p >= 0 ? 'up' : 'down'}">${p >= 0 ? '↑' : '↓'} ${Math.abs(p)}%</span> <span class="mut">${L('ធៀបមុន', 'vs prev')}</span>`; };
  $('#dName').textContent = c.name;
  $$('#dRange button').forEach(b => b.classList.toggle('on', b.dataset.r === rk));
  $('#dRangeTxt').textContent = L(`${days} ថ្ងៃចុងក្រោយ`, `last ${days} days`);
  const ps = products(), units = ps.reduce((a, p) => a + pQty(p), 0), low = ps.filter(p => stockState(p) !== 'ok').length;
  const newP = ps.filter(p => inR(p.createdAt, rg)).length;
  $('#dKpi').innerHTML = `<div class="glass kpi"><div class="l">${L('ផលិតផលសរុប', 'Total products')}</div><div class="v">${ps.length} <small style="font-size:15px">${L('មុខ', 'items')}</small></div><div class="s up">${newP ? `↑ ${newP} ${L('មុខថ្មី', 'new')}` : ''}</div></div>
    <div class="glass kpi"><div class="l">${L('ស្តុកសរុប', 'Total stock')}</div><div class="v">${qty(units)} <small style="font-size:15px">${L('គ្រឿង', 'pcs')}</small></div><div class="s ${low ? 'warnt' : 'up'}">${low ? `⚠ ${low} ${L('មុខជិតអស់/អស់', 'low/out')}` : L('✓ ស្តុកគ្រប់គ្រាន់', '✓ Stock OK')}</div></div>
    <div class="glass kpi"><div class="l">${L('ការលក់', 'Total sales')}</div><div class="v">${money(s.revenue + s.shipFee)}</div><div class="s">${s.n} ${L('កុម្មង់', 'orders')} · ${chg(s.revenue, prev.revenue)}</div></div>
    ${prof ? `<div class="glass kpi"><div class="l">${L('ប្រាក់ចំណេញសុទ្ធ', 'Net profit')}</div><div class="v ${s.net < 0 ? 'down' : ''}">${money(s.net)}</div><div class="s">${chg(s.net, prev.net)}</div></div>`
      : `<div class="glass kpi"><div class="l">${L('កុម្មង់រង់ចាំ', 'Open orders')}</div><div class="v">${orders().filter(o => ['pending', 'packing', 'shipping'].includes(o.status)).length}</div></div>`}`;
  drawChart(rg, days, prof);
  const al = alerts().stock.slice(0, 6);
  $('#dLow').innerHTML = al.length ? al.map(x => `<div class="list-item click" data-p="${esc(x.p.id)}" style="cursor:pointer">${thumb(x.p)}<div class="grow"><b>${esc(x.p.name)}</b><div class="xs mut">SKU: ${esc(x.p.sku || '—')}</div></div>${x.type === 'out' ? `<span class="badge b-gray">${L('អស់ស្តុក', 'Out')}</span>` : `<span class="badge b-red">${pQty(x.p)} ${L('គ្រឿង', 'pcs')}</span>`}</div>`).join('') : `<div class="empty">✓ ${L('ស្តុកគ្រប់គ្រាន់ទាំងអស់', 'All stock is OK')}</div>`;
  $$('#dLow [data-p]').forEach(r => r.onclick = () => openProduct(r.dataset.p));
  const ro = orders().slice(0, 6);
  $('#dOrders').innerHTML = ro.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${L('លេខ', 'No.')}</th><th>${L('អតិថិជន', 'Customer')}</th><th class="hide-m">${L('ប្រភព', 'Channel')}</th><th>${L('ស្ថានភាព', 'Status')}</th><th class="r">${L('ទឹកប្រាក់', 'Amount')}</th></tr></thead><tbody>
    ${ro.map(o => `<tr class="click" data-o="${esc(o.id)}"><td><b>${orderNo(o)}</b><div class="xs mut">${dt(o.at)}</div></td><td>${esc(o.customer?.name || '—')}<div class="xs mut">${esc(o.customer?.phone || '')}</div></td><td class="hide-m">${esc(o.channel || '')}</td><td>${statusBadge(o.status)}</td><td class="r num b">${money(orderTotals(o).total)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${L('មិនទាន់មានកុម្មង់', 'No orders yet')}</div>`;
  $$('#dOrders [data-o]').forEach(r => r.onclick = () => openOrder(r.dataset.o));
  const bars = (sel, rows, fmt = money) => { const max = Math.max(1, ...rows.map(r => Math.abs(r[1]))); $(sel).innerHTML = rows.length ? rows.map(r => `<div class="br"><span title="${esc(r[0])}">${esc(r[0])}</span><div class="bar"><i style="width:${Math.abs(r[1]) / max * 100}%;${r[2] ? 'background:' + r[2] : ''}"></i></div><b class="num">${fmt(r[1])}</b></div>`).join('') : `<div class="empty">${L('មិនមានទិន្នន័យ', 'No data')}</div>`; };
  const fin = prof && has('finance');
  $('#dFinBox').hidden = !fin;
  if (fin) bars('#dFin', [[L('ចំណូល', 'Revenue'), s.revenue + s.shipFee + s.otherIncome, '#fff'], [L('ថ្លៃដើមទំនិញ', 'Cost of goods'), s.cogs, '#cbd5e1'], [L('Facebook Ads', 'Facebook Ads'), s.byCat.ads || 0, '#93c5fd'], [L('ថ្លៃដឹក', 'Delivery'), s.shipCost + (s.byCat.shipping || 0), '#fcd34d'], [L('ថ្លៃវេចខ្ចប់', 'Packaging'), s.packCost + (s.byCat.packing || 0), '#f9a8d4'], [L('ចំណាយផ្សេងៗ', 'Other'), s.expenses - (s.byCat.ads || 0) - (s.byCat.shipping || 0) - (s.byCat.packing || 0), '#c4b5fd']].filter(r => r[1]));
  const ch = {}; orders().filter(o => ACTIVE(o.status) && inR(o.at, rg)).forEach(o => { ch[o.channel || '—'] = (ch[o.channel || '—'] || 0) + orderTotals(o).total; });
  const tot = Object.values(ch).reduce((a, b) => a + b, 0);
  bars('#dCh', Object.entries(ch).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v]), v => `${money(v)} · ${tot ? Math.round(v / tot * 100) : 0}%`);
  const cs = customerStats(), top = Object.entries(cs).filter(([id]) => S.customers[id]).sort((a, b) => b[1].spent - a[1].spent).slice(0, 5);
  $('#dTopN').textContent = isFull('orders') ? '' : L(`(${WINDOW_DAYS} ថ្ងៃចុងក្រោយ)`, `(last ${WINDOW_DAYS} days)`);
  $('#dTop').innerHTML = top.length ? top.map(([id, x], i) => `<div class="list-item click" data-c="${esc(id)}" style="cursor:pointer"><span class="avatar" style="width:30px;height:30px;font-size:13px;background:rgba(255,255,255,.2)">${i + 1}</span><div class="grow"><b>${esc(S.customers[id].name || S.customers[id].phone)}</b><div class="xs mut">${x.n} ${L('កុម្មង់', 'orders')}</div></div><b class="num">${money(x.spent)}</b></div>`).join('') : `<div class="empty">${L('មិនមានទិន្នន័យ', 'No data')}</div>`;
  $$('#dTop [data-c]').forEach(r => r.onclick = () => openCustomer(r.dataset.c));
  const best = {}; orders().filter(o => ACTIVE(o.status) && inR(o.at, rg)).forEach(o => (o.items || []).forEach(l => { best[l.name] = (best[l.name] || 0) + num(l.qty); }));
  bars('#dBest', Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 8), v => `${v} ${L('គ្រឿង', 'pcs')}`);
}

function drawChart(rg, days, prof) {
  const cv = $('#dChart'); if (!cv) return;
  if (!window.Chart) { setTimeout(() => drawChart(rg, days, prof), 400); return; }
  const monthly = days > 90, buckets = [];
  if (monthly) { const d = new Date(); for (let i = 11; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); buckets.push({ k: isoMonth(x), l: monthName(x.getFullYear(), x.getMonth()).replace(/ \d+$/, ''), s: 0, p: 0 }); } }
  else for (let t = rg[0]; t < rg[1]; t += DAY) { const d = new Date(t); buckets.push({ k: isoDay(t), l: `${d.getDate()}/${d.getMonth() + 1}`, s: 0, p: 0 }); }
  const idx = Object.fromEntries(buckets.map((b, i) => [b.k, i]));
  orders().forEach(o => { if (!ACTIVE(o.status)) return; const k = monthly ? isoMonth(o.at) : isoDay(o.at); const i = idx[k]; if (i === undefined) return; const t = orderTotals(o); buckets[i].s += t.total; buckets[i].p += t.profit; });
  const cur = c => c;
  const data = { labels: buckets.map(b => b.l), datasets: [{ label: L('ការលក់', 'Sales'), data: buckets.map(b => +b.s.toFixed(2)), borderColor: '#fff', backgroundColor: 'rgba(255,255,255,.16)', fill: true, tension: .35, pointRadius: days > 30 && !monthly ? 0 : 3, borderWidth: 3 }] };
  if (prof) data.datasets.push({ label: L('ចំណេញ', 'Profit'), data: buckets.map(b => +b.p.toFixed(2)), borderColor: getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#2f7bff', borderDash: [6, 5], fill: false, tension: .35, pointRadius: 0, borderWidth: 3 });
  const opt = { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
    plugins: { legend: { labels: { color: '#fff', font: { family: 'Inter, Kantumruy Pro' } } }, tooltip: { callbacks: { label: x => `${x.dataset.label}: ${money(x.parsed.y)}` } } },
    scales: { x: { ticks: { color: 'rgba(255,255,255,.85)', maxTicksLimit: 10, font: { family: 'Inter, Kantumruy Pro' } }, grid: { color: 'rgba(255,255,255,.1)' } }, y: { beginAtZero: true, ticks: { color: 'rgba(255,255,255,.85)', callback: v => money(v).replace(/\.00$/, '') }, grid: { color: 'rgba(255,255,255,.12)' } } } };
  if (chart && chart.canvas === cv) { chart.data = data; chart.options = opt; chart.update('none'); }
  else { if (chart) chart.destroy(); chart = new Chart(cv, { type: 'line', data, options: opt }); }
  void cur;
}
