/* ===== luas.js — peta desa yang MELUAS MELINGKAR tiap naik tingkat (desa tetap di tengah),
   pemandangan alam di sekeliling desa (bukan desa lain), tanah dilukis per petak sesuai zoom,
   dan mode Kunjungi: melihat desa pemain lain utuh (semua lingkar) tanpa menyimpan apa pun.
   Butuh hub.js, gaya.js, tata.js. ===== */

/* ---------- bangunan khas yang ditambahkan tiap tingkat ---------- */
const LANDMARK = [[],
  [{ k: 'pasar', nm: 'Pasar', ket: 'Pasar tempat warga berjual beli hasil kebun dan kerajinan. Ramai sejak desamu menjadi kecamatan.' },
   { k: 'balai', nm: 'Balai kecamatan', ket: 'Balai tempat warga bermusyawarah dan mengatur urusan bersama.' },
   { k: 'madrasah', nm: 'Madrasah', ket: 'Madrasah tempat anak-anak belajar mengaji, menulis, dan berhitung.' }],
  [{ k: 'alun', nm: 'Alun-alun', ket: 'Alun-alun kabupaten dengan pohon besar dan air mancur, tempat warga berkumpul sore hari.' },
   { k: 'pendopo', nm: 'Pendopo agung', ket: 'Pendopo luas untuk menyambut tamu dan majelis ilmu.' },
   { k: 'pustaka', nm: 'Perpustakaan', ket: 'Perpustakaan berisi kitab tafsir, hadits, dan ilmu pengetahuan.' }],
  [{ k: 'gedung', nm: 'Gedung provinsi', ket: 'Gedung pusat pemerintahan provinsi yang kokoh.' },
   { k: 'menaraJam', nm: 'Menara jam', ket: 'Menara jam penanda waktu sholat dan kegiatan warga.' },
   { k: 'kafilah', nm: 'Rumah singgah kafilah', ket: 'Tempat singgah para musafir dan kafilah dagang dari negeri jauh.' }],
  [{ k: 'istana', nm: 'Istana', ket: 'Istana negara yang megah, dijaga menara di kedua sisinya.' },
   { k: 'museum', nm: 'Museum', ket: 'Museum sejarah peradaban Islam dan para ulama.' },
   { k: 'taman', nm: 'Taman kota', ket: 'Taman kota yang sejuk dengan kolam dan pepohonan.' }],
  [{ k: 'pelabuhan', nm: 'Pelabuhan', ket: 'Pelabuhan tempat kapal-kapal berlabuh membawa dagangan dan para penuntut ilmu.' },
   { k: 'observatorium', nm: 'Observatorium', ket: 'Tempat mengamati bulan dan bintang, seperti para ilmuwan muslim dahulu.' },
   { k: 'hikmah', nm: 'Baitul Hikmah', ket: 'Rumah ilmu tempat para ulama menulis dan menerjemahkan kitab.' }]];
const NAMA_SCEN = { sawah: 'Sawah warga', hutan: 'Hutan kecil', kampung: 'Kampung warga', empang: 'Empang ikan' };
const lmInfo = k => { for (let t = 1; t < LANDMARK.length; t++) { const m = LANDMARK[t].find(x => x.k === k); if (m) return { ...m, t } } return null };

/* ---------- tata letak lingkar: tiap tingkat t ≥ 1 = satu lingkar blok di sekeliling desa ---------- */
function ringSlot(t) {
  const r = t + 1, L = [];
  for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) L.push([dx, dy]);
  return L.sort((a, b) => (b[0] + b[1]) - (a[0] + a[1]) || Math.abs(a[0] - a[1]) - Math.abs(b[0] - b[1]) || a[0] - b[0]);
}
const RING_DEF = {};
function ringDefault(t) {
  if (RING_DEF[t]) return RING_DEF[t];
  const sl = ringSlot(t), b = {}, jenis = {}, LM = LANDMARK[t] || [];
  for (let k = 0; k < 5; k++) { b['k' + k] = sl[k]; jenis['k' + k] = 'juz' }
  const rest = sl.slice(5), pakai = new Set();
  LM.forEach((m, k) => { let idx = Math.floor((k + .35) * rest.length / LM.length); while (pakai.has(idx)) idx = (idx + 1) % rest.length; pakai.add(idx); b[m.k] = rest[idx]; jenis[m.k] = m.k });
  const r = mulb(97 + t * 13), POLA = ['sawah', 'kampung', 'hutan', 'sawah', 'empang', 'hutan', 'kampung', 'sawah', 'hutan', 'kampung'];
  let n = 0; const off = Math.floor(r() * POLA.length);
  rest.forEach((s, idx) => { if (pakai.has(idx)) return; const key = 's' + n; b[key] = s; jenis[key] = POLA[(n + off) % POLA.length]; n++ });
  return RING_DEF[t] = { b, jenis };
}
function tataRing(t, src) {
  const D = ringDefault(t), d = ((src === undefined ? S.tata : src) || {})[t] || {}, keys = Object.keys(D.b);
  let b = { ...D.b };
  if (d.b && typeof d.b === 'object' && Object.keys(d.b).length === keys.length && keys.every(k => Array.isArray(d.b[k]) && d.b[k].length === 2)) {
    const sah = new Set(ringSlot(t).map(s => s.join(','))), dipakai = keys.map(k => d.b[k].join(','));
    if (dipakai.every(x => sah.has(x)) && new Set(dipakai).size === keys.length) b = Object.fromEntries(keys.map(k => [k, d.b[k].slice()]));
  }
  const r = t + 1;
  return {
    t, ring: true, b, jenis: D.jenis,
    glob: (k, c) => [c + b[k][0], c + b[k][1]],
    lokal: (bx, by, c) => { const dx = bx - c, dy = by - c; return Math.max(Math.abs(dx), Math.abs(dy)) === r ? [dx, dy] : null },
    urut: j => { const u = d.p && d.p[j]; return Array.isArray(u) && u.length === 4 && new Set(u).size === 4 && u.every(x => x >= 0 && x < 4) ? u.slice() : [0, 1, 2, 3] }
  };
}
const tierBlok = (bx, by, c) => { const d = Math.max(Math.abs(bx - c), Math.abs(by - c)); return d <= 1 ? 0 : d - 1 };

