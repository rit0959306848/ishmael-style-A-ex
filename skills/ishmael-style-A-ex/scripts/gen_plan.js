// Generates the HyperFrames project (index.html + compositions/*.html) for a plan.json clip (Vox style, keyed speaker, no circle).
const fs = require('fs'), path = require('path');
const B = path.resolve(__dirname, '..', '..');
const HF = path.join(B, 'hf');
fs.mkdirSync(path.join(HF, 'compositions'), { recursive: true });
const words = JSON.parse(fs.readFileSync(path.join(__dirname, 'words.json'), 'utf8'));
const meta = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HF, 'assets', 'shots.json'), 'utf8')).map(s => [s.id, s]));
const PLAN = JSON.parse(fs.readFileSync(path.join(__dirname, 'plan.json'), 'utf8'));
const DUR = PLAN.DUR, TITLE_END = PLAN.TITLE_END || 10.2;
const r2 = x => Math.round(x * 100) / 100;
const S = PLAN.S, FULL = PLAN.FULL, FRONT = new Set(PLAN.FRONT || []);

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
      .fullv { position:absolute; left:0; top:0; width:1080px; height:1920px; object-fit:cover; filter:url(#cool) brightness(1.10) contrast(1.04) saturate(1.06); }
      #dip { position:absolute; inset:0; background:#050505; opacity:0; z-index:30; }
      #vig { position:absolute; inset:0; z-index:31; background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 52%,rgba(0,0,0,.62) 100%); }
      #grainbox { position:absolute; inset:0; overflow:hidden; z-index:32; mix-blend-mode:overlay; opacity:.24; }
      #grain { position:absolute; left:0; top:0; width:1296px; height:2304px; }
      #spk { position:absolute; left:0; top:262.5px; width:1109px; height:1973px; z-index:35; object-fit:fill; filter:url(#cool) brightness(1.10) contrast(1.04) saturate(1.06); }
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
      <svg width="0" height="0" style="position:absolute" aria-hidden="true" data-layout-ignore><filter id="cool" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.93 0 0 0 0  0 1 0 0 0  0 0 1.08 0 0  0 0 0 1 0"/></filter></svg>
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
