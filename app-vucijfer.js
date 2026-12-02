/* 11.03: cijferlezer voor Versunie-retourbonnen, helemaal op het toestel: er gaat niets naar buiten.
   lib/cijfers.bin = klein rekenmodel voor handgeschreven cijfers 0-9 (int8). Gedrukte artikelnummers zoeken met Tesseract (rbOcr), per rij het vakje Aantal
   boven de stippellijn, cijfers losknippen en lezen. Leert van wat je opslaat: S.vulr (prive:vulr) = { e: [[cijfer, 28×28 zwart-wit als base64]] }, max 800. */
let VC_M = null;
async function vcModel() { if (VC_M) return VC_M; const b = new DataView(await (await fetch('lib/cijfers.bin')).arrayBuffer()), t = []; let o = 4;
  while (o < b.byteLength) { const s = b.getFloat32(o, true), n = b.getUint32(o + 4, true), a = new Float32Array(n); o += 8; for (let i = 0; i < n; i++) a[i] = b.getInt8(o + i) * s; o += n; t.push(a); } return VC_M = t; }
function vcConv(x, C, H, W, w, b, K) { const O = b.length, h = H - K + 1, v = W - K + 1, y = new Float32Array(O * h * v);
  for (let o = 0; o < O; o++) for (let i = 0; i < h; i++) for (let j = 0; j < v; j++) { let s = b[o]; for (let c = 0; c < C; c++) for (let p = 0; p < K; p++) { const xr = (c * H + i + p) * W + j, wr = ((o * C + c) * K + p) * K; for (let q = 0; q < K; q++) s += x[xr + q] * w[wr + q]; } y[(o * h + i) * v + j] = s > 0 ? s : 0; } return [y, h, v]; }
function vcPool(x, C, H, W) { const h = H >> 1, v = W >> 1, y = new Float32Array(C * h * v); for (let c = 0; c < C; c++) for (let i = 0; i < h; i++) for (let j = 0; j < v; j++) { const a = (c * H + 2 * i) * W + 2 * j; y[(c * h + i) * v + j] = Math.max(x[a], x[a + 1], x[a + W], x[a + W + 1]); } return [y, h, v]; }
function vcFc(x, w, b, r) { const n = b.length, m = x.length, y = new Float32Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let j = 0; j < m; j++) s += x[j] * w[i * m + j]; y[i] = r && s < 0 ? 0 : s; } return y; }
function vcNet(x) { const [w1, b1, w2, b2, w3, b3, w4, b4] = VC_M; let [a, h, v] = vcConv(x, 1, 28, 28, w1, b1, 5); [a, h, v] = vcPool(a, 16, h, v); [a, h, v] = vcConv(a, 16, h, v, w2, b2, 5); [a, h, v] = vcPool(a, 32, h, v);
  const z = vcFc(vcFc(a, w3, b3, 1), w4, b4, 0), m = Math.max(...z), e = Array.from(z, q => Math.exp(q - m)), s = e.reduce((p, q) => p + q); let k = 0; e.forEach((q, i) => { if (q > e[k]) k = i; }); return [k, e[k] / s]; }
/* eigen voorbeelden eerst: lijkt het cijfer sterk op een cijfer dat je eerder opsloeg, dan dat antwoord */
const vcB64 = x => { const u = new Uint8Array(98); for (let i = 0; i < 784; i++) if (x[i] > 0.3) u[i >> 3] |= 1 << (i & 7); return btoa(String.fromCharCode(...u)); };
let vcVb = null, vcVbN = -1;
function vcEigen(x) { const L0 = (isObj(S.vulr) && Array.isArray(S.vulr.e)) ? S.vulr.e : []; if (!L0.length) return null;
  if (vcVbN !== L0.length) { vcVb = L0.map(([c, s]) => { const r = atob(s), u = new Uint8Array(98); for (let i = 0; i < 98; i++) u[i] = r.charCodeAt(i); return [c, u]; }); vcVbN = L0.length; }
  const q = new Uint8Array(98); for (let i = 0; i < 784; i++) if (x[i] > 0.3) q[i >> 3] |= 1 << (i & 7);
  const d = vcVb.map(([c, u]) => { let n = 0; for (let i = 0; i < 98; i++) { let z = q[i] ^ u[i]; while (z) { n += z & 1; z >>= 1; } } return [n, c]; }).sort((a, b) => a[0] - b[0]).slice(0, 3);
  return d[0][0] <= 55 && d.filter(z => z[1] === d[0][1]).length >= Math.min(2, d.length) ? d[0][1] : null; }
