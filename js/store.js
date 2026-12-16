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

let unsubs = [];
export function startSync(cols = COLS) {
  stopSync();
  for (const c of cols) {
    unsubs.push(B.subscribe(c, data => { S[c] = data; loaded[c] = true; emit(c); }, e => { errHandler(e); }));
  }
}
export function stopSync() { unsubs.forEach(u => { try { u(); } catch (e) {} }); unsubs = []; COLS.forEach(c => { S[c] = {}; loaded[c] = false; }); }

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
    subscribe: (c, cb, err) => F.onSnapshot(F.collection(db, c), snap => {
      const o = {}; snap.forEach(d => { o[d.id] = { id: d.id, ...d.data() }; }); cb(o);
    }, err)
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
    subscribe: (c, cb) => { (listeners[c] = listeners[c] || []).push(cb); setTimeout(() => cb(JSON.parse(JSON.stringify(D[c]))), 0); return () => { listeners[c] = listeners[c].filter(f => f !== cb); }; }
  };
}
