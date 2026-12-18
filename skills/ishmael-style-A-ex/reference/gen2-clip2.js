// Generates the HyperFrames project (index.html + compositions/*.html) for clip 2 (Vox style, keyed speaker, no circle).
const fs = require('fs'), path = require('path');
const B = path.resolve(__dirname, '..', '..');
const HF = path.join(B, 'hf');
fs.mkdirSync(path.join(HF, 'compositions'), { recursive: true });
const words = JSON.parse(fs.readFileSync(path.join(__dirname, 'words.json'), 'utf8'));
const meta = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HF, 'assets', 'shots.json'), 'utf8')).map(s => [s.id, s]));
const DUR = 193.9;
const TITLE_END = 10.2;
const r2 = x => Math.round(x * 100) / 100;

// path waypoints: [fraction of shot, zoom, dx, dy, rotation]; zoom 1 = exactly covers the frame
const S = [
  { img: '01', id: '01', t0: 0, t1: 12.2, path: [[0, 1.0, 0, 0, 0], [1, 1.2, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 6.0, a: 'เซ็กส์', t: 'เซ็กส์', d: 2.2 }, { at: 8.2, a: 'เสี่ยง', t: 'เสี่ยงติดเชื้อ', d: 3.2 }] },
  { img: '02', id: '02', t0: 12.2, t1: 25.0, path: [[0, 1.0, 0, 0, 0], [1, 1.18, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 14.8, a: 'ฉีด', t: 'ฉีดทางเส้นเลือด', d: 2.0 }, { at: 16.9, a: 'เบรค', t: 'เบรควงจรสติ', d: 3.0 }, { at: 22.9, a: 'วิเคราะห์', t: 'คิดวิเคราะห์', d: 2.0 }] },
  { img: '03', id: '03', t0: 25.0, t1: 41.5, sway: true, path: [[0, 1.08, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 25.1, a: 'ยับยั้ง', t: 'ยับยั้งชั่งใจ', d: 3.0 }, { at: 35.0, a: 'ระมัดระวัง', t: 'ระมัดระวัง', d: 2.4 }, { at: 39.6, a: 'ขาด', t: 'ขาดสติ', d: 1.9 }] },
  { img: '05', id: '05', t0: 41.5, t1: 45.7, path: [[0, 1.0, 0, 0, 0], [1, 1.18, -20, 0, 0]], tr: 'dip',
    kw: [{ at: 42.9, a: 'คอน', t: 'คอนดอม', d: 1.6 }, { at: 44.8, a: 'เข็ม', t: 'ใช้เข็มร่วมกัน', d: 1.3 }] },
  { img: '04', id: '04', t0: 45.7, t1: 49.8, path: [[0, 1.14, -35, 0, -1.0], [1, 1.2, 35, 0, 1.0]], tr: 'whip-l',
    kw: [{ at: 47.2, a: 'ปาร์ตี้', t: 'ปาร์ตี้หมู่', d: 2.4 }] },
  { img: '06', id: '06', t0: 49.8, t1: 62.5, path: [[0, 1.0, 0, 0, 0], [1, 1.2, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 50.3, a: 'ปนเป', t: 'ติดเชื้อผสมปนเป', d: 2.4 }, { at: 52.9, a: 'จำเป็น', t: 'ไม่จำเป็นต้องบ่อย', d: 2.4 }, { at: 57.8, a: 'นาน', t: 'นานๆ ที', d: 1.9 }, { at: 61.6, a: 'เดือน', t: 'สามเดือนครั้ง', d: 1.1 }] },
  { img: '07', id: '07', t0: 62.5, t1: 74.0, path: [[0, 1.04, 0, 0, 0], [1, 1.12, -10, 0, 0]], tr: 'dip',
    kw: [{ at: 67.0, a: 'ตั้งใจ', t: 'ตั้งใจทำงาน', d: 2.4 }, { at: 69.7, a: 'นิสัย', t: 'นิสัยดี', d: 1.9 }, { at: 71.7, a: 'รับ', t: 'รับผิดชอบ', d: 2.3 }] },
  { img: '07', id: '07b', t0: 74.0, t1: 86.0, path: [[0, 1.16, 20, 0, 0], [1, 1.04, 0, 0, 0]], tr: 'whip-r',
    kw: [{ at: 75.8, a: 'ข้าราชการ', t: 'ข้าราชการ', d: 2.2 }, { at: 79.8, a: 'ออฟฟิศ', t: 'พนักงานออฟฟิศ', d: 2.6 }, { at: 84.1, a: 'สุขภาพ', t: 'ดูแลสุขภาพ', d: 1.9 }] },
  { img: '08', id: '08', t0: 86.0, t1: 95.5, path: [[0, 1.0, 0, 0, 0], [1, 1.08, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 87.7, a: 'หยุด', t: 'วันหยุด', d: 1.9 }, { at: 92.0, a: 'ประสบ', t: 'ประสบความสำเร็จ', d: 2.6 }] },
  { img: '09', id: '09', t0: 95.5, t1: 103.7, path: [[0, 1.04, 0, 0, 0], [1, 1.14, 0, 0, 1.5]], tr: 'zoom',
    kw: [{ at: 96.9, a: 'รางวัล', t: 'รางวัลให้ตัวเอง', d: 2.6 }, { at: 101.0, a: 'เซ็กส์', t: 'ความสุขคือเซ็กส์', d: 2.4 }] },
  { img: '10', id: '10', t0: 103.7, t1: 111.7, path: [[0, 1.0, 0, 0, 0], [1, 1.22, 0, 0, 0]], tr: 'dip', blurBg: true,
    kw: [{ at: 103.9, a: 'เต็ม', t: 'ไม่เต็มกราฟ', d: 2.2 }, { at: 107.7, a: 'เซ็กส์', t: 'เซ็กส์ผสมสาร', d: 2.6 }] },
  { img: '11', id: '11', t0: 111.7, t1: 124.2, path: [[0, 1.0, 0, 0, 0], [1, 1.16, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 117.8, a: 'เก้า', t: '99 เปอร์เซ็นต์', d: 2.6 }, { at: 120.7, a: 'สอง', t: 'ครั้งที่สอง', d: 2.2 }] },
  { img: '12', id: '12', t0: 124.2, t1: 132.4, path: [[0, 1.0, 0, 0, 0], [1, 1.12, 0, 0, 0]], tr: 'whip-l',
    kw: [{ at: 126.1, a: 'เดือน', t: 'ทุกเดือน', d: 1.5 }, { at: 127.5, a: 'สัปดาห์', t: 'ทุกสองสัปดาห์', d: 1.1 }, { at: 128.7, a: 'สัปดาห์', t: 'ทุกสัปดาห์', d: 2.0 }] },
  { img: '13', id: '13', t0: 132.4, t1: 145.5, path: [[0, 1.06, 0, 0, 0], [1, 1.34, 0, 0, 0]], tr: 'whip-r',
    kw: [{ at: 133.0, a: 'สแตนด์', t: 'สแตนด์บาย', d: 1.7 }, { at: 134.8, a: 'ฉีด', t: 'ฉีดสารทุกครั้ง', d: 2.0 }, { at: 142.1, a: 'กระตุ้น', t: 'กระตุ้น', d: 1.8 }] },
  { img: '14', id: '14', t0: 145.5, t1: 162.4, path: [[0, 1.0, 0, 0, 0], [1, 1.1, 0, 0, 0]], tr: 'dip',
    kw: [{ at: 145.8, a: 'ระมัดระวัง', t: 'ไม่ระมัดระวัง', d: 1.5 }, { at: 147.4, a: 'ทำลาย', t: 'ทำลายชีวิต', d: 2.2 }, { at: 150.1, a: 'อักเสบ', t: 'ตับอักเสบ', d: 1.8 }, { at: 159.6, a: 'ติด', t: 'ติดเซ็กส์ ติดไอซ์', d: 2.6 }] },
  { img: '15', id: '15', t0: 162.4, t1: 176.0, path: [[0, 1.12, 0, 0, 0], [1, 1.0, 0, 0, 0]], tr: 'zoom',
    kw: [{ at: 166.0, a: 'รักษา', t: 'มีวิธีรักษา', d: 1.3 }, { at: 167.4, a: 'ยา', t: 'มียาให้กิน', d: 1.9 }, { at: 171.0, a: 'จิตวิทยา', t: 'นักจิตวิทยา', d: 1.8 }] },
  { img: '15', id: '15b', t0: 176.0, t1: 193.9, path: [[0, 1.0, 0, 0, 0], [1, 1.2, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 175.8, a: 'เลิก', t: 'เลิกหรือบรรเทา', d: 2.6 }, { at: 179.9, a: 'ใหม่', t: 'ชีวิตใหม่', d: 2.3 }, { at: 182.8, a: 'พอดี', t: 'ความสุขที่พอดี', d: 2.3 }] },
];
const FULL = [{ id: 'f1', src: 'assets/spk-f1.mp4', s: 0, d: 4.5, vis: [0, 4.2] },
              { id: 'f2', src: 'assets/spk-f2.mp4', s: 29.6, d: 3.6, vis: [29.8, 33.0] },
              { id: 'f3', src: 'assets/spk-f3.mp4', s: 185.9, d: 8.0, vis: [186.1, DUR] }];