/* beeldbewerking op een stuk van de scan: inkt t.o.v. het papier, stukjes (8-buren), dichtmaken */
function vcInkt(c, x, y, w, h) { x = Math.max(0, x | 0); y = Math.max(0, y | 0); w = Math.min(c.width - x, w | 0); h = Math.min(c.height - y, h | 0); if (w < 5 || h < 5) return null;
  const D = c.getContext('2d').getImageData(x, y, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < w * h; i++) g[i] = 0.299 * D[i * 4] + 0.587 * D[i * 4 + 1] + 0.114 * D[i * 4 + 2];
  const bg = vcBox(vcMax(g, w, h, 7), w, h, 4), d = new Float32Array(w * h); for (let i = 0; i < w * h; i++) d[i] = Math.max(0, bg[i] - g[i]);
  const so = Array.from(d).sort((a, b) => a - b), hi = Math.max(14, so[Math.floor(so.length * 0.995)] * 0.35), lo = hi * 0.45, m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = d[i] > lo ? 1 : 0;
  const { l, st } = vcCc(m, w, h), sterk = new Set(); for (let i = 0; i < w * h; i++) if (d[i] > hi && l[i]) sterk.add(l[i]); for (let i = 0; i < w * h; i++) m[i] = sterk.has(l[i]) ? 1 : 0; return { m, w, h, x, y }; }
function vcMax(a, w, h, r) { const t = new Float32Array(w * h), o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, a[y * w + k]); t[y * w + x] = m; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let m = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, t[k * w + x]); o[y * w + x] = m; } return o; }
function vcBox(a, w, h, r) { const t = new Float32Array(w * h), o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) { s += a[y * w + k]; n++; } t[y * w + x] = s / n; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let s = 0, n = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) { s += t[k * w + x]; n++; } o[y * w + x] = s / n; } return o; }
function vcMorf(m, w, h, r, max) { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = max ? 0 : 1; for (let j = -r; j <= r && v !== +max; j++) for (let i = -r; i <= r; i++) { const yy = y + j, xx = x + i; const z = yy < 0 || yy >= h || xx < 0 || xx >= w ? 0 : m[yy * w + xx]; if (max ? z : !z) { v = max ? 1 : 0; break; } } o[y * w + x] = v; } return o; }
function vcCc(m, w, h) { const l = new Int32Array(w * h), st = [null], q = new Int32Array(w * h); let n = 0;
  for (let s = 0; s < w * h; s++) { if (!m[s] || l[s]) continue; n++; let a = 0, b = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, cnt = 0; q[b++] = s; l[s] = n;
    while (a < b) { const p = q[a++], x = p % w, y = (p / w) | 0; cnt++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const r = yy * w + xx; if (m[r] && !l[r]) { l[r] = n; q[b++] = r; } } }
    st.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, a: cnt }); } return { l, st }; }
/* cijfer → 28×28 zoals het rekenmodel het kent: langste kant 20, midden op het zwaartepunt */
function vcNorm(m, w, h) { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const o = new Float32Array(784); if (x1 < 0) return o; const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = 20 / Math.max(bw, bh), tw = Math.max(1, Math.round(bw * s)), th = Math.max(1, Math.round(bh * s)), sum = new Float32Array(tw * th), cnt = new Float32Array(tw * th);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const k = Math.min(th - 1, (y * s) | 0) * tw + Math.min(tw - 1, (x * s) | 0); sum[k] += m[(y + y0) * w + x + x0]; cnt[k]++; }
  let my = 0, mx = 0, mt = 0; const ox = (28 - tw) >> 1, oy = (28 - th) >> 1; for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const v = sum[y * tw + x] / (cnt[y * tw + x] || 1); o[(y + oy) * 28 + x + ox] = v; my += v * (y + oy); mx += v * (x + ox); mt += v; }
  if (!mt) return o; const dy = Math.round(14 - my / mt), dx = Math.round(14 - mx / mt), r = new Float32Array(784);
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) { const yy = y - dy, xx = x - dx; if (yy >= 0 && yy < 28 && xx >= 0 && xx < 28) r[y * 28 + x] = o[yy * 28 + xx]; } return r; }
function vcKlas(x) { const e = vcEigen(x); if (e !== null) return [e, 0.995, x]; const [k, c] = vcNet(x); return [k, c, x]; }
/* één vakje: stippellijn zoeken, cijfers erboven lezen. Geeft { s: '12', c: zekerheid, d: [28×28 per cijfer] } */
function vcVak(c, b, ah) { const [x0, y0, x1, y1] = b, R = vcInkt(c, x0, y0 - ah, x1 - x0, y1 - y0 + 2 * ah); if (!R) return null;
  let { l, st } = vcCc(R.m, R.w, R.h), exp = y1 - R.y - ah * 0.6; const yy = st.slice(1).filter(s => s.a < ah * ah * 0.08 && s.h < ah * 0.35).map(s => s.y + s.h / 2), kd = yy.filter(y => Math.abs(y - exp) < ah * 0.7);
  const base = R.y + (yy.length >= 4 && kd.length ? kd.reduce((b0, y) => yy.filter(z => Math.abs(z - y) < ah * 0.15).length > yy.filter(z => Math.abs(z - b0) < ah * 0.15).length ? y : b0, kd[0]) : exp);
  return vcBoxLees(c, x0, base - ah * 2.3, x1 - x0, ah * 2.8, ah, (s, Q) => Math.abs(Q.y + s.y + s.h - base - ah * -0.3) <= ah * 0.8); }
