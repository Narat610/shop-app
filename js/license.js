// License: ពិនិត្យ Key ជាមួយ Server និងប្រាប់ថាហាងនេះប្រើកញ្ចប់ណា (មុខងារនៃកញ្ចប់នៅក្នុង plan.js)
const API = 'https://license-server.shop-license-server168.workers.dev/activate';
const DAY = 864e5;
const RECHECK = 7 * DAY;   // កម្មវិធីបើកចោលយូរ៖ ពិនិត្យឡើងវិញក្រោយ ៧ ថ្ងៃ
const GRACE = 14 * DAY;    // គ្មានអ៊ីនធឺណិត៖ ប្រើបន្តបានរហូតដល់ ១៤ ថ្ងៃ
// មានតែចម្លើយទាំង ៤ នេះទេ ដែលបញ្ឈប់កម្មវិធី។ កំហុសផ្សេងទៀតចាត់ទុកជាបញ្ហាបណ្តាញ
const REJECT = ['invalid license key', 'license suspended', 'device limit reached', 'transfer limit reached'];

const params = new URLSearchParams(location.search);
const demo = params.has('demo');
const TIERS = ['STD', 'BUS', 'PRO'];
// សាកល្បង: ?demo&plan=basic | standard | pro (ឬ STD | BUS | PRO)
const ALIAS = { basic: 'STD', standard: 'BUS', pro: 'PRO' };
const asked = params.get('plan') || params.get('demo') || '';
const demoTier = ALIAS[asked.toLowerCase()] || (TIERS.includes(asked.toUpperCase()) ? asked.toUpperCase() : 'PRO');

export function read() {
  try { return JSON.parse(localStorage.getItem('license')) || {}; } catch (e) { return {}; }
}
const write = d => localStorage.setItem('license', JSON.stringify(d));

function deviceId() {
  let id = localStorage.getItem('deviceId');
  if (!id) {
    id = 'dev-' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('deviceId', id);
  }
  return id;
}

export const tier = () => (demo ? demoTier : read().tier);
const valid = l => !!(l.key && l.tier && !l.blocked);
// checkedAt នៅអនាគត = នាឡិកាត្រូវបានកែ ដូច្នេះត្រូវពិនិត្យឡើងវិញ
const age = l => { const a = Date.now() - (Number(l.checkedAt) || 0); return a < -DAY ? Infinity : a; };

// លទ្ធផល: 'ok' | 'network' | សារបដិសេធពី Server
export async function verify(key) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 10000);
  let res, data;
  try {
    res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, deviceId: deviceId() }), signal: ctl.signal });
    data = await res.json();
  } catch (e) { return 'network'; }
  finally { clearTimeout(timer); }
  if (res.ok && TIERS.includes(data.tier)) { write({ key, tier: data.tier, checkedAt: Date.now() }); return 'ok'; }
  return REJECT.includes(data && data.error) ? data.error : 'network';
}

const toActivate = why => location.replace('activate.html' + (why ? '?why=' + why : ''));

async function recheck() {
  const before = read(), r = await verify(before.key);
  if (r === 'ok') { if (read().tier !== before.tier) location.reload(); return true; }
  if (r === 'network') return false;
  write({ key: before.key, blocked: r });
  toActivate();
  return false;
}

// ហៅមុនបើកកម្មវិធី។ false = កំពុងបញ្ជូនទៅទំព័រ Activate
export async function gate() {
  if (demo) return true;
  const l = read();
  if (!valid(l)) { toActivate(); return false; }
  if (age(l) > GRACE) {
    if (!await recheck()) { if (valid(read())) toActivate('offline'); return false; }
  } else recheck();
  setInterval(() => {
    const a = age(read());
    if (a > RECHECK) recheck().then(ok => { if (!ok && a > GRACE && valid(read())) toActivate('offline'); });
  }, 36e5);
  return true;
}
