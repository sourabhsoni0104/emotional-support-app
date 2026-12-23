// One small interface over two backends:
//   watch(path, cb) -> stop()   cb receives [{ key, ...value }] now and on change
//   push / update / remove / get / set, all returning promises
// Paths match the original database layout, so existing data keeps working.
import { firebaseConfig } from './config.js';
import { isConfigured } from './logic.js';

const PREFIX = 'support:';
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1';

export class LocalStore {
  constructor(storage = globalThis.localStorage) {
    this.kind = 'local';
    this.storage = storage;
    this.watchers = new Set();
    globalThis.addEventListener?.('storage', (e) => {
      if (e.key?.startsWith(PREFIX)) this.#notify(e.key.slice(PREFIX.length));
    });
  }
  #read(path) {
    try { return JSON.parse(this.storage.getItem(PREFIX + path)); } catch { return null; }
  }
  #write(path, value) {
    try {
      this.storage.setItem(PREFIX + path, JSON.stringify(value));
    } catch {
      throw new Error('This browser is out of storage space. Delete an old voice note and try again.');
    }
    this.#notify(path);
  }
  #rows(path) {
    return Object.entries(this.#read(path) ?? {}).map(([key, v]) => ({ key, ...v }));
  }
  #notify(path) {
    for (const w of this.watchers) if (w.path === path) w.cb(this.#rows(path));
  }
  watch(path, cb) {
    const w = { path, cb };
    this.watchers.add(w);
    cb(this.#rows(path));
    return () => this.watchers.delete(w);
  }
  async push(path, value) {
    const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    this.#write(path, { ...this.#read(path), [key]: value });
    return key;
  }
  async update(path, key, patch) {
    const all = this.#read(path) ?? {};
    if (!all[key]) throw new Error('That item no longer exists.');
    this.#write(path, { ...all, [key]: { ...all[key], ...patch } });
  }
  async remove(path, key) {
    const all = this.#read(path) ?? {};
    delete all[key];
    this.#write(path, all);
  }
  async get(path) { return this.#read(path); }
  async set(path, value) { this.#write(path, value); }
}

class FirebaseStore {
  constructor(db, api) {
    this.kind = 'cloud';
    this.db = db;
    this.api = api;
  }
  watch(path, cb, onError = console.error) {
    return this.api.onValue(this.api.ref(this.db, path), (snap) => {
      const rows = [];
      snap.forEach((c) => { rows.push({ key: c.key, ...c.val() }); });
      cb(rows);
    }, onError);
  }
  async push(path, value) { return (await this.api.push(this.api.ref(this.db, path), value)).key; }
  update(path, key, patch) { return this.api.update(this.api.ref(this.db, `${path}/${key}`), patch); }
  remove(path, key) { return this.api.remove(this.api.ref(this.db, `${path}/${key}`)); }
  async get(path) { return (await this.api.get(this.api.ref(this.db, path))).val(); }
  set(path, value) { return this.api.set(this.api.ref(this.db, path), value); }
}

/**
 * Opens the store. In cloud mode `askSignIn(tryLogin)` must show a form, call
 * tryLogin(email, password) until it resolves, then resolve itself.
 */
export async function openStore(askSignIn) {
  if (!isConfigured(firebaseConfig)) return new LocalStore();
  const [app, auth, database] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-database.js`),
  ]);
  const instance = app.initializeApp(firebaseConfig);
  const session = auth.getAuth(instance);
  await session.authStateReady();
  if (!session.currentUser) {
    await askSignIn((email, password) => auth.signInWithEmailAndPassword(session, email, password));
  }
  const store = new FirebaseStore(database.getDatabase(instance), database);
  store.role = await store.get(`members/${session.currentUser.uid}`).catch(() => null);
  store.signOut = () => auth.signOut(session);
  return store;
}