const snap = (at, a) => {
  let best = null;
  for (const w of words) if (w.w === a && Math.abs(w.s - at) <= 3 && (!best || Math.abs(w.s - at) < Math.abs(best.s - at))) best = w;
  if (!best) console.log('WARN no anchor', a, at);
  return best ? best.s : at;
};
const BASE = 1080 / 1512;
const kwSize = t => Math.min(200, Math.max(84, Math.floor(1400 / [...t].length)));

S.forEach((sh, i) => {
  const m = meta[sh.img];
  const start = i === 0 ? 0 : sh.t0 - 0.25;
  const end = i === S.length - 1 ? DUR : sh.t1 + 0.25;
  sh.start = r2(start); sh.dur = r2(end - start);
  const D = sh.dur;
  const hasCut = m.hasCut;
  let ox = 540, oy = 760;
  if (hasCut) { ox = (m.left + m.right) / 2; oy = m.top + 0.22 * (m.bottom - m.top); }
  const yWord = hasCut ? (m.top < 400 ? Math.max(380, m.top + 140) : Math.max(330, m.top - 80)) : 380;
  const FRONT = new Set(['01', '03', '02', '06', '07', '08', '09', '10', '11']);
  const front = hasCut && FRONT.has(sh.img);
  const kws = sh.kw.map((k, j) => {
    const abs0 = snap(k.at, k.a) - 0.05;
    const s0 = abs0 - sh.start;
    const d = r2(Math.min(k.d, end - abs0 - 0.05));
    let size = kwSize(k.t), top;
    if (hasCut && !front && m.top >= 380) {
      for (;;) {
        const boxH = 1.15 * size; top = Math.max(350, Math.round(m.top - 0.6 * boxH));
        if (top + boxH - m.top <= 0.45 * boxH || size <= 100) break;
        size = Math.floor(size * 0.92);
      }
    } else top = Math.max(350, yWord - Math.round(size * 0.6));
    if (front) top = 360;
    if (abs0 < TITLE_END) top = Math.max(top, 470);      // keep clear of the title card
    return { id: `${sh.id}-k${j + 1}`, s: r2(Math.max(0.2, s0)), d, t: k.t, size, top, abs: r2(abs0) };
  });
  sh.kws = kws;
  const kwHtml = kws.map(k => `<p class="kw clip" id="s${k.id}" data-start="${k.s}" data-duration="${k.d}" style="top:${k.top}px;font-size:${k.size}px;color:${m.lum > 140 ? '#B5201A' : '#FF5148'}">${k.t}</p>`).join('\n    ');
  const tw = (el, f) => {
    const pts = sh.path.map(([fr, z, dx, dy, rot]) => {
      const zf = 1 + f * (z - 1);
      return { fr, sc: BASE * zf, x: Math.round(((540 - ox) * (zf - 1) - dx * f) * 10) / 10, y: Math.round(((960 - oy) * (zf - 1) - dy * f) * 10) / 10, rot };
    });
    let js = `tl.fromTo("${el}",{scale:${pts[0].sc.toFixed(4)},x:${pts[0].x},y:${pts[0].y},rotation:${pts[0].rot}},{scale:${pts[1].sc.toFixed(4)},x:${pts[1].x},y:${pts[1].y},rotation:${pts[1].rot},duration:${D},ease:"none"},0);`;
    if (sh.sway) {
      js = `tl.fromTo("${el}",{scale:${pts[0].sc.toFixed(4)},x:${pts[0].x},y:${pts[0].y},rotation:0},{scale:${pts[1].sc.toFixed(4)},duration:${D},ease:"none"},0);` +
        [0.8, -0.7, 0.9, -0.6, 0.5, -0.4, 0.6, -0.5].map((a, k, arr) => `tl.to("${el}",{x:${(pts[0].x + a * 14 * f).toFixed(1)},y:${(pts[0].y - a * 8 * f).toFixed(1)},rotation:${(a * 0.5).toFixed(2)},duration:${(Math.floor(D / arr.length * 1000) / 1000).toFixed(3)},ease:"sine.inOut"},${(k * Math.floor(D / arr.length * 1000) / 1000).toFixed(3)});`).join('');
    }
    return js;
  };
  let entrance = '';
  if (sh.tr === 'whip-l') entrance = `tl.fromTo("#root",{x:200},{x:0,duration:0.45,ease:"power3.out"},0);`;
  if (sh.tr === 'whip-r') entrance = `tl.fromTo("#root",{x:-200},{x:0,duration:0.45,ease:"power3.out"},0);`;
  if (sh.tr === 'zoom') entrance = `tl.fromTo("#root",{scale:1.14,transformOrigin:"540px 960px"},{scale:1,duration:0.5,ease:"power3.out"},0);`;
  const kwJs = kws.map(k => `tl.fromTo("#s${k.id}",{opacity:0,y:36,scale:1.14},{opacity:1,y:0,scale:1,duration:0.34,ease:"power3.out"},${k.s});tl.to("#s${k.id}",{opacity:0,duration:0.22,ease:"power2.in"},${r2(k.s + k.d - 0.22)});`).join('\n    ');
  const blurJs = sh.blurBg ? `tl.fromTo("#plate",{filter:"blur(0px)"},{filter:"blur(9px)",duration:${D},ease:"none"},0);` : '';
  const html = `<template>
  <style>
    #root { position:absolute; inset:0; overflow:hidden; background:#0b0b0d; }
    .pl { position:absolute; left:-216px; top:-384px; width:1512px; height:2688px; }
    .kw { position:absolute; left:0; width:1080px; text-align:center; margin:0; font-family:'IBM Plex Sans Thai',sans-serif; font-weight:700; color:#FF5148; line-height:1.15; white-space:nowrap; text-shadow:0 6px 30px rgba(0,0,0,.55); -webkit-text-stroke:5px rgba(28,0,0,.8); paint-order:stroke fill; }
  </style>
  <div id="root" data-composition-id="s${sh.id}" data-width="1080" data-height="1920">
    <img class="pl" id="plate" data-layout-allow-overflow src="assets/plates/${sh.img}.jpg" alt="">
    ${front ? '' : kwHtml}
    ${hasCut ? `<img class="pl" id="cut" data-layout-allow-overflow data-layout-allow-occlusion src="assets/cuts/${sh.img}.png" alt="">` : ''}
    ${front ? kwHtml : ''}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${tw('#plate', hasCut ? 0.55 : 1)}
    ${hasCut ? tw('#cut', 1) : ''}
    ${blurJs}
    ${entrance}
    ${kwJs}
    window.__timelines["s${sh.id}"] = tl;
  </script>
</template>
`;
  fs.writeFileSync(path.join(HF, 'compositions', `s${sh.id}.html`), html);
});