/* stuk van de scan lezen: inkt, stipjes en lange lijnen weg, cijfers groeperen, knippen en lezen; ok = extra eis per stukje */
function vcBoxLees(c, X, Y, Wd, Hd, ah, ok) { const Q = vcInkt(c, X, Y, Wd, Hd); if (!Q) return null; let m = Q.m, l, st; const w = Q.w, h = Q.h;
  const L = ah * 2.5; /* rasterlijnen: lange horizontale/verticale stukken inkt weg (alleen de lijn, niet het cijfer dat hem raakt) */
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) { if (!m[y * w + x]) { x++; continue; } let e = x; while (e < w && m[y * w + e]) e++; if (e - x > L) for (let k = x; k < e; k++) m[y * w + k] = 2; x = e; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h;) { if (!m[y * w + x]) { y++; continue; } let e = y; while (e < h && m[e * w + x]) e++; if (e - y > L) for (let k = y; k < e; k++) m[k * w + x] = 2; y = e; }
  for (let i = 0; i < w * h; i++) if (m[i] === 2) m[i] = 0;
  ({ l, st } = vcCc(m, w, h)); for (let i = 0; i < w * h; i++) { const s = st[l[i]]; if (s && s.a < ah * ah * 0.06 && s.h < ah * 0.35) m[i] = 0; } /* stipjes */
  m = vcMorf(vcMorf(m, w, h, 2, true), w, h, 2, false); m = vcMorf(m, w, h, 1, true); ({ l, st } = vcCc(m, w, h));
  const cs = st.map((s, i) => s && { ...s, i }).filter(s => s && s.h >= ah * 0.5 && s.a >= ah * ah * 0.08 && ok(s, Q)).sort((a, b) => a.x - b.x), gr = [];
  for (const s of cs) { const g = gr[gr.length - 1]; if (g && s.x < g.x1 - 2) { g.x1 = Math.max(g.x1, s.x + s.w); g.i.push(s.i); } else gr.push({ x0: s.x, x1: s.x + s.w, i: [s.i] }); }
  if (!gr.length) return { s: '', c: 1, d: [] }; const uit = [];
  for (const g of gr) { const set = new Set(g.i); let gx0 = w, gx1 = 0, gy0 = h, gy1 = 0; for (let i = 0; i < w * h; i++) if (set.has(l[i])) { const x = i % w, y = (i / w) | 0; gx0 = Math.min(gx0, x); gx1 = Math.max(gx1, x); gy0 = Math.min(gy0, y); gy1 = Math.max(gy1, y); }
    const bw = gx1 - gx0 + 1, bh = gy1 - gy0 + 1, z = new Uint8Array(bw * bh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) z[y * bw + x] = set.has(l[(y + gy0) * w + x + gx0]) ? 1 : 0;
    let r = [vcKlas(vcNorm(z, bw, bh))];
    if (bw > bh * 0.8) { const k = Array.from({ length: bw }, (_, x) => { let t = 0; for (let y = 0; y < bh; y++) t += z[y * bw + x]; return t; }), a0 = (bw * 0.3) | 0, a1 = (bw * 0.7) | 0; let cut = a0; for (let x = a0; x < a1; x++) if (k[x] < k[cut]) cut = x;
      const deel = (p, q) => { const ww = q - p, u = new Uint8Array(ww * bh); for (let y = 0; y < bh; y++) for (let x = 0; x < ww; x++) u[y * ww + x] = z[y * bw + x + p]; return u.some(v => v) ? vcKlas(vcNorm(u, ww, bh)) : null; };
      const L2 = deel(0, cut), R2 = deel(cut, bw); if (L2 && R2 && Math.min(L2[1], R2[1]) > r[0][1] + 0.15) r = [L2, R2]; }
    uit.push(...r); }
  return { s: uit.map(x => x[0]).join(''), c: Math.min(...uit.map(x => x[1])), d: uit.map(x => vcB64(x[2])) }; }
