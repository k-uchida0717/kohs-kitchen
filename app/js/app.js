// 画面のまとめ役
(() => {
  const S = window.Store, A = window.KohArt, AI = window.AI;
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)], view = $('#view');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('koh:' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { v == null ? localStorage.removeItem('koh:' + k) : localStorage.setItem('koh:' + k, JSON.stringify(v)); } catch (e) { /* 保存できない環境でも動かす */ } } };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const jp = s => String(s || '').replace(/^(\d+)-0?(\d+)-0?(\d+).*/, '$1年$2月$3日');
  const on = c => { const n = parseInt(String(c).slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) < 140 ? '#ffffff' : '#1b1720'; };
  const tint = c => { const r = document.documentElement.style; r.setProperty('--c', c); r.setProperty('--on', on(c)); };
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  let tt; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3200); };
  const I = { arrow: '<svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h32M25 3l10 9-10 9"/></svg>', x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>' };
  const star = f => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
  const stars = n => `<span class="stars" role="img" aria-label="5点中${n}点">${[1, 2, 3, 4, 5].map(i => star(i <= n)).join('')}</span>`;
  /* 料理集（読み取り専用）に、自分で直した版・追加した料理を重ねる */
  const L = window.Library, LIB = new Map(L.build(window.KOH_LIBRARY || '').map(r => [r.id, r])), SEED = new Map((window.KOH_SEED || []).map(r => [r.id, r]));
  const base = id => LIB.get(id) || (S.mode === 'local' ? SEED.get(id) : undefined);
  const get = id => { const o = S.recipes.get(id); return o ? (o.hidden || o.pref ? undefined : o) : base(id); };
  const mine = r => !LIB.has(r.id), fresh = r => !!r.added && Date.now() - Date.parse(r.added) < 45 * 864e5;
  const recipes = () => {
    const own = [...S.recipes.values()].filter(r => !r.hidden && !r.pref), rest = [...(S.mode === 'local' ? SEED.values() : []), ...LIB.values()].filter(r => !S.recipes.has(r.id)), day = today();
    return [...own, ...rest].map(r => [mine(r) ? 0 : 1, mine(r) ? (r.order ?? -1) : L.hash(day + r.id), r]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || String(b[2].updatedAt || '').localeCompare(String(a[2].updatedAt || ''))).map(x => x[2]);
  };
  // お気に入り・手持ちの食材・使わない食材は、レシピと同じ場所に1件だけ保存する
  const pref = () => ({ fav: [], have: [], avoid: [], ...(S.recipes.get('koh-prefs') || {}) });
  const setPref = p => { const v = { ...pref(), ...p, id: 'koh-prefs', pref: 1 }; S.recipes.set(v.id, v); return S.put('recipes', v).catch(() => toast('設定を保存できませんでした')); };
  const isFav = id => pref().fav.includes(id);
  const logs = () => [...S.logs.values()].sort((a, b) => String(b.id).localeCompare(String(a.id)));
  const sv = r => `--cc:${r.color};--co:${on(r.color)}`;

  // 分量の表示
  const FR = [[.1, '1/10'], [.125, '1/8'], [.167, '1/6'], [.2, '1/5'], [.25, '1/4'], [.333, '1/3'], [.5, '1/2'], [.667, '2/3'], [.75, '3/4']];
  function qty(i, k = 1) {
    if (i.q == null) return esc(i.u); const v = i.q * k; let t;
    if (/^(g|ml|cc)$/i.test(i.u)) t = String(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
    else { const w = Math.floor(v + .02), f = v - w, h = FR.map(x => [Math.abs(x[0] - f), x[1]]).sort((a, b) => a[0] - b[0]).find(x => x[0] < .035); t = f < .04 ? String(w) : h ? (w ? w + 'と' : '') + h[1] : String(Math.round(v * 10) / 10); }
    return /^(小さじ|大さじ|カップ)$/.test(i.u) ? esc(i.u) + t : t + esc(i.u);
  }
  const doing = d => { const L = String(d || '').split('\n').filter(x => x.trim()); return L.length > 1 ? `<ol class="do">${L.map((x, i) => `<li><b>${i + 1}</b><span>${esc(x.replace(/^\s*\d+[.．、)]\s*/, ''))}</span></li>`).join('')}</ol>` : `<p>${esc(L[0] || '')}</p>`; };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

  function dialog(html, act) { const d = $('#dlg'); d.innerHTML = html; d.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { d.close(); act && act(b.dataset.v); } else if (e.target === d) d.close(); }; d.showModal(); }
  const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(e && e.message ? '保存できませんでした。通信状態を確かめてください。' : AI.say(e)); } };

  /* ---------- ホーム ---------- */
  let F = { q: '', cat: '', genre: '', on: [] }, shownN = 24, homeY = null, lastHits = [];
  const CATS = ['主菜', '副菜', 'サラダ', '汁もの', 'ごはん', '麺・粉もの', '鍋', 'パン', 'おやつ'], GEN = [['和', '和食'], ['洋', '洋食'], ['中', '中華'], ['韓', '韓国'], ['アジア・中南米', 'アジア・中南米']];
  const COMMON = ['鶏もも肉', '豚肉', '牛肉', 'ひき肉', '鮭', '卵', '豆腐', '玉ねぎ', 'じゃがいも', 'にんじん', 'キャベツ', '大根', 'なす', 'トマト', 'もやし', 'ツナ缶', 'うどん', 'ごはん'];
  // 使わない食材のまとまり。食材データの分類と名前で判定する
  const AVOID = {
    きのこ: f => f.g === '茸', 卵: f => f.g === '卵' || /マヨネーズ|カステラ|ホットケーキ/.test(f.n),
    乳製品: f => f.g === '乳' || /ホワイトソース|ルウ|チョコレート|カステラ|食パン|ロールパン|バンズ|マフィン|ビスケット|ホットケーキ|パイシート|デミグラス/.test(f.n),
    小麦: f => /薄力粉|強力粉|パン|天ぷら粉|お好み焼き粉|ホットケーキ|バゲット|バンズ|マフィン|トルティーヤ|スパゲッティ|ペンネ|マカロニ|うどん|そうめん|そば|中華|の皮|パイシート|ビスケット|カステラ|ルウ|ホワイトソース|デミグラス|天かす/.test(f.n),
    'えび・かに': f => /えび|かに|シーフード|トムヤム/.test(f.n), ナッツ: f => f.g === '実' && !/ごま/.test(f.n), 豚肉: f => /^豚|スペアリブ|ベーコン|ウインナー|ハム$|チャーシュー|スパム|合いびき/.test(f.n), 牛肉: f => /^牛[^乳]|合いびき/.test(f.n), 生の魚: null
  };
  // 「からあげ」で「から揚げ」も見つかるように、よく使う漢字をかなにそろえる
  const KANA = { 唐: 'から', 揚: 'あ', 焼: 'や', 炒: 'いた', 煮: 'に', 丼: 'どん', 鍋: 'なべ', 汁: 'しる', 巻: 'ま', 飯: 'めし', 卵: 'たまご', 蒸: 'む', 漬: 'づ', 餅: 'もち', 寿司: 'すし', 餃子: 'ぎょうざ', 味噌: 'みそ', 麻婆: 'まーぼー' }, KRE = new RegExp(Object.keys(KANA).sort((a, b) => b.length - a.length).join('|'), 'g'), key = t => L.norm(t).replace(KRE, m => KANA[m]);
  const IDX = new WeakMap();
  const index = r => {
    let x = IDX.get(r); if (x) return x; const it = (r.groups || []).flatMap(g => g.items), fs = it.map(i => L.foodOf(i.n)), foods = [...new Set(fs.filter(Boolean))];
    x = { foods, names: new Set(foods.map(f => f.n)), need: [...new Set(it.map((i, k) => fs[k] ? (fs[k].pantry || fs[k].g === '水' ? '' : fs[k].n) : i.n).filter(Boolean))], text: key([r.title, r.short, r.tags, r.genre, r.cat, it.map(i => i.n), foods.map(f => f.al)].flat(2).join(' ')), raw: /刺身用/.test(JSON.stringify([r.groups, r.steps, r.safety])) };
    IDX.set(r, x); return x;
  };
  function search() {
    const p = pref(), terms = p.have.map(t => ({ f: new Set(L.find(t).map(f => f.n)), n: L.norm(t) })), cover = (t, n) => t.f.has(n) || (!t.f.size && L.norm(n).includes(t.n));
    const words = F.q.split(/[\s、,]+/).map(w => ({ n: key(w), f: L.find(w) })).filter(w => w.n), avoid = p.avoid.map(a => a === '生の魚' ? x => x.raw : AVOID[a] ? x => x.foods.some(AVOID[a]) : (f => x => f.some(y => x.names.has(y.n)) || x.text.includes(key(a)))(L.find(a)));
    const out = []; recipes().forEach((r, o) => {
      if (F.cat && r.cat !== F.cat && !(r.tags || []).includes(F.cat)) return; if (F.genre && r.genre !== F.genre) return;
      if (F.on.includes('fast') && !(r.time && r.time <= 15)) return; if (F.on.includes('fav') && !p.fav.includes(r.id)) return; if (F.on.includes('mine') && !S.recipes.has(r.id) && !mine(r)) return; if (F.on.includes('new') && !fresh(r)) return;
      const x = index(r); if (avoid.some(f => f(x))) return; if (!words.every(w => x.text.includes(w.n) || w.f.some(f => x.names.has(f.n)))) return;
      if (!terms.length) return out.push({ r, o, hit: 0, miss: [] });
      const names = [...x.names, ...x.need], hit = terms.filter(t => names.some(n => cover(t, n))).length; if (hit) out.push({ r, o, hit, miss: x.need.filter(n => !terms.some(t => cover(t, n))) });
    });
    return terms.length ? out.sort((a, b) => b.hit - a.hit || a.miss.length - b.miss.length || a.o - b.o) : out;
  }
  const cardOf = ({ r, miss }, have) => `<a class="card" style="${sv(r)}" href="#r-${esc(r.id)}">${A.dish(r)}<h3>${esc(r.title)}</h3><p>${isFav(r.id) ? `<span class="fv">${star(1)}</span>` : ''}${esc(r.time || '-')}分${made(r.id) ? `・${made(r.id)}回つくった` : ''}${fresh(r) ? '・新しい料理' : ''}</p>${have ? `<p class="ms">${miss.length ? `あと${miss.length}つ：${esc(miss.slice(0, 3).join('、'))}${miss.length > 3 ? ' ほか' : ''}` : '家にある材料で作れます'}</p>` : ''}</a>`;
  function home() {
    const rs = recipes(), feat = [...rs.filter(mine).slice(0, 2), ...rs.filter(r => !mine(r) && /主菜|ごはん|麺/.test(r.cat))].slice(0, 6), hidden = [...S.recipes.values()].filter(r => r.hidden);
    view.innerHTML = `<section class="stage" aria-label="今日のおすすめ"><div class="reel" tabindex="0">${feat.map((r, i) => `<article class="slide" data-i="${i}"><div><h${i ? 2 : 1} style="font-size:clamp(28px,3.6vw,50px)">${esc(r.title)}</h${i ? 2 : 1}><p class="lead">${esc(r.lead)}</p><div class="facts"><span><b>${esc(r.time || '-')}</b>分</span>${r.nutrition && r.nutrition.kcal ? `<span><b>${esc(Math.round(r.nutrition.kcal).toLocaleString())}</b>kcal</span>` : ''}</div><div class="row"><a class="btn" href="#cook-${esc(r.id)}">つくる</a><a class="btn line" href="#r-${esc(r.id)}">レシピを見る</a></div></div><a class="plate" href="#r-${esc(r.id)}" aria-label="${esc(r.title)}を見る">${A.dish(r)}</a></article>`).join('')}</div>
      <div class="dots"><button class="ar" data-d="-1" aria-label="前の料理"><svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M37 12H5M15 3 5 12l10 9"/></svg></button>${feat.map((r, i) => `<button data-to="${i}" aria-label="${esc(r.title)}"><i></i></button>`).join('')}<button class="ar" data-d="1" aria-label="次の料理">${I.arrow}</button></div></section>
      <section class="finder" id="finder"><div class="w"><h2>家にあるもの、なに？</h2><p>食材を入れると、全${rs.length.toLocaleString()}品から、足りないものが少ない順に並べます。</p>
        <div class="ask"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="食材や料理名（例：なす 豚肉）" aria-label="食材や料理名を入れる" value="${esc(F.q)}"><button class="btn" id="put">食材に追加</button></div>
        <div class="sug" id="sug"></div><div class="have" id="have"></div>
        <div class="row tools"><button class="btn sm line" id="snap" hidden>冷蔵庫の写真から入れる</button><button class="btn sm line" id="idea" hidden>この食材で新しい料理を考える</button><button class="btn sm line" id="avo"></button><input type="file" id="sf" accept="image/*" multiple hidden></div></div></section>
      <section class="sec w" id="results"><div class="hd"><div><h2 id="cnt" aria-live="polite"></h2><p id="sub"></p></div><button class="btn" id="omk">おまかせで1品</button></div><div class="chips" id="cats"></div><div class="chips" id="more1"></div><div class="grid" id="list"></div><div class="row" style="justify-content:center;margin-top:36px"><button class="btn line" id="mr">もっと見る</button></div></section>
      ${logs().length ? `<section class="sec w" style="padding-top:0"><div class="hd"><h2>つくった記録</h2><a class="back" href="#log">すべて見る</a></div><div class="photos">${logs().slice(0, 4).map(shot).join('')}</div></section>` : ''}
      <section class="addband sec"><div class="w"><div><h2 style="font-size:clamp(26px,3.6vw,40px)">気になるレシピ、スクショで貼るだけ。</h2><p>苦手な食材があれば、別の食材への置き換えまで考えます。</p><div class="row"><a class="btn" href="#add">レシピを追加</a><button class="btn line" id="backup">バックアップ</button>${hidden.length ? `<button class="btn line" id="unhide">隠した料理を戻す（${hidden.length}）</button>` : ''}</div></div>
      <svg class="phone" viewBox="0 0 150 250" aria-hidden="true"><rect x="4" y="4" width="142" height="242" rx="24" fill="#1b1720"/><rect x="13" y="13" width="124" height="224" rx="16" fill="#fff"/><circle cx="75" cy="76" r="42" fill="#2446c8"/><circle cx="75" cy="76" r="36" fill="#fff"/><path d="M48 78c2-30 52-32 54 0s-52 28-54 0z" fill="#ffc21f"/><path d="M66 60c16-8 30 8 24 22s-28 10-24-22z" fill="#ff7f9c"/><g fill="#1b1720"><rect x="28" y="136" width="94" height="11" rx="5"/><rect x="28" y="158" width="70" height="7" rx="3"/><rect x="28" y="174" width="84" height="7" rx="3"/><rect x="28" y="190" width="60" height="7" rx="3"/></g></svg></div></section>`;
    const reel = $('.reel'), sl = $$('.slide'), dots = $$('.dots [data-to]'); let cur = -1, tick = 0;
    const roll = () => { tick = 0; const w = reel.clientWidth || 1, p = reel.scrollLeft / w; sl.forEach((s, i) => $('.dish', s).style.setProperty('--r', ((i - p) * 200).toFixed(1) + 'deg')); const n = Math.min(feat.length - 1, Math.max(0, Math.round(p))); if (n !== cur) { cur = n; tint(feat[n].color); dots.forEach((d, i) => i === n ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')); } };
    reel.onscroll = () => { if (!tick) tick = requestAnimationFrame(roll); }; roll();
    const go = n => reel.scrollTo({ left: ((n + feat.length) % feat.length) * reel.clientWidth, behavior: 'smooth' });
    $('.dots').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.to ? +b.dataset.to : cur + +b.dataset.d); };
    reel.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(cur + (e.key === 'ArrowRight' ? 1 : -1)); } };

    const chip = (k, v, t, p) => `<button class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="${!!p}">${esc(t)}</button>`, q = $('#q');
    const list = () => {
      const p = pref(), hits = lastHits = search(), full = p.have.length ? hits.filter(h => !h.miss.length).length : 0, both = p.have.length > 1 ? hits.filter(h => h.hit === p.have.length).length : 0;
      $('#cnt').textContent = hits.length ? `${hits.length.toLocaleString()}品` : '見つかりませんでした';
      $('#sub').textContent = !hits.length || F.q ? '' : p.have.length ? [both ? `入れた食材を全部使う料理は${both}品。` : '', full ? `買い足しなしで作れる料理は${full}品。` : ''].join('') + '油や塩などの基本調味料は、家にあるものとしています。' : '並び順は毎日変わります。';
      $('#cats').innerHTML = chip('cat', '', 'すべて', !F.cat) + CATS.map(c => chip('cat', c, c, c === F.cat)).join('');
      $('#more1').innerHTML = [['fast', '15分以内'], ['fav', 'お気に入り'], ['mine', '自分で追加・変更'], ...(rs.some(fresh) ? [['new', '新しい料理']] : [])].map(x => chip('on', x[0], x[1], F.on.includes(x[0]))).join('') + GEN.map(g => chip('genre', g[0], g[1], g[0] === F.genre)).join('');
      $('#list').innerHTML = hits.slice(0, shownN).map(h => cardOf(h, p.have.length)).join('') || `<div class="empty" style="grid-column:1/-1"><h3>条件をゆるめてみましょう</h3><p>しぼり込みや「使わない食材」を外すと、見つかりやすくなります。</p><button class="btn" id="rst">条件をリセット</button></div>`;
      const rst = $('#rst'); if (rst) rst.onclick = () => { F = { q: '', cat: '', genre: '', on: [] }; q.value = ''; setPref({ have: [], avoid: [] }); paint(); };
      $('#mr').hidden = hits.length <= shownN; $('#omk').hidden = !hits.length;
    };
    const paint = () => {
      const p = pref(), w = q.value.trim(), s = w ? L.suggest(w.split(/[\s、,]+/).pop()).filter(n => !p.have.includes(n)) : p.have.length ? [] : COMMON;
      $('#sug').innerHTML = s.map(n => `<button data-add="${esc(n)}">${w ? '＋ ' : ''}${esc(n)}</button>`).join('');
      $('#have').innerHTML = p.have.map(n => `<button data-off="${esc(n)}" aria-label="${esc(n)}を外す">${esc(n)}${I.x}</button>`).join('') + (p.have.length > 1 ? '<button class="clr" data-clear="1">全部外す</button>' : '');
      $('#avo').textContent = p.avoid.length ? '使わない：' + p.avoid.join('、') : '使わない食材を決める'; $('#idea').hidden = !p.have.length; $('#snap').hidden = !S.sample; list();
    };
    const addFood = a => { const n = [...new Set([...pref().have, ...a.map(x => x.trim()).filter(Boolean)])].slice(0, 30); q.value = F.q = ''; shownN = 24; setPref({ have: n }); paint(); };
    // Enterか「食材に追加」：食材なら手持ちに入れ、料理名なら文字の検索結果へ進む
    const commitQ = () => { const w = q.value.split(/[\s、,]+/).filter(Boolean); if (!w.length) return q.focus(); if (w.every(x => L.find(x).length)) return addFood(w); if (!lastHits.length) toast('見つからない言葉です。候補から選んでください'); $('#results').scrollIntoView({ behavior: 'smooth' }); };
    q.oninput = () => { F.q = q.value.trim(); shownN = 24; paint(); }; q.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); commitQ(); } }; $('#put').onclick = commitQ;
    $('#sug').onclick = e => { const b = e.target.closest('[data-add]'); if (b) addFood([b.dataset.add]); };
    $('#have').onclick = e => { const b = e.target.closest('button'); if (!b) return; shownN = 24; setPref({ have: b.dataset.clear ? [] : pref().have.filter(x => x !== b.dataset.off) }); paint(); };
    $('#cats').onclick = $('#more1').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset, el = b.parentElement, x = el.scrollLeft; if (k === 'on') F.on = F.on.includes(v) ? F.on.filter(y => y !== v) : [...F.on, v]; else F[k] = F[k] === v ? '' : v; shownN = 24; list(); el.scrollLeft = x; };
    $('#mr').onclick = () => { shownN += 24; list(); }; $('#list').addEventListener('click', e => { if (e.target.closest('.card')) homeY = scrollY; });
    $('#omk').onclick = () => { const t = lastHits[0], top = lastHits.filter(h => h.hit === t.hit && h.miss.length <= t.miss.length + 2); homeY = scrollY; location.hash = 'r-' + top[Math.floor(Math.random() * top.length)].r.id; };
    $('#avo').onclick = () => avoidDialog(() => { shownN = 24; paint(); });
    $('#idea').onclick = () => { const p = pref(), t = AI.prompt.create(p.have, p.avoid, F.q); S.sample ? work(t, {}) : manual(t, {}); };
    $('#snap').onclick = () => $('#sf').click(); $('#sf').onchange = async e => {
      const b = $('#snap'), fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; const lim = await S.sample.limits().catch(() => null); if (!(lim && lim.images)) return toast('この画面では画像を送れません'); b.disabled = true; b.textContent = '食材を見ています…';
      try { const x = await AI.ask(AI.prompt.fridge, { images: await Promise.all(fs.slice(0, Math.min(5, lim.images.maxCount || 5)).map(f => shrink(f, 1600))) }), a = (Array.isArray(x.foods) ? x.foods : []).map(v => String(v).slice(0, 20)).slice(0, 20); if (!document.body.contains(b)) return; if (a.length) { addFood(a); toast(`${a.length}つの食材を入れました。違うものは外してください`); } else toast('食材を見つけられませんでした'); } catch (x) { toast(AI.say(x)); } finally { b.disabled = false; b.textContent = '冷蔵庫の写真から入れる'; }
    };
    if (hidden.length) $('#unhide').onclick = guard(async () => { for (const r of hidden) await S.del('recipes', r.id); toast('一覧に戻しました'); });
    paint(); $('#backup').onclick = backup; bindShots();
  }
  function avoidDialog(after) {
    const p = pref();
    dialog(`<h2>使わない食材</h2><p>選んだ食材が入る料理を、一覧から外します。</p><div class="pickv">${Object.keys(AVOID).map(a => `<label><input type="checkbox" value="${a}" ${p.avoid.includes(a) ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div><label class="f">ほかの食材（、で区切る）<input id="avx" value="${esc(p.avoid.filter(a => !(a in AVOID)).join('、'))}" placeholder="例：パクチー、セロリ"></label><p style="font-size:14px"><b>アレルギーのある方へ：</b>しょうゆ、だし、ルウ、加工品などの原材料までは判定しきれません。必ず商品の表示を確かめてください。</p><div class="row"><button class="btn sm" data-v="ok">決める</button><button class="btn sm line" data-v="">やめる</button></div>`, v => { if (!v) return; setPref({ avoid: [...$$('.pickv input:checked').map(i => i.value), ...$('#avx').value.split(/[、,\s]+/).filter(Boolean)].slice(0, 30) }); after(); });
  }
  const made = id => logs().filter(l => l.recipeId === id).length;
  const shot = l => { const r = get(l.recipeId) || { id: l.recipeId, title: l.title, color: '#ffc629', dish: { kind: 'plate' } }; return `<button class="shot" data-log="${esc(l.id)}" style="${sv(r)}">${l.photo ? `<img alt="${esc(l.title)}" data-photo="${esc(l.photo)}">` : A.dish(r)}<div><strong>${esc(l.title)}</strong>${stars(l.rating || 0)}<br>${esc(jp(l.date))}</div></button>`; };
  function bindShots() { $$('[data-photo]').forEach(async i => { try { i.src = await S.photoUrl(i.dataset.photo); } catch (e) { i.remove(); } }); $$('[data-log]').forEach(b => b.onclick = () => location.hash = 'card-' + b.dataset.log); }

  function backup() {
    dialog(`<h2>バックアップ</h2><p>追加・変更したレシピ、お気に入り、記録を1つのファイルにまとめます。写真と、変更していない料理集は含まれません。</p><div class="row"><button class="btn sm" data-v="out">書き出す</button><button class="btn sm line" data-v="in">読み込む</button><button class="btn sm line" data-v="">閉じる</button></div>`, guard(async v => {
      if (v === 'out') await saveFile(new Blob([JSON.stringify({ app: 'kohs-kitchen', recipes: [...S.recipes.values()], logs: logs() }, null, 1)], { type: 'application/json' }), `kohs-kitchen-${today()}.json`);
      if (v === 'in') { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => {
        try { const d = JSON.parse(await f.files[0].text()); if (d.app !== 'kohs-kitchen') throw 0; for (const r of d.recipes || []) await S.put('recipes', r.pref || r.hidden ? { ...r, id: safeId(r.id) } : { ...r, ...AI.clean(r), id: safeId(r.id) }); for (const l of d.logs || []) await S.put('logs', { ...l, id: safeId(l.id) }); toast('読み込みました'); } catch (e) { toast('読み込めないファイルでした'); } }; f.click(); }
    }));
  }
  const safeId = v => String(v || uid('r')).replace(/[^\w-]/g, '').slice(0, 60) || uid('r');
  async function saveFile(blob, filename) {
    if (S.mode === 'claude') { if (!S.downloads) return toast('この画面では保存できません。画像は長押しで保存できます。'); try { await S.downloads.save({ filename, data: blob }); } catch (e) { toast('保存しませんでした'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* ---------- レシピ ---------- */
  let serv = {};
  // その工程で使う材料と分量。割り当ては library.js の used() が行い、build-library.mjs が全品を点検する
  const used = L.used;
  const useRow = (u, k) => !u || !(u.i.length || u.a.length) ? '' : `<ul class="use" aria-label="この工程で使う材料">${u.i.map(([i, m]) => `<li>${esc(i.n)}${/卵黄/.test(i.note) ? '（卵黄だけ）' : ''} <b>${m && i.q != null ? '全部で' : ''}${qty(i, k)}</b></li>`).join('')}${u.a.length ? `<li class="aa"><i>A</i>${u.am ? '全部で　' : ''}${u.a.map(i => `${esc(i.n)} <b>${qty(i, k)}</b>`).join('、')}</li>` : ''}</ul>`;
  // 手順に出てくる言葉と火加減の説明
  const words = steps => { const w = L.terms(steps); return w.length ? `<details class="words"><summary>火加減とことばの説明（${w.length}）</summary><dl>${w.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></details>` : ''; };
  function detail(id) {
    const r = get(id); if (!r) return missing(); tint(r.color);
    const n = serv[id] || r.servings || 1, k = n / (r.servings || 1), nu = r.nutrition || {}, checks = mem.get('chk:' + id, {}), next = logs().filter(l => l.recipeId === id && l.next)[0], us = r.lib ? used(r) : [];
    const list = (t, a) => a && a.length ? `<div><h2>${t}</h2><ul class="dotlist">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    view.innerHTML = `<section class="hero"><div class="w"><div><a class="back" href="#find">一覧へもどる</a><h1>${esc(r.title)}</h1><p class="lead">${esc(r.lead)}</p><div class="facts"><span><b>${esc(r.time || '-')}</b>分</span><span><b>${made(id)}</b>回つくった</span><span>第<b>${esc(r.version || 1)}</b>版</span></div><div class="row"><a class="btn" href="#cook-${esc(id)}">つくる</a><a class="btn line" href="#fix-${esc(id)}">すぐ直す</a><button class="btn line" id="fav" aria-pressed="${isFav(id)}">${star(isFav(id))}お気に入り</button><button class="btn line" id="more">ほかの操作</button></div></div><div class="plate">${A.dish(r)}</div></div>
      ${r.swaps && r.swaps.length ? `<div class="w" style="padding-bottom:50px;display:block"><h2>食材の置き換え</h2><ul class="swap">${r.swaps.map(s => `<li><s>${esc(s.out)}</s>${I.arrow}<div><b>${esc(s.in)}</b><p>${esc(s.why)}</p></div></li>`).join('')}</ul></div>` : ''}</section>
      <section class="sec w">${next ? `<div class="memo"><h3>次に作るときのメモ</h3><p>${esc(next.next)}</p><div class="row" style="margin-top:12px"><button class="btn sm" id="apply">レシピに反映する</button></div></div>` : ''}
      <div class="two"><div class="ing"><h2>材料</h2><div class="serv"><button data-s="-1" aria-label="人数を減らす">−</button><output>${n}人分</output><button data-s="1" aria-label="人数を増やす">＋</button></div>${k !== 1 ? '<p style="font-size:14px;margin-top:10px">塩と調味料は控えめに入れ、味見して足してください。焼き時間とフライパンの大きさも調整が必要です。</p>' : ''}
      ${r.groups.map((g, a) => `<h3>${esc(g.name)}</h3>${g.items.map((i, b) => `<label><input type="checkbox" id="c${a}-${b}" ${checks[a + '-' + b] ? 'checked' : ''}><span>${esc(i.n)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</span><span class="q">${qty(i, k)}</span></label>`).join('')}`).join('')}
      <div class="row" style="margin-top:20px"><button class="btn sm line" id="shop">買い物メモをコピー</button></div></div>
      <div><h2>つくり方</h2><ol class="steps">${r.steps.map((s, i) => `<li>${A.scene(s.act, r)}<div><h3>${i + 1}. ${esc(s.t)}</h3>${s.heat ? `<span class="heat">${esc(s.heat)}</span>` : ''}${s.timer ? `<span class="heat">タイマー ${clock(s.timer)}</span>` : ''}${useRow(us[i], k)}${doing(s.d)}${s.ok ? `<p class="why"><b>目安：</b>${esc(s.ok)}</p>` : ''}${s.why ? `<p class="why"><b>なぜ？　</b>${esc(s.why)}</p>` : ''}</div></li>`).join('')}</ol>${words(r.steps)}</div></div></section>
      ${nu.kcal ? `<section class="nut sec"><div class="w"><h2>1人分の栄養</h2><div class="nums">${[['エネルギー', Math.round(nu.kcal).toLocaleString() + 'kcal'], ['たんぱく質', nu.p + 'g'], ['脂質', nu.f + 'g'], ['炭水化物', nu.c + 'g'], ['食塩相当量', nu.salt + 'g']].map(x => `<div>${x[0]}<b>${esc(x[1])}</b></div>`).join('')}</div><div class="salt"><i style="width:${Math.min(100, nu.salt / 7.5 * 100)}%"></i></div><small>食塩は、成人男性の1日の目標量（7.5g未満）の約${Math.round(nu.salt / 7.5 * 100)}%、女性（6.5g未満）の約${Math.round(nu.salt / 6.5 * 100)}%。${esc(nu.note)}</small></div></section>` : ''}
      <section class="sec w"><div class="three">${list('映える盛りつけ', r.plating)}${list('コツ', r.tips)}${list('安全に食べるために', r.safety)}</div>
      <div style="margin-top:40px">${r.sources && r.sources.length ? `<details><summary>${r.lib ? '照らし合わせた専門家のレシピ' : '参考にした情報'}</summary>${r.lib ? '<p>分量・火加減・時間を、下の公開レシピと比べて確かめました。この料理そのものを監修していただいたものではありません。</p>' : ''}<ul>${r.sources.map(s => `<li>${/^https:\/\//.test(s.u || '') ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t)}</li>`).join('')}</ul></details>` : r.from ? `<p>出典：${esc(r.from)}${r.lib ? '（専門家のレシピとの照らし合わせは、まだしていません）' : ''}</p>` : ''}
      ${r.history && r.history.length ? `<details><summary>更新のあゆみ</summary><ul>${[...r.history].reverse().map(h => `<li class="row"><span>第${esc(h.v)}版（${esc(jp(h.at))}まで）${esc(h.note || '')}</span><button class="btn sm line" data-back="${esc(h.v)}">この版に戻す</button></li>`).join('')}</ul></details>` : ''}</div></section>`;
    $('#fav').onclick = () => { const f = pref().fav, y = isFav(id), b = $('#fav'); setPref({ fav: y ? f.filter(x => x !== id) : [...f, id] }); b.setAttribute('aria-pressed', !y); b.innerHTML = star(!y) + 'お気に入り'; toast(y ? 'お気に入りから外しました' : 'お気に入りに入れました'); };
    $$('.serv [data-s]').forEach(b => b.onclick = () => { serv[id] = Math.min(12, Math.max(1, n + +b.dataset.s)); const y = scrollY; detail(id); scrollTo(0, y); });
    $$('.ing input').forEach(c => c.onchange = () => { checks[c.id.slice(1)] = c.checked; mem.set('chk:' + id, checks); });
    $('#shop').onclick = async () => { const t = `${r.title}（${n}人分）\n` + r.groups.map(g => `■${g.name}\n` + g.items.map(i => `・${i.n} ${i.q == null ? i.u : qty(i, k)}`).join('\n')).join('\n'); try { await navigator.clipboard.writeText(t); toast('コピーしました'); } catch (e) { dialog(`<h2>買い物メモ</h2><textarea rows="12" style="width:100%">${esc(t)}</textarea><div class="row"><button class="btn sm" data-v="">閉じる</button></div>`); } };
    $$('[data-back]').forEach(b => b.onclick = guard(async () => { const h = r.history.find(x => String(x.v) === b.dataset.back); await commit({ ...r, ...JSON.parse(h.snap) }, `第${h.v}版に戻した`); toast(`第${h.v}版に戻しました`); }));
    if (next) $('#apply').onclick = () => S.sample ? work(AI.prompt.improve(r, next.next), { keep: r, note: 'つくった感想を反映' }) : location.hash = 'edit-' + id;
    $('#more').onclick = () => dialog(`<h2>ほかの操作</h2><div class="row"><button class="btn sm" data-v="edit">くわしく編集</button><button class="btn sm line" data-v="swap">苦手な食材を置き換える</button><button class="btn sm line" data-v="card">インスタ画像を作る</button><button class="btn sm line" data-v="copy">複製する</button>${base(id) ? `${S.recipes.has(id) ? '<button class="btn sm line" data-v="orig">最初のレシピに戻す</button>' : ''}<button class="btn sm red" data-v="hide">一覧から隠す</button>` : '<button class="btn sm red" data-v="del">削除する</button>'}<button class="btn sm line" data-v="">閉じる</button></div>`, guard(async v => {
      if (v === 'edit') location.hash = 'edit-' + id;
      if (v === 'hide') { const put = () => S.put('recipes', { id, hidden: true }).then(() => { homeY = null; location.hash = 'home'; toast('隠しました。トップの一番下から戻せます'); }); if (!S.recipes.has(id)) await put(); else dialog(`<h2>一覧から隠しますか？</h2><p>あとで戻せますが、自分で変えた内容は消え、最初のレシピになります。</p><div class="row"><button class="btn sm red" data-v="y">隠す</button><button class="btn sm line" data-v="">やめる</button></div>`, guard(async y => { if (y) await put(); })); }
      if (v === 'orig') dialog(`<h2>最初のレシピに戻しますか？</h2><p>自分で変えた内容と、更新のあゆみは消えます。</p><div class="row"><button class="btn sm red" data-v="y">戻す</button><button class="btn sm line" data-v="">やめる</button></div>`, guard(async y => { if (y) { await S.del('recipes', id); toast('最初のレシピに戻しました'); } }));
      if (v === 'swap') swapDialog(r); if (v === 'card') location.hash = 'card-' + id;
      if (v === 'copy') { const c = { ...S.clone(r), id: uid('r'), title: r.title + '（アレンジ）', version: 1, history: [], order: -1, added: '', updatedAt: new Date().toISOString() }; await S.put('recipes', c); location.hash = 'edit-' + c.id; }
      if (v === 'del') dialog(`<h2>このレシピを削除しますか？</h2><p>「${esc(r.title)}」は元に戻せません。つくった記録は残ります。</p><div class="row"><button class="btn sm red" data-v="y">削除する</button><button class="btn sm line" data-v="">やめる</button></div>`, guard(async y => { if (y) { await S.del('recipes', id); location.hash = 'home'; toast('削除しました'); } }));
    }));
  }
  function swapDialog(r) {
    dialog(`<h2>苦手な食材を置き換える</h2><label class="f">使いたくない食材<input id="dis" value="${esc(mem.get('dislike', 'きのこ類'))}"></label><p>食感とうま味を考えて、新しいレシピを作ります。元のレシピは残ります。</p><div class="row"><button class="btn sm" data-v="go">置き換えを考える</button><button class="btn sm line" data-v="">やめる</button></div>`, v => {
      const d = $('#dis').value.trim(); if (!v || !d) return; mem.set('dislike', d);
      const p = AI.prompt.swap(r, d); S.sample ? work(p, { base: r }) : manual(p, { base: r });
    });
  }
  const missing = () => { view.innerHTML = `<div class="w sec"><div class="empty"><h2>見つかりませんでした</h2><p>削除されたか、まだ読み込み中かもしれません。</p><a class="btn" href="#find">一覧へもどる</a></div></div>`; };

  /* ---------- すぐ直す：分量と手順を、その場で書きかえる ---------- */
  const plain = i => { const e = document.createElement('i'); e.innerHTML = qty(i); return e.textContent; };
  // 「大さじ1と1/2」「200g」「少々」を数と単位に分ける
  const amt = t => {
    t = String(t).normalize('NFKC').replace(/\s/g, ''); const N = '(\\d+と\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?)', v = x => x.split('と').reduce((a, y) => a + (y.includes('/') ? y.split('/').reduce((p, q) => p / q) : +y), 0);
    let m = t.match(new RegExp(`^(大さじ|小さじ|カップ|大|小)${N}$`)); if (m && Number.isFinite(v(m[2]))) return { q: v(m[2]), u: { 大: '大さじ', 小: '小さじ' }[m[1]] || m[1] };
    m = t.match(new RegExp(`^${N}(.*)$`)); return m && Number.isFinite(v(m[1])) ? { q: v(m[1]), u: m[2] } : { q: null, u: t || '適量' };
  };
  function fix(id) {
    const r = get(id); if (!r) return missing(); tint(r.color);
    const row = (i, a, b) => `<div class="fx" data-a="${a}" data-b="${b}"><input class="n" aria-label="食材" placeholder="食材" value="${esc(i.n)}"><input class="v" aria-label="${esc(i.n || '食材')}の分量" value="${esc(i.n ? plain(i) : '')}" placeholder="分量"><button class="x" aria-label="${esc(i.n || 'この行')}を消す">${I.x}</button></div>`;
    view.innerHTML = `<section class="w sec form ed" style="padding-top:26px"><a class="back" href="#r-${esc(id)}">レシピにもどる</a><h1>すぐ直す</h1><p>${esc(r.title)}（${esc(r.servings)}人分）</p>
      <div class="one"><label class="f" style="margin:0">ひとことで直す<textarea id="say" rows="2" placeholder="例：辛さをひかえめに。玉ねぎを長ねぎに変える"></textarea></label><button class="btn sm" id="ai">Claudeに直してもらう</button></div>
      <h2 class="fh">材料</h2>${r.groups.map((g, a) => `<h3>${esc(g.name)}</h3><div class="fg" data-g="${a}">${g.items.map((i, b) => row(i, a, b)).join('')}</div><button class="btn sm line" data-plus="${a}">食材を足す</button>`).join('')}
      <h2 class="fh">つくり方</h2>${r.steps.map((s, i) => `<label class="f">${i + 1}. ${esc(s.t)}<textarea class="sd" data-i="${i}" rows="${Math.min(9, Math.max(2, Math.ceil(s.d.length / 30) + 1))}">${esc(s.d)}</textarea></label>`).join('')}
      <label class="f">変更メモ<input id="fn" placeholder="例：しょうゆを小さじ1減らした"></label><p><a href="#edit-${esc(id)}">タイマーや火加減、料理名は「くわしく編集」で直せます</a></p><div class="save"><button class="btn" id="fs" disabled>変更はありません</button><a class="btn line" href="#r-${esc(id)}">やめる</a></div></section>`;
    const read = () => {
      const c = S.clone(r), log = [];
      c.groups = r.groups.map((g, a) => ({ ...g, items: $$(`.fg[data-g="${a}"] .fx`).map(e => { const o = g.items[+e.dataset.b], n = $('.n', e).value.trim(), v = $('.v', e).value.trim(); if (!n) return null; if (o && n === o.n && v === plain(o)) return o; const x = { n, ...(o && v === plain(o) ? { q: o.q, u: o.u } : amt(v)), note: o ? o.note : '' }; log.push(!o ? `${n}を追加` : n !== o.n ? `${o.n}→${n}` : `${n} ${plain(o)}→${plain(x)}`); return x; }).filter(Boolean) }));
      r.groups.forEach((g, a) => g.items.forEach((o, b) => { const e = $(`.fx[data-a="${a}"][data-b="${b}"]`); if (!e || !$('.n', e).value.trim()) log.push(`${o.n}をなくした`); })); c.groups = c.groups.filter(g => g.items.length);
      $$('.sd').forEach(e => { const s = c.steps[+e.dataset.i]; if (e.value.trim() !== s.d) { s.d = e.value.trim(); log.push(`手順${+e.dataset.i + 1}`); } }); return { c, log };
    };
    const paint = () => { const n = read().log.length, b = $('#fs'); b.disabled = !n; b.textContent = n ? `${n}か所の変更を保存` : '変更はありません'; }, ed = $('.ed'); ed.oninput = paint;
    ed.onclick = e => { const x = e.target.closest('.x'), p = e.target.closest('[data-plus]'); if (x) { x.closest('.fx').remove(); paint(); } if (p) { const g = $(`.fg[data-g="${p.dataset.plus}"]`); g.insertAdjacentHTML('beforeend', row({ n: '' }, p.dataset.plus, -1)); $('.fx:last-child .n', g).focus(); } };
    $('#ai').onclick = () => { const t = $('#say').value.trim(); if (!t) return $('#say').focus(); const q = AI.prompt.improve(r, t), o = { keep: r, note: t.slice(0, 60) }; S.sample ? work(q, o) : manual(q, o); };
    $('#fs').onclick = guard(async () => {
      const { c, log } = read(); if (!c.groups.length) return toast('材料を1つ以上残してください'); const b = $('#fs');
      if (JSON.stringify(c.groups) !== JSON.stringify(r.groups) && c.nutrition) c.nutrition = (r.lib && L.nutrition(c)) || { ...c.nutrition, note: '分量を変える前の値です' };
      b.disabled = true; try { await commit(c, $('#fn').value.trim() || log.slice(0, 4).join('、')); } catch (e) { b.disabled = false; throw e; } mem.set('chk:' + id, null); location.hash = 'r-' + id; toast('新しい版を保存しました');
    });
  }
  // 下書きと今の版の違い
  function diff(a, b) {
    const m = r => new Map(r.groups.flatMap(g => g.items).map(i => [i.n, plain(i)])), x = m(a), y = m(b), o = []; if (a.title !== b.title) o.push(`料理名：${b.title}`);
    for (const [n, v] of y) if (!x.has(n)) o.push(`追加：${n} ${v}`); else if (x.get(n) !== v) o.push(`${n}：${x.get(n)} → ${v}`); for (const n of x.keys()) if (!y.has(n)) o.push(`なくなる：${n}`);
    if (a.steps.length !== b.steps.length) o.push(`手順：${a.steps.length}工程 → ${b.steps.length}工程`); else b.steps.forEach((s, i) => { if (s.d !== a.steps[i].d || s.timer !== a.steps[i].timer || s.heat !== a.steps[i].heat) o.push(`手順${i + 1}「${s.t}」の内容`); }); return o;
  }

  // 版を上げて保存。前の内容を10版まで残す
  async function commit(r, note) {
    const old = get(r.id), o = S.clone(r); o.updatedAt = new Date().toISOString();
    if (old) { const snap = JSON.stringify(Object.fromEntries(AI.PUB.map(k => [k, old[k]]))); o.version = (old.version || 1) + 1; o.history = [...(old.history || []), { v: old.version || 1, at: today(), note: note || '', snap }].slice(-10); }
    else { o.version = 1; o.history = []; o.order = -1; o.createdAt = today(); }
    await S.put('recipes', o); return o;
  }

  /* ---------- 調理モード ---------- */
  let T = null, wake = null, ac = null;
  const beep = () => { try { for (let i = 0; i < 4; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .35; o.frequency.value = i % 2 ? 1175 : 880; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .3); } } catch (e) { /* 音が出せない環境では画面の表示だけで知らせる */ } };
  function cook(id) {
    const r = get(id); if (!r || !r.steps.length) return missing(); tint(r.color); document.body.classList.add('cooking');
    const saved = mem.get('cook', {}), us = r.lib ? used(r) : []; let i = saved.id === id ? Math.min(saved.i || 0, r.steps.length - 1) : 0; clearInterval(T && T.h); T = null;
    const k = (serv[id] || r.servings || 1) / (r.servings || 1);
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => wake = w, () => 0); } catch (e) { /* 非対応 */ }
    const show = dir => {
      const s = r.steps[i], last = i === r.steps.length - 1; mem.set('cook', { id, i });
      view.innerHTML = `<section class="cook"><div class="bar"><a class="back" href="#r-${esc(id)}">閉じる</a><div class="prog" role="img" aria-label="${r.steps.length}工程のうち${i + 1}番目">${r.steps.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><button class="btn sm" id="mat">材料</button></div>
        <div class="body" style="--from:${dir < 0 ? -60 : 60}px"><div>${A.scene(s.act, r)}</div><div><strong>${i + 1} / ${r.steps.length}${s.heat ? `　${esc(s.heat)}` : ''}</strong><h1>${esc(s.t)}</h1>${useRow(us[i], k)}<div class="d">${doing(s.d)}</div>${k !== 1 ? '<p class="whyc">手順の中の分量は元の人数分です。増やした量は「材料」で確認してください。</p>' : ''}${s.ok ? `<p class="ok"><b>これができたら次へ</b>${esc(s.ok)}</p>` : ''}${s.why ? `<p class="whyc">${esc(s.why)}</p>` : ''}${words([s])}${s.timer || T ? `<div class="timer" id="tm"><b></b><button id="tb"></button></div>` : ''}</div></div>
        <div class="foot"><button class="btn line" id="prev" ${i ? '' : 'disabled'}>前へ</button><button class="btn next" id="next">${last ? 'できあがり！' : '次へ'}</button></div></section>`;
      $('#prev').onclick = () => { i--; show(-1); };
      $('#next').onclick = () => { if (last) { mem.set('cook', null); location.hash = 'done-' + id; } else { i++; show(1); } };
      $('#mat').onclick = () => dialog(`<h2>材料</h2><div class="ing">${r.groups.map(g => `<h3>${esc(g.name)}</h3>${g.items.map(x => `<p class="row" style="justify-content:space-between"><span>${esc(x.n)}</span><b>${qty(x, k)}</b></p>`).join('')}`).join('')}</div><div class="row"><button class="btn sm" data-v="">閉じる</button></div>`);
      const tm = $('#tm'); if (tm) { const paint = () => { const e = $('#tm'); if (!e) return; const left = T ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : s.timer; $('b', e).textContent = clock(left); $('#tb').textContent = !T ? 'スタート' : T.done ? '止める' : 'やめる'; e.className = 'timer' + (T ? T.done ? ' end' : ' run' : ''); if (T && !T.done && !left) { T.done = 1; beep(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (x) { /* 非対応 */ } paint(); } };
        $('#tb').onclick = () => { if (T) { clearInterval(T.h); T = null; if (!s.timer) return tm.remove(); } else { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (x) { /* 非対応 */ } T = { end: Date.now() + s.timer * 1000 }; T.h = setInterval(() => T && T.paint(), 250); } if (T) T.paint = paint; paint(); };
        if (T) T.paint = paint; paint(); }
      let x0 = null, y0 = 0; const b = $('.cook .body'); b.ontouchstart = e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }; b.ontouchend = e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) { if (dx < 0 && !last) $('#next').click(); if (dx > 0 && i) $('#prev').click(); } };
    };
    document.onkeydown = e => { if ($('#dlg').open) return; if (e.key === 'ArrowRight' && i < r.steps.length - 1) $('#next').click(); if (e.key === 'ArrowLeft' && i) $('#prev').click(); };
    show(1);
  }
  function leaveCook() { document.body.classList.remove('cooking'); document.onkeydown = null; if (T) { clearInterval(T.h); T = null; } if (wake) { wake.release().catch(() => 0); wake = null; } }

  /* ---------- 記録 ---------- */
  const shrink = async (file, max = 1600) => { const url = URL.createObjectURL(file); try { const im = await new Promise((ok, ng) => { const x = new Image(); x.onload = () => ok(x); x.onerror = ng; x.src = url; }); const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .88)); } finally { URL.revokeObjectURL(url); } };
  function done(id) {
    const r = get(id); if (!r) return missing(); tint(r.color); let rating = 0, photo = null, loading = null;
    view.innerHTML = `<section class="hero"><div class="w"><div><h1>おつかれさま。いい匂い！</h1><p class="lead">冷めないうちに1枚。斜め45度、窓ぎわの光がおすすめです。</p></div><div class="plate" id="pv">${A.dish(r)}</div></div></section>
      <section class="w sec form"><label class="f">できあがりの写真${S.canPhoto() ? '<input type="file" id="ph" accept="image/*">' : '<br><span style="font-weight:500">この画面では写真を保存できません。</span>'}</label><div class="f">おいしさ<div class="rate" id="rt">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}" aria-label="${n}点">${star(0)}</button>`).join('')}</div></div><label class="f">感想<textarea id="nt" rows="3" placeholder="例：なすがとろとろで大成功"></textarea></label><label class="f">次に変えたいこと<textarea id="nx" rows="3" placeholder="例：ソースが少し濃い。牛乳を30ml増やす"></textarea></label><div class="row"><button class="btn" id="sv">記録する</button><a class="btn line" href="#r-${esc(id)}">記録しない</a></div></section>`;
    $('#rt').onclick = e => { const b = e.target.closest('button'); if (b) { rating = +b.dataset.n; $$('#rt button').forEach((x, j) => x.innerHTML = star(j < rating)); } };
    if ($('#ph')) $('#ph').onchange = async e => { try { if (!e.target.files[0]) return; loading = shrink(e.target.files[0]); photo = await loading; $('#pv').innerHTML = `<img alt="できあがりの写真" style="border-radius:26px;position:relative;z-index:1;width:100%" src="${URL.createObjectURL(photo)}">`; } catch (x) { photo = null; toast('この写真は読み込めませんでした。JPEGかPNGで試してください。'); } };
    $('#sv').onclick = guard(async e => { const b = e.currentTarget || $('#sv'); b.disabled = true; try { if (loading) await loading.catch(() => 0); const l = { id: uid('l'), recipeId: id, title: r.title, version: r.version || 1, date: today(), rating, note: $('#nt').value.trim(), next: $('#nx').value.trim(), photo: photo ? await S.putPhoto(photo) : '' }; await S.put('logs', l); location.hash = 'card-' + l.id; toast('記録しました'); } finally { b.disabled = false; } });
  }
  function logPage() {
    tint('#ff7f9c'); const ls = logs();
    view.innerHTML = `<section class="sec w"><div class="hd"><h1 style="font-size:clamp(28px,4vw,44px)">つくった記録</h1></div>${ls.length ? `<div class="photos">${ls.map(shot).join('')}</div>` : `<div class="empty"><h3>まだ記録がありません</h3><p>料理を最後まで進めると、写真と感想を残せます。</p><a class="btn" href="#home">作る料理をえらぶ</a></div>`}</section>`; bindShots();
  }
  // インスタ画像
  async function cardPage(id) {
    const l = S.logs.get(id), r = get(l ? l.recipeId : id) || (l && { id, title: l.title, color: '#ffc629', dish: { kind: 'plate' } }); if (!r) return missing(); tint(r.color);
    let photo = '', style = 'plate', tall = false; try { if (l && l.photo) photo = await S.photoUrl(l.photo); } catch (e) { /* 写真なしで続ける */ }
    view.innerHTML = `<section class="sec w"><div class="cardm"><div><canvas id="cv" hidden></canvas><img id="ci" alt="作成した画像"></div><div><h1 style="font-size:clamp(26px,3.6vw,42px)">インスタ用の1枚</h1>${l ? `<p style="margin:14px 0">${esc(jp(l.date))}　${stars(l.rating || 0)}</p>${l.note ? `<p>${esc(l.note)}</p>` : ''}` : ''}<label class="f">写真を変える<input type="file" id="cp" accept="image/*"></label><div class="f">デザイン<div class="chips" id="st">${[['plate', 'まるい皿'], ['full', '全面写真'], ['frame', 'フレーム']].map(x => `<button class="chip" data-k="${x[0]}" aria-pressed="${x[0] === style}">${x[1]}</button>`).join('')}</div></div><div class="f">大きさ<div class="chips" id="sz"><button class="chip" data-k="" aria-pressed="true">投稿 4:5</button><button class="chip" data-k="1" aria-pressed="false">ストーリーズ 9:16</button></div></div><div class="row"><button class="btn" id="dl">画像を保存</button><button class="btn line" id="cap">投稿文をコピー</button></div><p style="font-size:14px;margin-top:14px">スマホでは、画像を長押ししても保存できます。</p><div class="row" style="margin-top:26px"><a class="back" href="#r-${esc(r.id)}">レシピを見る</a>${l ? '<button class="btn sm line" id="dlg-del">この記録を削除</button>' : ''}</div></div></div></section>`;
    const cv = $('#cv'), paint = async () => { try { await window.Card.draw(cv, { recipe: r, photo, style, tall, date: l ? jp(l.date) : '' }); if (document.body.contains(cv)) $('#ci').src = cv.toDataURL('image/jpeg', .92); } catch (e) { console.error(e); toast('画像を作れませんでした'); } };
    const pick = (sel, f) => $(sel).onclick = e => { const b = e.target.closest('button'); if (!b) return; $$(sel + ' button').forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.k); paint(); };
    pick('#st', v => { style = v; if (v === 'full' && !photo) toast('全面写真は、写真を選ぶと使えます'); }); pick('#sz', v => tall = !!v);
    $('#cp').onchange = async e => { try { photo = URL.createObjectURL(await shrink(e.target.files[0])); paint(); } catch (x) { toast('この写真は読み込めませんでした'); } };
    $('#dl').onclick = () => cv.toBlob(b => saveFile(b, `kohs-kitchen-${today()}.jpg`), 'image/jpeg', .93);
    $('#cap').onclick = async () => { const t = `${r.title}\n${(l && l.note) || r.lead || ''}\n\n#KOHsKitchen #おうちごはん #手作りごはん ${(r.tags || []).map(x => '#' + x.replace(/[\s（）()・]/g, '')).join(' ')}`; try { await navigator.clipboard.writeText(t); toast('投稿文をコピーしました'); } catch (e) { toast('コピーできませんでした'); } };
    if (l) $('#dlg-del').onclick = () => dialog(`<h2>この記録を削除しますか？</h2><p>写真と感想は元に戻せません。</p><div class="row"><button class="btn sm red" data-v="y">削除する</button><button class="btn sm line" data-v="">やめる</button></div>`, guard(async v => { if (v) { await S.delPhoto(l.photo); await S.del('logs', l.id); location.hash = 'log'; toast('削除しました'); } }));
    paint();
  }

  /* ---------- 追加 ---------- */
  let files = [];
  function add() {
    tint('#ffc629'); const swap = mem.get('swapOn', true);
    view.innerHTML = `<section class="w sec form" style="padding-top:34px"><h1>レシピを追加</h1><div class="dropz" id="dz"><h2>スクショを貼る</h2><p>Ctrl+Vで貼り付け、ドラッグ、または写真から選択</p><button class="btn" id="pick">画像を選ぶ</button><input type="file" id="fi" accept="image/*" multiple hidden><div class="thumbs" id="th"></div></div>
      <label class="f">文章やメモでもOK<textarea id="tx" rows="4" placeholder="調理工程、材料、作りたい料理のイメージなど">${esc(mem.get('addText', ''))}</textarea></label>
      <div class="modes" role="radiogroup" aria-label="読み取り方"><label><input type="radio" name="md" id="m1" ${swap ? '' : 'checked'}><b>そのまま</b><span>元のレシピどおりに読み取る</span></label><label><input type="radio" name="md" id="m2" ${swap ? 'checked' : ''}><b>苦手を置き換える</b><span>肉や野菜など、別の食材に変える</span></label></div>
      <label class="f" id="dw">使いたくない食材<input id="ds" value="${esc(mem.get('dislike', 'きのこ類'))}"></label><div class="row"><button class="btn" id="go">レシピにする</button><button class="btn line" id="hand">自分で入力する</button></div><p style="margin-top:16px;font-size:14px">読み取った内容は、保存する前に確認と修正ができます。</p></section>`;
    const thumbs = () => { $('#th').innerHTML = files.map((f, i) => `<figure><img alt="${i + 1}枚目の画像" src="${f.url}"><button data-x="${i}" aria-label="${i + 1}枚目を外す">${I.x}</button></figure>`).join(''); };
    take = async fs => { const im = [...fs].filter(f => /^image\//.test(f.type)); if (!im.length) return; for (const f of im.slice(0, 10 - files.length)) { try { const b = await shrink(f, 1800); files.push({ blob: b, url: URL.createObjectURL(b) }); } catch (e) { toast('読み込めない画像がありました'); } } if (im.length && files.length >= 10) toast('画像は10枚までです'); if ($('#th')) thumbs(); };
    thumbs(); const sync = () => { $('#dw').hidden = !$('#m2').checked; mem.set('swapOn', $('#m2').checked); }; $('#m1').onchange = $('#m2').onchange = sync; sync();
    $('#pick').onclick = () => $('#fi').click(); $('#fi').onchange = e => { take(e.target.files); e.target.value = ''; }; $('#th').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { files.splice(+b.dataset.x, 1); thumbs(); } };
    const dz = $('#dz'); dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); take(e.dataTransfer.files); };
    $('#tx').oninput = e => mem.set('addText', e.target.value); $('#hand').onclick = () => { draft = { recipe: AI.clean({ title: '', groups: [{ name: '材料', items: [{ n: '食材', q: null, u: '' }] }], steps: [{ t: '切る', act: 'chop', d: '' }] }) }; draft.recipe.title = ''; location.hash = 'edit-new'; };
    $('#go').onclick = async () => {
      const text = $('#tx').value.trim(), dis = $('#m2').checked ? $('#ds').value.trim() : ''; if (!files.length && !text) return toast('スクショを貼るか、文章を入れてください'); if (dis) mem.set('dislike', dis);
      const p = AI.prompt.read({ text, dislikes: dis, count: files.length }); if (!S.sample) return manual(p, {});
      const lim = await S.sample.limits().catch(() => null); if (files.length && !(lim && lim.images)) return toast('この画面では画像を送れません。文章を貼り付けてください。');
      const max = files.length ? lim.images.maxCount || 10 : 0; if (files.length > max) return toast(`画像は一度に${max}枚までです`);
      work(p, { images: files.map(f => f.blob), done: () => { files = []; mem.set('addText', null); } });
    };
  }
  let take = null; document.addEventListener('paste', e => { if (location.hash === '#add' && take && e.clipboardData && e.clipboardData.files.length) { e.preventDefault(); take(e.clipboardData.files); } });

  // AIに頼んでいる間の画面 → 編集画面へ
  let draft = null, busy = null;
  async function work(prompt, o) {
    busy = new AbortController(); const mine = busy, acts = ['chop', 'fry', 'mix', 'simmer', 'plate'], fake = { id: 'w', dish: { kind: 'omelet', sauce: '#ffd9cf', bits: [{ s: 'cube', c: '#f0c48e', c2: '#c9823f', n: 4 }, { s: 'round', c: '#e4efb0', c2: '#3f8f3a', n: 3 }] } }; let n = 0;
    view.innerHTML = `<section class="wait"><div id="ws">${A.scene('chop', fake)}</div><h1 id="wt">レシピを読み込んでいます</h1><p>1〜2分ほどかかります。この画面のままお待ちください。</p><button class="btn line" id="stop">やめる</button></section>`; scrollTo(0, 0);
    const h = setInterval(() => { if ($('#ws')) $('#ws').innerHTML = A.scene(acts[++n % acts.length], fake); }, 4200); $('#stop').onclick = () => mine.abort();
    try {
      const x = await AI.ask(prompt, { images: o.images, signal: mine.signal, onText: ({ text }) => { const e = $('#wt'); if (e) e.textContent = text.includes('"nutrition"') ? '仕上げています' : text.includes('"steps"') ? '手順を書いています' : text.includes('"groups"') ? '材料をそろえています' : '料理を考えています'; } });
      if (busy !== mine) return; const keep = o.keep ? S.clone(o.keep) : {}, c = AI.clean(x, keep); if (!c.groups.length || !c.steps.length) throw { code: 'invalid_json' };
      if (o.base) { c.baseId = o.base.id; c.from = c.from || o.base.from || ''; } draft = { recipe: c, note: o.note || '', ai: true }; o.done && o.done(); location.hash = 'edit-' + (o.keep ? o.keep.id : 'new');
    } catch (e) { if (busy === mine) { route(); if (!e || e.code !== 'cancelled') dialog(`<h2>レシピにできませんでした</h2><p>${esc(AI.say(e))}</p><div class="row"><button class="btn sm" data-v="">閉じる</button></div>`); } }
    finally { clearInterval(h); if (busy === mine) busy = null; }
  }
  // AIが使えない場所では、Claudeのチャットに頼んで結果を貼る
  function manual(prompt, o) {
    dialog(`<h2>Claudeのチャットで作る</h2><p>この開き方では自動読み取りを使えません。次の順に進めてください。</p><ol class="dotlist"><li>下のボタンで依頼文をコピー</li><li>Claudeのチャットに、依頼文とスクショを送る</li><li>返ってきた文章を全部コピーして、下に貼る</li></ol><div class="row"><button class="btn sm line" id="cpy">依頼文をコピー</button></div><label class="f">返ってきた結果<textarea id="res" rows="5"></textarea></label><div class="row"><button class="btn sm" id="use">読み込む</button><button class="btn sm line" data-v="">閉じる</button></div>`);
    $('#cpy').onclick = async () => { try { await navigator.clipboard.writeText(prompt); $('#cpy').textContent = 'コピーしました'; } catch (e) { $('#res').value = prompt; $('#res').select(); } };
    $('#use').onclick = () => { try { const c = AI.clean(AI.parse($('#res').value), o.keep ? S.clone(o.keep) : {}); if (!c.groups.length) throw 0; if (o.base) c.baseId = o.base.id; draft = { recipe: c, ai: true, note: o.note || '' }; $('#dlg').close(); location.hash = 'edit-' + (o.keep ? o.keep.id : 'new'); } catch (e) { $('#use').textContent = '読み取れません。全部コピーして貼ってください'; } };
  }

  /* ---------- 編集 ---------- */
  const ACT = { chop: '切る', fry: '炒める・焼く', egg: '卵を焼く', roux: 'ルウを作る', simmer: '煮る', mix: '混ぜる', bake: 'オーブン', wait: '待つ', plate: '盛りつける' };
  function edit(id) {
    const key = 'draft:' + id, src = get(id); let d = draft; draft = null; const restored = !d && mem.get(key, null); if (restored) d = restored; if (!d) { if (!src) return id === 'new' ? void (location.hash = 'add') : missing(); d = { recipe: S.clone(src) }; }
    const r = d.recipe, df = src && d.ai ? diff(src, r) : []; tint(r.color);
    const it = i => `<div class="ir"><input aria-label="食材" class="n" value="${esc(i.n)}" placeholder="食材"><input aria-label="数量" class="qq" inputmode="decimal" value="${esc(i.q ?? '')}" placeholder="数量"><input aria-label="単位" class="u" value="${esc(i.u)}" placeholder="単位"><input aria-label="補足" class="nt" value="${esc(i.note)}" placeholder="補足"><button class="x" data-rm=".ir" aria-label="この食材を消す">${I.x}</button></div>`;
    const gp = g => `<div class="gp"><label>まとまりの名前<input class="gn" value="${esc(g.name)}"></label><div class="its">${g.items.map(it).join('')}</div><div class="row"><button class="btn sm line" data-ad="it">食材を足す</button><button class="btn sm line" data-rm=".gp">まとまりを消す</button></div></div>`;
    const sp = s => `<div class="sp"><label>見出し<input class="t" value="${esc(s.t)}"></label><div class="g3"><label>動き<select class="a">${A.acts.map(a => `<option value="${a}" ${a === s.act ? 'selected' : ''}>${ACT[a]}</option>`).join('')}</select></label><label>火加減<input class="h" value="${esc(s.heat)}"></label><label>タイマー（秒）<input class="tm" inputmode="numeric" value="${esc(s.timer || '')}"></label></div><label>作業<textarea class="dd" rows="4">${esc(s.d)}</textarea></label><label>目安<input class="ok2" value="${esc(s.ok)}"></label><label>なぜ？<textarea class="w2" rows="2">${esc(s.why)}</textarea></label><div class="row"><button class="btn sm line" data-mv="-1">上へ</button><button class="btn sm line" data-mv="1">下へ</button><button class="btn sm line" data-rm=".sp">消す</button></div></div>`;
    const ta = (l, i, v) => `<label class="f">${l}（1行に1つ）<textarea id="${i}" rows="4">${esc((v || []).join('\n'))}</textarea></label>`, nu = r.nutrition || {};
    view.innerHTML = `<section class="w sec form ed" style="padding-top:34px"><h1>${src ? 'レシピを更新' : '内容を確かめる'}</h1><p>${d.ai ? 'AIが作った下書きです。分量、加熱時間、アレルギーを確かめてから保存してください。' : restored ? '前回の続きから始めています。' : '保存すると新しい版になり、前の版もあとで戻せます。'}</p>${df.length ? `<div class="memo" style="margin-top:18px"><h3>変わった所</h3><ul class="dotlist">${df.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <label class="f">料理名<input id="e-title" value="${esc(r.title)}"></label><label class="f">短い名前（画像に使います）<input id="e-short" value="${esc(r.short)}"></label><label class="f">ひとこと<input id="e-lead" value="${esc(r.lead)}"></label>
      <div class="row"><label class="f">何人分<input id="e-servings" inputmode="numeric" style="width:100px" value="${esc(r.servings)}"></label><label class="f">時間（分）<input id="e-time" inputmode="numeric" style="width:110px" value="${esc(r.time)}"></label><label class="f">テーマの色<input id="e-color" type="color" value="${esc(r.color)}"></label></div><label class="f">タグ（、で区切る）<input id="e-tags" value="${esc((r.tags || []).join('、'))}"></label>
      <fieldset><legend>材料</legend><div id="gs">${r.groups.map(gp).join('')}</div><button class="btn sm line" data-ad="gp">まとまりを足す</button></fieldset><fieldset><legend>つくり方</legend><div id="ss">${r.steps.map(sp).join('')}</div><button class="btn sm line" data-ad="sp">工程を足す</button></fieldset>
      <fieldset><legend>ヒントと栄養</legend>${ta('盛りつけ', 'e-plating', r.plating)}${ta('コツ', 'e-tips', r.tips)}${ta('安全の注意', 'e-safety', r.safety)}<div class="row">${[['kcal', 'エネルギー'], ['p', 'たんぱく質'], ['f', '脂質'], ['c', '炭水化物'], ['salt', '食塩']].map(x => `<label class="mini">${x[1]}<input id="n-${x[0]}" inputmode="decimal" style="width:104px" value="${esc(nu[x[0]] || '')}"></label>`).join('')}</div></fieldset>
      <label class="f">変更メモ<input id="e-note" value="${esc(d.note || '')}" placeholder="例：牛乳を30ml増やした"></label><div class="save"><button class="btn" id="save">保存する</button><button class="btn line" id="cancel">やめる</button></div></section>`;
    const ed = $('.ed'), lines = i => $(i).value.split('\n').map(x => x.trim()).filter(Boolean);
    const read = () => { const v = (q, e) => $(q, e).value.trim(); return AI.clean({ ...r, title: $('#e-title').value.trim(), short: v('#e-short', ed), lead: v('#e-lead', ed), servings: v('#e-servings', ed), time: v('#e-time', ed), color: $('#e-color').value, tags: v('#e-tags', ed).split(/[、,]/).map(x => x.trim()).filter(Boolean),
      groups: $$('.gp', ed).map(g => ({ name: v('.gn', g), items: $$('.ir', g).map(i => ({ n: v('.n', i), q: v('.qq', i) === '' ? null : v('.qq', i), u: v('.u', i), note: v('.nt', i) })) })), steps: $$('.sp', ed).map(s => ({ t: v('.t', s), act: v('.a', s), heat: v('.h', s), timer: v('.tm', s), d: v('.dd', s), ok: v('.ok2', s), why: v('.w2', s) })), plating: lines('#e-plating'), tips: lines('#e-tips'), safety: lines('#e-safety'), nutrition: { ...nu, ...Object.fromEntries(['kcal', 'p', 'f', 'c', 'salt'].map(k => [k, v('#n-' + k, ed)])) } }, r); };
    const keep = () => { const x = read(); if (!$('#e-title').value.trim()) x.title = ''; mem.set(key, { recipe: x, note: $('#e-note').value, ai: d.ai }); }; ed.oninput = keep; if (d.ai) keep();
    ed.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rm) { b.closest(b.dataset.rm).remove(); keep(); }
      if (b.dataset.mv) { const s = b.closest('.sp'); +b.dataset.mv < 0 ? s.previousElementSibling && s.previousElementSibling.before(s) : s.nextElementSibling && s.nextElementSibling.after(s); s.scrollIntoView({ block: 'center', behavior: 'smooth' }); keep(); }
      const a = b.dataset.ad; if (a === 'it') $('.its', b.closest('.gp')).insertAdjacentHTML('beforeend', it({ n: '', q: '', u: '', note: '' })); if (a === 'gp') $('#gs').insertAdjacentHTML('beforeend', gp({ name: '', items: [{ n: '', q: '', u: '', note: '' }] })); if (a === 'sp') $('#ss').insertAdjacentHTML('beforeend', sp({ t: '', act: 'mix', d: '', heat: '', ok: '', why: '' })); };
    $('#cancel').onclick = () => { mem.set(key, null); location.hash = src ? 'r-' + id : 'add'; };
    $('#save').onclick = guard(async () => { if (!$('#e-title').value.trim()) { $('#e-title').focus(); return toast('料理名を入れてください'); } const x = read(); if (!x.groups.length || !x.steps.length) return toast('材料と手順を1つ以上入れてください'); x.id = src ? id : uid('r'); $('#save').disabled = true; try { await commit(x, $('#e-note').value.trim()); } catch (e) { $('#save').disabled = false; throw e; } mem.set(key, null); mem.set('chk:' + x.id, null); location.hash = 'r-' + x.id; toast(src ? '新しい版を保存しました' : 'レシピを保存しました'); });
  }

  /* ---------- 画面の切り替え ---------- */
  let shown = '';
  function route() {
    const h = location.hash.slice(1) || 'home', m = h.match(/^(r|cook|edit|fix|done|card)-([\w-]+)$/), moved = h !== shown; if (busy && moved) { busy.abort(); busy = null; }
    if (shown.startsWith('cook-')) leaveCook(); if (!S.ready && !/^(add|home|find|r-.*)$/.test(h)) { if (S.error) view.innerHTML = `<p class="loading">${esc(S.error)}</p>`; return; } const from = shown; shown = h;
    $$('#top nav a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (m) ({ r: detail, cook, edit, fix, done, card: cardPage })[m[1]](m[2]); else if (h === 'add') add(); else if (h === 'log') logPage(); else home();
    if (S.error) view.insertAdjacentHTML('afterbegin', `<p class="warn">${esc(S.error)}</p>`); if (!moved) return;
    if (/^(home|find)$/.test(h) && homeY != null && /^r-/.test(from)) { scrollTo(0, homeY); homeY = null; } else if (h === 'find') $('#finder').scrollIntoView(); else scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { if ($('#dlg').open) $('#dlg').close(); route(); });
  // データが変わったとき、入力や調理の途中でない画面だけ描き直す
  let sig = ''; S.on(() => { const s = JSON.stringify([S.ready, S.error, !!S.sample, [...S.recipes.values()].map(r => r.pref ? 0 : [r.id, r.version, r.updatedAt, r.hidden]), [...S.logs.keys()]]); if (s === sig) return; sig = s; const h = location.hash.slice(1) || 'home'; if (!shown || /^(home|find|log|r-)/.test(h)) { if (!(document.activeElement && document.activeElement.id === 'q')) { const y = scrollY, was = shown; route(); if (was === h) scrollTo(0, y); } } });
  addEventListener('claude:export', e => e.detail.setRows('#list', recipes().map(r => ({ 料理名: r.title, 時間: r.time + '分', 材料: r.groups.flatMap(g => g.items.map(i => i.n + ' ' + qty(i))).join('、'), 手順: r.steps.map((s, i) => `${i + 1}. ${s.t}：${s.d}`).join(' ') }))));
  S.start(); if (!S.ready) route();
})();
