// 料理の絵（上から見た皿）と、調理中の動く場面を描く
(() => {
  const rnd = seed => { let h = 7; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;

  // 具のかたち（原点中心、およそ40px）
  const BIT = {
    half: (a, b) => `<path d="M-22 6a22 20 0 0 1 44 0z" fill="${a}"/><path d="M-22 6a22 20 0 0 1 44 0" fill="none" stroke="${b}" stroke-width="4"/><path d="M-11 0q4-7 10-8M4-8q6 2 8 8" stroke="#a9762f" stroke-width="2.5" fill="none" opacity=".55"/>`,
    strip: (a, b) => `<rect x="-22" y="-8" width="44" height="17" rx="5" fill="${a}"/><path d="M-20-2q10-5 20 0t20 0" stroke="${b}" stroke-width="5" fill="none"/>`,
    cube: (a, b) => `<path d="M-15-9 2-16l15 8-1 17-15 8-17-8z" fill="${b}"/><path d="M-15-9 2-16l15 8-16 8z" fill="${a}"/>`,
    round: (a, b) => `<circle r="20" fill="${b}"/><circle r="16.5" fill="${a}"/><g fill="#fff" opacity=".8">${[0, 60, 120, 180, 240, 300].map(d => `<ellipse cx="8" rx="3" ry="1.4" transform="rotate(${d})"/>`).join('')}</g><path d="M-10 6q8 6 18 0" stroke="#c28a35" stroke-width="3" opacity=".45" fill="none"/>`,
    renkon: (a, b) => `<circle r="25" fill="${b}"/><circle r="22" fill="${a}"/><g fill="${b}" opacity=".85">${[0, 51, 103, 154, 206, 257, 309].map(d => `<ellipse cx="13" rx="4.4" ry="3.2" transform="rotate(${d})"/>`).join('')}<circle r="2.6"/></g>`,
    ring: a => `<circle r="8" fill="none" stroke="${a}" stroke-width="5"/><circle r="10.5" fill="none" stroke="#5f9a34" stroke-width="1.5"/>`,
    crumb: a => `<circle r="5" fill="${a}"/><circle cx="7" cy="4" r="3.6" fill="${a}"/><circle cx="-2" cy="7" r="3" fill="${a}"/><circle cx="-1.5" cy="-1.5" r="1.3" fill="#fff" opacity=".8"/>`,
    leaf: a => `<path d="M0 10C-14 4-11-9 0-13 11-9 14 4 0 10z" fill="${a}"/><path d="M0 10V-8" stroke="#fff" opacity=".45" stroke-width="1.6"/>`,
    lemon: a => `<circle r="27" fill="${a}"/><circle r="22.5" fill="#fffbe0"/><g fill="${a}">${[0, 45, 90, 135, 180, 225, 270, 315].map(d => `<path d="M3 0 18-6q4 6 0 12z" transform="rotate(${d})"/>`).join('')}</g>`,
    mushroom: (a, b) => `<path d="M-5 2h10l2 18q-7 5-14 0z" fill="${b}"/><path d="M-20 5C-20-22 20-22 20 5q-20 7-40 0z" fill="${a}"/>`,
    shrimp: (a, b) => `<path d="M-14 10A16 16 0 1 1 12 10" fill="none" stroke="${a}" stroke-width="11" stroke-linecap="round"/><path d="M-13-4l6 3M-4-14l2 7M9-11l-4 6" stroke="${b}" stroke-width="3"/>`,
    noodle: a => `<g fill="none" stroke="${a}" stroke-width="4.5" stroke-linecap="round"><path d="M-20-4q10-14 20 0t20 0"/><path d="M-18 5q10-14 20 0t18 0"/><path d="M-14 14q8-12 16 0t14-2"/></g>`,
    egg: () => `<path d="M-24 2C-26-18-4-24 10-20 28-16 28 10 14 18-4 26-22 20-24 2z" fill="#fff"/><circle r="11" fill="#ffb01f"/><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".7"/>`
  };
  const bit = b => (BIT[b.s] || BIT.cube)(hex(b.c, '#e9a75b'), hex(b.c2, '#b9713a'));

  // 料理の土台
  const ring = (ps, f) => ps.map(([x, y], i) => f(x, y, i)).join('');
  const BASE = {
    omelet: sauce => `<ellipse cx="200" cy="222" rx="124" ry="92" fill="#e9b873"/><g fill="#fff5d8">${Array.from({ length: 26 }, (_, i) => `<ellipse cx="${200 + Math.cos(i * .242) * 119}" cy="${222 + Math.sin(i * .242) * 87}" rx="6" ry="3.4" transform="rotate(${i * 43} ${200 + Math.cos(i * .242) * 119} ${222 + Math.sin(i * .242) * 87})"/>`).join('')}</g>
      <path d="M82 206C78 142 142 112 206 114s118 38 114 98-56 90-122 90S86 266 82 206z" fill="#e79a0c"/><path d="M84 198C82 138 144 108 206 110s114 40 110 94-54 86-118 86S88 256 84 198z" fill="#ffc21f"/>
      <path d="M112 160q42-34 96-31M108 232q20 34 62 42M258 138q34 22 36 58" stroke="#ffe27c" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M140 172C150 128 226 124 262 150s42 66 20 92c-14 18-6 48-32 54s-34-22-62-24-60-12-64-42 10-36 16-58z" fill="#000" opacity=".1" transform="translate(3 7)"/>
      <path d="M140 172C150 128 226 124 262 150s42 66 20 92c-14 18-6 48-32 54s-34-22-62-24-60-12-64-42 10-36 16-58z" fill="${sauce}"/><path d="M152 176q10-30 52-32M270 176q12 24 2 42" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75"/>`,
    pasta: sauce => `<circle cx="200" cy="200" r="112" fill="${sauce}"/><g fill="none" stroke-linecap="round" stroke-width="8">${Array.from({ length: 15 }, (_, i) => `<ellipse cx="${200 + (i % 3 - 1) * 12}" cy="${200 + (i % 4 - 1.5) * 10}" rx="${96 - i * 4.6}" ry="${78 - i * 3}" stroke="${i % 2 ? '#ffd873' : '#f0b944'}" transform="rotate(${i * 37} 200 200)"/>`).join('')}</g><path d="M140 190q20-60 70-50t60 60-50 60-80-70z" fill="${sauce}" opacity=".9"/>`,
    bowl: sauce => `<circle cx="200" cy="200" r="116" fill="#fffaf0"/><g fill="#ece2cf">${Array.from({ length: 60 }, (_, i) => `<ellipse cx="${200 + Math.cos(i * 2.4) * Math.sqrt(i) * 14}" cy="${200 + Math.sin(i * 2.4) * Math.sqrt(i) * 14}" rx="6" ry="3" transform="rotate(${i * 67} ${200 + Math.cos(i * 2.4) * Math.sqrt(i) * 14} ${200 + Math.sin(i * 2.4) * Math.sqrt(i) * 14})"/>`).join('')}</g><path d="M122 180q20-64 90-60t76 70-60 92-106-102z" fill="${sauce}"/>`,
    soup: sauce => `<circle cx="200" cy="200" r="122" fill="${sauce}"/><path d="M108 178a96 96 0 0 1 70-68" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".6"/><path d="M160 214q36 34 84 4" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".55"/>`,
    grill: sauce => `<path d="M104 222q-8-66 54-92t120 20 20 112-94 46-100-86z" fill="${sauce}"/><path d="M116 212q0-52 48-72t96 18 12 84-72 34-84-64z" fill="#b5642c"/><path d="M142 178l92-28M134 212l130-40M150 240l112-34" stroke="#6f3312" stroke-width="8" stroke-linecap="round"/>`,
    salad: sauce => `<g>${Array.from({ length: 20 }, (_, i) => `<path d="M0 34C-34 20-30-22 0-38 30-22 34 20 0 34z" fill="${['#57b04a', '#86cc5a', '#2f8d46', '#b7e07c'][i % 4]}" transform="translate(${200 + Math.cos(i * 2.4) * (92 - i * 3)} ${200 + Math.sin(i * 2.4) * (92 - i * 3)}) rotate(${i * 73}) scale(1.35)"/>`).join('')}</g><path d="M140 190q40-40 70 0t60-10" stroke="${sauce}" stroke-width="9" fill="none" stroke-linecap="round"/>`,
    fried: () => ring([[150, 160], [208, 142], [258, 178], [156, 222], [212, 200], [262, 240], [204, 262]], (x, y, i) => `<g transform="translate(${x} ${y}) rotate(${i * 51})"><path d="M-34-4q-2-26 22-28t38 10 8 38-38 14-30-34z" fill="#a85c17"/><path d="M-32-8q0-24 22-25t34 12 4 32-34 10-26-29z" fill="#e39a35"/><g fill="#ffd27a"><circle cx="-14" cy="-12" r="4"/><circle cx="4" cy="-18" r="3"/><circle cx="12" cy="0" r="4"/><circle cx="-6" cy="6" r="3"/></g></g>`),
    dumpling: () => ring([0, 1, 2, 3, 4, 5].map(i => [Math.round(200 + Math.cos(i * 1.047) * 62), Math.round(204 + Math.sin(i * 1.047) * 62)]), (x, y, i) => `<g transform="translate(${x} ${y}) rotate(${i * 60 + 90}) scale(1.25)"><path d="M-36 12q36-52 72 0-36 20-72 0z" fill="#c9822f"/><path d="M-36 8q36-54 72 0-36 14-72 0z" fill="#fff0cf"/><path d="M-22-5l6 9M-10-13l4 10M4-15v10M17-9l-4 9" stroke="#dcb877" stroke-width="3.5" stroke-linecap="round"/></g>`),
    toast: sauce => ring([[164, 176], [234, 232]], (x, y, i) => `<g transform="translate(${x} ${y}) rotate(${i ? 14 : -12})"><path d="M-62-34q-10-36 28-38h68q38 2 28 38v88q0 14-14 14h-96q-14 0-14-14z" fill="#b8702a"/><path d="M-50-32q-8-28 20-29h60q28 1 20 29v80q0 8-8 8h-84q-8 0-8-8z" fill="#ffe3a8"/><path d="M-36-22q34-26 70 0t-4 58-60 2-6-60z" fill="${sauce}"/></g>`),
    onigiri: () => ring([[200, 142], [144, 238], [256, 238]], (x, y, i) => `<g transform="translate(${x} ${y}) rotate(${(i - 1) * 8})"><path d="M-10-50q10-12 20 0l42 72q8 18-12 20h-80q-20-2-12-20z" fill="#fffdf6" stroke="#e0d6c0" stroke-width="4"/><path d="M-22 6h44v36h-44z" fill="#24382f"/></g>`),
    curry: sauce => `<circle cx="200" cy="200" r="118" fill="${sauce}"/><path d="M200 82a118 118 0 0 0 0 236q-44-54-8-114t8-122z" fill="#fffaf0"/><g fill="#ece2cf">${Array.from({ length: 22 }, (_, i) => `<ellipse cx="${108 + i * 37 % 76}" cy="${132 + i * 53 % 138}" rx="6" ry="3" transform="rotate(${i * 67} ${108 + i * 37 % 76} ${132 + i * 53 % 138})"/>`).join('')}</g><path d="M238 118q44 20 52 66" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".5"/>`,
    nabe: sauce => `<rect x="52" y="180" width="296" height="40" rx="20" fill="#1b1720"/><circle cx="200" cy="200" r="126" fill="#3a3340"/><circle cx="200" cy="200" r="112" fill="${sauce}"/><path d="M116 176a88 88 0 0 1 60-58" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".6"/>`,
    ramen: sauce => `<circle cx="200" cy="200" r="124" fill="#e8402f"/><circle cx="200" cy="200" r="112" fill="${sauce}"/><g fill="none" stroke-linecap="round" stroke-width="8">${Array.from({ length: 9 }, (_, i) => `<path d="M${116 + i * 4} ${166 + i * 11}q42-34 84 0t${84 - i * 7} 0" stroke="${i % 2 ? '#ffe9a8' : '#f5cf6b'}"/>`).join('')}</g><g transform="translate(262 142)"><circle r="24" fill="#fff"/><path d="M-9 5a10 10 0 1 1 10 8" fill="none" stroke="#ff7f9c" stroke-width="5" stroke-linecap="round"/></g>`,
    pizza: sauce => `<circle cx="200" cy="200" r="122" fill="#d98f35"/><circle cx="200" cy="200" r="106" fill="${sauce}"/><g fill="#ffe08a">${Array.from({ length: 15 }, (_, i) => `<circle cx="${Math.round(200 + Math.cos(i * 2.4) * Math.sqrt(i) * 24)}" cy="${Math.round(200 + Math.sin(i * 2.4) * Math.sqrt(i) * 24)}" r="${15 + i % 3 * 5}"/>`).join('')}</g><path d="M200 78v244M94 139l212 122M94 261l212-122" stroke="#b8702a" stroke-width="3" opacity=".5"/>`,
    cake: sauce => `<circle cx="200" cy="206" r="118" fill="#b8702a"/><circle cx="200" cy="198" r="116" fill="${sauce}"/><circle cx="200" cy="198" r="84" fill="#fff" opacity=".25"/><g fill="#fffaf0" stroke="#e6d6bd" stroke-width="2">${Array.from({ length: 12 }, (_, i) => `<circle cx="${Math.round(200 + Math.cos(i * .5236) * 98)}" cy="${Math.round(198 + Math.sin(i * .5236) * 98)}" r="13"/>`).join('')}</g>`,
    pudding: sauce => `<circle cx="200" cy="204" r="104" fill="#8a4a1a"/><circle cx="200" cy="200" r="92" fill="#ffd873"/><circle cx="200" cy="200" r="64" fill="${sauce}"/><path d="M160 184q12-26 40-26" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".7"/>`,
    sweets: sauce => ring([[200, 136], [262, 184], [238, 254], [162, 254], [138, 184], [200, 204]], (x, y, i) => `<g transform="translate(${x} ${y}) rotate(${i * 40})"><circle cy="4" r="36" fill="#a8652b"/><circle r="35" fill="${i % 2 ? '#f0c07a' : sauce}"/><path d="M-18-8q8-14 22-14" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".65"/><g fill="#7a4326" opacity=".7"><circle cx="8" cy="8" r="4"/><circle cx="-10" cy="12" r="3"/><circle cx="16" cy="-8" r="3"/></g></g>`),
    plate: sauce => `<path d="M108 210q-8-74 66-92t122 48-8 112-110 24-70-92z" fill="${sauce}"/><path d="M134 178q20-38 66-38" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".5"/>`
  };

  function food(r) {
    const d = r.dish || {}, R = rnd(r.id || r.title || 'x'), sauce = hex(d.sauce, '#ffd9cf');
    let out = (BASE[d.kind] || BASE.plate)(sauce), k = 0;
    const bits = (Array.isArray(d.bits) ? d.bits : []).slice(0, 6);
    const all = bits.flatMap(b => Array.from({ length: Math.min(16, Math.max(1, +b.n || 4)) }, () => b));
    all.sort((a, b) => /crumb|leaf/.test(a.s) - /crumb|leaf/.test(b.s));
    const star = /^(pudding|sweets|dumpling|toast|onigiri|fried)$/.test(d.kind), big = all.filter(b => !/crumb|leaf/.test(b.s)).length || 1;
    for (const b of all) {
      const small = /crumb|leaf/.test(b.s), a = k * 2.4 + R() * .5, rad = star ? 98 + R() * 14 : small ? 20 + R() * 70 : 12 + Math.sqrt(k / big) * 72;
      const x = 208 + Math.cos(a) * rad, y = 204 + Math.sin(a) * rad * .92, s = star ? .8 : small ? .9 + R() * .5 : 1 + R() * .2; k++;
      const t = `rotate(${Math.round(R() * 360)}) scale(${s.toFixed(2)})`;
      out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${small ? '' : `<ellipse cx="3" cy="8" rx="${19 * s}" ry="${13 * s}" fill="#5a2410" opacity=".16"/>`}<g transform="${t}">${bit(b)}</g></g>`;
    }
    return out;
  }
  // 皿ごと
  function dish(r, o = {}) {
    const rim = hex(r.dish && r.dish.rim, '#2446c8');
    return `<svg class="dish" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" ${o.size ? `width="${o.size}" height="${o.size}"` : ''} aria-hidden="true">
    <circle cx="200" cy="200" r="194" fill="#fff"/><path d="M200 6a194 194 0 0 1 0 388 188 188 0 0 0 0-388z" fill="#d9deee"/>
    <circle cx="200" cy="200" r="183" fill="none" stroke="${rim}" stroke-width="5"/><circle cx="200" cy="200" r="171" fill="none" stroke="${rim}" stroke-width="12" stroke-dasharray="1 20.488" stroke-linecap="round"/>
    <circle cx="200" cy="200" r="154" fill="#e6eaf5"/><circle cx="202" cy="203" r="150" fill="#fbfcff"/><g class="food"><g transform="translate(200 200) scale(1.2) translate(-200 -206)">${food(r)}</g></g></svg>`;
  }

  // 調理の場面（CSSで動く）
  const steam = `<g class="steam" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"><path d="M150 96q-16-18 0-36t0-36"/><path d="M200 88q-16-18 0-36t0-36"/><path d="M250 96q-16-18 0-36t0-36"/></g>`;
  const fire = `<g class="fire">${[130, 165, 200, 235, 270].map((x, i) => `<path style="--i:${i}" d="M${x} 300c-18-16-8-28 0-42 8 14 18 26 0 42z" fill="${i % 2 ? '#ff7a1a' : '#e8402f'}"/>`).join('')}</g>`;
  const pan = inner => `<ellipse cx="200" cy="252" rx="150" ry="26" fill="#1b1720" opacity=".18"/><rect x="320" y="196" width="88" height="20" rx="10" fill="#1b1720"/><path d="M66 190h268l-22 52q-6 12-22 12H110q-16 0-22-12z" fill="#2c2733"/><ellipse cx="200" cy="190" rx="134" ry="30" fill="#453e50"/><ellipse cx="200" cy="192" rx="118" ry="23" fill="#2c2733"/>${inner}`;
  const pot = (c, inner = '') => `<rect x="306" y="186" width="96" height="18" rx="9" fill="#1b1720"/><path d="M92 170h216v64q0 24-24 24H116q-24 0-24-24z" fill="#2446c8"/><path d="M92 170h30v88h-6q-24 0-24-24z" fill="#4a6bea"/><ellipse cx="200" cy="170" rx="108" ry="26" fill="#16309a"/><ellipse cx="200" cy="174" rx="96" ry="20" fill="${c}"/>${inner}`;
  const bub = (c, n = 5) => `<g class="bub" fill="${c}">${Array.from({ length: n }, (_, i) => `<circle style="--i:${i}" cx="${140 + i * 30}" cy="${172 + (i % 2) * 8}" r="${6 + i % 3 * 2}"/>`).join('')}</g>`;
  const bitsOf = r => { const b = (r.dish && r.dish.bits || []).filter(x => !/crumb|leaf/.test(x.s)); return b.length ? b : [{ s: 'cube', c: '#f0c48e', c2: '#c9823f' }]; };
  const SCENE = {
    chop: r => `<rect x="50" y="216" width="300" height="38" rx="14" fill="#c98544"/><rect x="50" y="208" width="300" height="30" rx="14" fill="#eeb56c"/>${[0, 1, 2, 3].map(i => `<g transform="translate(${96 + i * 34} ${196 - (i % 2) * 4})"><g class="hop" style="--i:${i}">${bit(bitsOf(r)[i % bitsOf(r).length])}</g></g>`).join('')}<ellipse cx="292" cy="186" rx="44" ry="25" fill="#f4e4f0"/><path d="M262 170q28 14 0 34M278 164q26 22 0 46" stroke="#c489b4" stroke-width="4" fill="none"/><g class="knife"><path d="M128 66h122v74q-84 2-122-74z" fill="#f4f6fb"/><path d="M128 66h122v16H136z" fill="#c3cadb"/><rect x="246" y="60" width="94" height="28" rx="12" fill="#1b1720"/><circle cx="270" cy="74" r="4" fill="#fff"/><circle cx="312" cy="74" r="4" fill="#fff"/></g>`,
    fry: r => `${fire}<g class="shake">${pan('')}${[0, 1, 2, 3, 4, 5].map(i => `<g transform="translate(${120 + i * 32} ${184 + (i % 2) * 8})"><g class="toss" style="--i:${i}">${bit(bitsOf(r)[i % bitsOf(r).length])}</g></g>`).join('')}</g>`,
    egg: () => `${fire}${pan(`<ellipse class="yolk" cx="200" cy="191" rx="108" ry="20" fill="#ffc21f"/><path class="yolk2" d="M130 190q30-16 60 0t70-2" stroke="#ffe88f" stroke-width="8" fill="none" stroke-linecap="round"/>`)}<g class="stick"><path d="M204 190 262 40M222 190 290 48" stroke="#c98544" stroke-width="8" stroke-linecap="round"/></g>`,
    roux: () => `${fire}${pot('#ffdd85', bub('#fff3c4'))}<g class="stick"><path d="M200 172 262 34" stroke="#c98544" stroke-width="12" stroke-linecap="round"/><ellipse cx="200" cy="172" rx="18" ry="9" fill="#a8652b"/></g>`,
    simmer: () => `${fire}${pot('#fff1e2', bub('#fff'))}${steam}<g class="stick"><path d="M200 174 258 30" stroke="#c98544" stroke-width="12" stroke-linecap="round"/></g>`,
    mix: () => `<path d="M84 150h232q0 110-92 110h-48q-92 0-92-110z" fill="#ff7f9c"/><path d="M84 150h34q2 80 64 110h-6q-92 0-92-110z" fill="#ffb0c1"/><ellipse cx="200" cy="150" rx="116" ry="28" fill="#e85d7e"/><ellipse cx="200" cy="154" rx="100" ry="21" fill="#ffdd85"/><g class="stick"><path d="M206 108 250 18" stroke="#1b1720" stroke-width="12" stroke-linecap="round"/><g fill="none" stroke="#c3cadb" stroke-width="5"><path d="M206 106c-38 18-38 50-18 56 24-4 34-30 18-56z"/><path d="M206 106c-14 24-22 40-18 56 12-14 18-34 18-56z"/></g></g>`,
    bake: r => `<rect x="76" y="60" width="248" height="200" rx="22" fill="#e8402f"/><rect x="100" y="104" width="200" height="126" rx="14" fill="#3a1a12"/><rect class="glow" x="100" y="104" width="200" height="126" rx="14" fill="#ff9a2e"/><path d="M130 190h140l-12 26H142z" fill="#fff"/>${[0, 1, 2].map(i => `<g transform="translate(${164 + i * 36} 180)">${bit(bitsOf(r)[i % bitsOf(r).length])}</g>`).join('')}<circle cx="112" cy="82" r="9" fill="#fff"/><circle cx="140" cy="82" r="9" fill="#fff"/>`,
    wait: () => `<circle cx="200" cy="160" r="104" fill="#1b1720"/><circle cx="200" cy="160" r="90" fill="#fff"/><g stroke="#1b1720" stroke-width="8" stroke-linecap="round"><path d="M200 86v10M274 160h-10M200 234v-10M126 160h10"/><path d="M200 160v-38"/><path class="hand" d="M200 160V96" stroke="#e8402f"/></g><circle cx="200" cy="160" r="9" fill="#1b1720"/>`,
    plate: r => `<g class="serve" transform="translate(60 14) scale(.7)">${dish(r).replace('<svg', '<svg width="400" height="400"')}</g><g class="spark">${[[70, 70], [336, 84], [320, 230], [84, 236]].map(([x, y], i) => `<path style="--i:${i}" d="M${x} ${y - 18}q3 15 18 18-15 3-18 18-3-15-18-18 15-3 18-18z" fill="#fff"/>`).join('')}</g>`
  };
  const scene = (act, r) => `<svg class="scene" viewBox="0 0 420 310" aria-hidden="true">${(SCENE[act] || SCENE.mix)(r)}</svg>`;
  window.KohArt = { dish, scene, bit, acts: Object.keys(SCENE), kinds: Object.keys(BASE), shapes: Object.keys(BIT) };
})();
