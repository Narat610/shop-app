// ទិន្នន័យគំរូ សម្រាប់របៀប Demo (?demo) ប៉ុណ្ណោះ
export function seedDemo(D) {
  const now = Date.now(), DAY = 864e5;
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const pick = a => a[Math.floor(rnd() * a.length)];
  D.meta.owner = { id: 'owner', uid: 'demo-owner', at: now - 90 * DAY };
  D.settings.shop = { id: 'shop', name: 'ហាងគំរូ Demo', rate: 4100, currency: 'USD', lowDefault: 5, notifyLow: true, notifyOut: true, notifyOrders: true,
    warehouses: [{ id: 'main', name: 'ហាង' }, { id: 'home', name: 'ឃ្លាំងផ្ទះ' }], accounts: ['សាច់ប្រាក់', 'ABA', 'ACLEDA'],
    channels: ['Facebook', 'TikTok', 'Telegram', 'ហាងផ្ទាល់'], categories: ['ទូរស័ព្ទ', 'កាស/សំឡេង', 'សាកថ្ម/Power bank', 'ខ្សែសាក', 'នាឡិកាឆ្លាត', 'កុំព្យូទ័រ', 'គ្រឿងបន្លាស់', 'ផ្សេងៗ'], opening: { 'សាច់ប្រាក់': 300, ABA: 1200, ACLEDA: 500 } };
  D.users['demo-owner'] = { id: 'demo-owner', name: 'សុខា', email: 'owner@demo.shop', role: 'owner', at: now - 90 * DAY };
  D.users.u2 = { id: 'u2', name: 'ដារ៉ា', email: 'dara@demo.shop', role: 'staff', at: now - 60 * DAY };
  D.users.u3 = { id: 'u3', name: 'ស្រីនិច', email: 'srey@demo.shop', role: 'manager', at: now - 50 * DAY };
  D.users.u4 = { id: 'u4', name: 'វិចិត្រ', email: 'vichet@demo.shop', role: 'pending', at: now - DAY };
  const sup = [['s1', 'Phnom Penh Mobile Wholesale', '012 888 999', 'កាស ខ្សែសាក'], ['s2', 'Shenzhen Direct', '+86 138 0000', 'Power bank នាឡិកាឆ្លាត'], ['s3', 'Mega Computer', '023 456 789', 'Keyboard Mouse']];
  sup.forEach(s => D.suppliers[s[0]] = { id: s[0], name: s[1], phone: s[2], items: s[3], createdAt: now - 80 * DAY });
  const P = [
    ['p1', 'កាស Bluetooth TWS Pro', 'HP-001', 'កាស/សំឡេង', 6, 12, { main: 2, home: 0 }, 's1', true],
    ['p2', 'ក្បាលសាក 20W USB-C', 'CH-020', 'សាកថ្ម/Power bank', 3.5, 7, { main: 3, home: 0 }, 's1'],
    ['p3', 'Power bank 20000mAh', 'PB-200', 'សាកថ្ម/Power bank', 9, 16, { main: 6, home: 10 }, 's2', true],
    ['p4', 'នាឡិកាឆ្លាត T500', 'SW-500', 'នាឡិកាឆ្លាត', 8, 18, { main: 0, home: 0 }, 's2'],
    ['p5', 'ខ្សែសាក Type-C 1m', 'CB-100', 'ខ្សែសាក', 0.9, 3, { main: 45, home: 60 }, 's1', true],
    ['p6', 'ខ្សែសាក Lightning 1m', 'CB-200', 'ខ្សែសាក', 1.1, 3.5, { main: 30, home: 20 }, 's1'],
    ['p7', 'Gaming Mouse RGB', 'MS-001', 'កុំព្យូទ័រ', 5, 11, { main: 12, home: 0 }, 's3'],
    ['p8', 'Mechanical Keyboard', 'KB-001', 'កុំព្យូទ័រ', 18, 32, { main: 8, home: 0 }, 's3'],
    ['p9', 'Gaming Headphone RGB', 'GH-001', 'កាស/សំឡេង', 12, 24, { main: 5, home: 0 }, 's3'],
    ['p10', 'ឧបករណ៍បំពងសំឡេង Mini', 'SP-010', 'កាស/សំឡេង', 7, 15, { main: 14, home: 6 }, 's2'],
    ['p11', 'កញ្ចក់ការពារអេក្រង់', 'GL-001', 'គ្រឿងបន្លាស់', 0.5, 2.5, { main: 80, home: 100 }, 's1'],
    ['p12', 'ស្រោមទូរស័ព្ទ Silicone', 'CS-001', 'គ្រឿងបន្លាស់', 0.8, 3, { main: 40, home: 0 }, 's1'],
    ['p13', 'iPhone 13 128GB (មួយទឹក)', 'IP-13', 'ទូរស័ព្ទ', 380, 455, { main: 3, home: 0 }, ''],
    ['p14', 'Samsung A15', 'SA-A15', 'ទូរស័ព្ទ', 125, 155, { main: 6, home: 0 }, '']
  ];
  P.forEach(p => D.products[p[0]] = { id: p[0], name: p[1], sku: p[2], cat: p[3], cost: p[4], price: p[5], stock: p[6], supplierId: p[7], popular: !!p[8], min: '', desc: '', img: '', createdAt: now - (p[0] === 'p14' ? 3 : 70) * DAY });
  const names = ['សុខ ដារ៉ា', 'ចាន់ ថា', 'គីម ស្រីនិច', 'ហេង រដ្ឋា', 'វ៉ាន់ សុភ័ក្រ', 'លី ម៉េង', 'ស៊ុន ពិសី', 'ម៉ៅ សុខលី', 'ឈឹម វណ្ណា', 'ពៅ ចន្ទា', 'កែវ សុផល', 'នួន រតនា'];
  names.forEach((n, i) => D.customers['c' + i] = { id: 'c' + i, name: n, phone: '0' + (10 + i) + ' ' + (100 + i * 37) + ' ' + (200 + i * 53), addr: pick(['ភ្នំពេញ ខណ្ឌទួលគោក', 'ភ្នំពេញ ខណ្ឌចំការមន', 'សៀមរាប', 'បាត់ដំបង', 'កំពង់ចាម', 'តាកែវ']), createdAt: now - (60 - i * 4) * DAY });
  const chs = ['Facebook', 'Facebook', 'TikTok', 'TikTok', 'Telegram', 'ហាងផ្ទាល់'], sellers = ['សុខា', 'ដារ៉ា', 'ស្រីនិច'];
  for (let i = 0; i < 110; i++) {
    const age = i < 70 ? Math.floor(rnd() * 75) : 130 + Math.floor(rnd() * 90), at = now - age * DAY - Math.floor(rnd() * 10) * 3600e3;
    const ci = Math.floor(Math.pow(rnd(), 1.6) * names.length), items = [];
    const n = 1 + Math.floor(rnd() * 2.4);
    for (let k = 0; k < n; k++) { const p = P[Math.floor(Math.pow(rnd(), 1.3) * P.length)]; if (items.find(x => x.pid === p[0])) continue; items.push({ pid: p[0], name: p[1], sku: p[2], qty: 1 + Math.floor(rnd() * (p[5] < 5 ? 4 : 1.5)), price: p[5], cost: p[4], wh: 'main' }); }
    const st = age > 6 ? (rnd() < 0.08 ? 'cancelled' : rnd() < 0.05 ? 'returned' : 'completed') : pick(['pending', 'packing', 'shipping', 'completed', 'completed']);
    const pay = pick(['ABA', 'ABA', 'ACLEDA', 'COD', 'សាច់ប្រាក់']);
    D.orders['o' + i] = { id: 'o' + i, no: 1001 + i, at, customerId: 'c' + ci, customer: { name: names[ci], phone: D.customers['c' + ci].phone, addr: D.customers['c' + ci].addr }, channel: pick(chs), payAcc: pay, paid: st === 'completed' || (pay !== 'COD' && st !== 'cancelled'), status: st, items, discType: rnd() < 0.25 ? '%' : '$', discVal: rnd() < 0.3 ? 5 : 0, shipFee: rnd() < 0.6 ? 1.5 : 0, shipCost: 1.5, packCost: 0.3, by: pick(sellers), history: [{ s: st, at, by: 'សុខា' }] };
  }
  const fin = [['ads', 25], ['ads', 40], ['ads', 30], ['packing', 18], ['shipping', 12], ['rent', 150], ['utility', 35], ['ads', 50]];
  fin.forEach((f, i) => D.finance['f' + i] = { id: 'f' + i, type: 'expense', cat: f[0], amount: f[1], account: pick(['ABA', 'សាច់ប្រាក់']), note: f[0] === 'ads' ? 'Boost post' : '', at: now - (i * 8 + 1) * DAY, by: 'សុខា' });
  D.finance.fi = { id: 'fi', type: 'income', cat: 'other', amount: 20, account: 'សាច់ប្រាក់', note: 'ជួសជុលទូរស័ព្ទ', at: now - 5 * DAY, by: 'ដារ៉ា' };
  [['p3', 'in', 10, 'home', 9, 's2'], ['p5', 'in', 50, 'home', 0.9, 's1'], ['p1', 'damaged', 1, 'main'], ['p11', 'transfer', 20, 'home']].forEach((m, i) => {
    D.moves['m' + i] = { id: 'm' + i, pid: m[0], pname: D.products[m[0]].name, type: m[1], qty: m[2], wh: m[3], cost: m[4], supplierId: m[5], toWh: m[1] === 'transfer' ? 'main' : undefined, by: 'សុខា', at: now - (i * 6 + 2) * DAY, note: '' };
  });
}
