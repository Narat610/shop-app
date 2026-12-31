// របាយការណ៍ + ទាញយក DOCX / PDF
import { S, ready } from '../store.js';
import { $, $$, esc, num, r2, L, cfg, icon, toast, confirmBox, money, dd, dt, isoDay, parseDay, isoMonth, startOfDay, DAY, monthName, opts, download, printHTML, qty } from '../ui.js';
import { summary, orders, orderTotals, ACTIVE, inR, products, pQty, pWh, catLabel, EXP_CATS } from '../logic.js';

let el, type = 'daily', from = '', to = '', year = new Date().getFullYear(), rep = null;

const TYPES = () => [
  ['daily', L('របាយការណ៍លក់ប្រចាំថ្ងៃ', 'Daily sales')], ['monthly', L('របាយការណ៍ប្រចាំខែ', 'Monthly report')],
  ['profit', L('របាយការណ៍ប្រាក់ចំណេញ', 'Profit report')], ['expenses', L('របាយការណ៍ចំណាយ', 'Expense report')],
  ['best', L('ទំនិញលក់ដាច់', 'Best sellers')], ['slow', L('ទំនិញលក់យឺត', 'Slow movers')], ['stock', L('ទំនិញនៅសល់ក្នុងស្តុក', 'Stock on hand')]
];

export default {
  needFull: ['orders', 'finance', 'moves'],
  mount(root) {
    el = root;
    const now = new Date();
    if (!from) { from = isoDay(new Date(now.getFullYear(), now.getMonth(), 1)); to = isoDay(now); }
    const years = []; for (let y = now.getFullYear(); y >= now.getFullYear() - 4; y--) years.push(y);
    el.innerHTML = `<div class="page-h"><div><h1>${L('របាយការណ៍', 'Reports')}</h1><p>${L('ជ្រើសរបាយការណ៍ ហើយទាញយកជា DOCX ឬ PDF', 'Choose a report and download as DOCX or PDF')}</p></div></div>
      <div class="glass card"><div class="row">
        <label class="f grow">${L('ប្រភេទរបាយការណ៍', 'Report')}<select class="in" id="rt">${opts(TYPES(), type, 0, 1)}</select></label>
        <label class="f" id="rFromL">${L('ចាប់ពី', 'From')}<input class="in" type="date" id="rFrom" value="${from}"></label>
        <label class="f" id="rToL">${L('ដល់', 'To')}<input class="in" type="date" id="rTo" value="${to}"></label>
        <label class="f" id="rYearL">${L('ឆ្នាំ', 'Year')}<select class="in" id="rYear">${opts(years, year)}</select></label>
      </div>
      <div class="row" style="margin-top:12px">${[['today', L('ថ្ងៃនេះ', 'Today')], ['week', L('៧ ថ្ងៃ', '7 days')], ['month', L('ខែនេះ', 'This month')], ['last', L('ខែមុន', 'Last month')], ['year', L('ឆ្នាំនេះ', 'This year')]].map(x => `<button class="btn sm" data-q="${x[0]}">${x[1]}</button>`).join('')}
        <span class="spacer"></span>
        <button class="btn" id="rDocx">${icon('download')}DOCX</button><button class="btn" id="rPdf">${icon('download')}PDF</button><button class="btn" id="rPrint">${icon('print')}${L('បោះពុម្ព', 'Print')}</button></div></div>
      <div id="rOut"></div>`;
    $('#rt').onchange = e => { type = e.target.value; draw(); };
    $('#rFrom').onchange = e => { from = e.target.value; draw(); };
    $('#rTo').onchange = e => { to = e.target.value; draw(); };
    $('#rYear').onchange = e => { year = +e.target.value; draw(); };
    $$('[data-q]').forEach(b => b.onclick = () => {
      const d = new Date(), t0 = startOfDay(d);
      const set = (a, b2) => { from = isoDay(a); to = isoDay(b2); $('#rFrom').value = from; $('#rTo').value = to; };
      ({ today: () => set(t0, t0), week: () => set(t0 - 6 * DAY, t0), month: () => set(new Date(d.getFullYear(), d.getMonth(), 1), t0), last: () => set(new Date(d.getFullYear(), d.getMonth() - 1, 1), new Date(d.getFullYear(), d.getMonth(), 0)), year: () => set(new Date(d.getFullYear(), 0, 1), t0) })[b.dataset.q]();
      if (b.dataset.q === 'year') { year = d.getFullYear(); $('#rYear').value = year; }
      draw();
    });
    const out = async f => { if (rep && (ready(['orders', 'finance', 'moves']) || await confirmBox(L('ប្រវត្តិទាំងអស់មិនទាន់ទាញចប់ទេ ដូច្នេះរបាយការណ៍អាចខ្វះតួលេខ។ បន្តទេ?', 'Full history has not finished loading, so the report may be incomplete. Continue?')))) f(rep); };
    $('#rDocx').onclick = () => out(exportDocx);
    $('#rPdf').onclick = () => out(exportPdf);
    $('#rPrint').onclick = () => out(r => printHTML(reportHTML(r)));
    draw();
  },
  update(ch) { if (ch.has('orders') || ch.has('finance') || ch.has('products')) draw(); }
};

