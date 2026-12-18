// Read-only analysis: when do red keywords collide with the title4 / phone1 overlays, and how bright/red is the plate under them
const fs = require('fs'), path = require('path');
const HF = process.argv[2];
const idx = fs.readFileSync(path.join(HF, 'index.html'), 'utf8');
const hosts = [...idx.matchAll(/id="(h\w+)"[^>]*data-composition-id="(s\w+)"[^>]*data-start="([\d.]+)" data-duration="([\d.]+)"/g)]
  .map(m => ({ id: m[1], comp: m[2], start: +m[3], dur: +m[4] }));
const out = [];
for (const h of hosts) {
  const html = fs.readFileSync(path.join(HF, 'compositions', h.comp + '.html'), 'utf8');
  const kws = [...html.matchAll(/class="kw clip" id="([^"]+)" data-start="([\d.]+)" data-duration="([\d.]+)" style="top:(-?\d+)px;font-size:(\d+)px/g)]
    .map(m => ({ id: m[1], s: +m[2], e: +m[2] + +m[3], top: +m[4], bot: +m[4] + Math.round(+m[5] * 1.3) }));
  out.push({ ...h, kws });
}
console.log(out.map(o => `${o.id} ${o.start}-${(o.start + o.dur).toFixed(2)} | ` + o.kws.map(k => `${k.s}-${k.e.toFixed(2)} y${k.top}-${k.bot}`).join(' ; ')).join('\n'));
fs.writeFileSync(path.join(__dirname, 'ovl_hosts.json'), JSON.stringify(out));