/* hele bon: gedrukte artikelnummers zoeken, dan per nummer het vakje lezen. Geeft { art: { s, c, d } } */
async function vcLees(c) { await vcModel(); if (!rbOcr) rbOcr = await tessKlaar(); const W = c.width, H = c.height;
  await rbOcr.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' });
  const g = vuStuk(c, 0, 0, W, Math.round(H * 0.6), 1), d = (await rbOcr.recognize(g, {}, { blocks: true })).data; g.width = g.height = 0; /* grijs: in kleur leest Tesseract de bon slecht */
  const ws = (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))).map(x => ({ t: x.text.trim(), x: x.bbox.x0, y: x.bbox.y0, w: x.bbox.x1 - x.bbox.x0, h: x.bbox.y1 - x.bbox.y0 }));
  const isArt = t => VU_P[t] !== undefined, al = new Set(ws.map(x => x.t).filter(isArt)),
    snap = t => { if (isArt(t) || !/^9\d{3}$/.test(t)) return t; const k = Object.keys(VU_P).filter(a => !al.has(a) && [...a].filter((z, i) => z !== t[i]).length === 1); return k.length === 1 ? k[0] : t; }; /* 9917 → 9977 (niet een nummer dat al op de bon staat) */
  ws.forEach(x => x.t = snap(x.t)); const arts = ws.filter(x => isArt(x.t)); if (!arts.length) return {};
  const med = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; }, ytop = Math.min(...arts.map(a => a.y)), aan = ws.filter(x => /^aant/i.test(x.t) && x.y > ytop - 200 && x.y < ytop);
  const Lk = arts.filter(a => a.x < W * 0.3), Rk = arts.filter(a => a.x > W * 0.4); if (!Lk.length) return {};
  const xl = med(Lk.map(a => a.x)), xr = Rk.length ? med(Rk.map(a => a.x)) : null, aw = med(arts.map(a => a.w)), ah = med(arts.map(a => a.h)), rows = [];
  [...new Set(arts.map(a => a.y))].sort((a, b) => a - b).forEach(y => { if (!rows.length || y - rows[rows.length - 1] > ah * 0.8) rows.push(y); });
  const uit = {};
  await rbOcr.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789' });
  try { for (const y of rows) for (const [xs, kant] of [[xl, 0], [xr, 1]]) { if (xs === null) continue;
      let t = (arts.find(a => Math.abs(a.y - y) < ah * 0.8 && Math.abs(a.x - xs) < aw) || {}).t;
      if (!t) { const k = document.createElement('canvas'), x0 = Math.max(0, xs - aw / 4), y0 = Math.max(0, y - ah / 2); k.width = aw * 1.6; k.height = ah * 2; k.getContext('2d').drawImage(vuStuk(c, x0, y0, k.width, k.height, 1), 0, 0); t = snap(((await rbOcr.recognize(k)).data.text || '').replace(/\D/g, '')); k.width = k.height = 0; if (!isArt(t) || al.has(t)) continue; al.add(t); }
      let A = aan.filter(a => (a.x > W * 0.6) === !!kant).sort((p, q) => p.y - q.y)[0];
      if (!A) { const B = aan.filter(a => (a.x > W * 0.6) !== !!kant).sort((p, q) => p.y - q.y)[0]; if (!B || xr === null) continue; A = { ...B, x: (kant ? xr : xl) + B.x - (kant ? xl : xr) }; }
      const cy = y + ah / 2, r = vcVak(c, [A.x - A.w * 0.12, cy - ah * 1.9, Math.min(W, A.x + A.w * 1.02), cy + ah * 0.9], ah); if (r && !uit[t]) uit[t] = r; } }
  finally { await rbOcr.setParameters({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: '' }); }
  return uit; }