function draw() {
  if (!el || !$('#rOut')) return;
  $('#rFromL').hidden = $('#rToL').hidden = type === 'monthly' || type === 'stock';
  $('#rYearL').hidden = type !== 'monthly';
  const rg = [parseDay(from), parseDay(to) + DAY];
  rep = build(type, rg);
  $('#rOut').innerHTML = reportHTML(rep);
}

/* ---------- បង្កើតរបាយការណ៍ ---------- */
function build(t, rg) {
  const c = cfg(), title = TYPES().find(x => x[0] === t)[1];
  const period = t === 'monthly' ? `${L('ឆ្នាំ', 'Year')} ${year}` : t === 'stock' ? `${L('គិតត្រឹម', 'As of')} ${dt(Date.now())}` : `${dd(rg[0])} – ${dd(rg[1] - 1)}`;
  const R = { title, shop: c.name, period, summary: [], tables: [] };
  const act = orders().filter(o => ACTIVE(o.status));
  if (t === 'daily') {
    const m = {};
    for (let d = rg[0]; d < rg[1]; d += DAY) m[isoDay(d)] = { d, n: 0, items: 0, rev: 0, cogs: 0, p: 0 };
    act.filter(o => inR(o.at, rg)).forEach(o => { const x = m[isoDay(o.at)]; if (!x) return; const tt = orderTotals(o); x.n++; x.items += (o.items || []).reduce((a, l) => a + num(l.qty), 0); x.rev += tt.total; x.cogs += tt.cogs; x.p += tt.profit; });
    const rows = Object.values(m).sort((a, b) => b.d - a.d);
    const s = summary(rg);
    R.summary = [[L('កុម្មង់', 'Orders'), s.n], [L('ចំនួនគ្រឿង', 'Items sold'), qty(s.items)], [L('ចំណូល', 'Revenue'), money(s.revenue + s.shipFee)], [L('ចំណេញដុល', 'Gross profit'), money(s.gross)]];
    R.tables.push({ head: [L('ថ្ងៃ', 'Date'), L('កុម្មង់', 'Orders'), L('គ្រឿង', 'Items'), L('ចំណូល', 'Revenue'), L('ថ្លៃដើម', 'Cost'), L('ចំណេញ', 'Profit')], right: [1, 2, 3, 4, 5],
      rows: rows.filter(r => r.n || rows.length <= 31).map(r => [dd(r.d), r.n, r.items, money(r.rev), money(r.cogs), money(r.p)]), foot: [L('សរុប', 'Total'), s.n, s.items, money(s.revenue + s.shipFee), money(s.cogs), money(s.gross)] });
  } else if (t === 'monthly') {
    const rows = []; let tot = { n: 0, rev: 0, cogs: 0, gross: 0, exp: 0, net: 0 };
    for (let mth = 0; mth < 12; mth++) {
      const a = new Date(year, mth, 1).getTime(), b = new Date(year, mth + 1, 1).getTime(), s = summary([a, b]);
      rows.push([monthName(year, mth), s.n, money(s.revenue + s.shipFee), money(s.cogs), money(s.gross), money(s.expenses), money(s.net)]);
      tot.n += s.n; tot.rev += s.revenue + s.shipFee; tot.cogs += s.cogs; tot.gross += s.gross; tot.exp += s.expenses; tot.net += s.net;
    }
    R.summary = [[L('កុម្មង់', 'Orders'), tot.n], [L('ចំណូល', 'Revenue'), money(tot.rev)], [L('ចំណាយ', 'Expenses'), money(tot.exp)], [L('ចំណេញសុទ្ធ', 'Net profit'), money(tot.net)]];
    R.tables.push({ head: [L('ខែ', 'Month'), L('កុម្មង់', 'Orders'), L('ចំណូល', 'Revenue'), L('ថ្លៃដើម', 'Cost'), L('ចំណេញដុល', 'Gross'), L('ចំណាយ', 'Expenses'), L('ចំណេញសុទ្ធ', 'Net')], right: [1, 2, 3, 4, 5, 6], rows, foot: [L('សរុប', 'Total'), tot.n, money(tot.rev), money(tot.cogs), money(tot.gross), money(tot.exp), money(tot.net)] });
  } else if (t === 'profit') {
    const s = summary(rg);
    R.summary = [[L('ចំណូល', 'Revenue'), money(s.revenue + s.shipFee + s.otherIncome)], [L('ចំណាយសរុប', 'Total costs'), money(s.cogs + s.shipCost + s.packCost + s.expenses)], [L('ចំណេញសុទ្ធ', 'Net profit'), money(s.net)], [L('អត្រាចំណេញ', 'Net margin'), s.revenue ? r2(s.net / (s.revenue + s.shipFee) * 100) + '%' : '—']];
    const rows = [[L('ការលក់ (មុនបញ្ចុះ)', 'Sales before discount'), money(s.sub)], [L('បញ្ចុះតម្លៃ', 'Discounts'), '-' + money(s.disc)], [L('ថ្លៃដឹកគិតពីអតិថិជន', 'Delivery fees charged'), money(s.shipFee)], [L('ចំណូលផ្សេងៗ', 'Other income'), money(s.otherIncome)],
      [L('ថ្លៃដើមទំនិញដែលបានលក់', 'Cost of goods sold'), '-' + money(s.cogs)], [L('ថ្លៃដឹកដែលហាងបង់', 'Delivery costs'), '-' + money(s.shipCost)], [L('ថ្លៃវេចខ្ចប់', 'Packaging'), '-' + money(s.packCost)],
      ...Object.entries(s.byCat).map(([k, v]) => [catLabel('expense', k), '-' + money(v)])];
    R.tables.push({ head: [L('មុខចំណូល / ចំណាយ', 'Line'), L('ទឹកប្រាក់', 'Amount')], right: [1], rows, foot: [L('ប្រាក់ចំណេញសុទ្ធ', 'Net profit'), money(s.net)] });
    if (s.purchases) R.note = L(`ចំណាយទិញទំនិញចូលស្តុក ${money(s.purchases)} មិនរាប់ក្នុងប្រាក់ចំណេញទេ ព្រោះវាត្រូវបានរាប់ជា «ថ្លៃដើមទំនិញ» ពេលលក់។`, `Stock purchases of ${money(s.purchases)} are not counted here; they become cost of goods when sold.`);
  } else if (t === 'expenses') {
    const s = summary(rg), cats = { ...s.byCat }; if (s.shipCost) cats.shipping = (cats.shipping || 0) + s.shipCost; if (s.packCost) cats.packing = (cats.packing || 0) + s.packCost;
    const total = Object.values(cats).reduce((a, b) => a + b, 0);
    R.summary = [[L('ចំណាយសរុប', 'Total expenses'), money(total)], ['Facebook Ads', money(cats.ads || 0)], [L('ថ្លៃដឹក', 'Delivery'), money(cats.shipping || 0)], [L('ថ្លៃវេចខ្ចប់', 'Packaging'), money(cats.packing || 0)]];
    R.tables.push({ title: L('តាមប្រភេទ', 'By category'), head: [L('ប្រភេទ', 'Category'), L('ទឹកប្រាក់', 'Amount'), '%'], right: [1, 2], rows: Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => [catLabel('expense', k), money(v), total ? r2(v / total * 100) + '%' : '']), foot: [L('សរុប', 'Total'), money(total), '100%'] });
    const recs = Object.values(S.finance).filter(f => f.type === 'expense' && inR(f.at, rg)).sort((a, b) => b.at - a.at);
    R.tables.push({ title: L('បញ្ជីចំណាយ', 'Expense list'), head: [L('ថ្ងៃ', 'Date'), L('ប្រភេទ', 'Category'), L('គណនី', 'Account'), L('ចំណាំ', 'Note'), L('ទឹកប្រាក់', 'Amount')], right: [4], rows: recs.map(f => [dd(f.at), catLabel('expense', f.cat), f.account || '', f.note || '', money(f.amount)]) });
    R.note = L('ថ្លៃដឹក និងថ្លៃវេចខ្ចប់ រួមបញ្ចូលទាំងអ្វីដែលបានកត់ក្នុងកុម្មង់នីមួយៗ។', 'Delivery and packaging include costs entered on each order.');
  } else if (t === 'best' || t === 'slow') {
    const m = {};
    for (const p of products()) m[p.id] = { name: p.name, sku: p.sku || '', q: 0, rev: 0, prof: 0, last: 0, stock: pQty(p) };
    act.forEach(o => (o.items || []).forEach(l => {
      const x = m[l.pid] || (m[l.pid] = { name: l.name, sku: l.sku || '', q: 0, rev: 0, prof: 0, last: 0, stock: 0, gone: true });
      x.last = Math.max(x.last, o.at || 0);
      if (!inR(o.at, rg)) return; x.q += num(l.qty); x.rev += num(l.qty) * num(l.price); x.prof += num(l.qty) * (num(l.price) - num(l.cost));
    }));
    let rows = Object.values(m);
    if (t === 'best') {
      rows = rows.filter(r => r.q > 0).sort((a, b) => b.q - a.q).slice(0, 50);
      R.summary = [[L('មុខទំនិញដែលលក់បាន', 'Products sold'), rows.length], [L('ចំនួនគ្រឿងសរុប', 'Total units'), qty(rows.reduce((a, r) => a + r.q, 0))], [L('ចំណូល', 'Revenue'), money(rows.reduce((a, r) => a + r.rev, 0))]];
      R.tables.push({ head: ['#', L('ផលិតផល', 'Product'), 'SKU', L('លក់បាន', 'Sold'), L('ចំណូល', 'Revenue'), L('ចំណេញ', 'Profit'), L('នៅសល់', 'In stock')], right: [3, 4, 5, 6], rows: rows.map((r, i) => [i + 1, r.name, r.sku, r.q, money(r.rev), money(r.prof), r.stock]) });
    } else {
      rows = rows.filter(r => !r.gone && r.stock > 0).sort((a, b) => a.q - b.q || a.last - b.last).slice(0, 50);
      R.summary = [[L('មិនបានលក់សោះក្នុងរយៈពេលនេះ', 'Not sold in period'), rows.filter(r => !r.q).length], [L('ស្តុកជាប់គាំង (គ្រឿង)', 'Units sitting'), qty(rows.reduce((a, r) => a + r.stock, 0))], [L('តម្លៃស្តុកជាប់គាំង', 'Value sitting'), money(rows.reduce((a, r) => { const p = Object.values(S.products).find(x => x.name === r.name); return a + r.stock * num(p && p.cost); }, 0))]];
      R.tables.push({ head: [L('ផលិតផល', 'Product'), 'SKU', L('លក់បាន', 'Sold'), L('នៅសល់', 'In stock'), L('លក់ចុងក្រោយ', 'Last sale'), L('ថ្ងៃមិនបានលក់', 'Days idle')], right: [2, 3, 5], rows: rows.map(r => [r.name, r.sku, r.q, r.stock, r.last ? dd(r.last) : L('មិនធ្លាប់', 'Never'), r.last ? Math.floor((Date.now() - r.last) / DAY) : '—']) });
      R.note = L('ទំនិញដែលមានស្តុក ប៉ុន្តែលក់បានតិចបំផុត។ គួរពិចារណាបញ្ចុះតម្លៃ ឬផ្សព្វផ្សាយ។', 'Items in stock that sold the least. Consider a discount or promotion.');
    }
  } else if (t === 'stock') {
    const whs = c.warehouses, ps = products();
    let tu = 0, tc = 0, tp = 0;
    const rows = ps.map(p => { const q = pQty(p); tu += q; tc += q * num(p.cost); tp += q * num(p.price); return [p.name, p.sku || '', p.cat || '', ...(whs.length > 1 ? whs.map(w => pWh(p, w.id)) : []), q, money(q * num(p.cost)), money(q * num(p.price))]; });
    R.summary = [[L('មុខទំនិញ', 'Products'), ps.length], [L('ចំនួនគ្រឿងសរុប', 'Total units'), qty(tu)], [L('តម្លៃតាមថ្លៃដើម', 'Value at cost'), money(tc)], [L('តម្លៃតាមតម្លៃលក់', 'Value at price'), money(tp)]];
    const wc = whs.length > 1 ? whs.map(w => w.name) : [];
    R.tables.push({ head: [L('ផលិតផល', 'Product'), 'SKU', L('ប្រភេទ', 'Category'), ...wc, L('សរុប', 'Total'), L('តម្លៃដើម', 'Cost value'), L('តម្លៃលក់', 'Price value')], right: [...wc.map((_, i) => 3 + i), 3 + wc.length, 4 + wc.length, 5 + wc.length], rows, foot: [L('សរុប', 'Total'), '', '', ...wc.map(() => ''), tu, money(tc), money(tp)] });
  }
  return R;
}

