// ទិន្នន័យ: Firebase (ធម្មតា) ឬ Demo (បើក ?demo ក្នុង URL សម្រាប់សាកល្បង)
import { firebaseConfig } from './firebase-config.js';

export const COLS = ['products', 'orders', 'customers', 'suppliers', 'moves', 'finance', 'users', 'settings'];
export const S = {};
COLS.forEach(c => S[c] = {});
export const loaded = {};

const subs = new Set();
let pending = new Set(), emitT = null;
export const onData = f => { subs.add(f); return () => subs.delete(f); };
function emit(c) {
  pending.add(c);
  clearTimeout(emitT);
  emitT = setTimeout(() => { const ch = pending; pending = new Set(); subs.forEach(f => { try { f(ch); } catch (e) { console.error(e); } }); }, 40);
}

export const INC = n => ({ __inc: n });
export const DEL = () => ({ __del: true });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const isDemo = new URLSearchParams(location.search).has('demo');

let B = null;
let errHandler = e => console.error(e);
export const setErrorHandler = f => errHandler = f;
const guard = p => Promise.resolve(p).catch(e => { errHandler(e); throw e; });

export async function init() {
  B = isDemo ? await localBackend() : await fbBackend();
  return B;
}
export const auth = {
  onChange: cb => B.onAuth(cb),
  login: (e, p) => B.login(e, p),
  register: (e, p) => B.register(e, p),
  logout: () => B.logout(),
  reset: e => B.reset(e),
  user: () => B.currentUser()
};
export const get = (c, id) => B.get(c, id);
export const set = (c, id, d, merge) => guard(B.set(c, id, d, merge));
export const update = (c, id, d) => guard(B.update(c, id, d));
export const del = (c, id) => guard(B.del(c, id));
export const batch = ops => guard(B.batch(ops));
export async function add(c, d) { const id = newId(); set(c, id, d).catch(() => {}); return id; }

/* ដើម្បីសន្សំការអានទិន្នន័យ (ដែនកំណត់ឥតគិតថ្លៃ Firebase):
   កុម្មង់ ប្រវត្តិស្តុក និងហិរញ្ញវត្ថុ ទាញតែ WINDOW_DAYS ថ្ងៃចុងក្រោយ
   ហើយទាញប្រវត្តិទាំងអស់ តែពេលបើកទំព័រដែលត្រូវការ (របាយការណ៍ អតិថិជន ...) */
export const WINDOW_DAYS = 120;
const WINDOWED = ['orders', 'moves', 'finance'];
const full = new Set(), done = new Set();   // done = ទទួលទិន្នន័យទាំងអស់ពី Server ហើយ (មិនមែនតែពី cache)
let unsubMap = {};
const listen = (c, since) => {
  if (unsubMap[c]) { try { unsubMap[c](); } catch (e) {} }
  unsubMap[c] = B.subscribe(c, (data, fromServer) => {
    S[c] = data; loaded[c] = true;
    if (fromServer && !since) done.add(c);
    emit(c);
    // គ្មានកុម្មង់ក្នុងរយៈពេលនេះ: ទាញទាំងអស់ ដើម្បីកុំឲ្យលេខកុម្មង់ថ្មីជាន់លេខចាស់
    if (c === 'orders' && since && fromServer && !Object.keys(data).length) setTimeout(() => ensureFull('orders'), 0);
  }, e => { errHandler(e); }, since);
};
// ទិន្នន័យទាំងអស់មកដល់ហើយឬនៅ
export const ready = cols => [].concat(cols).every(c => !WINDOWED.includes(c) || done.has(c));
// អានទិន្នន័យទាំងអស់ផ្ទាល់ពី Server (សម្រាប់ Backup)។ គ្មានអ៊ីនធឺណិត = error
export const fetchAll = c => B.all(c);
export const isFull = c => !WINDOWED.includes(c) || full.has(c);
export function ensureFull(cols) { for (const c of [].concat(cols)) if (!isFull(c)) { full.add(c); listen(c, 0); } }
export function startSync(cols = COLS) {
  stopSync();
  const since = Date.now() - WINDOW_DAYS * 864e5;
  for (const c of cols) listen(c, WINDOWED.includes(c) ? since : 0);
}
export function stopSync() { Object.values(unsubMap).forEach(u => { try { u(); } catch (e) {} }); unsubMap = {}; full.clear(); done.clear(); COLS.forEach(c => { S[c] = {}; loaded[c] = false; }); }