// ---------- captions (all times absolute) ----------
const groups = [];
let cur = [];
const chars = a => a.reduce((n, w) => n + [...w.w].length, 0);
words.forEach(w => {
  const prev = cur[cur.length - 1];
  const gap = prev ? w.s - prev.e : 0;
  if (cur.length && (chars(cur) + [...w.w].length > 20 || cur.length >= 5 || gap > 0.45)) { groups.push(cur); cur = []; }
  cur.push(w);
});
if (cur.length) groups.push(cur);
const gs = groups.map((g, i) => {
  const s = Math.max(0.1, g[0].s - 0.06);
  const nextS = i + 1 < groups.length ? groups[i + 1][0].s - 0.06 : DUR;
  const e = Math.min(nextS - 0.02, g[g.length - 1].e + 0.18, DUR - 0.05);
  return { s: r2(s), e: r2(Math.max(e, s + 0.3)), words: g };
});
const capHtml = gs.map((g, i) => `<div class="grp clip" id="g${i}" data-start="${g.s}" data-duration="${r2(g.e - g.s)}">${g.words.map((w, j) => `<span id="g${i}w${j}">${w.w}</span>`).join('')}</div>`).join('\n      ');
const capJs = gs.map((g, i) => {
  let js = `tl.fromTo("#g${i}",{opacity:0,y:14},{opacity:1,y:0,duration:0.12,ease:"power2.out"},${g.s});`;
  g.words.forEach((w, j) => {
    js += `tl.set("#g${i}w${j}",{color:"#FFC857"},${r2(Math.max(g.s, w.s))});`;
    if (j + 1 < g.words.length) js += `tl.set("#g${i}w${j}",{color:"#FFFFFF"},${r2(Math.max(g.s, g.words[j + 1].s))});`;
  });
  js += `tl.to("#g${i}",{opacity:0,duration:0.1,ease:"power2.in"},${r2(g.e - 0.1)});tl.set("#g${i}",{opacity:0},${g.e});`;
  return js;
}).join('\n    ');
fs.writeFileSync(path.join(HF, 'compositions', 'captions.html'), `<template>
  <style>
    @font-face { font-family:'IBM Plex Sans Thai'; font-weight:700; src:url('assets/fonts/IBMPlexSansThai-Bold.ttf'); }
    #root { position:absolute; inset:0; }
    #capwrap { position:absolute; left:0; top:863px; width:1080px; height:130px; }
    .grp { position:absolute; left:0; top:0; width:1080px; text-align:center; font-family:'IBM Plex Sans Thai',sans-serif; font-weight:700; font-size:72px; line-height:1.3; color:#fff; white-space:nowrap;
      text-shadow:0 0 6px rgba(0,0,0,.95),0 3px 0 rgba(0,0,0,.9),0 0 22px rgba(0,0,0,.7); }
    .grp span { color:#fff; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
    <div id="capwrap">
      ${capHtml}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${capJs}
    window.__timelines["captions"] = tl;
  </script>
</template>
`);
console.log('caption groups', gs.length);

