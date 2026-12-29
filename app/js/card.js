// Instagram用の画像を作る
(() => {
  const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
  const dark = c => { const n = parseInt(c.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) < 150; };
  const cover = (g, im, x, y, w, h) => { const s = Math.max(w / im.width, h / im.height), W = w / s, H = h / s; g.drawImage(im, (im.width - W) / 2, (im.height - H) / 2, W, H, x, y, w, h); };
  function wrap(g, t, w) { const out = []; let l = ''; for (const c of t) { if (g.measureText(l + c).width > w && l) { out.push(l); l = c; } else l += c; } if (l) out.push(l); return out; }
  function ring(g, text, x, y, r, size) {
    g.save(); g.translate(x, y); g.font = `${size}px Shrikhand, cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = Math.max(1, Math.round(2 * Math.PI * r / g.measureText(text).width)), all = text.repeat(n), tot = g.measureText(all).width; let a = -Math.PI / 2;
    for (const c of all) { const w = g.measureText(c).width / tot * Math.PI * 2; g.save(); g.rotate(a + w / 2 + Math.PI / 2); g.fillText(c, 0, -r); g.restore(); a += w; } g.restore();
  }
  async function draw(cv, { recipe, photo, style, tall, date }) {
    const W = 1080, H = tall ? 1920 : 1350, g = cv.getContext('2d'); cv.width = W; cv.height = H;
    const name = recipe.short || recipe.title;
    await Promise.all(['80px Shrikhand', '80px "Dela Gothic One"'].map(f => document.fonts.load(f, "KOH's " + recipe.title + name).catch(() => 0)));
    const c = recipe.color, ink = dark(c) ? '#fff' : '#1b1720';
    const im = photo ? await load(photo) : await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(window.KohArt.dish(recipe, { size: 1000 })));
    const title = (x, y, w, size, color, max = 3) => { g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let s = size, L; do { g.font = `${s}px "Dela Gothic One", sans-serif`; L = wrap(g, name, w); s -= 4; } while (L.length > max && s > 40); L.forEach((t, i) => g.fillText(t, x, y + i * s * 1.22)); return y + L.length * s * 1.22; };
    g.fillStyle = c; g.fillRect(0, 0, W, H);
    if (style === 'plate') {
      const r = 430, cy = H * .47; g.fillStyle = ink; ring(g, "KOH's Kitchen  ✦  ", W / 2, cy, r + 62, 58);
      g.save(); g.beginPath(); g.arc(W / 2, cy, r, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(0, cy - r, W, 2 * r); cover(g, im, W / 2 - r, cy - r, 2 * r, 2 * r); g.restore();
      g.lineWidth = 16; g.strokeStyle = '#fff'; g.beginPath(); g.arc(W / 2, cy, r, 0, 7); g.stroke();
      title(70, cy + r + 200, W - 140, 84, ink, 2);
    } else if (style === 'full' && photo) {
      cover(g, im, 0, 0, W, H); const s = g.createLinearGradient(0, H * .55, 0, H); s.addColorStop(0, '#0000'); s.addColorStop(1, '#000b'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff'; g.font = '76px Shrikhand, cursive'; g.textAlign = 'left'; g.fillText("KOH's Kitchen", 64, 130 + (tall ? 130 : 0)); title(64, H - (tall ? 400 : 190), W - 128, 100, '#fff', 2);
    } else {
      const top = tall ? 360 : 190, ph = H - top - (tall ? 560 : 360); g.fillStyle = ink; g.font = '104px Shrikhand, cursive'; g.textAlign = 'left'; g.fillText("KOH's Kitchen", 60, top - 60);
      g.fillStyle = '#fff'; g.fillRect(60, top, W - 120, ph + 20); if (photo) cover(g, im, 80, top + 20, W - 160, ph - 20); else { const s = Math.min(W - 200, ph - 40); g.drawImage(im, (W - s) / 2, top + (ph + 20 - s) / 2, s, s); }
      title(60, top + ph + 140, W - 120, 92, ink, 2);
    }
    if (date) { g.fillStyle = style === 'full' && photo ? '#fff' : ink; g.font = '600 34px "Zen Kaku Gothic New", sans-serif'; g.textAlign = 'right'; g.fillText(date, W - 64, H - (tall ? 180 : 56)); }
  }
  window.Card = { draw };
})();