/* ---------- sprite benda ---------- */
const WARNA_TENDA = { jawa: ['#c0503a', '#f4e6c8'], minang: ['#8a2a22', '#f2c24e'], utsmani: ['#2f7a5a', '#f6f2ea'], andalusia: ['#2f5a9a', '#fbf8f0'] };
function sprG(gy, tipe, f, seed = 1) {
  const o = spriteGaya(gy, tipe, seed), k = .8 * f;
  return spr(`bd|${gy}|${tipe}|${f}|${tipe === 'pohon' ? seed : 0}`, o.lebar * k, o.tinggi * k, o.ax * k, o.ay * k, g => { g.scale(k, k); g.drawImage(o.c, -o.ax, -o.ay, o.lebar, o.tinggi) });
}
function sprKios(gy, v) {
  return spr(`kios|${gy}|${v}`, 90, 124, 45, 86, g => {
    const [c1, c2] = WARNA_TENDA[gy] || WARNA_TENDA.jawa; shadowE(g, 0, 18, 34, 14, .22);
    box(g, .12, .12, .76, .76, 0, 11, '#c9a878');
    const buah = ['#e86a4a', '#f2c24e', '#7cc45a', '#f29a3a'], r = mulb(31 + v);
    for (let k = 0; k < 5; k++) { const [x, y] = P(.25 + r() * .5, .25 + r() * .5, 11); g.fillStyle = buah[(k + v) % 4]; g.beginPath(); g.arc(x, y - 2, 3.2, 0, 7); g.fill() }
    for (const [a, b] of [[.1, .1], [.9, .1], [.1, .9], [.9, .9]]) box(g, a - .03, b - .03, .06, .06, 0, 34, '#8a6a4a');
    roof(g, .02, .02, .96, .96, 34, 13, v % 2 ? c1 : c2);
    line(g, [P(.02, .98, 34), P(.98, .98, 34), P(.98, .02, 34)], C(v % 2 ? c2 : c1), 2.6);
  });
}
function sprMancur() {
  return spr('mancur', 140, 150, 70, 96, g => {
    const [x, y] = P(1, 1); shadowE(g, x, y + 4, 56, 24, .2);
    cyl(g, x, y, 46, 9, '#d9d2c4'); g.fillStyle = '#6cb8d8'; g.beginPath(); g.ellipse(x, y - 9, 40, 19, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - 10, y - 12, 18, 6, 0, 0, 7); g.fill();
    cyl(g, x, y - 9, 8, 26, '#e6dfd2'); cyl(g, x, y - 35, 18, 4, '#e6dfd2');
    g.strokeStyle = 'rgba(190,230,250,.9)'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y - 46); g.quadraticCurveTo(x + s * 16, y - 66, x + s * 28, y - 16); g.stroke() }
    g.fillStyle = 'rgba(220,245,255,.9)'; g.beginPath(); g.arc(x, y - 50, 4, 0, 7); g.fill();
  });
}
function sprUmbul(c) { return spr('umbul|' + c, 40, 56, 8, 48, g => { shadowE(g, 0, 2, 8, 3, .2); umbul(g, 0, 0, c) }) }
function sprPerahu(gy) {
  return spr('perahu|' + gy, 130, 110, 65, 70, g => {
    const [c1] = WARNA_TENDA[gy] || WARNA_TENDA.jawa;
    g.fillStyle = 'rgba(30,60,90,.18)'; g.beginPath(); g.ellipse(0, 10, 44, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#8a5a3a'; g.beginPath(); g.moveTo(-42, -4); g.quadraticCurveTo(0, 18, 42, -4); g.lineTo(34, -10); g.lineTo(-34, -10); g.closePath(); g.fill();
    g.fillStyle = '#a8784a'; g.fillRect(-34, -12, 68, 3);
    line(g, [[0, -10], [0, -64]], '#6a4a30', 2.4);
    g.fillStyle = '#fbf6ea'; g.beginPath(); g.moveTo(2, -62); g.quadraticCurveTo(30, -40, 28, -14); g.lineTo(2, -14); g.closePath(); g.fill();
    g.fillStyle = C(c1); g.beginPath(); g.moveTo(0, -66); g.lineTo(12, -62); g.lineTo(0, -58); g.fill();
  });
}
function sprObserv(gy) {
  return spr('observ|' + gy, 170, 260, 85, 196, g => {
    const [x, y] = P(1, 1), dd = DINDING_G[gy] || '#efe6d6'; shadowE(g, x + 6, y + 4, 62, 28, .26);
    box(g, .15, .15, 1.7, 1.7, 0, 10, '#d9cdb4'); cyl(g, x, y - 10, 40, 70, dd); cyl(g, x, y - 80, 44, 6, '#c9b896');
    const gr = g.createRadialGradient(x - 14, y - 120, 4, x, y - 96, 50); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#b8c4d0');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 40, y - 86); g.bezierCurveTo(x - 40, y - 130, x + 40, y - 130, x + 40, y - 86); g.ellipse(x, y - 86, 40, 20, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#3a4a5a'; g.fillRect(x - 5, y - 124, 10, 36);
    line(g, [[x + 2, y - 112], [x + 30, y - 140]], '#6a7a8a', 5); g.fillStyle = '#ffe59a'; g.beginPath(); g.arc(x + 34, y - 146, 5, 0, 7); g.fill();
    for (let k = 0; k < 3; k++) { g.fillStyle = '#5a4a3e'; g.fillRect(x - 22 + k * 18, y - 56, 7, 12) }
  });
}
function sprBatu(v) {
  return spr('batu|' + v, 80, 60, 40, 40, g => {
    shadowE(g, 2, 6, 26, 9, .22); const r = mulb(71 + v);
    for (let k = 0; k < 3; k++) { const x = (r() - .5) * 26, y = (r() - .5) * 8, s = 8 + r() * 10, gr = g.createRadialGradient(x - s * .3, y - s * .6, 1, x, y - s * .3, s * 1.2); gr.addColorStop(0, '#d8d2c6'); gr.addColorStop(1, '#8e877c'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y - s * .4, s * 1.2, s * .8, 0, 0, 7); g.fill() }
  });
}
const GUNUNG_W = {
  jawa: { a: '#7d9a8a', b: '#5e7a6c', puncak: '#8a8f94', salju: null, asap: 1 },
  minang: { a: '#6fa86a', b: '#4f8a52', puncak: '#5e9a60', salju: null, kabut: 1 },
  utsmani: { a: '#8f96a2', b: '#6e7684', puncak: '#9aa0aa', salju: '#f6f8fa' },
  andalusia: { a: '#c9a878', b: '#a88658', puncak: '#b89a70', salju: '#f6f4ee' }
};
function sprGunung(gy, v) {
  return spr(`gunung|${gy}|${v}`, 600, 440, 300, 404, g => {
    const W_ = GUNUNG_W[gy] || GUNUNG_W.jawa, r = mulb(301 + v * 17), lb = 230 + r() * 70, tg = 200 + r() * 100, px = (r() - .5) * 60;
    g.fillStyle = 'rgba(60,80,60,.16)'; g.beginPath(); g.ellipse(0, 0, lb + 20, 46, 0, 0, 7); g.fill();
    const kiri = [[-lb, 0]], kanan = [[lb, 0]];
    for (let k = 1; k < 6; k++) { const u = k / 6; kiri.push([-lb + (lb + px) * u + (r() - .5) * 22, -tg * u + (r() - .5) * 14]); kanan.push([lb - (lb - px) * u + (r() - .5) * 22, -tg * u + (r() - .5) * 14]) }
    const atas = W_.asap ? [[px - 22, -tg], [px + 22, -tg]] : [[px, -tg - 8]];
    g.fillStyle = vgr(g, -tg, 0, C(W_.puncak, .05), C(W_.a, -.05)); g.beginPath(); g.moveTo(...kiri[0]); for (const p of kiri.slice(1)) g.lineTo(...p); for (const p of atas) g.lineTo(...p); for (const p of kanan.slice(1).reverse()) g.lineTo(...p); g.lineTo(...kanan[0]); g.closePath(); g.fill();
    g.fillStyle = 'rgba(20,40,30,.22)'; g.beginPath(); g.moveTo(...atas[atas.length - 1]); for (const p of kanan.slice(1).reverse()) g.lineTo(...p); g.lineTo(...kanan[0]); g.lineTo(px + 30, 0); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { const u = .2 + r() * .6; g.beginPath(); g.moveTo(px * u - lb * (1 - u) * .2, -tg * u); g.lineTo(px * u - lb * (1 - u) * .6, -tg * u * .4); g.stroke() }
    if (W_.salju) { g.fillStyle = W_.salju; g.beginPath(); g.moveTo(px, -tg - 8); g.lineTo(px - 44, -tg + 52); g.lineTo(px - 22, -tg + 44); g.lineTo(px - 6, -tg + 60); g.lineTo(px + 14, -tg + 42); g.lineTo(px + 46, -tg + 54); g.closePath(); g.fill() }
    if (W_.asap) { g.fillStyle = 'rgba(240,240,240,.55)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(px + k * 14 - 6, -tg - 14 - k * 16, 12 + k * 5, 0, 7); g.fill() } }
    g.fillStyle = vgr(g, -tg * .35, 0, C(W_.b, .1), C(W_.b, -.08)); g.beginPath(); g.moveTo(-lb, 0); g.quadraticCurveTo(-lb * .5, -tg * .38, 0, -tg * .2); g.quadraticCurveTo(lb * .5, -tg * .36, lb, 0); g.closePath(); g.fill();
    for (let k = 0; k < 16; k++) { const x = (r() - .5) * lb * 1.7, y = -r() * tg * .16; g.fillStyle = C(['#4f8a46', '#5ea050', '#3f7a40'][k % 3]); g.beginPath(); g.arc(x, y, 9 + r() * 7, 0, 7); g.fill() }
    if (W_.kabut) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-lb * .3, -tg * .45, lb * .5, 16, 0, 0, 7); g.fill() }
  });
}