// ---------- root ----------
const hosts = S.map((sh, i) => `    <div id="h${sh.id}" class="clip host" data-composition-id="s${sh.id}" data-composition-src="compositions/s${sh.id}.html" data-start="${sh.start}" data-duration="${sh.dur}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:${10 + i}"></div>`).join('\n');
const fulls = FULL.map(f => `    <video id="${f.id}" class="clip fullv" src="${f.src}" muted playsinline data-start="${f.s}" data-duration="${f.d}" data-track-index="3" style="z-index:40"></video>`).join('\n');
let rootJs = '';
S.forEach((sh, i) => {
  if (i === 0) return;
  const B0 = sh.t0;
  if (sh.tr === 'dip') {
    rootJs += `tl.fromTo("#h${sh.id}",{opacity:0},{opacity:1,duration:0.02},${r2(B0 - 0.04)});tl.to("#dip",{opacity:0.92,duration:0.22,ease:"power2.in"},${r2(B0 - 0.26)});tl.to("#dip",{opacity:0,duration:0.3,ease:"power2.out"},${r2(B0 - 0.04)});`;
  } else {
    rootJs += `tl.fromTo("#h${sh.id}",{opacity:0},{opacity:1,duration:0.5,ease:"sine.inOut"},${sh.start});`;
  }
});
FULL.forEach(f => {
  rootJs += `tl.fromTo("#${f.id}",{opacity:0},{opacity:1,duration:0.12,ease:"power1.out"},${f.vis[0]});`;
  if (f.vis[1] < DUR) rootJs += `tl.to("#${f.id}",{opacity:0,duration:0.25,ease:"power1.in"},${r2(f.vis[1] - 0.05)});`;
});
rootJs += `tl.fromTo("#title",{opacity:0,y:-36,scale:0.9},{opacity:1,y:0,scale:0.9,duration:0.5,ease:"power3.out"},0.15);` +
  `tl.to("#title",{scale:0.78,y:-40,duration:0.6,ease:"power2.inOut"},4.4);tl.to("#title",{opacity:0,duration:0.4,ease:"power2.in"},9.6);`;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let grain = '';
