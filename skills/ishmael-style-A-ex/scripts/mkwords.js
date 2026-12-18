// timing.json (chars with times) -> words.json. Word cutting (owner order 2026-11-26, caption word splitting fix):
//  1. longest-match against the domain lexicon (reference/domain_words.txt + optional ./domain_extra.txt) on the CHARACTER stream,
//     so words that the ICU segmenter splits or that straddle a wrong boundary stay whole;
//  2. the stretches between lexicon hits go through Intl.Segmenter as before;
//  3. repair rules: a token that starts with a vowel/tone mark that cannot start a word joins the previous token;
//     a token that ends with a leading vowel joins the next; a single consonant after a leading-vowel syllable without a final joins it.
const fs = require('fs'), path = require('path'), os = require('os');
const T = JSON.parse(fs.readFileSync('timing.json', 'utf8'));
const chars = T.chars.map(c => c[1]);
const N = chars.length;
const lex = new Set();
for (const f of [path.join(os.homedir(), '.claude', 'skills', 'ishmael-style-A-ex', 'reference', 'domain_words.txt'), path.join(__dirname, '..', 'reference', 'domain_words.txt'), path.join(__dirname, 'domain_words.txt'), 'domain_extra.txt']) {
  if (fs.existsSync(f)) fs.readFileSync(f, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#')).forEach(s => lex.add(s));
}
const maxL = Math.max(2, ...[...lex].map(s => [...s].length));
// 1+2: spans [i0, i1) over the char array
const spans = []; const seg = new Intl.Segmenter('th', { granularity: 'word' });
let i = 0, free0 = 0;
const flushFree = (a, b) => {
  if (b <= a) return; const sub = chars.slice(a, b).join(''); let p = a;
  for (const s of seg.segment(sub)) { const len = [...s.segment].length; if (s.isWordLike) spans.push([p, p + len]); p += len; }
};
while (i < N) {
  let hit = 0;
  for (let L = Math.min(maxL, N - i); L >= 2; L--) { if (lex.has(chars.slice(i, i + L).join(''))) { hit = L; break; } }
  if (hit) { flushFree(free0, i); spans.push([i, i + hit]); i += hit; free0 = i; } else i++;
}
flushFree(free0, N);
// 3: repair rules (on span text)
const txt = sp => chars.slice(sp[0], sp[1]).join('');
const NOSTART = /^[ะ-ฺๅ-๎]/;
const ENDLEAD = /[เ-ไ]$/;
const CONS = /^[ก-ฮ]$/;
const FINALOK = /[ะ-ฺๅ-๎]$/;
let merged = 0, out = [];
for (const sp of spans) {
  const t = txt(sp), prev = out[out.length - 1];
  if (prev) {
    const pt = txt(prev), adjacent = prev[1] === sp[0];
    if (adjacent && (NOSTART.test(t) || ENDLEAD.test(pt) || (CONS.test(t) && /^[เ-ไ]/.test(pt) && FINALOK.test(pt)))) { prev[1] = sp[1]; merged++; continue; }
  }
  out.push([sp[0], sp[1]]);
}
const words = out.map(sp => ({ w: txt(sp), s: T.chars[sp[0]][0], e: sp[1] < N ? T.chars[sp[1]][0] : T.dur }));
fs.writeFileSync('words.json', JSON.stringify(words));
console.log('words', words.length, 'dur', T.dur.toFixed(1), 'lexicon', lex.size, 'repaired joins', merged);
let line = '', t0 = 0;
for (const w of words) { if (w.s - t0 > 4) { console.log(t0.toFixed(1).padStart(6), line); line = ''; t0 = w.s; } line += w.w + '|'; }
console.log(t0.toFixed(1).padStart(6), line);