/* ---------- komposisi blok: bangunan khas & isi blok pemandangan (koordinat lokal 0..5 dalam blok) ---------- */
const KOMPOSISI = {
  pasar: [['kios', .3, .5, 0], ['kios', 1.5, .5, 1], ['kios', 2.7, .5, 2], ['kios', .3, 2.1, 3], ['kios', 1.5, 2.1, 4], ['kios', 2.7, 2.1, 5], ['g:lumbung', 3.6, 3.4, .7], ['g:pohon', .6, 3.9, .6, 3]],
  balai: [['g:asrama', .55, .55, 1.3], ['g:gapura', 1.55, 3.75, .9], ['umbul', .4, 4.6], ['umbul', 4.6, 4.6], ['umbul', 4.6, .4]],
  madrasah: [['g:rumah', .3, .3, 1], ['g:rumah', 1.8, 2.6, 1], ['g:menara', 3.6, .3, .65], ['g:pohon', .5, 3.7, .6, 5]],
  alun: [['g:pohonBesar', .4, .4, 1], ['g:pohonBesar', 2.6, .4, 1], ['mancur', 1.5, 2.6], ['umbul', .4, 4.6], ['umbul', 4.6, 4.6]],
  pendopo: [['g:asrama', .35, .6, 1.45], ['g:lumbung', .4, 3.8, .55], ['g:lumbung', 3.5, 3.8, .55]],
  pustaka: [['g:rumah', .3, .5, 1.25], ['g:menara', 3.7, .4, .6], ['g:pohon', .5, 3.8, .6, 7], ['g:pohon', 1.7, 4.1, .6, 9]],
  gedung: [['g:benteng', .6, .6, 1.2], ['umbul', .3, 4.6], ['umbul', 4.6, 4.6], ['umbul', 4.6, .3]],
  menaraJam: [['g:menara', 1.5, 1.2, 1.05], ['mancur', 3, 3.1], ['g:pohon', .4, 3.9, .6, 11]],
  kafilah: [['g:asrama', .2, .2, 1], ['g:asrama', 2.2, 2.9, .85], ['g:lumbung', 3.7, .4, .55], ['g:pohon', .5, 3.8, .6, 13]],
  istana: [['g:benteng', .6, .5, 1.2], ['g:menara', 4, .2, .5], ['g:menara', .1, 4.1, .5], ['umbul', 4.6, 4.6]],
  museum: [['g:asrama', .45, .4, 1.3], ['g:pohonBesar', 3, 3, .8], ['g:pohon', .5, 3.9, .6, 15]],
  taman: [['g:pohon', .3, .3, .6, 17], ['g:pohon', 4.2, .4, .6, 19], ['g:pohon', .4, 4.3, .6, 21], ['mancur', 3, 3.1], ['g:pohonBesar', 3.2, .4, .7]],
  pelabuhan: [['perahu', 1.4, 1.3], ['perahu', 3.1, 2.2], ['g:lumbung', 3.8, 3.8, .55], ['g:lumbung', .3, 3.9, .55]],
  observatorium: [['observ', 1.5, 1.4], ['g:pohon', .4, 4, .6, 23], ['g:pohon', 4.2, .5, .6, 25]],
  hikmah: [['g:asrama', .3, .3, 1.15], ['g:menara', 3.8, .3, .6], ['g:rumah', 1.6, 3.2, .7]],
  kampung: [['g:rumah', .3, .3, .75], ['g:rumah', 2.6, .6, .75], ['g:rumah', .6, 2.8, .75], ['g:lumbung', 3.4, 3.3, .55], ['g:pohon', 2.4, 4.3, .6, 27]],
};
const UKURAN_BD = { kios: 1, mancur: 2, umbul: .2, perahu: 1.4, observ: 2 };

/* ---------- warna & noise tanah ---------- */
function hash2(i, j, k = 0) { let h = (i * 374761393 + j * 668265263 + k * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296 }
function noise2(x, y) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, s = t => t * t * (3 - 2 * t), a = hash2(i, j, 9), b = hash2(i + 1, j, 9), c = hash2(i, j + 1, 9), d = hash2(i + 1, j + 1, 9); return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy) }

