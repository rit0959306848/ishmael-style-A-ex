// Generates the HyperFrames project (index.html + compositions/*.html) for clip 3 (Vox style, keyed speaker, no circle).
const fs = require('fs'), path = require('path');
const B = path.resolve(__dirname, '..', '..');
const HF = path.join(B, 'hf');
fs.mkdirSync(path.join(HF, 'compositions'), { recursive: true });
const words = JSON.parse(fs.readFileSync(path.join(__dirname, 'words.json'), 'utf8'));
const meta = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HF, 'assets', 'shots.json'), 'utf8')).map(s => [s.id, s]));
const DUR = 249.9;
const TITLE_END = 10.2;
const r2 = x => Math.round(x * 100) / 100;

// path waypoints: [fraction of shot, zoom, dx, dy, rotation]; zoom 1 = exactly covers the frame
const S = [
  { img: '01', id: '01', t0: 0, t1: 8.4, path: [[0, 1.0, 0, 0, 0], [1, 1.2, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 5.0, a: 'คนละ', t: 'เป็นคนละคน', d: 2.2 }, { at: 7.2, a: 'นิสัย', t: 'นิสัยดี', d: 1.4 }] },
  { img: '02', id: '02', t0: 8.4, t1: 14.8, path: [[0, 1.0, 0, 0, 0], [1, 1.16, 0, 0, 0]], tr: 'whip-l',
    kw: [{ at: 8.7, a: 'ก้าวร้าว', t: 'ก้าวร้าว', d: 2.2 }, { at: 11.7, a: 'เถียง', t: 'เถียงทุกคำ', d: 2.4 }] },
  { img: '03', id: '03', t0: 14.8, t1: 22.0, sway: true, path: [[0, 1.08, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 16.0, a: 'ไม่รู้', t: 'ไม่รู้เรื่อง', d: 1.9 }, { at: 18.5, a: 'ว่านอนสอนง่าย', t: 'ว่านอนสอนง่าย', d: 2.0 }, { at: 20.9, a: 'เอาแต่', t: 'เอาแต่ใจ', d: 1.0 }] },
  { img: '04', id: '04', t0: 22.0, t1: 25.7, path: [[0, 1.0, 0, 0, 0], [1, 1.16, -20, 0, 0]], tr: 'dip',
    kw: [{ at: 23.0, a: 'เก็บ', t: 'เก็บเงินได้', d: 1.5 }, { at: 24.7, a: 'เผา', t: 'เผาผลาญเงิน', d: 1.0 }] },
  { img: '05', id: '05', t0: 25.7, t1: 33.0, path: [[0, 1.0, 0, 0, 0], [1, 1.18, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 27.4, a: 'ร่าง', t: 'กลายร่าง', d: 2.0 }, { at: 31.4, a: 'วิญญาณ', t: 'วิญญาณปีศาจ', d: 1.6 }] },
  { img: '06', id: '06', t0: 36.7, t1: 45.6, path: [[0, 1.0, 0, 0, 0], [1, 1.2, 0, 0, 0]], tr: 'whip-r',
    kw: [{ at: 38.5, a: 'อารมณ์', t: 'อารมณ์', d: 1.5 }, { at: 40.5, a: 'รับ', t: 'ความรับผิดชอบ', d: 1.7 }, { at: 42.4, a: 'ทรัพย์สิน', t: 'ทรัพย์สินเงินทอง', d: 2.3 }] },
  { img: '07', id: '07', t0: 45.6, t1: 62.4, path: [[0, 1.04, 0, 0, 0], [1, 1.12, -10, 0, 0]], tr: 'dip',
    kw: [{ at: 46.5, a: 'คุณค่า', t: 'คุณค่าในตัวเอง', d: 2.4 }, { at: 49.5, a: 'ราก', t: 'รากลึก', d: 1.8 }, { at: 53.5, a: 'ศาสนา', t: 'ทำลายศาสนา', d: 2.4 }, { at: 59.5, a: 'มัสยิด', t: 'ไม่ไปมัสยิด', d: 2.0 }] },
  { img: '07', id: '07b', t0: 62.4, t1: 75.4, path: [[0, 1.16, 20, 0, 0], [1, 1.04, 0, 0, 0]], tr: 'whip-l',
    kw: [{ at: 63.4, a: 'ยกเว้น', t: 'ยกเว้นตัวเอง', d: 1.6 }, { at: 65.2, a: 'ทำร้าย', t: 'ทำร้ายทุกคน', d: 2.2 }, { at: 71.7, a: 'ทุกข์', t: 'ความทุกข์', d: 2.0 }] },
  { img: '08', id: '08', t0: 75.4, t1: 90.0, path: [[0, 1.0, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 76.3, a: 'ทำลาย', t: 'ทำลายสมอง', d: 2.2 }, { at: 83.7, a: 'หน้า', t: 'สมองส่วนหน้า', d: 1.8 }, { at: 86.5, a: 'กลาง', t: 'สมองส่วนกลาง', d: 1.6 }, { at: 88.4, a: 'อารมณ์', t: 'สมองส่วนอารมณ์', d: 1.5 }] },
  { img: '08', id: '08b', t0: 90.0, t1: 105.2, path: [[0, 1.12, 0, 0, 0], [1, 1.0, 0, 0, 1.2]], tr: 'zoom',
    kw: [{ at: 91.3, a: 'ดอร์ซัล', t: 'ดอร์ซัลสไตรเอตัม', d: 2.8 }, { at: 97.2, a: 'พฤติกรรม', t: 'ติดระดับพฤติกรรม', d: 2.2 }, { at: 99.1, a: 'นิสัย', t: 'ติดระดับนิสัย', d: 1.8 }, { at: 102.3, a: 'ยาก', t: 'แก้ยากมาก', d: 2.2 }] },
  { img: '09', id: '09', t0: 105.2, t1: 113.5, path: [[0, 1.04, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr: 'dip',
    kw: [{ at: 106.5, a: 'เสียใจ', t: 'น่าเสียใจ', d: 1.8 }, { at: 109.5, a: 'เรียน', t: 'เรียนเก่ง', d: 1.6 }, { at: 110.4, a: 'รับ', t: 'รับผิดชอบ', d: 2.0 }] },
  { img: '09', id: '09b', t0: 113.5, t1: 121.8, path: [[0, 1.16, 20, 0, 0], [1, 1.04, 0, 0, 0]], tr: 'whip-r',
    kw: [{ at: 113.8, a: 'วงการ', t: 'เข้าวงการ', d: 1.5 }, { at: 115.2, a: 'คนละ', t: 'กลายเป็นคนละคน', d: 1.6 }, { at: 116.5, a: 'ข่าวดี', t: 'ข่าวดี', d: 1.5 }, { at: 118.7, a: 'แก้', t: 'แก้ได้', d: 2.2 }] },
  { img: '10', id: '10', t0: 121.8, t1: 132.4, path: [[0, 1.0, 0, 0, 0], [1, 1.2, 0, 0, 0]], tr: 'dip',
    kw: [{ at: 122.0, a: 'กระบวนการ', t: 'กระบวนการที่ดี', d: 2.2 }, { at: 124.3, a: 'ปรึกษา', t: 'ที่ปรึกษาที่ดี', d: 2.2 }, { at: 127.7, a: 'เปลี่ยน', t: 'เปลี่ยนนิสัยคน', d: 1.3 }, { at: 129.1, a: 'แย่', t: 'ต่อให้แย่แค่ไหน', d: 2.4 }] },
  { img: '10', id: '10b', t0: 132.4, t1: 143.2, path: [[0, 1.18, -20, 0, 0], [1, 1.02, 0, 0, 0]], tr: 'whip-l',
    kw: [{ at: 132.1, a: 'พลาด', t: 'พลาดแค่ไหน', d: 1.8 }, { at: 134.1, a: 'ปรึกษา', t: 'ได้ที่ปรึกษาที่ดี', d: 2.4 }, { at: 140.2, a: 'เวอร์ชั่น', t: 'เวอร์ชั่นที่ดีกว่าเดิม', d: 2.8 }] },
  { img: '11', id: '11', t0: 143.2, t1: 160.0, path: [[0, 1.0, 0, 0, 0], [1, 1.16, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 143.8, a: 'หมอ', t: 'มีหมอช่วย', d: 1.5 }, { at: 146.4, a: 'จิตวิทยา', t: 'นักจิตวิทยา', d: 1.8 }, { at: 148.4, a: 'ศูนย์', t: 'มีศูนย์ช่วย', d: 1.6 }, { at: 149.8, a: 'โปรแกรม', t: 'โปรแกรมเฉพาะคุณ', d: 2.4 }, { at: 157.2, a: 'รีบอร์น', t: 'รีบอร์นมีคำตอบ', d: 1.6 }] },
  { img: '05', id: '05b', t0: 160.0, t1: 176.4, path: [[0, 1.18, 0, 0, 0], [1, 1.0, 0, 0, 0]], tr: 'dip',
    kw: [{ at: 162.7, a: 'เปลี่ยน', t: 'เปลี่ยนนิสัย', d: 1.8 }, { at: 164.4, a: 'ไม่รู้จัก', t: 'ไม่รู้จักตัวเอง', d: 2.2 }, { at: 168.2, a: 'เตือน', t: 'คนอื่นเตือนไม่ฟัง', d: 2.4 }, { at: 173.1, a: 'หน้า', t: 'หน้ามือเป็นหลังมือ', d: 2.6 }] },
  { img: '12', id: '12', t0: 176.4, t1: 190.6, path: [[0, 1.0, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr: 'whip-r',
    kw: [{ at: 177.0, a: 'ปัญหา', t: 'ปัญหาใหญ่', d: 1.5 }, { at: 179.5, a: 'ฉี่', t: 'ตรวจฉี่', d: 1.8 }, { at: 183.7, a: 'ตำรวจ', t: 'ตำรวจจับได้', d: 2.0 }, { at: 188.3, a: 'ทบทวน', t: 'ทบทวนชีวิต', d: 2.0 }] },
  { img: '13', id: '13', t0: 190.6, t1: 205.5, path: [[0, 1.06, 0, 0, 0], [1, 1.3, 0, 0, 0]], tr: 'fade',
    kw: [{ at: 194.4, a: 'โปรแกรม', t: 'โปรแกรมเลิกยา', d: 1.8 }, { at: 197.1, a: 'คนละ', t: 'คนละส่วน', d: 1.6 }, { at: 203.5, a: 'จำกัด', t: 'ถูกจำกัดพฤติกรรม', d: 2.0 }] },
  { img: '13', id: '13b', t0: 205.5, t1: 214.0, path: [[0, 1.3, 0, 0, 0], [1, 1.06, 0, 0, 0]], tr: 'zoom',
    kw: [{ at: 205.7, a: 'ชั่วคราว', t: 'ได้แค่ชั่วคราว', d: 2.2 }, { at: 213.3, a: 'กระบวนการ', t: 'กระบวนการจริง', d: 1.0 }] },
  { img: '14', id: '14', t0: 214.0, t1: 226.5, path: [[0, 1.0, 0, 0, 0], [1, 1.14, 0, 0, 0]], tr: 'dip',
    kw: [{ at: 215.8, a: 'Renovate', t: 'Renovate Your Life', d: 2.8 }, { at: 220.4, a: 'นิสัย', t: 'สร้างนิสัยใหม่', d: 1.6 }, { at: 222.1, a: 'วินัย', t: 'สร้างวินัยใหม่', d: 1.6 }, { at: 223.9, a: 'คิด', t: 'สร้างความคิดใหม่', d: 2.0 }] },
  { img: '14', id: '14b', t0: 226.5, t1: 235.6, path: [[0, 1.14, 0, 0, 0], [1, 1.0, 0, 0, 0]], tr: 'whip-l',
    kw: [{ at: 227.9, a: 'เป้า', t: 'เป้าในชีวิตใหม่', d: 2.2 }, { at: 232.5, a: 'ฝัน', t: 'ความฝันใหม่', d: 2.2 }] },
  { img: '15', id: '15', t0: 235.6, t1: 249.9, path: [[0, 1.12, 0, 0, 0], [1, 1.0, 0, 0, 0]], tr: 'zoom',
    kw: [{ at: 235.6, a: 'ชีวิต', t: 'ชีวิตใหม่ที่ดีกว่าเดิม', d: 2.6 }, { at: 238.0, a: 'เวอร์ชั่น', t: 'เวอร์ชั่นเดิม', d: 1.6 }] },
];
const FULL = [{ id: 'f1', src: 'assets/spk-f1.mp4', s: 0, d: 4.5, vis: [0, 4.2] },
              { id: 'f2', src: 'assets/spk-f2.mp4', s: 32.9, d: 4.0, vis: [33.1, 36.6] },
              { id: 'f3', src: 'assets/spk-f3.mp4', s: 241.9, d: 8.0, vis: [242.1, DUR] }];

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
  // "ex" build: when prep_motion.py made assets/plates/<img>.mp4 the shot background is that moving video and the
  // separate cut-out layer is not used (a still cut-out would not follow the moving subject).
  const motion = fs.existsSync(path.join(HF, 'assets', 'plates', `${sh.img}.mp4`));
  const hasCut = m.hasCut && !motion;
  let ox = 540, oy = 760;
  if (hasCut) { ox = (m.left + m.right) / 2; oy = m.top + 0.22 * (m.bottom - m.top); }
  const yWord = hasCut ? (m.top < 400 ? Math.max(380, m.top + 140) : Math.max(330, m.top - 80)) : 380;
  const FRONT = new Set(['01', '02', '03', '04', '06', '07', '09', '10', '11']);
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
    ${motion
      ? `<video class="pl clip" id="plate" data-layout-allow-overflow src="assets/plates/${sh.img}.mp4" muted playsinline data-start="0" data-duration="${D}" data-track-index="0" style="object-fit:cover"></video>`
      : `<img class="pl" id="plate" data-layout-allow-overflow src="assets/plates/${sh.img}.jpg" alt="">`}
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
rootJs += `tl.fromTo("#tgrp",{opacity:0,y:-36,scale:0.84},{opacity:1,y:0,scale:0.8,duration:0.5,ease:"power3.out"},0.15);tl.to("#tgrp",{scale:0.7,y:-30,duration:0.6,ease:"power2.inOut"},4.4);tl.to("#tgrp",{opacity:0,duration:0.4,ease:"power2.in"},9.6);`;
const T2 = r2(DUR - 9.9);
rootJs += `tl.fromTo("#tgrp2",{opacity:0,y:-36,scale:0.84},{opacity:1,y:0,scale:0.8,duration:0.5,ease:"power3.out"},${T2});tl.to("#tgrp2",{scale:0.7,y:-30,duration:0.6,ease:"power2.inOut"},${r2(T2 + 4.25)});`;
let seed0 = 7; const rn0 = () => (seed0 = (seed0 * 16807) % 2147483647) / 2147483647;
let fxHtml = '';
for (let d = 0; d < 26; d++) {
  const x = Math.round(rn0() * 1060), sz = 3 + Math.round(rn0() * 6), dur = 14 + Math.round(rn0() * 10), dx = Math.round((rn0() - 0.5) * 120), op = (0.35 + rn0() * 0.3).toFixed(2), t00 = rn0() * dur;
  fxHtml += `<i id="d${d}" style="left:${x}px;top:1950px;width:${sz}px;height:${sz}px"></i>`;
  for (let t = t00; t < DUR; t += dur) rootJs += `tl.fromTo("#d${d}",{y:0,x:0,opacity:0},{y:-2050,x:${dx},opacity:${op},duration:${dur},ease:"none"},${r2(t)});`;
}
const LK = ['radial-gradient(ellipse at 15% 20%,rgba(255,170,80,.55),rgba(0,0,0,0) 62%)', 'radial-gradient(ellipse at 85% 35%,rgba(255,90,70,.5),rgba(0,0,0,0) 62%)', 'radial-gradient(ellipse at 20% 80%,rgba(90,150,255,.45),rgba(0,0,0,0) 62%)'];
for (let t = 6, k = 0; t < DUR - 4; t += 11, k++) rootJs += `tl.set("#leak",{background:"${LK[k % 3]}"},${r2(t - 0.01)});tl.fromTo("#leak",{opacity:0},{opacity:0.9,duration:1.6,ease:"sine.inOut"},${t});tl.to("#leak",{opacity:0,duration:2.4,ease:"sine.inOut"},${r2(t + 1.6)});`;
S.forEach(sh => {
  const n = Math.max(1, Math.round(sh.dur / 2.6)), seg = sh.dur / n;
  for (let k = 0; k < n; k++) {
    const sgn = k % 2 ? -1 : 1, v = { x: (rn0() * 8 + 6) * sgn, y: (rn0() * 6 + 3) * -sgn, r: 0.35 * sgn };
    const pos = r2(sh.start + k * seg);
    rootJs += k === 0
      ? `tl.fromTo("#h${sh.id}",{scale:1.035,x:0,y:0,rotation:0},{x:${v.x.toFixed(1)},y:${v.y.toFixed(1)},rotation:${v.r},duration:${seg.toFixed(2)},ease:"sine.inOut"},${pos});`
      : `tl.to("#h${sh.id}",{x:${v.x.toFixed(1)},y:${v.y.toFixed(1)},rotation:${v.r},duration:${seg.toFixed(2)},ease:"sine.inOut"},${pos});`;
  }
});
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
            #tgrp, #tgrp2 { position:absolute; left:0; top:0; width:1080px; height:600px; z-index:51; transform-origin:50% 0; }
      #title, #title2 { position:absolute; left:40px; top:-30px; width:1000px; height:563px; object-fit:contain; filter:drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 4px 14px rgba(0,0,0,.45)); }
      #phone, #phone2 { position:absolute; left:282px; top:440px; width:516px; height:120px; object-fit:contain; filter:drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 4px 14px rgba(0,0,0,.45)); }
      #fx { position:absolute; inset:0; z-index:33; pointer-events:none; overflow:hidden; mix-blend-mode:screen; }
      #fx i { position:absolute; display:block; border-radius:50%; background:radial-gradient(circle,rgba(255,255,255,.9),rgba(255,255,255,0) 70%); opacity:0; }
      #leak { position:absolute; inset:0; z-index:34; opacity:0; mix-blend-mode:screen; pointer-events:none; }
      #capHost { position:absolute; left:0; top:0; width:1080px; height:1920px; z-index:60; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
${hosts}
      <div id="dip" data-layout-ignore></div>
      <div id="vig" data-layout-ignore></div>
      <div id="grainbox" data-layout-ignore><img id="grain" src="assets/grain.png" alt=""></div>
      <div id="fx" data-layout-ignore>${fxHtml}</div>
      <div id="leak" data-layout-ignore></div>
      <video id="spk" class="clip" src="assets/speaker-keyed.webm" muted playsinline data-start="0" data-duration="${DUR}" data-track-index="12"></video>
${fulls}
      <div id="tgrp" class="clip" data-start="0" data-duration="10" data-track-index="9"><img id="title" src="title.png" alt=""><img id="phone" src="phone1.png" alt=""></div>
      <div id="tgrp2" class="clip" data-start="${r2(DUR - 10)}" data-duration="10" data-track-index="10"><img id="title2" src="title.png" alt=""><img id="phone2" src="phone1.png" alt=""></div>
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
