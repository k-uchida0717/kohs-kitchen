// 料理集づくり： node tools/build-library.mjs
// tools/library/*.txt をまとめて点検し、app/data/library.js に書き出す。問題があれば書き出さない。
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), L = createRequire(import.meta.url)(path.join(root, 'app/js/library.js'));
const dir = path.join(root, 'tools/library'), files = fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort();
const text = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '').trim()).join('\n'), rs = L.build(text), err = [], warn = [], seen = new Map(), ids = new Map();
// 工程の記号の打ちまちがい
text.split('\n').forEach(l => { if (/^[^#@=~\/][^|\/]*\|/.test(l) && !/^[切焼煮混卵オ待盛揚蒸茹レ]/.test(l)) err.push('工程の記号がちがう「' + l.slice(0, 14) + '」'); });
const G = ['和', '洋', '中', '韓', 'アジア・中南米'], C = ['主菜', '副菜', 'サラダ', '汁もの', 'ごはん', '麺・粉もの', '鍋', 'パン', 'おやつ'];
for (const r of rs) {
  const e = m => err.push(`${r.title}：${m}`), w = m => warn.push(`${r.title}：${m}`);
  if (seen.has(r.title)) e('料理名が重複'); seen.set(r.title, 1); if (ids.has(r.id)) e('IDが衝突 ' + ids.get(r.id)); ids.set(r.id, r.title);
  if (!G.includes(r.genre)) e('ジャンル ' + r.genre); if (!C.includes(r.cat)) e('種類 ' + r.cat); if (!r.time || !r.servings) e('時間か人数');
  const all = r.groups.flatMap(g => g.items); if (!all.length || !r.steps.length) e('材料か手順がない');
  for (const i of all) { if (!L.F.has(i.n)) e('食材データにない「' + i.n + '」'); else if (Number.isNaN(L.grams(i))) e(`g換算できない「${i.n} ${i.q}${i.u}」`); if (i.q === null && i.u === '適量' && !i.note && !/油|マスタード/.test(i.n)) w('適量「' + i.n + '」'); }
  r.steps.forEach(s => s.bad && e('手順の書き方「' + s.bad + '」'));
  const t = r.steps.map(s => s.d + s.ok).join(''); if (/undefined|NaN/.test(t)) e('手順の文字');
  // 材料が手順に出てくるか（まとめ言葉・別名も許す）
  const main = r.groups[0].items, bulk = /全部|具|野菜|材料|薬味/.test(t);
  for (const i of main) { const f = L.F.get(i.n); if (!f) continue; const n = i.n, words = [n, ...f.al, n.replace(/^干し/, ''), ...(n === '卵' ? ['目玉焼き', '卵焼き'] : []), ...(n === 'ベーキングパウダー' ? ['粉類'] : []), n.replace(/(薄切り|こま切れ|かたまり)?肉$|水煮|缶$|刺身用|蒲焼き|の素$/g, ''), ...(f.g === '肉' ? ['肉', '手羽', 'ささみ', 'レバー'] : f.g === '魚' ? ['魚', '身', 'シーフード'] : f.g === '麺' ? ['麺', 'パスタ', '皮'] : f.g === '茸' ? ['きのこ'] : f.g === '粉' ? ['粉', '生地'] : f.g === '果' ? ['果物'] : f.g === '穀' ? ['パン', '米', 'ごはん'] : f.g === '豆' ? ['豆'] : [])].filter(Boolean);
    if (!words.some(x => t.includes(x))) (bulk ? warn : err).push(`${r.title}：手順に出てこない「${n}」`); }
  if (/A[をでとのにがか、（]|Aの/.test(t) && r.groups.length < 2) e('手順にAがあるのに調味料グループがない'); if (r.groups[1] && !/A/.test(t) && !r.groups[1].items.every(i => t.includes(i.n) || (L.F.get(i.n)?.al || []).some(x => t.includes(x)))) e('Aを使う手順がない');
  // 逆向き：手順に出てくる調味料が、材料表にもあるか
  const names = all.map(i => i.n).join(' ');
  for (const [re, has] of [[/塩(?!さば|鮭|昆布|焼|辛|気|分|麹|こうじ)/, /塩/], [/酢/, /酢/], [/砂糖/, /砂糖/], [/小麦粉|薄力粉/, /小麦|薄力粉|強力粉/], [/片栗粉/, /片栗粉/], [/油(?!揚|っこ)/, /油|オイル|バター/], [/バター/, /バター/], [/酒/, /酒|ワイン/], [/ごま(?!油)/, /ごま/], [/こしょう/, /こしょう/], [/しょうゆ/, /しょうゆ|めんつゆ/], [/みりん/, /みりん/], [/みそ/, /みそ/]])
    if (r.steps.some(s => re.test(L.noOut(s.d).replace(/湯用の塩[大小]さじ1|塩水|油を?抜|油をき[るりっ]|油が[^。]{0,3}はね/g, ''))) && !has.test(names)) e('手順にあるのに材料表にない調味料 ' + re.source.split('(')[0]);
  for (const s of r.sources) if (!s.t || !/^https:\/\/\S+$/.test(s.u)) e('参考元の書き方「' + s.t + '」');
  // 工程ごとの材料：全部の材料が、どこかの工程に1回だけ出るか
  const u = L.used(r), cnt = new Map(); u.forEach(p => [...p.a, ...p.i.map(x => x[0])].forEach(i => cnt.set(i, (cnt.get(i) || 0) + 1)));
  if (u.guess.length) e('どの工程で使うか書いていない「' + u.guess.join('、') + '」'); if (cnt.size !== all.length || !all.every(i => cnt.get(i) === 1)) e('工程ごとの材料に抜けか重複');
  const n = r.nutrition; if (n.salt > 5) w(`食塩 ${n.salt}g`); if (n.kcal > 1100 || n.kcal < 10) w(`${n.kcal}kcal`);
  const meat = main.some(i => /鶏|豚|ひき肉|レバー/.test(i.n)); if (meat && !r.steps.some(s => s.ok && /赤|白|透明|色|75|灰色|竹串|骨|ほろ|箸/.test(s.ok))) e('肉の火通りの目安がない');
  const sum = r.steps.reduce((a, s) => a + (/冷蔵庫|冷凍庫/.test(s.d) ? 0 : s.timer), 0) / 60; if (sum > r.time + 5) w(`時間 ${r.time}分 < 工程の合計 ${sum}分`);
}
// ていねいさの点検：加熱の工程には、火加減（または温度・W数）と「できあがりの目安」が必ずある
const strict = (process.argv.find(a => a.startsWith('--strict=')) || '').slice(9), only = strict ? new Set(JSON.parse(fs.readFileSync(strict, 'utf8'))) : null;
for (const b of text.split(/\n(?=#)/)) {
  const L = b.split('\n'), t = L[0].slice(1).split('|')[0]; if (only && !only.has(t)) continue;
  const S = L.filter(l => /^[切焼煮混卵オ待盛揚蒸茹レ][\d.]*[弱中強]?\|/.test(l)), e = m => err.push(`${t}：${m}`), n = S.map(l => l.split('|')[1].split(/[→←]/)[0]).join('').length;
  if (S.length < 3 || n < 100) e(`説明が短い（${S.length}工程 ${n}字）`);
  for (const l of S) {
    const [h, d] = l.split('|'), k = d.slice(0, 14);
    if (/^[焼煮卵揚蒸茹]/.test(h) && !/[弱中強]$/.test(h) && !d.includes('炊飯器')) e('火加減がない「' + k + '」');
    if (/^オ/.test(h) && !/℃|W|トースター/.test(d)) e('温度がない「' + k + '」'); if (/^レ/.test(h) && !/\dW/.test(d)) e('W数がない「' + k + '」');
    if (/^[焼煮卵揚蒸茹オ]/.test(h) && !d.includes('→')) e('目安がない「' + k + '」');
    if (/^揚/.test(h) && !/℃/.test(S.join(''))) e('油の温度がない');
  }
}
const by = k => Object.entries(rs.reduce((a, r) => (a[r[k]] = (a[r[k]] || 0) + 1, a), {})).map(x => x.join(' ')).join(' / ');
console.log(`料理 ${rs.length}品\nジャンル ${by('genre')}\n種類 ${by('cat')}`); if (warn.length) console.log(`\n確認 ${warn.length}件\n` + warn.join('\n')); if (err.length) { console.log(`\n直す所 ${err.length}件\n` + err.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(root, 'app/data/library.js'), '// 自動で作られるファイル。直す時は tools/library/*.txt を直して node tools/build-library.mjs\nwindow.KOH_LIBRARY = ' + JSON.stringify(text) + ';\n');
console.log(`専門家のレシピと照合 ${rs.filter(r => r.sources.length).length}品 / まだ ${rs.filter(r => !r.sources.length).length}品`);
console.log('\n書き出しました app/data/library.js');