/* ---------- pemandangan di sekeliling desa ---------- */
let BENDA = [], TANAH_I = [], ALAMD = { E: 14 }, LMK = [], ZMIN = .4;
function alamBangun(gy, T0, c) {
  const E = 14 + Math.min(4, T0), r = mulb(523 + T0 * 7 + Math.max(0, URUT_GAYA.indexOf(gy)) * 101), A = { E, sungai: [], jalan: [], bukit: [], ladang: [], danau: null, hutan: [], pohon: [], gunung: [], batu: [] };
  const v0 = BB - 1, v1 = MM - BB, dalamDesa = (i, j, m = 0) => i > v0 - m && i < v1 + m && j > v0 - m && j < v1 + m;
  const jA = BB + c * BS - 1, iB = BB + c * BS + 6;
  // jalan keluar desa ke empat arah
  const jalan = (pts) => A.jalan.push(pts);
  { const w = (u, s) => Math.sin(u * .35 + s) * 1.1; const L = [], R = [], U = [], D = [];
    for (let i = v0; i >= -E - 2; i -= .5) L.push([i, jA + w(v0 - i, 1)]); for (let i = v1; i <= MM + E + 2; i += .5) R.push([i, jA + w(i - v1, 2)]);
    for (let j = v0; j >= -E - 2; j -= .5) U.push([iB + w(v0 - j, 3), j]); for (let j = v1; j <= MM + E + 2; j += .5) D.push([iB + w(j - v1, 4), j]);
    [L, R, U, D].forEach(jalan) }
  const dekatJalan = (i, j, m) => A.jalan.some(pl => pl.some(([a, b]) => Math.abs(a - i) < m && Math.abs(b - j) < m));
  // sungai di sisi kiri, menyeberangi jalan kiri (jembatan)
  const si = j => -E * .55 + Math.sin(j * .11 + 1.3) * 2.4 + Math.sin(j * .05) * 1.4;
  for (let j = -E - 3; j <= MM + E + 3; j += .5) A.sungai.push([si(j), j]);
  A.jembatan = [si(jA), jA];
  const dekatSungai = (i, j, m) => Math.abs(i - si(j)) < m;
  // danau di sisi kanan depan
  { const cj = MM * .62 + r() * MM * .2, ci = MM + E * .48; if (!dekatJalan(ci, cj, 5)) A.danau = { i: ci, j: cj, ri: 3 + r() * 1.2, rj: 2.6 + r() * 1 } }
  const dekatDanau = (i, j, m) => A.danau && Math.hypot((i - A.danau.i) / (A.danau.ri + m), (j - A.danau.j) / (A.danau.rj + m)) < 1;
  const acak = () => [-E + r() * (MM + 2 * E), -E + r() * (MM + 2 * E)];
  const bebas = (i, j, m) => !dalamDesa(i, j, m) && !dekatJalan(i, j, m * .7 + 1) && !dekatSungai(i, j, m + 1.2) && !dekatDanau(i, j, m) && i > -E + 1 && j > -E + 1 && i < MM + E - 1 && j < MM + E - 1;
  // bukit
  for (let k = 0, n = 7 + 2 * T0; k < 400 && A.bukit.length < n; k++) { const [i, j] = acak(), rr = 2.4 + r() * 2.2; if (bebas(i, j, rr + .5) && !A.bukit.some(b => Math.hypot(b.i - i, b.j - j) < b.r + rr + 1)) A.bukit.push({ i, j, r: rr, teras: (gy === 'jawa' || gy === 'minang') && r() < .5, s: Math.floor(r() * 1e6) }) }
  // ladang dekat desa
  const jarakDesa = (i, j) => Math.max(v0 - i, 0, i - v1, v0 - j, 0, j - v1);
  for (let k = 0, n = 6 + 2 * T0; k < 600 && A.ladang.length < n; k++) { const [i, j] = acak(), f = .62, dd = jarakDesa(i, j); if (!bebas(i, j, 1.6) || dd < 2.2 || dd > 8) continue; if (A.ladang.some(l => Math.abs(l.i - i) < 3 && Math.abs(l.j - j) < 3) || A.bukit.some(b => Math.hypot(b.i - i, b.j - j) < b.r + 2.2)) continue; A.ladang.push({ i: i - 1.25, j: j - 1.25, f }) }
  const kosong = (i, j) => !A.ladang.some(l => i > l.i - .4 && i < l.i + 2.9 && j > l.j - .4 && j < l.j + 2.9);
  // hutan berkelompok + pohon tersebar
  for (let k = 0, n = 7 + 2 * T0; k < 300 && A.hutan.length < n; k++) { const [i, j] = acak(); if (bebas(i, j, 2) && kosong(i, j) && !A.hutan.some(h => Math.hypot(h.i - i, h.j - j) < 5)) A.hutan.push({ i, j }) }
  for (const h of A.hutan) { const n = 8 + Math.floor(r() * 7); for (let q = 0; q < n; q++) { const a = r() * 7, d = Math.sqrt(r()) * 2.6, i = h.i + Math.cos(a) * d, j = h.j + Math.sin(a) * d; if (bebas(i, j, .2) && kosong(i, j)) A.pohon.push({ i, j, v: r() < .3 ? 9 : Math.floor(r() * 3), s: Math.floor(r() * 40) }) } }
  for (let k = 0, n = 40 + 14 * T0; k < n * 4 && A.pohon.length < 900; k++) { const [i, j] = acak(); if (bebas(i, j, .3) && kosong(i, j) && r() < .5) A.pohon.push({ i, j, v: r() < .35 ? 9 : Math.floor(r() * 4), s: Math.floor(r() * 40) }) }
  for (let k = 0; k < 14 + 3 * T0; k++) { const j = -E + r() * (MM + 2 * E), i = si(j) + (r() < .5 ? -1 : 1) * (1.6 + r() * .8); if (!dekatJalan(i, j, 2)) A.batu.push({ i, j, v: k % 4 }) }
  // gunung di keempat sisi (yang tampil hanya yang berada di belakang setelah diputar)
  for (let k = 0, n = 7 + T0 * 2; k < n; k++) { const u = (k + .3 + r() * .4) / n, L = MM + 2 * E; A.gunung.push({ i: -E - .5 - r() * 1.5, j: -E + u * L, v: k }, { i: -E + u * L, j: -E - .5 - r() * 1.5, v: k + 1 }, { i: MM + E + .5 + r() * 1.5, j: -E + u * L, v: k + 2 }, { i: -E + u * L, j: MM + E + .5 + r() * 1.5, v: k + 3 }) }
  return A;
}

