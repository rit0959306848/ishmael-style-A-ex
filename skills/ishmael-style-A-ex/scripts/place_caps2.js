// Place every caption group where it overlaps neither the speaker's face nor a red keyword that is on screen at the same time.
// usage: node place_caps2.js <baseline captions.html> <face_canvas.json> <ovl_hosts.json> <out captions.html> [--apply]
const fs = require('fs');
const [, , BASE_IN, FACE, HOSTS, OUT, flag] = process.argv;
const BASE = 863, BAND_H = 94, M = 14, PX = 38;
const faces = JSON.parse(fs.readFileSync(FACE, 'utf8'));
const hosts = JSON.parse(fs.readFileSync(HOSTS, 'utf8'));
const kws = hosts.flatMap(h => h.kws.map(k => ({ s: h.start + k.s, e: h.start + k.e, top: k.top - 8, bot: k.bot + 8 })));
let html = fs.readFileSync(BASE_IN, 'utf8');
const re = /<div class="grp clip" id="(g\d+)" data-start="([\d.]+)" data-duration="([\d.]+)"([^>]*)>(.*?)<\/div>/g;
const log = [];
let prev = BASE;
const hit = (y, rects) => rects.some(r => y - M < r.bot && y + BAND_H + M > r.top);
html = html.replace(re, (m, id, s, d, attrs, inner) => {
  s = +s; const e = s + +d;
  const chars = [...inner.replace(/<[^>]+>/g, '')].length, halfW = Math.min(520, chars * PX / 2);
  // A group that only touches a full-screen speaker window at its edge must not be pushed up by that window's (taller) face: use keyed rows only.
  let near = faces.filter(f => f.t >= s - 0.2 && f.t <= e + 0.1);
  const nFull = near.filter(f => f.src === 'full').length;
  if (nFull && nFull < near.length / 2) near = near.filter(f => f.src !== 'full');
  const fr = near
    .filter(f => 540 - halfW - 10 < f.x + f.w && 540 + halfW + 10 > f.x)
    .map(f => ({ top: f.y - 0.05 * f.h, bot: f.y + 1.12 * f.h }));
  const kr = kws.filter(k => k.s < e - 0.15 && k.e > s + 0.15);   // ignore tiny overlaps at the edges
  const obst = [...fr, ...kr];
  let y = BASE, why = '';
  if (hit(BASE, obst)) {
    const faceBot = fr.length ? Math.max(...fr.map(r => r.bot)) : 0;
    const kwTop = kr.length ? Math.min(...kr.map(r => r.top)) : 1e9, kwBot = kr.length ? Math.max(...kr.map(r => r.bot)) : 0;
    const faceTop = fr.length ? Math.min(...fr.map(r => r.top)) : 1e9;
    const cands = [faceBot + 18, faceTop - BAND_H - 16, kwTop - BAND_H - 24, kwBot + 24, faceBot + 120].map(Math.round).filter(c => c > 340 && c < 1650);
    const ok = cands.filter(c => !hit(c, obst));
    y = ok.length ? ok.reduce((b, c) => Math.abs(c - prev) < Math.abs(b - prev) ? c : b) : Math.min(1650, Math.round(Math.max(faceBot, kwBot) + 18));
    why = `${fr.length && hit(BASE, fr) ? 'face ' : ''}${kr.length && hit(BASE, kr) ? 'kw ' : ''}`;
  }
  prev = y;
  if (y === BASE) return m;
  const off = y - BASE;
  log.push(`${id} ${s.toFixed(2)}-${e.toFixed(2)} ${why}-> y=${y}`);
  const a2 = /style="/.test(attrs) ? attrs.replace(/style="/, `style="top:${off}px;`) : `${attrs} style="top:${off}px"`;
  return `<div class="grp clip" id="${id}" data-start="${s}" data-duration="${d}"${a2}>${inner}</div>`;
});
console.log(log.length + ' groups moved\n' + log.join('\n'));
if (flag === '--apply') { fs.writeFileSync(OUT, html); console.log('written', OUT); }