/* na Opslaan: score bijhouden en leren van de cijfers waarvan het aantal klopt met wat je opsloeg */
function vcLeer(lz, n) { if (!isObj(lz)) return; let goed = 0, tot = 0; const nw = [];
  for (const a of new Set([...Object.keys(lz), ...Object.keys(n).filter(k => +n[k])])) { const p = (lz[a] || {}).s || '', f = +n[a] ? String(+n[a]) : ''; if (!p && !f) continue; tot++; if (p === f) goed++;
    const dg = (lz[a] || {}).d || []; if (f && dg.length === f.length) dg.forEach((b, i) => nw.push([+f[i], b])); }
  if (!tot) return; VU.lst = (Array.isArray(VU.lst) ? VU.lst : []).concat([[goed, tot]]).slice(-20);
  if (nw.length && goed / tot >= 0.5) { /* alleen leren als de bon goed uitgelijnd was, anders leert hij verkeerde plaatjes */ S.vulr = { e: ((isObj(S.vulr) && Array.isArray(S.vulr.e)) ? S.vulr.e : []).concat(nw).slice(-800) }; } }
const vcScore = () => { const l = Array.isArray(VU.lst) ? VU.lst : [], g = l.reduce((t, x) => t + x[0], 0), t = l.reduce((s, x) => s + x[1], 0); return t ? `🔢 Cijferlezer: laatste ${l.length} ${l.length === 1 ? 'bon' : 'bonnen'} ${Math.round(g / t * 100)}% van de vakjes goed gelezen` : ''; };
/* 11.04: Van Tol-bon: alleen de drie containeraantallen bovenin (Aantal volle / lege / Totaal aantal cont) lezen. Klopt volle + lege = totaal, dan zeker. */
async function vcVanTol(c) { await vcModel(); if (!rbOcr) rbOcr = await tessKlaar(); const W = c.width, H = c.height;
  await rbOcr.setParameters({ tessedit_pageseg_mode: '11', tessedit_char_whitelist: '' });
  const g = vuStuk(c, 0, 0, W, Math.round(H * 0.3), 1), d = (await rbOcr.recognize(g, {}, { blocks: true })).data; g.width = g.height = 0; await rbOcr.setParameters({ tessedit_pageseg_mode: '6' });
  const ws = (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))).map(x => ({ t: x.text.trim(), b: x.bbox })).filter(x => x.b.x0 > W * 0.35 && x.b.x0 < W * 0.75);
  /* rijen: 'Aantal' (volle), 'Aantal' (lege), 'Totaal'; per rij het meest linkse woord */
  const rij = []; ws.filter(x => /^(aantal|totaal)$/i.test(x.t)).sort((a, b) => a.b.y0 - b.b.y0).forEach(x => { const r = rij[rij.length - 1]; if (r && Math.abs(r.b.y0 - x.b.y0) < (x.b.y1 - x.b.y0)) { if (x.b.x0 < r.b.x0) rij[rij.length - 1] = x; } else rij.push(x); });
  const R = rij.slice(-3); if (R.length !== 3 || !/^totaal$/i.test(R[2].t)) return null;
  const dub = R.map(r => { const c2 = ws.find(x => /^cont/i.test(x.t) && Math.abs(x.b.y0 - r.b.y0) < r.b.y1 - r.b.y0); return c2 ? c2.b.x1 - r.b.x0 : null; }).filter(x => x !== null), off = dub.length ? Math.max(...dub) : W * 0.155;
  const v = R.map(r => { const ah = r.b.y1 - r.b.y0, x0 = r.b.x0 + off + ah * 0.5; return vcBoxLees(c, x0, r.b.y0 - ah * 0.9, W * 0.1, ah * 2.6, ah, () => true); });
  if (!v[2] && !(v[0] && v[1])) return null; const n = v.map(x => x && x.s ? +x.s : null), som = n[0] !== null && n[1] !== null ? n[0] + n[1] : null, t = n[2] !== null ? n[2] : som;
  if (t === null) return null; return { t, vol: n[0], leeg: n[1], c: som !== null && som === n[2] ? 0.99 : Math.min(...v.filter(Boolean).map(x => x.c), 0.9), d: (v[2] || {}).d || [] }; }