/* ---------- membangun peta desa (dipanggil hub: layoutHub) ---------- */
const Q = (i, j, z = 0) => P(...rotTitik(i, j), z);
function itemTanah(i0, j0, w, h, fn) {
  const pts = [[i0, j0], [i0 + w, j0], [i0, j0 + h], [i0 + w, j0 + h]].map(([a, b]) => Q(a, b)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  TANAH_I.push({ x0: Math.min(...xs) - 60, x1: Math.max(...xs) + 60, y0: Math.min(...ys) - 80, y1: Math.max(...ys) + 30, fn });
}
function tambahBenda(i, j, tipe, f, gy, seed) {
  let n, s;
  if (tipe.startsWith('g:')) { const t = tipe.slice(2), T_ = TIPE[t]; n = Math.max(T_.w, T_.d) * f; s = () => sprG(gy, t, f, seed || 1) }
  else { n = UKURAN_BD[tipe] || 1; s = tipe === 'kios' ? () => sprKios(gy, seed || 0) : tipe === 'mancur' ? sprMancur : tipe === 'umbul' ? () => sprUmbul('#2f8a4a') : tipe === 'perahu' ? () => sprPerahu(gy) : tipe === 'observ' ? () => sprObserv(gy) : () => sprBatu(seed || 0) }
  BENDA.push({ i, j, n, s, d: 0 });
}
function datarDiTanah(gy, tipe, i, j, f) {
  const T_ = TIPE[tipe], n = Math.max(T_.w, T_.d) * f, [ai, aj] = ROT ? rotKotak(i, j, n) : [i, j];
  itemTanah(i, j, n, n, g => { const s = sprG(gy, tipe, f), [x, y] = P(ai, aj); g.drawImage(s.c, x - s.ax, y - s.ay, s.w, s.h) });
}
function isiBlok(bx, by, jn, gy, rr) {
  const i0 = BB + bx * BS, j0 = BB + by * BS;
  if (jn === 'sawah') { for (const [a, b] of [[.05, .05], [2.55, .05], [.05, 2.55], [2.55, 2.55]]) datarDiTanah(gy, 'ladang', i0 + a, j0 + b, .6); tambahBenda(i0 + 2.05, j0 + 2.05, 'g:lumbung', .4, gy); return }
  if (jn === 'empang') { datarDiTanah(gy, 'kolam', i0 + .4, j0 + .6, 1.05); trees.push({ i: i0 + .4, j: j0 + 4.4, v: 2 }, { i: i0 + 4.5, j: j0 + 4.3, v: 0 }); tambahBenda(i0 + 3.9, j0 + .2, 'g:pohon', .6, gy, 29); return }
  if (jn === 'hutan') { const n = 9 + Math.floor(rr() * 5); for (let k = 0; k < n; k++) { const i = i0 + .4 + rr() * 4.2, j = j0 + .4 + rr() * 4.2; if (rr() < .3) tambahBenda(i - .3, j - .3, 'g:pohon', .6, gy, 1 + k); else trees.push({ i, j, v: Math.floor(rr() * 4) }) } return }
  if (jn === 'alun') itemTanah(i0, j0, 5, 5, g => { const d4 = (a, b, w, h, f) => { poly(g, [Q(i0 + a, j0 + b), Q(i0 + a + w, j0 + b), Q(i0 + a + w, j0 + b + h), Q(i0 + a, j0 + b + h)], f) }; d4(.2, .2, 4.6, 4.6, '#9fd06e'); d4(2.2, .2, .6, 4.6, '#efe2c4'); d4(.2, 2.2, 4.6, .6, '#efe2c4') });
  if (jn === 'taman') { datarDiTanah(gy, 'kolam', i0 + .6, j0 + 1.2, .75); itemTanah(i0, j0, 5, 5, g => { const rb = mulb(bx * 31 + by); for (let k = 0; k < 10; k++) { const [x, y] = Q(i0 + .3 + rb() * 4.4, j0 + .3 + rb() * 4.4); bunga(g, x, y) } }) }
  if (jn === 'pelabuhan') itemTanah(i0, j0, 5, 5, g => {
    const pt = (a, b) => Q(i0 + a, j0 + b), air = [pt(-.2, -.2), pt(5.2, -.2), pt(5.2, 3.2), pt(3.4, 3.4), pt(1.2, 3.6), pt(-.2, 3.2)];
    poly(g, air.map(([x, y]) => [x, y + 6]), '#e8d7a8'); poly(g, air, '#6cb4d6'); g.fillStyle = 'rgba(255,255,255,.3)'; for (let k = 0; k < 6; k++) { const [x, y] = pt(.6 + k * .75, 1 + (k % 2) * .9); g.fillRect(x - 10, y, 20, 2) }
    poly(g, [pt(2.2, 1.6), pt(2.8, 1.6), pt(2.8, 3.6), pt(2.2, 3.6)], '#a8784a'); for (let q = 0; q < 8; q++) line(g, [pt(2.2, 1.7 + q * .24), pt(2.8, 1.7 + q * .24)], '#8a5a3a', 1.2) });
  if (jn === 'madrasah') itemTanah(i0, j0, 5, 5, g => { poly(g, [Q(i0 + 3.3, j0 + 2.6), Q(i0 + 4.8, j0 + 2.6), Q(i0 + 4.8, j0 + 4.8), Q(i0 + 3.3, j0 + 4.8)], '#e8d3a2') });
  if (jn === 'kampung') itemTanah(i0, j0, 5, 5, g => { const [a, b] = [Q(i0 + 2.4, j0), Q(i0 + 2.4, j0 + 5)]; line(g, [a, b], 'rgba(214,190,140,.9)', 9) });
  for (const it of KOMPOSISI[jn] || []) tambahBenda(i0 + it[1], j0 + it[2], it[0], it[3] || 1, gy, it[4] != null ? it[4] : it[3]);
}
function tanahLuar(A, gy) {
  const G = GAYA[gy] || GAYA.jawa, rumput = G.rumput || ['#8cc463', '#86bd5e', '#92c869'];
  // jalan keluar
  for (const pl of A.jalan) { const pts = pl.map(([i, j]) => Q(i, j)), is = pl.map(p => p[0]), js = pl.map(p => p[1]);
    itemTanah(Math.min(...is) - 1, Math.min(...js) - 1, Math.max(...is) - Math.min(...is) + 2, Math.max(...js) - Math.min(...js) + 2, g => { line(g, pts, '#cdb684', 58); line(g, pts, '#e6d4a4', 46); g.setLineDash([3, 22]); line(g, pts, 'rgba(160,120,70,.25)', 4); g.setLineDash([]) }) }
  // bukit (sebelum sungai supaya tepian sungai di atasnya)
  for (const b of A.bukit) itemTanah(b.i - b.r - 1, b.j - b.r - 1, b.r * 2 + 2, b.r * 2 + 2, g => {
    const [x, y] = Q(b.i, b.j), rx = b.r * 46, ry = b.r * 23, rb = mulb(b.s);
    g.fillStyle = 'rgba(40,70,30,.16)'; g.beginPath(); g.ellipse(x + 10, y + 8, rx * 1.05, ry * 1.05, 0, 0, 7); g.fill();
    const n = b.teras ? 4 : 1; for (let k = 0; k < n; k++) { const u = 1 - k / (n + .3), gr = g.createRadialGradient(x - rx * .35 * u, y - ry * .9 - k * 6, 4, x, y - k * 6, rx * u); gr.addColorStop(0, C(rumput[2], .22 + k * .05)); gr.addColorStop(1, C(rumput[1], -.12 + k * .03)); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y - k * 7, rx * u, ry * u, 0, 0, 7); g.fill(); if (b.teras) { g.strokeStyle = 'rgba(70,110,40,.35)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y - k * 7, rx * u, ry * u, 0, .15, Math.PI - .15); g.stroke() } }
    for (let k = 0; k < 6; k++) { const a = rb() * 7, d = rb() * .7; g.strokeStyle = 'rgba(60,110,40,.3)'; g.lineWidth = 1.3; const tx = x + Math.cos(a) * rx * d, ty = y - 8 + Math.sin(a) * ry * d; g.beginPath(); g.moveTo(tx - 3, ty - 4); g.lineTo(tx, ty); g.lineTo(tx + 3, ty - 5); g.stroke() } });
  // sungai + jembatan
  { const pl = A.sungai, pts = pl.map(([i, j]) => Q(i, j)), is = pl.map(p => p[0]);
    itemTanah(Math.min(...is) - 2, -A.E - 4, Math.max(...is) - Math.min(...is) + 4, MM + 2 * A.E + 8, g => { line(g, pts, '#e4d2a0', 112); line(g, pts, '#5aa6cc', 88); line(g, pts, '#79c0de', 60); g.setLineDash([16, 40]); line(g, pts, 'rgba(255,255,255,.35)', 3); g.setLineDash([]) });
    const [bi, bj] = A.jembatan; itemTanah(bi - 3, bj - 2, 6, 4, g => { const a = Q(bi - 2.2, bj), b = Q(bi + 2.2, bj); line(g, [a, b], '#7a5232', 52); line(g, [a, b], '#b58456', 42); for (let k = 0; k <= 16; k++) { const u = k / 16, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; line(g, [[x - 14, y - 7], [x + 14, y + 7]], 'rgba(90,60,30,.45)', 1.4) } for (const s of [-1, 1]) { const o = s * 19; line(g, [[a[0], a[1] + o * .5], [b[0], b[1] + o * .5]], '#6a4428', 3) } }) }
  if (A.danau) { const D = A.danau; itemTanah(D.i - D.ri - 1, D.j - D.rj - 1, D.ri * 2 + 2, D.rj * 2 + 2, g => {
    const ring = (s) => { g.beginPath(); for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2, [x, y] = Q(D.i + Math.cos(t) * D.ri * s * (1 + .08 * Math.sin(t * 3)), D.j + Math.sin(t) * D.rj * s * (1 + .08 * Math.cos(t * 2))); a ? g.lineTo(x, y) : g.moveTo(x, y) } g.closePath() };
    ring(1.12); g.fillStyle = '#e8d7a8'; g.fill(); ring(1); const [cx, cy] = Q(D.i, D.j), wg = g.createRadialGradient(cx - 30, cy - 12, 10, cx, cy, 160); wg.addColorStop(0, '#a8e0f2'); wg.addColorStop(1, '#4e9cc6'); g.fillStyle = wg; g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; for (let k = 0; k < 5; k++) g.fillRect(cx - 60 + k * 26, cy - 10 + (k % 2) * 14, 18, 2) }); tambahBenda(D.i - .4, D.j - .2, 'perahu', 1, gy) }
  for (const l of A.ladang) datarDiTanah(gy, 'ladang', l.i, l.j, l.f);
}
function layoutHub() {
  if (typeof S.tier !== 'number' || S.tier < 0) S.tier = 0;
  S.view = S.tier;
  const T0 = S.tier, c = T0 + 1, gy = gayaSaya(); NB = 2 * T0 + 3; MM = BB * 2 + BS * NB - 1;
  const blk = new Map(), info = new Map(), d = [], set = (bx, by, k, inf) => { blk.set(bx * 128 + by, k); info.set(bx * 128 + by, inf) };
  terr = []; BENDA = []; TANAH_I = []; LMK = []; trees = []; lamps = [];
  const TL0 = tataTier(0);
  for (let t = 0; t <= T0; t++) {
    const TL = tataTier(t);
    tierJuz(t).forEach((j, k) => {
      const [bx, by] = TL.glob('k' + k, c), i0 = BB + bx * BS, j0 = BB + by * BS, u = TL.urut(j); set(bx, by, 'juz', { t, kunci: 'k' + k, juz: j });
      terr.push({ j, k, t, bx, by, i0, j0, plots: PLOT.map((_, q) => { const [px, py] = PLOT[u[q]]; return { j, q, t, gi: i0 + px * 3, gj: j0 + py * 3, kind: KINDS[(q + k) % 4] } }) });
    });
    if (t === 0) { const m = TL.glob('masjid', c); set(m[0], m[1], 'plaza', { t: 0, kunci: 'masjid' }); for (const ty of ['kolam', 'lapangan', 'kebun']) { const [bx, by] = TL.glob(ty, c); set(bx, by, 'deco', { t: 0, kunci: ty, jenis: ty }); d.push([bx, by, ty, 0, ty]) } }
    else for (const key of Object.keys(TL.b)) { if (/^k\d$/.test(key)) continue; const [bx, by] = TL.glob(key, c), jn = TL.jenis[key], lm = !NAMA_SCEN[jn]; set(bx, by, lm && !['alun', 'taman', 'pelabuhan'].includes(jn) ? 'land' : 'deco', { t, kunci: key, jenis: jn, lm }); d.push([bx, by, jn, t, key]) }
  }
  const m0 = TL0.glob('masjid', c);
  LAY = { n: NB, blk, info, m: m0, d };
  plots = terr.flatMap(x => x.plots); masjid = { gi: BB + m0[0] * BS + 1, gj: BB + m0[1] * BS + 1 };
  // isi desa inti (sama seperti sebelumnya)
  for (const [bx, by, ty, t] of d) { if (t) continue; const i0 = BB + bx * BS, j0 = BB + by * BS; if (ty === 'kolam') [[.3, .3], [4.6, .5], [.4, 4.5], [4.5, 4.4]].forEach(([a, b]) => trees.push({ i: i0 + a, j: j0 + b, v: 3 })) }
  { const mi = BB + m0[0] * BS, mj = BB + m0[1] * BS;[[mi + .4, mj + .4], [mi + 5.2, mj + .4], [mi + .4, mj + 5.2]].forEach(([a, b]) => trees.push({ i: a, j: b, v: 2 })) }
  for (let a = 0; a < NB; a++) for (let b = 0; b < NB; b++) { const inf = info.get(a * 128 + b); if (inf && NAMA_SCEN[inf.jenis]) continue; lamps.push({ i: BB + a * BS + 5.5, j: BB + b * BS + 5.5 }) }
  // lingkar luar: bangunan khas & pemandangan
  for (const [bx, by, jn, t, key] of d) { if (!t) continue; isiBlok(bx, by, jn, gy, mulb(bx * 977 + by * 131 + t)); const m = lmInfo(jn); if (m) LMK.push({ nm: m.nm, t, jenis: jn, i: BB + bx * BS + 2.5, j: BB + by * BS + 2.5 }) }
  // alam di luar desa
  ALAMD = alamBangun(gy, T0, c);
  for (const p of ALAMD.pohon) { if (p.v === 9) tambahBenda(p.i - .3, p.j - .3, 'g:pohon', .6, gy, 1 + p.s); else trees.push({ i: p.i, j: p.j, v: p.v }) }
  for (const b of ALAMD.batu) tambahBenda(b.i, b.j, 'batu', 1, gy, b.v);
  // rotasi
  if (ROT) { for (const tr of terr) [tr.i0, tr.j0] = rotKotak(tr.i0, tr.j0, 5); for (const p of plots) [p.gi, p.gj] = rotKotak(p.gi, p.gj, 2); [masjid.gi, masjid.gj] = rotKotak(masjid.gi, masjid.gj, 4);
    for (const o of trees) [o.i, o.j] = rotTitik(o.i, o.j); for (const l of lamps) [l.i, l.j] = rotTitik(l.i, l.j); for (const o of BENDA) [o.i, o.j] = rotKotak(o.i, o.j, o.n); for (const m of LMK) [m.i, m.j] = rotTitik(m.i, m.j) }
  for (const o of BENDA) o.d = o.i + o.j + o.n;
  // gunung: hanya yang berada di belakang (atas layar)
  for (const g0 of ALAMD.gunung) { const [i, j] = rotTitik(g0.i, g0.j); if (i + j < MM * .55) BENDA.push({ i, j, n: 0, d: i + j - 40, s: () => sprGunung(gy, g0.v % 4), gn: 1 }) }
  // tanah: hiasan desa inti, lingkar, alam
  tanahDesaInti(d); tanahLuar(ALAMD, gy);
  if (window.wargaAtur) wargaAtur();
  tanahSiapkan();
  ZMIN = clamp(Math.min(W / (MM * 64 + 700), H / (MM * 32 + 700)), .2, .4);
}
function tanahDesaInti(d) {
  for (const [bx, by, ty, t] of d) {
    if (t) continue; const i0 = BB + bx * BS, j0 = BB + by * BS, seed = bx * 53 + by * 7 + 11;
    const dia = (i, j, w, h) => { const a = Q(i, j), b = Q(i + w, j), c2 = Q(i + w, j + h), e = Q(i, j + h); return g => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c2); g.lineTo(...e); g.closePath() } };
    if (ty === 'kolam') itemTanah(i0, j0, 5, 5, g => { const r = mulb(seed); const ring = (rad) => { g.beginPath(); for (let a = 0; a <= 64; a++) { const t2 = a / 64 * Math.PI * 2, [x, y] = Q(i0 + 2.5 + Math.cos(t2) * rad * (1 + .08 * Math.sin(t2 * 3)), j0 + 2.5 + Math.sin(t2) * rad * (1 + .08 * Math.cos(t2 * 2))); a ? g.lineTo(x, y) : g.moveTo(x, y) } g.closePath() };
      ring(2.35); g.fillStyle = '#f3e4c0'; g.fill(); ring(2.05); const [cx, cy] = Q(i0 + 2.5, j0 + 2.5), wg = g.createRadialGradient(cx - 30, cy - 14, 8, cx, cy, 90); wg.addColorStop(0, '#bfe9f6'); wg.addColorStop(1, '#78c2e0'); g.fillStyle = wg; g.fill();
      for (let q = 0; q < 5; q++) { g.fillStyle = '#7cc45a'; g.beginPath(); g.ellipse(cx + (r() - .5) * 90, cy + (r() - .5) * 36, 7, 3.5, 0, .3, Math.PI * 2 - .3); g.fill() } });
    if (ty === 'lapangan') itemTanah(i0, j0, 5, 5, g => { const r = mulb(seed); dia(i0 + .22, j0 + .22, 4.56, 4.56)(g); g.fillStyle = '#d9bf8a'; g.fill(); dia(i0 + .32, j0 + .32, 4.36, 4.36)(g); g.fillStyle = '#e8d3a2'; g.fill(); dia(i0 + .55, j0 + .55, 3.9, 3.9)(g); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.stroke();
      for (let q = 0; q < 26; q++) { const [x, y] = Q(i0 + .6 + r() * 3.8, j0 + .6 + r() * 3.8); g.fillStyle = 'rgba(160,120,70,.18)'; g.beginPath(); g.ellipse(x, y, 2.4, 1.2, 0, 0, 7); g.fill() }
      for (const [a, b] of [[.25, 4.6], [4.6, .25], [4.7, 4.7]]) { const [x, y] = Q(i0 + a, j0 + b); semak(g, x, y, 6) } });
    if (ty === 'kebun') itemTanah(i0, j0, 5, 5, g => { for (let a = 0; a < 4; a++) { dia(i0 + .4 + a * 1.2, j0 + .5, .85, 4.3)(g); g.fillStyle = '#c9a072'; g.fill(); for (let b = 0; b < 6; b++) { const [x, y] = Q(i0 + .82 + a * 1.2, j0 + .85 + b * .7), gr = g.createRadialGradient(x - 1.5, y - 5, 1, x, y - 3, 6); gr.addColorStop(0, '#a8e07a'); gr.addColorStop(1, '#5aa83e'); g.fillStyle = gr; g.beginPath(); g.arc(x, y - 3, 5.5, 0, 7); g.fill() } } });
  }
  const r = mulb(11); for (let q = 0; q < 4 + NB * 2; q++) { const i = r() * MM, j = r() * MM; itemTanah(i - 4, j - 4, 8, 8, g => { const [x, y] = Q(i, j), lg = g.createRadialGradient(x, y, 10, x, y, 220); lg.addColorStop(0, 'rgba(255,255,230,.12)'); lg.addColorStop(1, 'rgba(255,255,230,0)'); g.fillStyle = lg; g.fillRect(x - 220, y - 220, 440, 440) }) }
}