export function reportHTML(R) {
  return `<div class="report-doc" id="reportDoc"><h2>${esc(R.title)}</h2><div>${esc(R.shop)} · ${esc(R.period)}</div>
    ${R.summary.length ? `<div class="sum">${R.summary.map(s => `<div>${esc(s[0])}<b>${esc(s[1])}</b></div>`).join('')}</div>` : ''}
    ${R.tables.map(t => `${t.title ? `<h3>${esc(t.title)}</h3>` : '<div style="height:14px"></div>'}<table><thead><tr>${t.head.map((h, i) => `<th class="${(t.right || []).includes(i) ? 'r' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>
      ${t.rows.length ? t.rows.map(r => `<tr>${r.map((v, i) => `<td class="${(t.right || []).includes(i) ? 'r' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${t.head.length}">${L('គ្មានទិន្នន័យ', 'No data')}</td></tr>`}
      ${t.foot ? `<tr>${t.foot.map((v, i) => `<th class="${(t.right || []).includes(i) ? 'r' : ''}">${esc(v)}</th>`).join('')}</tr>` : ''}</tbody></table>`).join('')}
    ${R.note ? `<p style="margin-top:12px;color:#475569">${esc(R.note)}</p>` : ''}
    <p style="margin-top:16px;color:#64748b;font-size:12px">${L('បង្កើតនៅ', 'Generated')} ${dt(Date.now())}</p></div>`;
}

const fname = (R, ext) => `${R.title} ${R.period}`.replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim() + '.' + ext;

/* ---------- DOCX (Word) ---------- */
async function exportDocx(R) {
  if (!window.JSZip) return toast(L('កម្មវិធីបង្កើត DOCX មិនទាន់ផ្ទុករួច សូមពិនិត្យអ៊ីនធឺណិត', 'DOCX tool not loaded, check internet'), 'err');
  const x = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const font = '<w:rFonts w:ascii="Khmer UI" w:hAnsi="Khmer UI" w:cs="Khmer UI" w:eastAsia="Khmer UI"/>';
  const run = (t, { b, sz = 20, color } = {}) => `<w:r><w:rPr>${font}${b ? '<w:b/><w:bCs/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const para = (t, o = {}) => `<w:p><w:pPr>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}<w:spacing w:after="${o.after ?? 80}"/></w:pPr>${run(t, o)}</w:p>`;
  const W = 9638;
  const table = (head, rows, right = [], foot) => {
    const n = head.length, cw = Math.floor(W / n);
    const cell = (t, i, hdr) => `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/>${hdr ? '<w:shd w:val="clear" w:color="auto" w:fill="E2E8F0"/>' : ''}</w:tcPr><w:p><w:pPr><w:spacing w:after="0"/>${right.includes(i) ? '<w:jc w:val="right"/>' : ''}</w:pPr>${run(t, { b: hdr, sz: 18 })}</w:p></w:tc>`;
    const b = '<w:top w:val="single" w:sz="4" w:color="94A3B8"/><w:left w:val="single" w:sz="4" w:color="94A3B8"/><w:bottom w:val="single" w:sz="4" w:color="94A3B8"/><w:right w:val="single" w:sz="4" w:color="94A3B8"/><w:insideH w:val="single" w:sz="4" w:color="94A3B8"/><w:insideV w:val="single" w:sz="4" w:color="94A3B8"/>';
    return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${b}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${head.map(() => `<w:gridCol w:w="${cw}"/>`).join('')}</w:tblGrid>
      <w:tr><w:trPr><w:tblHeader/></w:trPr>${head.map((h, i) => cell(h, i, true)).join('')}</w:tr>
      ${(rows.length ? rows : [[L('គ្មានទិន្នន័យ', 'No data'), ...Array(n - 1).fill('')]]).map(r => `<w:tr>${r.map((v, i) => cell(v, i)).join('')}</w:tr>`).join('')}
      ${foot ? `<w:tr>${foot.map((v, i) => cell(v, i, true)).join('')}</w:tr>` : ''}</w:tbl>${para('', { after: 120 })}`;
  };
  let body = para(R.title, { b: true, sz: 32, after: 60 }) + para(`${R.shop} · ${R.period}`, { color: '475569', after: 200 });
  if (R.summary.length) body += table(R.summary.map(s => s[0]), [R.summary.map(s => String(s[1]))]);
  R.tables.forEach(t => { if (t.title) body += para(t.title, { b: true, sz: 24, after: 80 }); body += table(t.head, t.rows, t.right, t.foot); });
  if (R.note) body += para(R.note, { color: '475569' });
  body += para(`${L('បង្កើតនៅ', 'Generated')} ${dt(Date.now())}`, { sz: 16, color: '64748B' });
  const landscape = R.tables.some(t => t.head.length > 6);
  const sect = landscape ? '<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' : '<w:pgSz w:w="11906" w:h="16838"/>';
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr>${sect}<w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', doc);
  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  download(fname(R, 'docx'), blob);
  toast(L('បានទាញយក DOCX ✓', 'DOCX downloaded ✓'), 'ok');
}

/* ---------- PDF (រូបភាព ដើម្បីឲ្យអក្សរខ្មែរត្រឹមត្រូវ) ---------- */
async function exportPdf(R) {
  if (!window.html2canvas || !window.jspdf) return toast(L('កម្មវិធីបង្កើត PDF មិនទាន់ផ្ទុករួច សូមពិនិត្យអ៊ីនធឺណិត', 'PDF tool not loaded, check internet'), 'err');
  toast(L('កំពុងបង្កើត PDF…', 'Creating PDF…'));
  const wrap = document.createElement('div');
  const landscape = R.tables.some(t => t.head.length > 6);
  wrap.style.cssText = `position:fixed;left:-10000px;top:0;width:${landscape ? 1120 : 794}px;background:#fff`;
  wrap.innerHTML = reportHTML(R);
  document.body.appendChild(wrap);
  try {
    await document.fonts.ready;
    const node = wrap.firstElementChild; node.style.borderRadius = '0';
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: '#ffffff' });
    const pdf = new jspdf.jsPDF(landscape ? 'l' : 'p', 'mm', 'a4');
    const pw = (landscape ? 297 : 210) - 20, ph = (landscape ? 210 : 297) - 20, pxmm = canvas.width / pw, pagePx = Math.floor(ph * pxmm);
    for (let y = 0, i = 0; y < canvas.height; y += pagePx, i++) {
      const h = Math.min(pagePx, canvas.height - y), c = document.createElement('canvas');
      c.width = canvas.width; c.height = h; c.getContext('2d').drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      if (i) pdf.addPage();
      pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 10, 10, pw, h / pxmm);
    }
    pdf.save(fname(R, 'pdf'));
    toast(L('បានទាញយក PDF ✓', 'PDF downloaded ✓'), 'ok');
  } catch (e) { console.error(e); toast(L('បង្កើត PDF មិនបាន', 'Could not create PDF'), 'err'); }
  wrap.remove();
}
