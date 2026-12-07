/* mc3d.js v5.2 — «Minecraft-пісочниця» (апгрейд №12): 3D-світ із блоків, текстури малюються кодом.
   Тріщини й частинки при добуванні • Esc → «Ви хочете вийти з гри?» • справжній інвентар (E) із крафтом 2×2
   і верстаком 3×3 (верстак = 4 дошки, колода = 4 дошки) • мирні тварини • провалювання у безодню з поверненням нагору.
   Це НЕ Minecraft: окрема гра в схожому жанрі. Three.js вантажиться лише при запуску. */
(function () {
  'use strict';
  var doc = document, body = doc.body;
  function $(i) { return doc.getElementById(i); }
  function tt(k) { try { return typeof t === 'function' ? t(k) : k; } catch (e) { return k; } }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var FX = function () { return window.__fx || {}; };
  function vib(p) { try { FX().vib && FX().vib(p); } catch (e) {} }
  function lite() { try { return FX().lite(); } catch (e) { return false; } }
  function snd(n) { try { window.__fxSnd && window.__fxSnd.force && window.__fxSnd.force(n); } catch (e) {} }

  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (loadThree.p) return loadThree.p;
    var urls = ['three.min.js?v=149', 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r149/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'];
    loadThree.p = new Promise(function (res, rej) {
      (function next(i) {
        if (i >= urls.length) { rej(new Error('three')); return; }
        var s = doc.createElement('script'); s.src = urls[i];
        s.onload = function () { if (window.THREE) res(window.THREE); else next(i + 1); };
        s.onerror = function () { s.remove(); next(i + 1); };
        doc.head.appendChild(s);
      })(0);
    });
    loadThree.p.catch(function () { loadThree.p = null; });
    return loadThree.p;
  }

  /* ----------------------------------------------------------------- блоки та рецепти */
  var CH = 16, HT = 48, SEA = 15;
  var B = {
    1: { n: 'Трава', t: [0, 1, 2], h: .6, drop: 2 }, 2: { n: 'Земля', t: [2], h: .5 }, 3: { n: 'Камінь', t: [3], h: 1.5, drop: 8 }, 4: { n: 'Пісок', t: [4], h: .5 },
    5: { n: 'Колода', t: [6, 5, 6], h: 1.1 }, 6: { n: 'Листя', t: [7], h: .2, tr: 1, drop: 0 }, 7: { n: 'Дошки', t: [8], h: .8 }, 8: { n: 'Бруківка', t: [9], h: 1.3 },
    9: { n: 'Вугілля', t: [10], h: 1.7 }, 10: { n: 'Залізо', t: [11], h: 2.1 }, 11: { n: 'Алмаз', t: [12], h: 2.7 }, 12: { n: 'Вода', t: [13], h: 0, tr: 1 },
    13: { n: 'Скло', t: [15], h: .3, tr: 1 }, 14: { n: 'Бедрок', t: [14], h: 0 },
    15: { n: 'Верстак', t: [16, 17, 8], h: 1.0 }, 16: { n: 'Піч', t: [19, 18, 19], h: 1.4 }, 17: { n: 'Скриня', t: [20, 21, 20], h: 1.0 }, 18: { n: 'Цегла', t: [22], h: 1.4 }
  };
  var RECIPES = [
    { p: [[5]], r: { id: 7, n: 4 }, h: '1 колода → 4 дошки' },
    { p: [[7, 7], [7, 7]], r: { id: 15, n: 1 }, h: '4 дошки (2×2) → верстак' },
    { p: [[4, 4], [4, 4]], r: { id: 13, n: 4 }, h: '4 піску → 4 скла' },
    { p: [[3, 3], [3, 3]], r: { id: 18, n: 4 }, h: '4 каменя → 4 цегли' },
    { p: [[8, 8], [8, 8]], r: { id: 3, n: 4 }, h: '4 бруківки → 4 каменя' },
    { p: [[8, 8, 8], [8, 0, 8], [8, 8, 8]], r: { id: 16, n: 1 }, h: 'Піч: 8 бруківок кільцем (верстак)' },
    { p: [[7, 7, 7], [7, 0, 7], [7, 7, 7]], r: { id: 17, n: 1 }, h: 'Скриня: 8 дошок кільцем (верстак)' }
  ];
  var QUEST = [[5, 6, 'Колод'], [8, 10, 'Бруківки'], [9, 1, 'Вугілля'], [10, 1, 'Заліза'], [11, 1, 'Алмаз']];

  /* ----------------------------------------------------------------- шум */
  function hash(x, y, z, s) { var h = (x * 374761393 + y * 668265263 + z * 1274126177 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function vn2(x, z, s) { var xi = Math.floor(x), zi = Math.floor(z), u = sm(x - xi), v = sm(z - zi), a = hash(xi, 0, zi, s), b = hash(xi + 1, 0, zi, s), c = hash(xi, 0, zi + 1, s), d = hash(xi + 1, 0, zi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function vn3(x, y, z, s) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
    function h(a, b, c) { return hash(xi + a, yi + b, zi + c, s); }
    var x00 = h(0, 0, 0) + (h(1, 0, 0) - h(0, 0, 0)) * u, x10 = h(0, 1, 0) + (h(1, 1, 0) - h(0, 1, 0)) * u, x01 = h(0, 0, 1) + (h(1, 0, 1) - h(0, 0, 1)) * u, x11 = h(0, 1, 1) + (h(1, 1, 1) - h(0, 1, 1)) * u;
    var y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v; return y0 + (y1 - y0) * w;
  }
  function fbm(x, z, s) { var a = 1, f = 1, sum = 0, n = 0; for (var i = 0; i < 4; i++) { sum += vn2(x * f, z * f, s + i) * a; n += a; a *= .5; f *= 2; } return sum / n; }

  /* ----------------------------------------------------------------- текстури (атлас 8×4 по 16 px) */
  function makeAtlas() {
    var c = doc.createElement('canvas'); c.width = 128; c.height = 64; var x = c.getContext('2d'), seed = 7;
    function R(i) { return hash(i, seed, 3, 11); }
    function tile(i, base, vary, fn) {
      var ox = (i % 8) * 16, oy = Math.floor(i / 8) * 16;
      for (var py = 0; py < 16; py++) for (var px = 0; px < 16; px++) {
        var k = (R(i * 256 + py * 16 + px) - .5) * vary, col = base.map(function (v) { return Math.max(0, Math.min(255, Math.round(v + k))); });
        x.fillStyle = 'rgb(' + col.join(',') + ')'; x.fillRect(ox + px, oy + py, 1, 1);
      }
      if (fn) fn(ox, oy);
    }
    function dots(ox, oy, col, n, sd) { x.fillStyle = col; for (var k = 0; k < n; k++) { var px = Math.floor(hash(k, sd, 1, 5) * 14) + 1, py = Math.floor(hash(k, sd, 2, 5) * 14) + 1; x.fillRect(ox + px, oy + py, 2, 2); } }
    tile(0, [92, 160, 62], 30);
    tile(1, [134, 96, 62], 28, function (ox, oy) { x.fillStyle = 'rgb(92,160,62)'; x.fillRect(ox, oy, 16, 4); for (var i = 0; i < 16; i++) if (R(900 + i) > .5) x.fillRect(ox + i, oy + 4, 1, 2); });
    tile(2, [134, 96, 62], 28); tile(3, [128, 128, 128], 26); tile(4, [219, 207, 142], 20);
    tile(5, [102, 78, 46], 22, function (ox, oy) { x.fillStyle = 'rgba(40,28,14,.45)'; for (var i = 0; i < 16; i += 4) x.fillRect(ox + i, oy, 1, 16); });
    tile(6, [160, 128, 80], 18, function (ox, oy) { x.strokeStyle = 'rgba(70,50,24,.6)'; x.strokeRect(ox + 2, oy + 2, 12, 12); x.strokeRect(ox + 5, oy + 5, 6, 6); });
    tile(7, [60, 130, 50], 40, function (ox, oy) { x.clearRect(ox + 3, oy + 3, 3, 3); x.clearRect(ox + 10, oy + 8, 3, 3); x.clearRect(ox + 6, oy + 12, 2, 2); });
    tile(8, [176, 140, 84], 16, function (ox, oy) { x.fillStyle = 'rgba(70,46,20,.5)'; for (var i = 3; i < 16; i += 4) x.fillRect(ox, oy + i, 16, 1); });
    tile(9, [118, 118, 118], 34, function (ox, oy) { x.strokeStyle = 'rgba(40,40,40,.7)'; for (var i = 0; i < 16; i += 5) x.strokeRect(ox + (i * 3) % 12, oy + i, 6, 5); });
    tile(10, [128, 128, 128], 26, function (ox, oy) { dots(ox, oy, '#1c1c1c', 6, 21); });
    tile(11, [128, 128, 128], 26, function (ox, oy) { dots(ox, oy, '#d8a47a', 6, 22); });
    tile(12, [128, 128, 128], 26, function (ox, oy) { dots(ox, oy, '#4fe3e0', 6, 23); });
    tile(13, [52, 108, 220], 16); tile(14, [40, 40, 40], 30);
    tile(15, [200, 230, 240], 6, function (ox, oy) { x.clearRect(ox + 1, oy + 1, 14, 14); x.fillStyle = 'rgba(190,225,240,.28)'; x.fillRect(ox + 1, oy + 1, 14, 14); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(ox + 3, oy + 3, 3, 1); });
    tile(16, [176, 140, 84], 14, function (ox, oy) { x.strokeStyle = 'rgba(60,38,16,.8)'; x.strokeRect(ox + 1, oy + 1, 14, 14); x.beginPath(); x.moveTo(ox + 8, oy + 1); x.lineTo(ox + 8, oy + 15); x.moveTo(ox + 1, oy + 8); x.lineTo(ox + 15, oy + 8); x.stroke(); });
    tile(17, [156, 120, 70], 14, function (ox, oy) { x.fillStyle = 'rgba(60,38,16,.85)'; x.fillRect(ox + 2, oy + 3, 5, 8); x.fillStyle = '#9aa7b2'; x.fillRect(ox + 9, oy + 4, 5, 3); x.fillStyle = 'rgba(40,30,20,.7)'; x.fillRect(ox, oy, 16, 2); });
    tile(18, [118, 118, 118], 28, function (ox, oy) { x.fillStyle = '#222'; x.fillRect(ox + 4, oy + 6, 8, 6); x.fillStyle = '#ff8a2a'; x.fillRect(ox + 6, oy + 9, 4, 2); });
    tile(19, [100, 100, 100], 30);
    tile(20, [140, 98, 52], 16, function (ox, oy) { x.strokeStyle = 'rgba(60,38,16,.9)'; x.strokeRect(ox + 1, oy + 1, 14, 14); });
    tile(21, [150, 106, 56], 16, function (ox, oy) { x.strokeStyle = 'rgba(60,38,16,.9)'; x.strokeRect(ox + 1, oy + 1, 14, 14); x.fillStyle = '#d9d9d9'; x.fillRect(ox + 7, oy + 6, 3, 4); });
    tile(22, [128, 128, 128], 18, function (ox, oy) { x.strokeStyle = 'rgba(40,40,40,.8)'; x.strokeRect(ox + .5, oy + .5, 15, 7); x.strokeRect(ox + .5, oy + 8.5, 15, 7); });
    return c;
  }
  function makeCracks() {                                      // 10 стадій тріщин
    var c = doc.createElement('canvas'); c.width = 160; c.height = 16; var x = c.getContext('2d');
    for (var s = 0; s < 10; s++) for (var py = 0; py < 16; py++) for (var px = 0; px < 16; px++) {
      var v = hash(px >> 1, py >> 1, s * 5 + 1, 99), edge = (px < 1 || py < 1 || px > 14 || py > 14) ? 0.04 : 0;
      if (v < (s + 1) * 0.05 + edge * s) { x.fillStyle = 'rgba(0,0,0,' + (0.45 + hash(px, py, s, 3) * 0.35) + ')'; x.fillRect(s * 16 + px, py, 1, 1); }
    }
    return c;
  }

  /* ----------------------------------------------------------------- стан / збереження */
  var M = null;
  var save = ls('fxMc', { seed: (Math.random() * 1e6) | 0, edits: {}, inv2: null, pos: null, got: {}, done: false });
  if (!save.inv2) {                                           // міграція зі старого формату {id:кількість}
    var sl = []; for (var i0 = 0; i0 < 36; i0++) sl.push(0);
    var old = save.inv || { 7: 12 }, k0 = 0; Object.keys(old).forEach(function (k) { if (k0 < 36 && old[k] > 0) sl[k0++] = [+k, old[k]]; }); save.inv2 = sl;
  }
  function persist() {
    if (!M) return; save.inv2 = M.inv.map(function (s) { return s ? [s.id, s.n] : 0; }); save.got = M.got; save.done = M.done; save.pos = [M.px, M.py, M.pz, M.yaw, M.pitch];
    if (!lsSet('fxMc', save)) { save.edits = {}; lsSet('fxMc', save); }
  }

  /* ----------------------------------------------------------------- світ */
  function height(gx, gz, s) { return Math.floor(10 + fbm(gx / 48, gz / 48, s) * 22); }
  function treeAt(gx, gz, s) { if (hash(gx, 0, gz, s + 3) > 0.011) return 0; var h = height(gx, gz, s); if (h <= SEA + 1) return 0; return 4 + Math.floor(hash(gx, 1, gz, s + 4) * 2); }
  function genChunk(cx, cz) {
    var s = save.seed, d = new Uint8Array(CH * HT * CH), x, z, y;
    function set(lx, ly, lz, id) { if (lx >= 0 && lx < CH && lz >= 0 && lz < CH && ly >= 0 && ly < HT) d[lx + CH * (lz + CH * ly)] = id; }
    for (z = 0; z < CH; z++) for (x = 0; x < CH; x++) {
      var gx = cx * CH + x, gz = cz * CH + z, h = Math.min(HT - 8, height(gx, gz, s));
      for (y = 0; y <= h; y++) {
        var id;
        if (y === h) id = h <= SEA + 1 ? 4 : 1;
        else if (y >= h - 3) id = h <= SEA + 1 ? 4 : 2;
        else {
          id = 3; var r = hash(gx, y, gz, s + 7);
          if (y < 30 && r < 0.012) id = 9; else if (y < 20 && r > .5 && r < .5 + 0.007) id = 10; else if (y < 10 && r > .8 && r < .8 + 0.0016) id = 11;
          if (y > 3 && y < h - 2 && vn3(gx / 9, y / 7, gz / 9, s + 9) > 0.74) id = 0;
        }
        d[x + CH * (z + CH * y)] = id;                        // нижній шар (y=0) теж ламається — під ним безодня
      }
      for (y = h + 1; y <= SEA; y++) d[x + CH * (z + CH * y)] = 12;
    }
    for (z = -2; z < CH + 2; z++) for (x = -2; x < CH + 2; x++) {
      var tg = treeAt(cx * CH + x, cz * CH + z, s); if (!tg) continue;
      var th = height(cx * CH + x, cz * CH + z, s);
      for (y = 1; y <= tg; y++) set(x, th + y, z, 5);
      for (var ly = tg - 2; ly <= tg + 1; ly++) { var rr = ly >= tg ? 1 : 2; for (var dz = -rr; dz <= rr; dz++) for (var dx = -rr; dx <= rr; dx++) { if (Math.abs(dx) === rr && Math.abs(dz) === rr && hash(dx, ly, dz, s) > .5) continue; var cur = (x + dx >= 0 && x + dx < CH && z + dz >= 0 && z + dz < CH) ? d[(x + dx) + CH * ((z + dz) + CH * (th + ly))] : 1; if (cur === 0) set(x + dx, th + ly, z + dz, 6); } }
      set(x, th + tg + 1, z, 6);
    }
    var ed = save.edits[cx + ',' + cz];
    if (ed) ed.split(',').forEach(function (e) { var p = e.split(':'); d[+p[0]] = +p[1]; });
    return d;
  }
  function getB(gx, gy, gz) {
    if (gy < 0) return 0;                                      // під світом — порожнеча (безодня)
    if (gy >= HT) return 0;
    var cx = Math.floor(gx / CH), cz = Math.floor(gz / CH), c = M.chunks[cx + ',' + cz]; if (!c) return 3;
    return c.d[(gx - cx * CH) + CH * ((gz - cz * CH) + CH * gy)];
  }
  function setB(gx, gy, gz, id) {
    var cx = Math.floor(gx / CH), cz = Math.floor(gz / CH), k = cx + ',' + cz, c = M.chunks[k]; if (!c || gy < 0 || gy >= HT) return;
    var lx = gx - cx * CH, lz = gz - cz * CH, idx = lx + CH * (lz + CH * gy); c.d[idx] = id; c.dirty = true;
    save.edits[k] = (save.edits[k] ? save.edits[k] + ',' : '') + idx + ':' + id;
    if (lx === 0) mark(cx - 1, cz); if (lx === CH - 1) mark(cx + 1, cz); if (lz === 0) mark(cx, cz - 1); if (lz === CH - 1) mark(cx, cz + 1);
  }
  function mark(cx, cz) { var c = M.chunks[cx + ',' + cz]; if (c) c.dirty = true; }
  function solid(id) { return id !== 0 && id !== 12; }

  /* ----------------------------------------------------------------- меш чанка */
  var FACES = [
    [0, 1, 0, [0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0], 1.0, 0], [0, -1, 0, [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1], .5, 2],
    [1, 0, 0, [1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1], .8, 1], [-1, 0, 0, [0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0], .8, 1],
    [0, 0, 1, [0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1], .7, 1], [0, 0, -1, [1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0], .7, 1]
  ];
  function tileOf(id, face) { var t = B[id].t; return t.length === 1 ? t[0] : t[face]; }
  function buildMesh(cx, cz) {
    var T = M.T, c = M.chunks[cx + ',' + cz], P = [], U = [], C = [], I = [], wP = [], wU = [], wC = [], wI = [], x, y, z, f, v;
    for (y = 0; y < HT; y++) for (z = 0; z < CH; z++) for (x = 0; x < CH; x++) {
      var id = c.d[x + CH * (z + CH * y)]; if (!id) continue; var gx = cx * CH + x, gz = cz * CH + z, water = id === 12;
      for (f = 0; f < 6; f++) {
        var F = FACES[f], nb = getB(gx + F[0], y + F[1], gz + F[2]);
        if (water ? nb !== 0 : (nb !== 0 && !(B[nb].tr && nb !== id))) continue;
        if (water && f !== 0) continue;
        if (y === 0 && f === 1) continue;                                          // дно світу не малюємо
        var t = tileOf(id, F[5]), u0 = (t % 8) / 8 + .002, v0 = 1 - (Math.floor(t / 8) + 1) / 4 + .004, du = 1 / 8 - .004, dv = 1 / 4 - .008;
        var PP = water ? wP : P, UU = water ? wU : U, CC = water ? wC : C, II = water ? wI : I, base = PP.length / 3, vs = F[3], sh = F[4];
        for (v = 0; v < 4; v++) { PP.push(gx + vs[v * 3], y + vs[v * 3 + 1] - (water ? 0.12 : 0), gz + vs[v * 3 + 2]); CC.push(sh, sh, sh); }
        UU.push(u0, v0, u0 + du, v0, u0 + du, v0 + dv, u0, v0 + dv);
        II.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    function mk(P2, U2, C2, I2, mat) {
      if (!I2.length) return null; var g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(P2), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U2), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C2), 3)); g.setIndex(I2);
      return new T.Mesh(g, mat);
    }
    ['mO', 'mW'].forEach(function (k) { if (c[k]) { M.scene.remove(c[k]); c[k].geometry.dispose(); c[k] = null; } });
    c.mO = mk(P, U, C, I, M.matO); c.mW = mk(wP, wU, wC, wI, M.matW);
    if (c.mO) M.scene.add(c.mO); if (c.mW) M.scene.add(c.mW);
    c.dirty = false; c.meshed = true;
  }

  /* ----------------------------------------------------------------- фізика, промінь */
  function boxHits(px, py, pz) {
    var x0 = Math.floor(px - .3), x1 = Math.floor(px + .3), y0 = Math.floor(py), y1 = Math.floor(py + 1.78), z0 = Math.floor(pz - .3), z1 = Math.floor(pz + .3);
    for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) if (solid(getB(x, y, z))) return true;
    return false;
  }
  function raycast() {
    var T = M.T, o = M.cam.position.clone(), d = new T.Vector3(0, 0, -1).applyQuaternion(M.cam.quaternion), x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
    var sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1, tx = d.x ? ((d.x > 0 ? x + 1 - o.x : o.x - x) / Math.abs(d.x)) : 1e9, ty = d.y ? ((d.y > 0 ? y + 1 - o.y : o.y - y) / Math.abs(d.y)) : 1e9, tz = d.z ? ((d.z > 0 ? z + 1 - o.z : o.z - z) / Math.abs(d.z)) : 1e9;
    var dx = d.x ? 1 / Math.abs(d.x) : 1e9, dy = d.y ? 1 / Math.abs(d.y) : 1e9, dz = d.z ? 1 / Math.abs(d.z) : 1e9, nx = 0, ny = 0, nz = 0, dist = 0;
    for (var i = 0; i < 40; i++) {
      var b = getB(x, y, z);
      if (b && b !== 12 && i > 0) return { x: x, y: y, z: z, id: b, nx: nx, ny: ny, nz: nz, dist: dist };
      if (tx < ty && tx < tz) { dist = tx; x += sx; tx += dx; nx = -sx; ny = 0; nz = 0; } else if (ty < tz) { dist = ty; y += sy; ty += dy; nx = 0; ny = -sy; nz = 0; } else { dist = tz; z += sz; tz += dz; nx = 0; ny = 0; nz = -sz; }
      if (dist > 5.5) return null;
    }
    return null;
  }

  /* ----------------------------------------------------------------- інвентар (36 слотів, стеки до 64) */
  function addItem(id, n) {
    var i;
    for (i = 0; i < 36 && n > 0; i++) { var s = M.inv[i]; if (s && s.id === id && s.n < 64) { var m = Math.min(64 - s.n, n); s.n += m; n -= m; } }
    for (i = 0; i < 36 && n > 0; i++) if (!M.inv[i]) { var m2 = Math.min(64, n); M.inv[i] = { id: id, n: m2 }; n -= m2; }
    renderBar(); if (M.invOpen) renderInv(); return n;
  }
  function selItem() { return M.inv[M.sel] || null; }
  function useSel() { var s = M.inv[M.sel]; if (!s) return; s.n--; if (s.n <= 0) M.inv[M.sel] = null; renderBar(); }
  function cnt(id) { return M.inv.reduce(function (a, s) { return a + (s && s.id === id ? s.n : 0); }, 0); }

  /* ----------------------------------------------------------------- добування / будівництво */
  function breakBlock(h) {
    var id = h.id; setB(h.x, h.y, h.z, 0);
    var drop = B[id].drop === undefined ? id : B[id].drop; if (drop) { addItem(drop, 1); M.got[drop] = (M.got[drop] || 0) + 1; }
    burst(h.x + .5, h.y + .5, h.z + .5, id, 16); vib(8); quest();
  }
  function placeBlock(h) {
    var s = selItem(); if (!s) return; var id = s.id; if (!B[id]) return; var x = h.x + h.nx, y = h.y + h.ny, z = h.z + h.nz;
    if (getB(x, y, z) !== 0 && getB(x, y, z) !== 12) return;
    setB(x, y, z, id); if (boxHits(M.px, M.py, M.pz) || mobAt(x, y, z)) { setB(x, y, z, 0); return; }
    useSel(); vib(5);
  }
  function quest() {
    var all = true; QUEST.forEach(function (q) { if ((M.got[q[0]] || 0) < q[1]) all = false; });
    renderQuest();
    if (all && !M.done) {
      M.done = true; var rw = 0; try { var b = window.__fxFeatures ? window.__fxFeatures.base() : 5000; rw = Math.round(b * 12); score += rw; clickCloudTotal += rw; updateScore(); saveGame(); } catch (e) {}
      try { showToast('⛏️ ' + tt('Квест пісочниці виконано!') + (rw ? ' +' + formatTime(rw) : '')); } catch (e) {} snd('claim');
    }
  }

  /* ----------------------------------------------------------------- частинки при добуванні */
  var tileColor = {};
  function avgColor(id) {
    var t = tileOf(id, 1); if (tileColor[t]) return tileColor[t];
    var x = M.atlas.getContext('2d'), d = x.getImageData((t % 8) * 16, Math.floor(t / 8) * 16, 16, 16).data, r = 0, g = 0, b = 0, n = 0;
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    return (tileColor[t] = n ? [r / n / 255, g / n / 255, b / n / 255] : [.5, .5, .5]);
  }
  function burst(x, y, z, id, n) {
    var P = M.parts, col = avgColor(id); n = Math.min(n, 60);
    for (var i = 0; i < n; i++) {
      var j = M.pi = (M.pi + 1) % P.N; P.life[j] = 0.5 + Math.random() * 0.5; P.pos[j * 3] = x + (Math.random() - .5) * .8; P.pos[j * 3 + 1] = y + (Math.random() - .5) * .8; P.pos[j * 3 + 2] = z + (Math.random() - .5) * .8;
      P.vel[j * 3] = (Math.random() - .5) * 3.2; P.vel[j * 3 + 1] = Math.random() * 3.2 + 1; P.vel[j * 3 + 2] = (Math.random() - .5) * 3.2;
      var sh = 0.7 + Math.random() * 0.5; P.col[j * 3] = col[0] * sh; P.col[j * 3 + 1] = col[1] * sh; P.col[j * 3 + 2] = col[2] * sh;
    }
  }
  function updParts(dt) {
    var P = M.parts, any = false;
    for (var j = 0; j < P.N; j++) {
      if (P.life[j] > 0) { P.life[j] -= dt; P.vel[j * 3 + 1] -= 14 * dt; P.pos[j * 3] += P.vel[j * 3] * dt; P.pos[j * 3 + 1] += P.vel[j * 3 + 1] * dt; P.pos[j * 3 + 2] += P.vel[j * 3 + 2] * dt; any = true; }
      else P.pos[j * 3 + 1] = -999;
    }
    P.geo.attributes.position.needsUpdate = true; P.geo.attributes.color.needsUpdate = true; P.pts.visible = any;
  }

  /* ----------------------------------------------------------------- тварини (мирні) */
  var MOBT = {
    pig: { hw: .4, hh: .72, sp: 1.0 }, cow: { hw: .45, hh: .95, sp: .85 }, sheep: { hw: .4, hh: .85, sp: .9 }, chicken: { hw: .2, hh: .46, sp: 1.3 }
  };
  function mobMat(hex) { var T = M.T, m = new T.MeshBasicMaterial({ color: hex }); M.mobMats.push({ m: m, base: new T.Color(hex) }); return m; }
  function bx(g, w, h, d, hex, x, y, z) { var T = M.T, m = new T.Mesh(M.boxG(w, h, d), mobMat(hex)); m.position.set(x, y, z); g.add(m); return m; }
  function buildMob(type) {
    var T = M.T, g = new T.Group(), legs = [], head = null;
    function legsAt(w, h, d, hex, xs, zs, y) { for (var a = 0; a < xs.length; a++) { var piv = new T.Group(); piv.position.set(xs[a], y, zs[a]); bx(piv, w, h, d, hex, 0, -h / 2, 0); g.add(piv); legs.push(piv); } }
    if (type === 'pig') {
      bx(g, .62, .48, .92, 0xf2a3b0, 0, .62, 0); head = new T.Group(); head.position.set(0, .7, .55); g.add(head); bx(head, .5, .46, .46, 0xf2a3b0, 0, 0, .1); bx(head, .26, .18, .1, 0xd9707f, 0, -.06, .36); bx(head, .06, .06, .02, 0x222222, -.12, .06, .34); bx(head, .06, .06, .02, 0x222222, .12, .06, .34);
      legsAt(.18, .34, .18, 0xe58a98, [-.2, .2, -.2, .2], [.3, .3, -.3, -.3], .4);
    } else if (type === 'cow') {
      bx(g, .72, .62, 1.1, 0xeeeae2, 0, .86, 0); bx(g, .74, .3, .4, 0x2b2b2b, 0, .96, -.18); bx(g, .74, .26, .3, 0x2b2b2b, 0, .78, .32);
      head = new T.Group(); head.position.set(0, .98, .62); g.add(head); bx(head, .5, .5, .46, 0x4a3b30, 0, 0, .1); bx(head, .3, .22, .1, 0xe9c9b0, 0, -.12, .36); bx(head, .08, .16, .08, 0xdddddd, -.26, .3, 0); bx(head, .08, .16, .08, 0xdddddd, .26, .3, 0);
      legsAt(.2, .5, .2, 0xcfcac0, [-.24, .24, -.24, .24], [.38, .38, -.38, -.38], .56);
    } else if (type === 'sheep') {
      bx(g, .8, .66, 1.0, 0xf4f4f4, 0, .78, 0); head = new T.Group(); head.position.set(0, .86, .6); g.add(head); bx(head, .42, .42, .42, 0x5b4f46, 0, 0, .1); bx(head, .44, .14, .3, 0xf4f4f4, 0, .24, 0);
      legsAt(.16, .44, .16, 0x5b4f46, [-.22, .22, -.22, .22], [.34, .34, -.34, -.34], .5);
    } else {
      bx(g, .34, .3, .46, 0xf6f6f2, 0, .36, 0); head = new T.Group(); head.position.set(0, .56, .2); g.add(head); bx(head, .2, .24, .2, 0xf6f6f2, 0, 0, .05); bx(head, .1, .06, .12, 0xf3b83a, 0, -.03, .2); bx(head, .06, .1, .12, 0xd22a2a, 0, .16, .05); bx(head, .05, .05, .02, 0x111111, -.08, .05, .16); bx(head, .05, .05, .02, 0x111111, .08, .05, .16);
      legsAt(.05, .24, .05, 0xf3b83a, [-.07, .07], [0, 0], .24); bx(g, .3, .22, .14, 0xe9e9e4, 0, .42, -.28);
    }
    g.userData = { legs: legs, head: head }; return g;
  }
  function mobHit(x, y, z, hw, hh) {
    var x0 = Math.floor(x - hw), x1 = Math.floor(x + hw), y0 = Math.floor(y), y1 = Math.floor(y + hh), z0 = Math.floor(z - hw), z1 = Math.floor(z + hw);
    for (var yy = y0; yy <= y1; yy++) for (var zz = z0; zz <= z1; zz++) for (var xx = x0; xx <= x1; xx++) if (getB(xx, yy, zz) !== 0) return true;
    return false;
  }
  function mobAt(bx0, by0, bz0) { return M.mobs.some(function (m) { return Math.abs(m.x - (bx0 + .5)) < m.hw + .5 && Math.abs(m.z - (bz0 + .5)) < m.hw + .5 && m.y < by0 + 1 && m.y + m.hh > by0; }); }
  function spawnMob() {
    var a = Math.random() * 6.283, d = 9 + Math.random() * 15, x = M.px + Math.cos(a) * d, z = M.pz + Math.sin(a) * d, cx = Math.floor(x / CH), cz = Math.floor(z / CH), c = M.chunks[cx + ',' + cz];
    if (!c || !c.meshed) return;
    var gy = -1; for (var y = HT - 2; y >= 1; y--) { var b = getB(Math.floor(x), y, Math.floor(z)); if (b && b !== 12 && b !== 6) { gy = y; break; } }
    if (gy < SEA - 1 || getB(Math.floor(x), gy, Math.floor(z)) !== 1 || getB(Math.floor(x), gy + 1, Math.floor(z)) || getB(Math.floor(x), gy + 2, Math.floor(z))) return;
    var r = Math.random() * 9.5, type = r < 3 ? 'pig' : r < 5.5 ? 'cow' : r < 8 ? 'sheep' : 'chicken', spec = MOBT[type], g = buildMob(type);
    var m = { type: type, x: Math.floor(x) + .5, y: gy + 1, z: Math.floor(z) + .5, vy: 0, yaw: Math.random() * 6.28, t: 0, walk: Math.random() < .5, hw: spec.hw, hh: spec.hh, sp: spec.sp, ph: Math.random() * 6, flee: 0, g: g, ground: true };
    g.position.set(m.x, m.y, m.z); M.scene.add(g); M.mobs.push(m); return m;
  }
  function updMobs(dt, lum) {
    M.mobMats.forEach(function (o) { o.m.color.copy(o.base).multiplyScalar(lum); });
    M.spawnT -= dt; if (M.spawnT <= 0) { M.spawnT = 1.2; if (M.mobs.length < (lite() ? 8 : 12)) spawnMob(); }
    for (var i = M.mobs.length - 1; i >= 0; i--) {
      var m = M.mobs[i], dx = m.x - M.px, dz = m.z - M.pz;
      if (dx * dx + dz * dz > 48 * 48 || !M.chunks[Math.floor(m.x / CH) + ',' + Math.floor(m.z / CH)]) { M.scene.remove(m.g); M.mobs.splice(i, 1); continue; }
      m.t -= dt; m.flee = Math.max(0, m.flee - dt);
      if (m.t <= 0) { m.walk = !m.walk || Math.random() < .25; m.t = m.walk ? 1.5 + Math.random() * 3 : 1 + Math.random() * 3; if (m.walk && m.flee <= 0) m.yaw += (Math.random() - .5) * 2.4; }
      var sp = m.walk || m.flee > 0 ? m.sp * (m.flee > 0 ? 2.4 : 1) : 0, vx = Math.sin(m.yaw) * sp, vz = Math.cos(m.yaw) * sp;
      if (sp > 0) {                                                                   // не ходимо у прірву
        var ax = m.x + Math.sin(m.yaw) * (m.hw + .5), az = m.z + Math.cos(m.yaw) * (m.hw + .5), safe = false;
        for (var k = 0; k < 3; k++) if (getB(Math.floor(ax), Math.floor(m.y) - k, Math.floor(az)) !== 0) { safe = getB(Math.floor(ax), Math.floor(m.y) - k, Math.floor(az)) !== 12; break; }
        if (!safe) { m.yaw += 1.7 + Math.random(); m.t = .6; vx = vz = 0; }
      }
      var nx = m.x + vx * dt, nz = m.z + vz * dt;
      if (!mobHit(nx, m.y, m.z, m.hw, m.hh)) m.x = nx; else if (m.ground && !mobHit(nx, m.y + 1.05, m.z, m.hw, m.hh)) m.vy = 7.2; else { m.yaw += 2 + Math.random(); m.t = .5; }
      if (!mobHit(m.x, m.y, nz, m.hw, m.hh)) m.z = nz; else if (m.ground && !mobHit(m.x, m.y + 1.05, nz, m.hw, m.hh)) m.vy = 7.2; else { m.yaw += 2 + Math.random(); m.t = .5; }
      m.vy -= 26 * dt; var ny = m.y + m.vy * dt;
      if (!mobHit(m.x, ny, m.z, m.hw, m.hh)) { m.y = ny; m.ground = false; } else { if (m.vy < 0) m.ground = true; m.vy = 0; }
      if (m.y < -10) { M.scene.remove(m.g); M.mobs.splice(i, 1); continue; }
      m.ph += sp * dt * 7.5; var u = m.g.userData;
      m.g.position.set(m.x, m.y, m.z); m.g.rotation.y = m.yaw;
      for (var l = 0; l < u.legs.length; l++) u.legs[l].rotation.x = sp > 0 ? Math.sin(m.ph + (l === 0 || l === 3 ? 0 : Math.PI)) * 0.7 : 0;
      if (u.head) { u.head.rotation.x = sp > 0 ? Math.sin(m.ph * (m.type === 'chicken' ? 2 : 1)) * 0.08 : Math.sin(M.t * 1.3 + m.ph) * 0.12; u.head.rotation.y = sp > 0 ? 0 : Math.sin(M.t * .7 + m.ph) * .35; }
    }
  }
  function pickMob() {                                                               // тварина під прицілом (ближче 3.6)
    var T = M.T, o = M.cam.position, d = new T.Vector3(0, 0, -1).applyQuaternion(M.cam.quaternion), best = null, bd = 3.6;
    M.mobs.forEach(function (m) {
      var cx = m.x - o.x, cy = m.y + m.hh / 2 - o.y, cz = m.z - o.z, t0 = cx * d.x + cy * d.y + cz * d.z; if (t0 < 0 || t0 > bd) return;
      var px = cx - d.x * t0, py = cy - d.y * t0, pz = cz - d.z * t0; if (Math.sqrt(px * px + py * py + pz * pz) < Math.max(m.hw, m.hh / 2) + .1) { bd = t0; best = m; }
    });
    return best ? { m: best, dist: bd } : null;
  }
  function scare(m) { m.flee = 2.2; m.walk = true; m.t = 2.2; m.yaw = Math.atan2(m.x - M.px, m.z - M.pz); m.vy = 6; }

  /* ----------------------------------------------------------------- UI: хотбар, квест, інвентар/верстак, вихід */
  function icon(id) {
    var c = doc.createElement('canvas'); c.width = c.height = 32; var x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    var t = tileOf(id, 1); x.drawImage(M.atlas, (t % 8) * 16, Math.floor(t / 8) * 16, 16, 16, 0, 0, 32, 32); return c;
  }
  function slotEl(it, cls) {
    var s = doc.createElement('button'); s.type = 'button'; s.className = 'mc-slot' + (cls ? ' ' + cls : '');
    if (it) { s.appendChild(icon(it.id)); if (it.n > 1) { var n = doc.createElement('b'); n.textContent = it.n; s.appendChild(n); } s.title = tt(B[it.id].n); }
    return s;
  }
  function renderBar() {
    var bar = $('mcBar'); if (!bar) return; bar.innerHTML = '';
    for (var i = 0; i < 9; i++) { var s = slotEl(M.inv[i], i === M.sel ? 'on' : ''); s.dataset.i = i; s.addEventListener('click', function () { M.sel = +this.dataset.i; renderBar(); }); bar.appendChild(s); }
  }
  function renderQuest() {
    var q = $('mcQuest'); if (!q) return;
    q.innerHTML = '<b>⛏️ ' + tt('Квест') + (M.done ? ' ✅' : '') + '</b>' + QUEST.map(function (r) { var have = Math.min(r[1], M.got[r[0]] || 0); return '<span class="' + (have >= r[1] ? 'ok' : '') + '">' + tt(r[2]) + ' ' + have + '/' + r[1] + '</span>'; }).join('');
  }
  /* крафт: форма (shaped) 2×2 / 3×3 */
  function craftResult() {
    var n = M.big ? 3 : 2, g = [], r, c;
    for (r = 0; r < n; r++) { g.push([]); for (c = 0; c < n; c++) { var it = M.cg[r * n + c]; g[r].push(it ? it.id : 0); } }
    var r0 = n, r1 = -1, c0 = n, c1 = -1;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (g[r][c]) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    if (r1 < 0) return null;
    for (var i = 0; i < RECIPES.length; i++) {
      var p = RECIPES[i].p; if (p.length !== r1 - r0 + 1 || p[0].length !== c1 - c0 + 1) continue; var ok = true;
      for (r = 0; r < p.length && ok; r++) for (c = 0; c < p[0].length; c++) if (p[r][c] !== g[r0 + r][c0 + c]) { ok = false; break; }
      if (ok) return RECIPES[i];
    }
    return null;
  }
  function slotRef(k) {                                                               // 'i12' інвентар, 'c3' крафт
    var a = k[0] === 'i' ? M.inv : M.cg, i = +k.slice(1); return { get: function () { return a[i]; }, set: function (v) { a[i] = v; } };
  }
  function clickSlot(k, right) {
    var cur = M.cursor;
    if (k === 'r') {                                                                  // забрати результат
      var rec = craftResult(); if (!rec) return; var res = rec.r;
      if (cur && (cur.id !== res.id || cur.n + res.n > 64)) return;
      M.cursor = cur ? { id: cur.id, n: cur.n + res.n } : { id: res.id, n: res.n };
      for (var i = 0; i < M.cg.length; i++) if (M.cg[i]) { M.cg[i].n--; if (M.cg[i].n <= 0) M.cg[i] = null; }
      snd('pop'); renderInv(); return;
    }
    var ref = slotRef(k), it = ref.get(), one = right || (M.one && cur);
    if (!cur) {                                                                       // піднімаємо
      if (!it) return; if (right && it.n > 1) { var half = Math.ceil(it.n / 2); M.cursor = { id: it.id, n: half }; it.n -= half; } else { M.cursor = it; ref.set(null); }
    } else if (!it) {                                                                 // кладемо
      if (one) { ref.set({ id: cur.id, n: 1 }); cur.n--; if (cur.n <= 0) M.cursor = null; } else { ref.set(cur); M.cursor = null; }
    } else if (it.id === cur.id) {                                                    // об'єднуємо
      var room = 64 - it.n, mv = one ? Math.min(1, room) : Math.min(room, cur.n); it.n += mv; cur.n -= mv; if (cur.n <= 0) M.cursor = null;
    } else { ref.set(cur); M.cursor = it; }                                           // міняємо місцями
    renderBar(); renderInv();
  }
  function renderInv() {
    var p = $('mcInv'); if (!p || p.hidden) return; var n = M.big ? 3 : 2, rec = craftResult();
    var h = '<div class="mi-t"><b>' + (M.big ? '🛠 ' + tt('Верстак') : '🎒 ' + tt('Інвентар')) + '</b><span id="miHand">' + (M.cursor ? tt('У руці') + ': ' + tt(B[M.cursor.id].n) + ' ×' + M.cursor.n : tt('Клікни по предмету, щоб узяти')) + '</span><button type="button" class="mi-x" id="miClose" aria-label="Закрити">\u00D7</button></div>' +
      '<div class="mi-craft"><div class="mi-grid g' + n + '" id="miCg"></div><i>➜</i><div id="miRes"></div></div><div class="mi-grid g9" id="miSt"></div><div class="mi-grid g9 hb" id="miHb"></div>' +
      '<div class="mi-help">' + RECIPES.map(function (r) { return tt(r.h); }).join(' · ') + '</div>' + (M.touch ? '<button type="button" class="mi-one' + (M.one ? ' on' : '') + '" id="miOne">☝ ' + tt('Класти по 1') + '</button>' : '');
    p.innerHTML = h;
    function mk(parent, key, it, cls) { var s = slotEl(it, cls); s.dataset.k = key; s.addEventListener('click', function (e) { e.preventDefault(); clickSlot(key, false); }); s.addEventListener('contextmenu', function (e) { e.preventDefault(); clickSlot(key, true); }); parent.appendChild(s); }
    var cg = $('miCg'), st = $('miSt'), hb = $('miHb'), i;
    for (i = 0; i < n * n; i++) mk(cg, 'c' + i, M.cg[i]);
    var rs = slotEl(rec ? { id: rec.r.id, n: rec.r.n } : null, 'res' + (rec ? ' ok' : '')); rs.dataset.k = 'r'; rs.addEventListener('click', function () { clickSlot('r', false); }); $('miRes').appendChild(rs);
    for (i = 9; i < 36; i++) mk(st, 'i' + i, M.inv[i]); for (i = 0; i < 9; i++) mk(hb, 'i' + i, M.inv[i], i === M.sel ? 'on' : '');
    $('miClose').addEventListener('click', closeInv); var one = $('miOne'); if (one) one.addEventListener('click', function () { M.one = !M.one; renderInv(); });
  }
  function openInv(big) {
    if (!M || M.exitOpen) return; M.big = !!big; M.cg = []; for (var i = 0; i < 9; i++) M.cg.push(null);
    M.invOpen = true; M.digHeld = false; if (doc.pointerLockElement) { M.expectUnlock = true; doc.exitPointerLock(); }
    var p = $('mcInv'); p.hidden = false; renderInv(); showClick(false);
  }
  function closeInv() {
    if (!M || !M.invOpen) return;
    M.cg.forEach(function (s) { if (s) addItem(s.id, s.n); }); M.cg = []; if (M.cursor) { addItem(M.cursor.id, M.cursor.n); M.cursor = null; }
    M.invOpen = false; $('mcInv').hidden = true; renderBar(); showClick(true);
  }
  function showClick(on) { var c = $('mcClick'); if (c && M) c.hidden = !(on && !M.touch && !M.exitOpen && !M.invOpen && doc.pointerLockElement !== $('mcCv')); }
  function askExit() {
    if (!M || M.exitOpen) return; M.exitOpen = true; M.digHeld = false; $('mcExit').hidden = false; showClick(false);
    if (doc.pointerLockElement) { M.expectUnlock = true; doc.exitPointerLock(); }
  }
  function stayInGame() { if (!M) return; M.exitOpen = false; $('mcExit').hidden = true; showClick(true); }

  /* ----------------------------------------------------------------- запуск */
  function open() {
    if ($('mcSandbox')) return;
    var o = doc.createElement('div'); o.id = 'mcSandbox'; o.className = 'fx-modal mc-ov'; o.style.zIndex = 9988;
    var touch = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || body.classList.contains('mobile-version');
    o.innerHTML = '<div class="mc-wrap' + (touch ? ' touch' : '') + '"><canvas id="mcCv"></canvas><div class="mc-cross"></div><div id="mcQuest" class="mc-quest"></div><div id="mcBar" class="mc-bar"></div>' +
      '<div id="mcInfo" class="mc-info">' + tt('Завантаження світу…') + '</div><div id="mcInv" class="mc-inv" hidden></div>' +
      '<div id="mcFade" class="mc-fade"></div><div id="mcMsg" class="mc-msg" hidden></div>' +
      '<div id="mcClick" class="mc-click" hidden><div>🖱 ' + tt('Клікни, щоб грати') + '<small>' + tt('Esc — меню (мишка звільняється, можна клікати) · E — інвентар') + '</small></div></div>' +
      '<div id="mcExit" class="mc-exit" hidden><div class="mc-exit-box"><b>' + tt('Ви хочете вийти з гри?') + '</b><div><button type="button" id="mcYes">' + tt('Так') + '</button><button type="button" id="mcNo">' + tt('Ні') + '</button></div></div></div>' +
      '<button class="fx-x" type="button" id="mcX" aria-label="Закрити">\u00D7</button><button class="mc-btn mc-c" type="button" id="mcInvBtn">🎒</button>' +
      (touch ? '<div id="mcStick" class="mc-stick"><i></i></div><div id="mcLook" class="mc-look"></div><button class="mc-btn mc-jump" id="mcJump" type="button">⬆</button><button class="mc-btn mc-dig" id="mcDig" type="button">⛏</button><button class="mc-btn mc-put" id="mcPut" type="button">▣</button>' : '<div class="mc-help">WASD · Пробіл · ЛКМ ламати · ПКМ ставити / верстак · E інвентар · Esc меню</div>') + '</div>';
    body.appendChild(o); requestAnimationFrame(function () { o.classList.add('in'); });
    loadThree().then(function (T) { init(T, o, touch); }, function () { $('mcInfo').textContent = tt('Не вдалося завантажити 3D-бібліотеку. Перевір інтернет.'); });
    $('mcX').addEventListener('click', function () { if (M) askExit(); else close(o); });
  }
  function close(o) {
    if (M) { persist(); cancelAnimationFrame(M.raf); clearInterval(M.sv); M.keyCleanup && M.keyCleanup(); try { M.r.dispose(); } catch (e) {} Object.keys(M.chunks).forEach(function (k) { var c = M.chunks[k]; if (c.mO) c.mO.geometry.dispose(); if (c.mW) c.mW.geometry.dispose(); }); M.expectUnlock = true; if (doc.pointerLockElement) doc.exitPointerLock(); M = null; }
    o.classList.remove('in'); setTimeout(function () { o.remove(); }, 300);
  }
  var SKY_D = 0x8ec9f0, SKY_N = 0x0a1030;
  function findSpawn() {                                                              // вільне місце на траві без дерев над головою
    for (var r = 0; r <= 14; r++) for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; var x = 8 + dx, z = 8 + dz, top = -1;
      for (var y = HT - 2; y >= 1; y--) { var b = getB(x, y, z); if (b && b !== 12 && b !== 6) { top = y; break; } }
      if (top > SEA && getB(x, top, z) === 1 && !getB(x, top + 1, z) && !getB(x, top + 2, z) && !getB(x, top + 3, z) && !getB(x, top + 4, z)) return [x + .5, top + 1.02, z + .5];
    }
    return [8.5, SEA + 3, 8.5];
  }
  function init(T, o, touch) {
    var cv = $('mcCv'), wrap = o.querySelector('.mc-wrap'), W = wrap.clientWidth, Hh = wrap.clientHeight, R = lite() ? 2 : 3;
    var r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite() ? 1 : 1.5)); r.setSize(W, Hh, false);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(72, W / Hh, 0.08, 160); cam.rotation.order = 'YXZ';
    var atlas = makeAtlas(), tex = new T.CanvasTexture(atlas); tex.magFilter = T.NearestFilter; tex.minFilter = T.NearestFilter; tex.generateMipmaps = false; if (T.sRGBEncoding) tex.encoding = T.sRGBEncoding;
    var matO = new T.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5 }), matW = new T.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });
    var hl = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.004, 1.004, 1.004)), new T.LineBasicMaterial({ color: 0x000000 })); hl.visible = false; scene.add(hl);
    var ctex = new T.CanvasTexture(makeCracks()); ctex.magFilter = T.NearestFilter; ctex.minFilter = T.NearestFilter; ctex.generateMipmaps = false; ctex.repeat.set(0.1, 1);
    var crack = new T.Mesh(new T.BoxGeometry(1.01, 1.01, 1.01), new T.MeshBasicMaterial({ map: ctex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); crack.visible = false; scene.add(crack);
    var N = 80, pg = new T.BufferGeometry(), pp = new Float32Array(N * 3), pc = new Float32Array(N * 3); for (var q = 0; q < N; q++) pp[q * 3 + 1] = -999;
    pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3));
    var pts = new T.Points(pg, new T.PointsMaterial({ size: 0.16, vertexColors: true })); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
    var bg = new T.Color(SKY_D); scene.background = bg; scene.fog = new T.Fog(SKY_D, 18, R * CH + 6);
    var bgeo = {}; function boxG(w, h, d) { var k = w + ',' + h + ',' + d; return bgeo[k] || (bgeo[k] = new T.BoxGeometry(w, h, d)); }
    var inv = []; for (var i0 = 0; i0 < 36; i0++) { var sv = save.inv2[i0]; inv.push(sv ? { id: sv[0], n: sv[1] } : null); }
    M = { bg: bg, T: T, r: r, scene: scene, cam: cam, atlas: atlas, matO: matO, matW: matW, hl: hl, crack: crack, ctex: ctex, parts: { N: N, pos: pp, col: pc, vel: new Float32Array(N * 3), life: new Float32Array(N), geo: pg, pts: pts }, pi: 0, chunks: {}, inv: inv, cg: [], cursor: null, big: false, one: false,
      got: save.got || {}, done: !!save.done, sel: 0, px: 8.5, py: 40, pz: 8.5, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, keys: {}, onGround: false, t: 60, mining: 0, minTarget: null, touch: touch, joy: { x: 0, y: 0 }, digHeld: false, raf: 0, last: 0, R: R,
      mobs: [], mobMats: [], boxG: boxG, spawnT: 2, invOpen: false, exitOpen: false, expectUnlock: false, wasLocked: false, falling: 0, mobHitT: 0 };
    function ensure(cx, cz) { var k = cx + ',' + cz; if (!M.chunks[k]) M.chunks[k] = { d: genChunk(cx, cz), dirty: true, meshed: false, cx: cx, cz: cz }; return M.chunks[k]; }
    M.ensure = ensure;
    for (var dz = -2; dz <= 2; dz++) for (var dx = -2; dx <= 2; dx++) ensure(dx, dz);
    if (save.pos) { M.px = save.pos[0]; M.py = save.pos[1]; M.pz = save.pos[2]; M.yaw = save.pos[3]; M.pitch = save.pos[4]; }
    else { var sp0 = findSpawn(); M.px = sp0[0]; M.py = sp0[1]; M.pz = sp0[2]; }
    var scx = Math.floor(M.px / CH), scz = Math.floor(M.pz / CH); for (dz = -R - 1; dz <= R + 1; dz++) for (dx = -R - 1; dx <= R + 1; dx++) ensure(scx + dx, scz + dz);
    for (var up = 0; up < 80 && boxHits(M.px, M.py, M.pz); up++) M.py += 1;                       // збережена позиція раптом у блоці — піднімаємо
    for (dz = -1; dz <= 1; dz++) for (dx = -1; dx <= 1; dx++) buildMesh(scx + dx, scz + dz);
    renderBar(); renderQuest(); $('mcInfo').hidden = true; showClick(true);
    /* --- керування */
    function kd(e) {
      if (!M) return;
      if (e.code === 'Escape') { e.preventDefault(); if (M.exitOpen) stayInGame(); else if (M.invOpen) closeInv(); else askExit(); return; }   // повторний Esc ніколи не закриває гру
      if (M.exitOpen) return;
      if (e.code === 'KeyE') { if (M.invOpen) closeInv(); else openInv(false); return; }
      if (M.invOpen) return;
      if (/Digit[1-9]/.test(e.code)) { M.sel = +e.code.slice(5) - 1; renderBar(); return; }
      M.keys[e.code] = true; if (e.code === 'Space') e.preventDefault();
    }
    function ku(e) { if (M) M.keys[e.code] = false; }
    function mm(e) { if (!M || doc.pointerLockElement !== cv || M.exitOpen || M.invOpen) return; M.yaw -= e.movementX * 0.0024; M.pitch = Math.max(-1.55, Math.min(1.55, M.pitch - e.movementY * 0.0024)); }
    function useRight() { var h = raycast(); if (!h) return; if (h.id === 15) { openInv(true); return; } placeBlock(h); }
    function md(e) {
      if (!M || M.exitOpen || M.invOpen) return;
      if (doc.pointerLockElement !== cv) { try { cv.requestPointerLock(); } catch (er) {} return; }
      if (e.button === 0) M.digHeld = true; else if (e.button === 2) useRight();
    }
    function mu(e) { if (e.button === 0 && M) M.digHeld = false; }
    function wh(e) { if (!M || M.invOpen) return; M.sel = (M.sel + (e.deltaY > 0 ? 1 : 8)) % 9; renderBar(); }
    function plc() {                                                                  // Esc у браузері знімає блокування мишки: питаємо про вихід
      var locked = doc.pointerLockElement === cv;
      if (M) { if (!locked && M.wasLocked && !M.expectUnlock && !M.invOpen && !M.exitOpen) askExit(); if (!locked) M.expectUnlock = false; M.wasLocked = locked; showClick(true); }
    }
    doc.addEventListener('keydown', kd); doc.addEventListener('keyup', ku); doc.addEventListener('mousemove', mm); cv.addEventListener('mousedown', md); doc.addEventListener('mouseup', mu); doc.addEventListener('pointerlockchange', plc);
    cv.addEventListener('wheel', wh, { passive: true }); cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    $('mcClick').addEventListener('click', function () { try { cv.requestPointerLock(); } catch (er) {} $('mcClick').hidden = true; });
    $('mcInvBtn').addEventListener('click', function () { if (M.invOpen) closeInv(); else openInv(false); });
    $('mcYes').addEventListener('click', function () { close(o); }); $('mcNo').addEventListener('click', stayInGame);
    if (touch) {
      var st = $('mcStick'), look = $('mcLook'), sid = null, lid = null, lx = 0, ly = 0;
      st.addEventListener('pointerdown', function (e) { sid = e.pointerId; st.setPointerCapture(sid); });
      st.addEventListener('pointermove', function (e) { if (e.pointerId !== sid) return; var r2 = st.getBoundingClientRect(), dx2 = (e.clientX - (r2.left + r2.width / 2)) / (r2.width / 2), dy2 = (e.clientY - (r2.top + r2.height / 2)) / (r2.height / 2), l = Math.hypot(dx2, dy2) || 1, k = Math.min(1, l); M.joy.x = dx2 / l * k; M.joy.y = dy2 / l * k; st.firstChild.style.transform = 'translate(' + M.joy.x * 28 + 'px,' + M.joy.y * 28 + 'px)'; });
      function endStick(e) { if (e.pointerId !== sid) return; sid = null; M.joy.x = M.joy.y = 0; st.firstChild.style.transform = ''; }
      st.addEventListener('pointerup', endStick); st.addEventListener('pointercancel', endStick);
      look.addEventListener('pointerdown', function (e) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; look.setPointerCapture(lid); });
      look.addEventListener('pointermove', function (e) { if (e.pointerId !== lid || M.invOpen || M.exitOpen) return; M.yaw -= (e.clientX - lx) * 0.006; M.pitch = Math.max(-1.55, Math.min(1.55, M.pitch - (e.clientY - ly) * 0.006)); lx = e.clientX; ly = e.clientY; });
      look.addEventListener('pointerup', function () { lid = null; }); look.addEventListener('pointercancel', function () { lid = null; });
      var jb = $('mcJump'); jb.addEventListener('pointerdown', function (e) { e.preventDefault(); M.keys.Space = true; }); jb.addEventListener('pointerup', function () { M.keys.Space = false; }); jb.addEventListener('pointercancel', function () { M.keys.Space = false; });
      var db = $('mcDig'); db.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!M.invOpen && !M.exitOpen) M.digHeld = true; }); db.addEventListener('pointerup', function () { M.digHeld = false; }); db.addEventListener('pointercancel', function () { M.digHeld = false; });
      $('mcPut').addEventListener('pointerdown', function (e) { e.preventDefault(); if (!M.invOpen && !M.exitOpen) useRight(); });
    }
    M.useRight = useRight;
    M.keyCleanup = function () { doc.removeEventListener('keydown', kd); doc.removeEventListener('keyup', ku); doc.removeEventListener('mousemove', mm); doc.removeEventListener('mouseup', mu); doc.removeEventListener('pointerlockchange', plc); window.removeEventListener('resize', rs); };
    function rs() { if (!M) return; var w = wrap.clientWidth, h = wrap.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    window.addEventListener('resize', rs);
    M.sv = setInterval(persist, 15000);
    M.raf = requestAnimationFrame(loop);
  }

  /* ----------------------------------------------------------------- безодня: падіння → повернення зверху */
  function respawnTop() {
    var gx = Math.floor(M.px), gz = Math.floor(M.pz), y = HT - 1;
    for (; y >= 0; y--) if (solid(getB(gx, y, gz))) break;
    M.py = Math.max(y, SEA) + 2.5; M.vy = 0; M.falling = 0;
    var m = $('mcMsg'); if (m) { m.textContent = '⬆ ' + tt('Ти провалився у безодню — повертаємо нагору'); m.hidden = false; clearTimeout(M.msgT); M.msgT = setTimeout(function () { m.hidden = true; }, 2600); }
    vib([20, 40, 20]);
  }

  function loop(now) {
    if (!M) return; M.raf = requestAnimationFrame(loop);
    if (!M.last || now < M.last) M.last = now;
    var dt = Math.max(0, Math.min(0.05, (now - M.last) / 1000)); M.last = now; var T = M.T, frozen = M.exitOpen || M.invOpen;
    // --- рух
    var fwd = frozen ? 0 : (M.keys.KeyW || M.keys.ArrowUp ? 1 : 0) - (M.keys.KeyS || M.keys.ArrowDown ? 1 : 0) - M.joy.y, str = frozen ? 0 : (M.keys.KeyD || M.keys.ArrowRight ? 1 : 0) - (M.keys.KeyA || M.keys.ArrowLeft ? 1 : 0) + M.joy.x;
    var sp = (M.keys.ShiftLeft || M.keys.ShiftRight ? 5.8 : 4.4), sy = Math.sin(M.yaw), cy = Math.cos(M.yaw), len = Math.hypot(fwd, str) || 1; if (len < 1) len = 1;
    var wx = (-sy * fwd + cy * str) / len * sp, wz = (-cy * fwd - sy * str) / len * sp, inW = getB(Math.floor(M.px), Math.floor(M.py + .4), Math.floor(M.pz)) === 12;
    M.vx = wx; M.vz = wz; M.vy -= (inW ? 6 : 30) * dt; if (inW) M.vy = Math.max(M.vy, -2.2); M.vy = Math.max(M.vy, -40);
    if (!frozen && M.keys.Space && (M.onGround || inW)) { M.vy = inW ? 3.6 : 9.2; M.onGround = false; }
    function mv(ax, d) { if (!d) return false; var nx = M.px + (ax === 0 ? d : 0), ny = M.py + (ax === 1 ? d : 0), nz = M.pz + (ax === 2 ? d : 0); if (!boxHits(nx, ny, nz)) { M.px = nx; M.py = ny; M.pz = nz; return true; } return false; }
    var sub = Math.max(1, Math.ceil(dt / 0.015)); for (var s = 0; s < sub; s++) { var d2 = dt / sub; mv(0, M.vx * d2); mv(2, M.vz * d2); if (!mv(1, M.vy * d2)) { if (M.vy < 0) M.onGround = true; M.vy = 0; } else if (M.vy < -0.1) M.onGround = false; }
    // --- безодня
    var voidF = Math.max(0, Math.min(1, (4 - M.py) / 14));
    if (M.py < -6) { M.falling += dt; $('mcFade').style.opacity = Math.min(1, (-6 - M.py) / 14); }
    if (M.py < -22) { respawnTop(); $('mcFade').style.opacity = 0; }
    // --- камера
    M.cam.position.set(M.px, M.py + 1.62, M.pz); M.cam.rotation.set(M.pitch, M.yaw, 0);
    // --- день/ніч (у безодні все темніє — «неба» знизу не видно)
    M.t += dt; var ph = (M.t % 240) / 240, sun = Math.max(0.0, Math.min(1, Math.sin(ph * Math.PI * 2) * 0.9 + 0.55)), c1 = new T.Color(SKY_N).lerp(new T.Color(SKY_D), sun).multiplyScalar(1 - voidF);
    M.bg.copy(c1); M.scene.fog.color.copy(c1); M.scene.fog.near = 18 * (1 - voidF) + 0.5; M.scene.fog.far = (M.R * CH + 6) * (1 - voidF * 0.9); var lum = 0.32 + 0.68 * sun; M.matO.color.setScalar(lum); M.matW.color.setScalar(lum);
    // --- чанки
    var pcx = Math.floor(M.px / CH), pcz = Math.floor(M.pz / CH), R = M.R, dx, dz, built = 0;
    var need = []; for (dz = -R - 1; dz <= R + 1; dz++) for (dx = -R - 1; dx <= R + 1; dx++) if (!M.chunks[(pcx + dx) + ',' + (pcz + dz)]) need.push([dx * dx + dz * dz, pcx + dx, pcz + dz]);
    need.sort(function (a, b) { return a[0] - b[0]; }); for (var ni = 0; ni < need.length && ni < 2; ni++) M.ensure(need[ni][1], need[ni][2]);
    var list = []; for (dz = -R; dz <= R; dz++) for (dx = -R; dx <= R; dx++) { var c = M.chunks[(pcx + dx) + ',' + (pcz + dz)]; if (c && (c.dirty || !c.meshed) && M.chunks[(pcx + dx + 1) + ',' + (pcz + dz)] && M.chunks[(pcx + dx - 1) + ',' + (pcz + dz)] && M.chunks[(pcx + dx) + ',' + (pcz + dz + 1)] && M.chunks[(pcx + dx) + ',' + (pcz + dz - 1)]) list.push([dx * dx + dz * dz, c]); }
    list.sort(function (a, b) { return a[0] - b[0]; }); for (var i = 0; i < list.length && built < (lite() ? 1 : 2); i++) { buildMesh(list[i][1].cx, list[i][1].cz); built++; }
    Object.keys(M.chunks).forEach(function (k) { var c = M.chunks[k]; if (Math.abs(c.cx - pcx) > R + 2 || Math.abs(c.cz - pcz) > R + 2) { if (c.mO) { M.scene.remove(c.mO); c.mO.geometry.dispose(); } if (c.mW) { M.scene.remove(c.mW); c.mW.geometry.dispose(); } delete M.chunks[k]; } });
    // --- ціль / ламання / тварини
    var h = frozen ? null : raycast(), mobT = frozen ? null : pickMob();
    if (h) { M.hl.position.set(h.x + .5, h.y + .5, h.z + .5); M.hl.visible = true; } else M.hl.visible = false;
    if (M.digHeld && mobT && (!h || mobT.dist < h.dist)) {                                           // на тварину не «замахуємось» як на блок — вона пугається
      M.mobHitT -= dt; if (M.mobHitT <= 0) { scare(mobT.m); M.mobHitT = .5; vib(6); }
      M.mining = 0; M.minTarget = null; M.crack.visible = false;
    } else if (M.digHeld && h && B[h.id].h > 0) {
      if (!M.minTarget || M.minTarget.x !== h.x || M.minTarget.y !== h.y || M.minTarget.z !== h.z) { M.minTarget = h; M.mining = 0; }
      M.mining += dt / B[h.id].h;
      M.crack.position.set(h.x + .5, h.y + .5, h.z + .5); M.crack.visible = true; M.ctex.offset.x = Math.min(9, Math.floor(M.mining * 10)) * 0.1;      // тріщини ростуть
      M.pAcc = (M.pAcc || 0) + dt; if (M.pAcc > 0.1) { M.pAcc = 0; burst(h.x + .5, h.y + .5, h.z + .5, h.id, 2); }
      if (M.mining >= 1) { breakBlock(h); M.mining = 0; M.minTarget = null; M.crack.visible = false; }
    } else { M.mining = 0; M.minTarget = null; M.crack.visible = false; }
    updParts(dt); updMobs(dt, lum);
    M.r.render(M.scene, M.cam);
  }
  window.initMinecraft = open;
  window.__fxMc = { open: open, state: function () { return M; }, B: B, genChunk: genChunk, save: save, RECIPES: RECIPES,
    api: { ray: function () { return raycast(); }, brk: function (h) { return breakBlock(h); }, put: function (h) { return placeBlock(h); }, get: function (x, y, z) { return getB(x, y, z); }, add: addItem, openInv: openInv, closeInv: closeInv, click: clickSlot, craft: craftResult, askExit: askExit, stay: stayInGame, scare: scare, spawn: spawnMob, cnt: cnt, rmb: function () { return M && M.useRight(); } } };
})();