/* ---------- Firebase ---------- */
async function fbBackend() {
  const base = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const [{ initializeApp }, A, F] = await Promise.all([
    import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const au = A.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (e) { db = F.getFirestore(app); }
  const conv = d => {
    const o = {};
    for (const k in d) {
      const v = d[k];
      if (v && typeof v === 'object' && '__inc' in v) o[k] = F.increment(v.__inc);
      else if (v && typeof v === 'object' && v.__del) o[k] = F.deleteField();
      else if (v !== undefined) o[k] = v;
    }
    return o;
  };
  return {
    onAuth: cb => A.onAuthStateChanged(au, cb),
    currentUser: () => au.currentUser,
    login: (e, p) => A.signInWithEmailAndPassword(au, e, p),
    register: async (e, p) => (await A.createUserWithEmailAndPassword(au, e, p)).user,
    logout: () => A.signOut(au),
    reset: e => A.sendPasswordResetEmail(au, e),
    get: async (c, id) => { const s = await F.getDoc(F.doc(db, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
    set: (c, id, d, merge) => F.setDoc(F.doc(db, c, id), conv(d), merge ? { merge: true } : {}),
    update: (c, id, d) => F.updateDoc(F.doc(db, c, id), conv(d)),
    del: (c, id) => F.deleteDoc(F.doc(db, c, id)),
    batch: async ops => {
      for (let i = 0; i < ops.length; i += 450) {
        const b = F.writeBatch(db);
        for (const o of ops.slice(i, i + 450)) {
          const r = F.doc(db, o.col, o.id);
          if (o.op === 'set') b.set(r, conv(o.data), o.merge ? { merge: true } : {});
          else if (o.op === 'update') b.update(r, conv(o.data));
          else b.delete(r);
        }
        await b.commit();
      }
    },
    all: async c => { const o = {}; (await F.getDocsFromServer(F.collection(db, c))).forEach(d => { o[d.id] = { id: d.id, ...d.data() }; }); return o; },
    subscribe: (c, cb, err, since) => {
      let first = true, server = false;
      return F.onSnapshot(since ? F.query(F.collection(db, c), F.where('at', '>=', since)) : F.collection(db, c), { includeMetadataChanges: true }, snap => {
        const now = server || !snap.metadata.fromCache;
        if (!first && now === server && !snap.docChanges().length) return;   // ប្តូរតែ metadata: មិនចាំបាច់គូរឡើងវិញ
        first = false; server = now;
        const o = {}; snap.forEach(d => { o[d.id] = { id: d.id, ...d.data() }; }); cb(o, server);
      }, err);
    }
  };
}

/* ---------- Demo (ក្នុងកម្មវិធីរុករកតែប៉ុណ្ណោះ) ---------- */
async function localBackend() {
  const KEY = 'shopDemoDB';
  let D = {};
  try { D = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  COLS.concat('meta').forEach(c => D[c] = D[c] || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
  const listeners = {};
  const fire = c => (listeners[c] || []).forEach(f => f(JSON.parse(JSON.stringify(D[c]))));
  const setPath = (obj, path, v) => {
    const ks = path.split('.'); let o = obj;
    ks.slice(0, -1).forEach(k => { if (typeof o[k] !== 'object' || !o[k]) o[k] = {}; o = o[k]; });
    const last = ks[ks.length - 1];
    if (v && typeof v === 'object' && '__inc' in v) o[last] = (Number(o[last]) || 0) + v.__inc;
    else if (v && typeof v === 'object' && v.__del) delete o[last];
    else o[last] = v;
  };
  const apply = (o) => {
    const doc = D[o.col][o.id];
    if (o.op === 'delete') { delete D[o.col][o.id]; return; }
    if (o.op === 'set' && !o.merge) { D[o.col][o.id] = { id: o.id }; }
    else if (!doc) { if (o.op === 'update') throw new Error('not-found'); D[o.col][o.id] = { id: o.id }; }
    const t = D[o.col][o.id];
    for (const k in o.data) { if (o.op === 'set') { const v = o.data[k]; if (v && typeof v === 'object' && '__inc' in v) t[k] = (Number(t[k]) || 0) + v.__inc; else t[k] = v; } else setPath(t, k, o.data[k]); }
  };
  const run = ops => { ops.forEach(apply); save(); [...new Set(ops.map(o => o.col))].forEach(c => setTimeout(() => fire(c), 0)); return Promise.resolve(); };
  if (!Object.keys(D.products).length) {
    const { seedDemo } = await import('./demo.js');
    seedDemo(D); save();
  }
  const user = { uid: 'demo-owner', email: 'owner@demo.shop', displayName: 'សុខា' };
  return {
    onAuth: cb => { setTimeout(() => cb(user), 0); return () => {}; },
    currentUser: () => user,
    login: async () => user, register: async () => user, logout: async () => { localStorage.removeItem(KEY); location.reload(); }, reset: async () => {},
    get: async (c, id) => D[c] && D[c][id] ? JSON.parse(JSON.stringify(D[c][id])) : null,
    set: (c, id, d, merge) => run([{ op: 'set', col: c, id, data: d, merge }]),
    update: (c, id, d) => run([{ op: 'update', col: c, id, data: d }]),
    del: (c, id) => run([{ op: 'delete', col: c, id }]),
    batch: ops => run(ops),
    all: async c => JSON.parse(JSON.stringify(D[c])),
    subscribe: (c, cb, err, since) => {
      const f = data => { if (!since) return cb(data, true); const o = {}; for (const k in data) if ((data[k].at || 0) >= since) o[k] = data[k]; cb(o, true); };
      (listeners[c] = listeners[c] || []).push(f); setTimeout(() => f(JSON.parse(JSON.stringify(D[c]))), 0);
      return () => { listeners[c] = listeners[c].filter(x => x !== f); };
    }
  };
}