for (let k = 0; k < Math.ceil(DUR * 12); k++) grain += `tl.set("#grain",{x:${-Math.round(rnd() * 216)},y:${-Math.round(rnd() * 384)}},${r2(k / 12)});`;

const index = `<!doctype html>
<html lang="th">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      @font-face { font-family:'IBM Plex Sans Thai'; font-weight:700; src:url('assets/fonts/IBMPlexSansThai-Bold.ttf'); }
      * { margin:0; padding:0; box-sizing:border-box; }
      html, body { margin:0; width:1080px; height:1920px; overflow:hidden; background:#0b0b0d; }
      #root { position:relative; width:1080px; height:1920px; overflow:hidden; background:#0b0b0d; }
      .host { position:absolute; left:0; top:0; width:1080px; height:1920px; }
      .fullv { position:absolute; left:0; top:0; width:1080px; height:1920px; object-fit:cover; }
      #dip { position:absolute; inset:0; background:#050505; opacity:0; z-index:30; }
      #vig { position:absolute; inset:0; z-index:31; background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 52%,rgba(0,0,0,.62) 100%); }
      #grainbox { position:absolute; inset:0; overflow:hidden; z-index:32; mix-blend-mode:overlay; opacity:.24; }
      #grain { position:absolute; left:0; top:0; width:1296px; height:2304px; }
      #spk { position:absolute; left:0; top:262.5px; width:1109px; height:1973px; z-index:35; object-fit:fill; }
      #title { position:absolute; left:40px; top:-30px; width:1000px; height:563px; z-index:51; object-fit:contain; filter:drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 4px 14px rgba(0,0,0,.45)); }
      #capHost { position:absolute; left:0; top:0; width:1080px; height:1920px; z-index:60; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
${hosts}
      <div id="dip" data-layout-ignore></div>
      <div id="vig" data-layout-ignore></div>
      <div id="grainbox" data-layout-ignore><img id="grain" src="assets/grain.png" alt=""></div>
      <video id="spk" class="clip" src="assets/speaker-keyed.webm" muted playsinline data-start="0" data-duration="${DUR}" data-track-index="12"></video>
${fulls}
      <img id="title" class="clip" src="title.png" data-start="0" data-duration="10" data-track-index="9" alt="">
      <div id="capHost" class="clip" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${DUR}" data-track-index="5" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="sfxclick" src="assets/sfx-click.wav" data-start="0" data-duration="${DUR}" data-volume="1" data-track-index="14"></audio>
      <audio id="voice" src="assets/voice.wav" data-start="0" data-duration="${DUR}" data-volume="1" data-track-index="6"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      tl.set("#dip", { opacity: 0 }, 0);
      ${rootJs}
      ${grain}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(HF, 'index.html'), index);
fs.writeFileSync(path.join(__dirname, 'click_times.json'), JSON.stringify(S.flatMap(sh => sh.kws.map(k => k.abs)).sort((a, b) => a - b)));
console.log('index written; shots', S.length, 'kws', S.reduce((n, s) => n + s.kws.length, 0));