/* ---------- tanah per petak (512 px) sesuai zoom, dengan gambaran utuh sebagai dasar ---------- */
const TANAH = { cache: new Map(), ov: null, ovK: 1, b: null };
const WARNA_T = { road: ['#f2e0b8', '#eedaae'], path: ['#f5e7c8', '#f1e1bf'], plaza: ['#f7efe0', '#f2e8d6'], land: ['#ece2cf', '#e6dbc6'] };
function infoPetak(i, j) { const [oi, oj] = selAsal(i, j), li = oi - BB, lj = oj - BB; if (li < 0 || lj < 0) return 0; const bx = Math.floor(li / BS), by = Math.floor(lj / BS); return tierBlok(bx, by, (NB - 1) / 2) }
function tanahGambar(g, x0, y0, x1, y1, lv) {
  const gy = gayaSaya(), rumput = ((GAYA[gy] || GAYA.jawa).rumput) || ['#8cc463', '#86bd5e', '#92c869'], E = ALAMD.E + 3;
  const cs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]], is = cs.map(([x, y]) => (x / 32 + y / 16) / 2), js = cs.map(([x, y]) => (y / 16 - x / 32) / 2);
  const ia = Math.max(-E - 6, Math.floor(Math.min(...is)) - 1), ib = Math.min(MM + E + 6, Math.ceil(Math.max(...is)) + 1), ja = Math.max(-E - 6, Math.floor(Math.min(...js)) - 1), jb = Math.min(MM + E + 6, Math.ceil(Math.max(...js)) + 1);
  g.fillStyle = C(rumput[1], -.04); g.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
  const luar = (i, j) => { const n = noise2(i * .13, j * .13), m = noise2(i * .37 + 50, j * .37); return C(rumput[n > .62 ? 2 : n < .36 ? 0 : 1], (m - .5) * .08 - (((i + j) & 1) ? .015 : 0)) };
  for (let i = ia; i <= ib; i++) for (let j = ja; j <= jb; j++) {
    const x = (i - j) * 32, y = (i + j) * 16; if (x < x0 - 40 || x > x1 + 40 || y < y0 - 40 || y > y1 + 8) continue;
    const k = tileAt(i, j); let col;
    if (k === 'out') col = luar(i, j); else if (WARNA_T[k]) col = WARNA_T[k][(i + j) & 1]; else { const t = infoPetak(i, j); col = TIERS[t].g[(i + j) & 1] }
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y + 16); g.lineTo(x, y + 32); g.lineTo(x - 32, y + 16); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = col; g.lineWidth = .8; g.stroke();
    if (lv < .45) continue;
    const h = hash2(i, j), [cx, cy] = [x, y + 16];
    if (k === 'road' || k === 'path') { if (h < .5) { g.fillStyle = 'rgba(180,140,90,.16)'; g.beginPath(); g.ellipse(cx + (hash2(i, j, 1) - .5) * 30, cy + (hash2(i, j, 2) - .5) * 10, 2, 1.2, 0, 0, 7); g.fill() } }
    else if (k !== 'plaza' && k !== 'land') {
      const nn = k === 'out' ? (h < .55 ? 1 : 0) : 2; g.strokeStyle = k === 'out' ? 'rgba(70,120,40,.25)' : 'rgba(90,150,60,.28)'; g.lineWidth = 1.3; g.lineCap = 'round';
      for (let q = 0; q < nn; q++) { const tx = cx + (hash2(i, j, 3 + q) - .5) * 40, ty = cy + (hash2(i, j, 5 + q) - .5) * 16; g.beginPath(); g.moveTo(tx - 3, ty - 4); g.lineTo(tx, ty); g.lineTo(tx + 3, ty - 5); g.stroke() }
      if (hash2(i, j, 8) < (k === 'out' ? .035 : .07)) for (let q = 0; q < 3; q++) { g.fillStyle = ['#fff', '#ffe89a', '#ffc4d6', '#d8c8ff'][Math.floor(hash2(i, j, 10 + q) * 4)]; g.beginPath(); g.arc(cx + (hash2(i, j, 13 + q) - .5) * 30, cy + (hash2(i, j, 16 + q) - .5) * 10, 2.2, 0, 7); g.fill() }
    }
  }
  for (const it of TANAH_I) if (it.x1 >= x0 && it.x0 <= x1 && it.y1 >= y0 && it.y0 <= y1) { g.save(); try { it.fn(g, lv) } catch (e) { } g.restore() }
}
function tanahSiapkan() {
  TANAH.cache.clear();
  const E = ALAMD.E + 4, pts = [[-E, -E], [MM + E, -E], [-E, MM + E], [MM + E, MM + E]].map(([i, j]) => P(i, j));
  TANAH.b = { x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])) - 60, y1: Math.max(...pts.map(p => p[1])) };
  const w = TANAH.b.x1 - TANAH.b.x0, h = TANAH.b.y1 - TANAH.b.y0, k = Math.min(.25, 2048 / Math.max(w, h)), cv0 = document.createElement('canvas');
  cv0.width = Math.ceil(w * k); cv0.height = Math.ceil(h * k); const g = cv0.getContext('2d'); g.setTransform(k, 0, 0, k, -TANAH.b.x0 * k, -TANAH.b.y0 * k);
  tanahGambar(g, TANAH.b.x0, TANAH.b.y0, TANAH.b.x1, TANAH.b.y1, k);
  TANAH.ov = cv0; TANAH.ovK = k; GC = cv0;
}
function petakTanah(lv, tx, ty, ts) {
  const c = document.createElement('canvas'); c.width = c.height = 516; const g = c.getContext('2d'), ox = TANAH.b.x0 + tx * ts, oy = TANAH.b.y0 + ty * ts;
  g.setTransform(lv, 0, 0, lv, -ox * lv, -oy * lv); tanahGambar(g, ox, oy, ox + ts * 516 / 512, oy + ts * 516 / 512, lv); return c;
}
function tanahFrame(z) {
  const b = TANAH.b; if (!b) return;
  const lv = [.25, .5, 1, 2].find(l => l >= z * .9) || 2;
  const ts = 512 / lv, hw = W / 2 / cam.z, hh = H / 2 / cam.z, X0 = cam.x - hw, X1 = cam.x + hw, Y0 = cam.y - hh, Y1 = cam.y + hh;
  let lengkap = lv > TANAH.ovK * 1.01;
  if (lengkap) for (let ty = Math.max(0, Math.floor((Y0 - b.y0) / ts)); lengkap && ty <= Math.floor((Y1 - b.y0) / ts) && b.y0 + ty * ts <= b.y1; ty++) for (let tx = Math.max(0, Math.floor((X0 - b.x0) / ts)); tx <= Math.floor((X1 - b.x0) / ts) && b.x0 + tx * ts <= b.x1; tx++) if (!TANAH.cache.has(lv + '|' + tx + '|' + ty)) { lengkap = false; break }
  const tepi = X0 < b.x0 || X1 > b.x1 || Y0 < b.y0 || Y1 > b.y1;
  if (!lengkap || tepi) ctx.drawImage(TANAH.ov, b.x0, b.y0, TANAH.ov.width / TANAH.ovK, TANAH.ov.height / TANAH.ovK);
  if (lv <= TANAH.ovK * 1.01) return;
  let budget = TANAH.cache.size < 6 ? 4 : 2;
  for (let ty = Math.max(0, Math.floor((Y0 - b.y0) / ts)); ty <= Math.floor((Y1 - b.y0) / ts) && b.y0 + ty * ts <= b.y1; ty++)
    for (let tx = Math.max(0, Math.floor((X0 - b.x0) / ts)); tx <= Math.floor((X1 - b.x0) / ts) && b.x0 + tx * ts <= b.x1; tx++) {
      const key = lv + '|' + tx + '|' + ty; let c = TANAH.cache.get(key);
      if (!c) { if (budget-- <= 0) continue; c = petakTanah(lv, tx, ty, ts); if (TANAH.cache.size > 36) TANAH.cache.delete(TANAH.cache.keys().next().value) } else TANAH.cache.delete(key);
      TANAH.cache.set(key, c); ctx.drawImage(c, b.x0 + tx * ts, b.y0 + ty * ts, ts * 516 / 512, ts * 516 / 512);
    }
}

