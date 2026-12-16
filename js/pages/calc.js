// ម៉ាស៊ីនគណនាតម្លៃលក់ និងការបញ្ចុះតម្លៃ
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, num, r2, L, icon, toast, money, riel } from '../ui.js';
import { products } from '../logic.js';
import { canProfit } from '../session.js';

let el;
const inp = (id, label, val, extra = '') => `<label class="f">${label}<input class="in" id="${id}" type="number" step="0.01" min="0" inputmode="decimal" value="${val}" ${extra}></label>`;

export default {
  mount(root) {
    el = root;
    const pOpts = `<option value="">${L('— មិនជ្រើស —', '— none —')}</option>` + products().map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    el.innerHTML = `<div class="page-h"><div><h1>${L('គណនាតម្លៃ', 'Price calculator')}</h1><p>${L('គណនាតម្លៃត្រូវលក់ និងការបញ្ចុះតម្លៃ', 'Work out selling prices and discounts')}</p></div></div>
    <div class="grid g2">
      <div class="glass card stack">
        <h2>${L('គណនាតម្លៃត្រូវលក់', 'Selling price')}</h2>
        <label class="f">${L('យកពីផលិតផល (មិនចាំបាច់)', 'From product (optional)')}<select class="in" id="cProd">${pOpts}</select></label>
        <div class="form">
          ${inp('cCost', L('តម្លៃនាំចូល/គ្រឿង ($)', 'Import cost/unit ($)'), 10)}
          ${inp('cExtra', L('ចំណាយបន្ថែម/គ្រឿង ($)', 'Extra cost/unit ($)'), 0)}
          ${inp('cPct', L('ចំណេញចង់បាន (%)', 'Desired profit (%)'), 20)}
          ${inp('cDisc', L('ទុកចន្លោះបញ្ចុះតម្លៃ (%)', 'Room for discount (%)'), 0)}
          <label class="f full">${L('បង្គត់តម្លៃ', 'Round price')}<select class="in" id="cRound"><option value="">${L('មិនបង្គត់', 'No rounding')}</option><option value="0.5">${L('ឡើង 0.50$', 'Up to 0.50$')}</option><option value="1">${L('ឡើង 1$', 'Up to 1$')}</option><option value="99">${L('បញ្ចប់ .99', 'End in .99')}</option><option value="khr">${L('បង្គត់ ៛500', 'To ៛500')}</option></select></label>
        </div>
        <p class="xs mut" style="margin:0">${L('ចំណាយបន្ថែម = ថ្លៃដឹកនាំចូល ពន្ធ ឬកញ្ចប់ ក្នុងមួយគ្រឿង', 'Extra = import shipping, tax or packaging per unit')}</p>
        <div class="seg" id="cMode" style="width:100%"><button data-m="mk" style="flex:1">${L('ចំណេញលើតម្លៃដើម', 'Profit on cost')}</button><button data-m="mg" style="flex:1">${L('ចំណេញលើតម្លៃលក់', 'Profit on price')}</button></div>
        <div class="result" aria-live="polite"><div class="f">${L('តម្លៃត្រូវលក់', 'Selling price')}</div><div class="big" id="cOut"></div><div class="f" id="cForm"></div><dl id="cDl"></dl></div>
        <div id="cNote"></div>
        <button class="btn pri" id="cApply" hidden>${icon('check')}${L('ដាក់ជាតម្លៃលក់របស់ផលិតផលនេះ', 'Use as this product’s price')}</button>
      </div>
      <div class="glass card stack">
        <h2>${L('គណនាការបញ្ចុះតម្លៃ', 'Discount')}</h2>
        <label class="f">${L('យកពីផលិតផល (មិនចាំបាច់)', 'From product (optional)')}<select class="in" id="dProd">${pOpts}</select></label>
        <div class="form">
          ${inp('dPrice', L('តម្លៃលក់/គ្រឿង ($)', 'Price/unit ($)'), 12)}
          ${inp('dCost', L('តម្លៃដើម/គ្រឿង ($)', 'Cost/unit ($)'), 10)}
          ${inp('dVal', L('បញ្ចុះ', 'Discount'), 10)}
          <label class="f">${L('គិតជា', 'As')}<select class="in" id="dType"><option value="%">%</option><option value="$">$</option></select></label>
          <label class="f full">${L('ចំនួនគ្រឿង', 'Quantity')}<input class="in" id="dQty" type="number" step="1" min="1" inputmode="numeric" value="1"></label>
        </div>
        <div class="row">${[5, 10, 15, 20, 25, 30].map(v => `<button class="btn sm" data-chip="${v}">${v}%</button>`).join('')}</div>
        <div class="result" aria-live="polite"><div class="f">${L('តម្លៃក្រោយបញ្ចុះ/គ្រឿង', 'Price after discount/unit')}</div><div class="big" id="dOut"></div><div class="f" id="dForm"></div><dl id="dDl"></dl></div>
        <div id="dNote"></div>
      </div>
    </div>`;
    let mode = 'mk';
    const setMode = mm => { mode = mm; $$('#cMode button').forEach(b => b.classList.toggle('on', b.dataset.m === mm)); calcPrice(); };
    $$('#cMode button').forEach(b => b.onclick = () => setMode(b.dataset.m));
    const calcPrice = () => {
      const cost = num($('#cCost').value), extra = num($('#cExtra').value), pct = num($('#cPct').value), d = Math.min(90, num($('#cDisc').value)), rnd = $('#cRound').value;
      const base = cost + extra, p = pct / 100, mk = base * (1 + p), mg = p < 1 ? base / (1 - p) : NaN;
      const R = v => !isFinite(v) ? v : rnd === '0.5' ? Math.ceil(v * 2 - 1e-9) / 2 : rnd === '1' ? Math.ceil(v - 1e-9) : rnd === '99' ? Math.ceil(v + 0.01 - 1e-9) - 0.01 : rnd === 'khr' ? Math.ceil(v * (S.settings.shop?.rate || 4100) / 500 - 1e-9) * 500 / (S.settings.shop?.rate || 4100) : r2(v);
      const raw = mode === 'mk' ? mk : mg, price = R(raw), prof = price - base;
      $('#cOut').textContent = isFinite(price) ? money(price, 'USD') : '—';
      $('#cForm').textContent = mode === 'mk' ? `${money(base, 'USD')} × (1 + ${pct}%) = ${money(mk, 'USD')}` : (p < 1 ? `${money(base, 'USD')} ÷ (1 − ${pct}%) = ${money(mg, 'USD')}` : L('ត្រូវតិចជាង 100%', 'Must be below 100%'));
      const rows = [[L('ជាប្រាក់រៀល', 'In riel'), isFinite(price) ? riel(price) : '—'], [L('ចំណេញ/គ្រឿង', 'Profit/unit'), money(prof, 'USD')], [L('= % លើតម្លៃដើម', '= % on cost'), base ? r2(prof / base * 100) + '%' : '—'], [L('= % លើតម្លៃលក់', '= % on price'), price ? r2(prof / price * 100) + '%' : '—']];
      let tag = null; if (d > 0 && isFinite(price)) { tag = R(price / (1 - d / 100)); rows.push([L('តម្លៃបិទស្លាក', 'Tag price'), money(tag, 'USD')]); }
      $('#cDl').innerHTML = rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
      const other = mode === 'mk' ? (p < 1 ? L(`បើគិតចំណេញ ${pct}% លើតម្លៃលក់ ត្រូវលក់ ${money(mg, 'USD')}`, `For ${pct}% of the selling price, sell at ${money(mg, 'USD')}`) : '') : L(`បើគិតចំណេញ ${pct}% លើតម្លៃដើម ត្រូវលក់ ${money(mk, 'USD')}`, `For ${pct}% on cost, sell at ${money(mk, 'USD')}`);
      $('#cNote').innerHTML = `<div class="note info">${tag ? L(`បិទស្លាក ${money(tag, 'USD')} ពេលបញ្ចុះ ${d}% នៅសល់ ${money(tag * (1 - d / 100), 'USD')} — នៅតែបានចំណេញតាមគោលដៅ។ `, `Tag at ${money(tag, 'USD')}; after ${d}% off it is ${money(tag * (1 - d / 100), 'USD')} — still on target. `) : ''}${other}</div>`;
      const pid = $('#cProd').value; $('#cApply').hidden = !pid || !canProfit(); $('#cApply').dataset.v = tag ?? price;
    };
    const calcDisc = () => {
      const price = num($('#dPrice').value), cost = num($('#dCost').value), val = num($('#dVal').value), type = $('#dType').value, qn = Math.max(1, Math.round(num($('#dQty').value)));
      const off = Math.min(price, type === '%' ? price * val / 100 : val), fin = price - off, pu = fin - cost;
      $('#dOut').textContent = money(fin, 'USD');
      $('#dForm').textContent = type === '%' ? `${money(price, 'USD')} − ${val}% (${money(off, 'USD')}) = ${money(fin, 'USD')}` : `${money(price, 'USD')} − ${money(off, 'USD')} = ${money(fin, 'USD')}`;
      $('#dDl').innerHTML = [[L('អតិថិជនសន្សំបាន', 'Customer saves'), money(off * qn, 'USD')], [L('សរុបត្រូវបង់', 'Total to pay'), money(fin * qn, 'USD')], [L('ជាប្រាក់រៀល', 'In riel'), riel(fin * qn)], [L('ចំណេញនៅសល់/គ្រឿង', 'Profit left/unit'), money(pu, 'USD') + (cost ? ` (${r2(pu / cost * 100)}%)` : '')], [L('ចំណេញសរុប', 'Total profit'), money(pu * qn, 'USD')]].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
      const maxOff = Math.max(0, price - cost), maxPct = price ? maxOff / price * 100 : 0;
      $('#dNote').innerHTML = pu < 0 ? `<div class="note bad">⚠ ${L(`ខាត ${money(-pu, 'USD')}/គ្រឿង! បញ្ចុះបានច្រើនបំផុត ${money(maxOff, 'USD')} (${r2(maxPct)}%)`, `Loss of ${money(-pu, 'USD')}/unit! Max discount ${money(maxOff, 'USD')} (${r2(maxPct)}%)`)}</div>` : `<div class="note good">${L(`អាចបញ្ចុះបានច្រើនបំផុត ${money(maxOff, 'USD')} (${r2(maxPct)}%) មុនពេលខាត`, `You can discount up to ${money(maxOff, 'USD')} (${r2(maxPct)}%) before a loss`)}</div>`;
    };
    ['#cCost', '#cExtra', '#cPct', '#cDisc', '#cRound'].forEach(s => $(s).addEventListener('input', calcPrice));
    ['#dPrice', '#dCost', '#dVal', '#dType', '#dQty'].forEach(s => $(s).addEventListener('input', calcDisc));
    $('#cProd').onchange = () => { const p = S.products[$('#cProd').value]; if (p) $('#cCost').value = num(p.cost); calcPrice(); };
    $('#dProd').onchange = () => { const p = S.products[$('#dProd').value]; if (p) { $('#dPrice').value = num(p.price); $('#dCost').value = num(p.cost); } calcDisc(); };
    $$('[data-chip]').forEach(b => b.onclick = () => { $('#dVal').value = b.dataset.chip; $('#dType').value = '%'; calcDisc(); });
    $('#cApply').onclick = () => { const p = S.products[$('#cProd').value], v = r2(num($('#cApply').dataset.v)); if (!p || !isFinite(v)) return; st.update('products', p.id, { price: v, updatedAt: Date.now() }); toast(L(`តម្លៃ «${p.name}» = `, `“${p.name}” price = `) + money(v, 'USD'), 'ok'); };
    setMode('mk'); calcDisc();
  }
};
