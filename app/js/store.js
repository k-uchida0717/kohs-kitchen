// 保存のしくみ。Claude上では共有データベース、PCで直接開いたときはこのブラウザの中に保存する
(() => {
  const clone = v => JSON.parse(JSON.stringify(v));
  const listeners = new Set();
  const S = { mode: 'local', ready: false, error: '', recipes: new Map(), logs: new Map(), sample: null, assets: null, downloads: null, canWrite: true };
  const emit = () => listeners.forEach(f => f());
  let db = null, idb = null;

  const openIdb = () => new Promise((ok, ng) => {
    const q = indexedDB.open('kohs-kitchen', 1);
    q.onupgradeneeded = () => ['recipes', 'logs', 'photos'].forEach(n => q.result.createObjectStore(n, { keyPath: 'id' }));
    q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error);
  });
  const tx = (name, mode, fn) => new Promise((ok, ng) => { const t = idb.transaction(name, mode), r = fn(t.objectStore(name)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ng(t.error); });

  async function startLocal() {
    S.mode = 'local';
    try {
      idb = await openIdb();
      const [rs, ls] = await Promise.all([tx('recipes', 'readonly', s => s.getAll()), tx('logs', 'readonly', s => s.getAll())]);
      rs.forEach(r => S.recipes.set(r.id, r)); ls.forEach(l => S.logs.set(l.id, l));
    } catch (e) { S.error = 'このブラウザでは保存できません。ページを閉じると内容が消えます。'; }
    S.ready = true; emit();
  }
  async function startClaude() {
    S.mode = 'claude';
    const use = n => window.claude.use(n).catch(() => null);
    use('sample').then(v => { S.sample = v; emit(); });
    use('assets').then(v => { S.assets = v; emit(); });
    use('downloads').then(v => { S.downloads = v; });
    const slow = setTimeout(() => { if (!S.ready) { S.error = '読み込みに時間がかかっています。通信状態を確かめて、開き直してください。'; emit(); } }, 10000);
    db = await use('db');
    if (!db) { clearTimeout(slow); S.error = 'レシピの保存場所につながりません。Claudeにログインしているか確かめてください。'; S.ready = true; S.canWrite = false; return emit(); }
    const seen = {};
    for (const name of ['recipes', 'logs']) db.collection(name).onSnapshot(snap => {
      S[name].clear(); snap.docs.forEach(d => { const v = clone(d.data()); v.id = d.id; S[name].set(d.id, v); });
      seen[name] = 1;
      if (seen.recipes) { clearTimeout(slow); S.ready = true; S.error = ''; }
      emit();
    }, () => { clearTimeout(slow); S.ready = true; S.error = 'データを読み込めませんでした。開き直してください。'; emit(); });
  }

  S.on = f => listeners.add(f);
  S.start = () => (window.claude && window.claude.use ? startClaude() : startLocal());
  S.put = async (name, obj) => {
    const v = clone(obj);
    if (S.mode === 'claude') { if (!db) throw new Error('保存場所につながっていません'); await db.doc(name + '/' + v.id).set(v); }
    else if (idb) await tx(name, 'readwrite', s => s.put(v));
    S[name].set(v.id, v); emit();
  };
  S.del = async (name, id) => {
    if (S.mode === 'claude') await db.doc(name + '/' + id).delete(); else if (idb) await tx(name, 'readwrite', s => s.delete(id));
    S[name].delete(id); emit();
  };
  S.canPhoto = () => S.mode === 'local' ? !!idb : !!S.assets;
  S.putPhoto = async blob => {
    if (S.mode === 'claude') return (await S.assets.upload(blob)).id;
    const id = 'p' + Date.now().toString(36); await tx('photos', 'readwrite', s => s.put({ id, blob })); return id;
  };
  const urls = new Map();
  S.photoUrl = async id => {
    if (!id) return ''; if (S.mode === 'claude') return '/_blob/' + encodeURIComponent(id);
    if (!urls.has(id)) { const p = await tx('photos', 'readonly', s => s.get(id)); urls.set(id, p ? URL.createObjectURL(p.blob) : ''); }
    return urls.get(id);
  };
  S.delPhoto = async id => { if (!id) return; try { if (S.mode === 'claude') await S.assets.delete(id); else await tx('photos', 'readwrite', s => s.delete(id)); } catch (e) { /* 写真が先に消えていても記録の削除は続ける */ } };
  S.clone = clone;
  window.Store = S;
})();