/* ---------- label bangunan khas & ketukan ---------- */
function labelLandmark() {
  if (cam.z < .5) return;
  for (const m of LMK) { const [sx, sy] = w2s(...P(m.i, m.j, 120)); if (sx < -80 || sx > W + 80 || sy < -40 || sy > H + 40) continue; pill(sx, sy, m.nm, TIERS[m.t].nm, 'rgba(255,250,242,.92)', '#4a2a2a', TIERS[m.t].flag) }
}
function blokDariTitik(ti, tj) { const [oi, oj] = selAsal(Math.floor(ti), Math.floor(tj)), li = oi - BB, lj = oj - BB; if (li < 0 || lj < 0 || li % BS >= 5 || lj % BS >= 5) return null; const bx = Math.floor(li / BS), by = Math.floor(lj / BS); if (bx >= NB || by >= NB) return null; return LAY.info && LAY.info.get(bx * 128 + by) || null }
function bukaLandmark(inf) {
  const m = lmInfo(inf.jenis); if (!m) return;
  sheet(head(m.nm, `Bangunan khas ${TIERS[m.t].nm.toLowerCase()}`) + `<div class="sb"><p class="p">${esc(m.ket)}</p><p class="note">Muncul saat desa naik menjadi ${TIERS[m.t].nm}. Tiap naik tingkat, wilayah meluas satu lingkar: 5 komplek juz baru, bangunan khas, sawah, kampung, dan hutan.</p></div>`);
  const L = LMK.find(x => x.jenis === inf.jenis); if (L) focusAt(...P(L.i, L.j, 40), .32);
}
function lihatTingkat(t) {
  closeSheet(); const tr = terr.filter(x => x.t === t); if (!tr.length) return;
  const i = tr.reduce((a, x) => a + x.i0 + 2.5, 0) / tr.length, j = tr.reduce((a, x) => a + x.j0 + 2.5, 0) / tr.length; focusAt(...P(i, j, 20), .5, .55);
}

/* ---------- mode Kunjungi: desa pemain lain tampil utuh, hanya melihat ---------- */
let TAMU_ = null; window.TAMU = null;
function tamuMulai(v, asal) {
  if (TAMU_ || CUR === 'serang') return; closeSheet(); if (window.ATUR && ATUR.on && window.aturSelesai) aturSelesai();
  TAMU_ = { asli: S, cam: { x: cam.x, y: cam.y, z: cam.z }, asal, v }; window.TAMU = TAMU_;
  const t = clamp(v.tier | 0, 0, 5);
  S = { ...DEF(), v: 2, tier: t, view: t, t: v.t || {}, b: v.b || {}, gaya: v.gaya || 'jawa', tata: v.tata || {}, namaDesa: v.desa || '', pas: v.pas || 0, latih: v.latih || 0, skip: 0 };
  document.body.classList.add('tamu');
  let bar = $('tamuBar'); if (!bar) { bar = document.createElement('div'); bar.id = 'tamuBar'; document.body.appendChild(bar) }
  bar.innerHTML = `<button class="back" id="tamuX" aria-label="Kembali">←</button><div><b>${esc(TIERS[t].nm + ' ' + (v.desa || 'tanpa nama'))}</b><small>milik ${esc(v.nama || '')}${v.halaqah ? ' · Halaqah ' + esc(v.halaqah) : ''} · berkunjung</small></div>`;
  bar.hidden = false; $('tamuX').onclick = tamuSelesai;
  go('hub'); dock(false); layoutHub();
  const [x, y] = P(masjid.gi + 2, masjid.gj + 2, 30); cam.x = x; cam.y = y; cam.z = clamp(Math.min(W / (MM * 64 * .55), H / (MM * 32 * .9)), ZMIN, .9); camT = null;
  setTimeout(() => toast(`Selamat datang di ${TIERS[t].nm.toLowerCase()} ${v.desa || ''}. Hanya melihat, tidak bisa mengubah apa pun.`), 400);
}
function tamuSelesai() {
  if (!TAMU_) return; const T_ = TAMU_; TAMU_ = null; window.TAMU = null; S = T_.asli;
  document.body.classList.remove('tamu'); const bar = $('tamuBar'); if (bar) bar.hidden = true;
  closeSheet(); layoutHub(); cam.x = T_.cam.x; cam.y = T_.cam.y; cam.z = T_.cam.z; camT = null; hud(); dock(true);
  if (T_.asal === 'dunia' && window.bukaDunia) setTimeout(() => bukaDunia(), 60);
}
function tamuKetuk(h) {
  if (h === 'masjid') { toast(`Masjid Lv ${mLv()} milik ${TAMU_.v.nama || 'pemilik desa'}.`); return }
  if (h && h.lm) { bukaLandmark(h.lm); return }
  if (h && h.terr) { const tr = h.terr, n = tr.plots.filter(p => bget(p.j, p.q) && bget(p.j, p.q).lv).length; toast(tstate(tr) === 'own' ? `Juz ${tr.j}: ${n}/4 bangunan berdiri.` : `Juz ${tr.j} belum dikuasai.`); return }
  if (h && h.gi != null) { const b = bget(h.j, h.q); toast(b && b.lv ? `${KNM[h.kind]} Lv${b.lv} · Juz ${h.j} · kekuatan ${Math.round(str(h.j, h.q))}%` : `Fondasi · Juz ${h.j}`); return }
  closeSheet();
}
function lengkapiTamuDemo(x) {
  const t = clamp(x.tier | 0, 0, 5), r = mulb(77 + t); x.t = x.t || {}; x.b = x.b || {};
  for (let tt = 0; tt < t; tt++) for (const j of tierJuz(tt)) { x.t[j] = { open: 1, own: 1 }; for (let q = 0; q < 4; q++) x.b[j + '-' + q] = { lv: 2 + (r() < .5), s: 70 + r() * 30, t: Date.now() } }
  return x;
}
(() => {
  const st = document.createElement('style');
  st.textContent = `body.tamu #hub>:not(#cv):not(#putarB){display:none!important}body.tamu #dock{display:none!important}
  #tamuBar{position:fixed;left:0;right:0;top:0;z-index:25;display:flex;align-items:center;gap:12px;padding:calc(env(safe-area-inset-top) + 10px) 14px 10px;background:linear-gradient(#74283a,#5e1f2f);color:#fff;box-shadow:0 4px 18px rgba(40,10,20,.3)}
  #tamuBar .back{width:44px;height:44px;border-radius:14px;border:0;background:rgba(255,255,255,.16);color:#fff;font:800 22px 'Baloo 2',sans-serif;cursor:pointer}
  #tamuBar b{display:block;font:800 18px/1.1 'Baloo 2',sans-serif}#tamuBar small{display:block;font:700 12.5px Nunito,sans-serif;color:#f6d9a8;margin-top:2px}`;
  document.head.appendChild(st);
})();
