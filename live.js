/* counterstrike.one – Szenen-Player für Taktik-Clips und Demo-Stream, Raumklang, Events, Respect Cup.
   Ein Clip ist kein Video, sondern eine kleine Liste von Wegen (seed.js). Der Player zeichnet sie in
   drei Blickwinkeln, scharf in jeder Größe und bildratenunabhängig. */
(() => {
'use strict';
const { $, $$, el, clamp, loop, toast, data, save, first, onRoute, esc } = cs1;
const NIGHT = '#0F172A', TEXT = '#F1F5FB', SOFT = '#B0BDD2', AMBER = '#F59E0B', PALE = '#C9D6EE';
const clockText = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/* ---------- Wege ---------- */
const TEAM = { t: { top: AMBER, side: '#7A4E08' }, ct: { top: PALE, side: '#4C5C82' } };
const ready = {};
/** Übersetzt „von Ort zu Ort“ in echte Wege entlang der Map. Sonst liefen die Figuren durch Wände. */
function prepare(id) {
  if (ready[id]) return ready[id];
  const clip = cs1.CLIPS[id], map = cs1.MAPS.find((m) => m.id === clip.map), shape = cs1.mapShape(map), near = {};
  for (const pair of [...map.links, ...(map.dash || [])]) { const [a, b] = pair.split('-'); (near[a] ||= []).push(b); (near[b] ||= []).push(a); }
  const route = (a, b) => {
    const from = { [a]: null }, queue = [a];
    while (queue.length) { const n = queue.shift(); if (n === b) break; for (const m of near[n] || []) if (!(m in from)) { from[m] = n; queue.push(m); } }
    if (!(b in from)) return [a, b];
    const way = []; for (let n = b; n !== null; n = from[n]) way.unshift(n); return way;
  };
  const track = (keys) => keys.map(([sec, zone], i) => {
    const next = keys[i + 1]; if (!next) return { from: sec, to: Infinity, points: [shape.at(zone)], len: 0 };
    const points = route(zone, next[1]).map(shape.at); let len = 0; const marks = [0];
    for (let k = 1; k < points.length; k++) { len += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]); marks.push(len); }
    return { from: sec, to: next[0], points, marks, len };
  });
  return (ready[id] = { id, clip, map, shape, t: clip.t.map(track), ct: clip.ct.map(track) });
}
function where(track, t) {
  const leg = track.findLast((l) => t >= l.from) || track[0]; if (!leg.len) return leg.points[0];
  const q = clamp((t - leg.from) / (leg.to - leg.from), 0, 1), way = q * leg.len, k = Math.max(1, leg.marks.findIndex((m) => m >= way));
  const a = leg.points[k - 1], b = leg.points[k], f = (way - leg.marks[k - 1]) / (leg.marks[k] - leg.marks[k - 1] || 1);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/* ---------- Bild ---------- */
/** Blickwinkel als Funktion (x, y, höhe) → Bildschirm. Main schaut schräg über das Brett, Taktik senkrecht. */
function camera(kind, W0, H, box, left = 0) {
  const [x0, y0, x1, y1] = box, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, W = W0 - left;
  if (kind === 'taktik') { const s = Math.min(W * .9 / (x1 - x0 + 90), H * .9 / (y1 - y0 + 90)); return { s: () => s, flat: 1, at: (x, y) => [left + W / 2 + (x - mx) * s, H / 2 + (y - my) * s] }; }
  const turn = -.3, c = Math.cos(turn), n = Math.sin(turn), FLAT = .58;
  const raw = (x, y) => { const u = (x - mx) * c - (y - my) * n, v = (x - mx) * n + (y - my) * c; return [u, v, 1 / (1.18 - v / 2600)]; };
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => raw(x, y)).map(([u, v, k]) => [u * k, v * k * FLAT]);
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), s = Math.min(W * (W < 640 ? .98 : 1.06) / w, H * .98 / h), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  return { s: (x, y) => raw(x, y)[2] * s, flat: FLAT, at: (x, y, z = 0) => { const [u, v, k] = raw(x, y); return [left + W / 2 + (u * k - cx) * s, H * .53 + (v * k * FLAT - cy) * s - z * k * s]; } };
}
function board(g, W, H, scene, kind, cam) {
  const { map, shape } = scene, light = g.createRadialGradient(W, 0, 0, W, 0, W * .9);
  g.fillStyle = '#16203A'; g.fillRect(0, 0, W, H);
  light.addColorStop(0, 'rgba(245,158,11,.30)'); light.addColorStop(1, 'rgba(245,158,11,0)'); g.fillStyle = light; g.fillRect(0, 0, W, H);
  g.lineCap = g.lineJoin = 'round';
  const roads = (z, color, wide) => {
    g.fillStyle = g.strokeStyle = color;
    for (const pair of map.links) {
      const [a, b] = pair.split('-').map(shape.at), steps = 5;
      for (let i = 0; i < steps; i++) { const p = (q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], m = p((i + .5) / steps), [ax, ay] = cam.at(...p(i / steps), z), [bx, by] = cam.at(...p((i + 1) / steps), z); g.lineWidth = wide * cam.s(...m) * (1 + cam.flat) / 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
    }
  };
  if (kind === 'main') { for (let z = -46; z < 0; z += 5) roads(z, '#070C19', 66); roads(0, '#3A4A74', 66); roads(2, '#445687', 52); } else { roads(0, '#2E3B60', 58); }
  if (map.dash) { g.strokeStyle = '#7F90B8'; g.lineWidth = 5 * cam.s(500, 500); g.setLineDash([2, 14 * cam.s(500, 500)]); for (const pair of map.dash) { const [a, b] = pair.split('-').map(shape.at); g.beginPath(); g.moveTo(...cam.at(...a)); g.lineTo(...cam.at(...b)); g.stroke(); } g.setLineDash([]); }
  const plate = (x, y, r, z, color) => { g.fillStyle = color; g.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { const p = cam.at(x + u * r, y + v * r, z); if (i) g.lineTo(...p); else g.moveTo(...p); }); g.closePath(); g.fill(); g.strokeStyle = color; g.lineWidth = 14 * cam.s(x, y); g.stroke(); };
  for (const id of Object.keys(map.zones)) {
    const [x, y] = shape.at(id), k = cam.s(x, y), site = shape.isSite(id), spawn = id === 't' || id === 'ct';
    if (site) { if (kind === 'main') for (let z = 0; z < 26; z += 4) plate(x, y, 58, z, '#7A4E08'); plate(x, y, 58, kind === 'main' ? 26 : 0, AMBER); }
    let [px, py] = cam.at(x, y, site && kind === 'main' ? 26 : 0);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (site) { g.fillStyle = NIGHT; g.font = `700 ${Math.round(86 * k)}px "Chakra Petch", sans-serif`; g.save(); g.translate(px, py); if (kind === 'main') g.transform(1, .18, -.1, .66, 0, 0); g.fillText(id.toUpperCase(), 0, 4 * k); g.restore(); }
    else if ((kind === 'taktik' && W > 520) || spawn) { g.font = `600 ${Math.max(12, Math.round(25 * k))}px "Chakra Petch", sans-serif`; const text = map.zones[id][2], w = g.measureText(text).width + 18 * k, h = Math.max(20, 38 * k), oy = kind === 'main' ? 44 * k : 0; px = clamp(px, w / 2 + 8, W - w / 2 - 8); py = clamp(py, h, H - oy - h / 2 - 8); g.fillStyle = 'rgba(12,18,34,.86)'; g.beginPath(); g.roundRect(px - w / 2, py + oy - h / 2, w, h, h / 2); g.fill(); g.fillStyle = spawn ? TEXT : SOFT; g.fillText(text, px, py + oy + 1); }
  }
}
function actor(g, cam, kind, x, y, team, gone) {
  const k = cam.s(x, y), r = 19 * k, c = TEAM[team];
  if (gone > 0) { const [px, py] = cam.at(x, y), q = clamp(gone / .5, 0, 1); g.globalAlpha = .75 - q * .3; g.strokeStyle = c.top; g.lineWidth = 3.5 * k; g.beginPath(); g.ellipse(px, py, r * (1 + (1 - q) * .8), r * cam.flat * (1 + (1 - q) * .8), 0, 0, 7); g.stroke(); g.globalAlpha = 1; return; }
  if (kind === 'taktik') { const [px, py] = cam.at(x, y); g.fillStyle = NIGHT; g.beginPath(); g.arc(px, py, r * 1.22, 0, 7); g.fill(); g.fillStyle = c.top; g.beginPath(); g.arc(px, py, r * .94, 0, 7); g.fill(); return; }
  const [bx, by] = cam.at(x, y), [tx, ty] = cam.at(x, y, 42);
  g.fillStyle = 'rgba(4,8,18,.45)'; g.beginPath(); g.ellipse(bx - 13 * k, by + 7 * k, r * 1.15, r * .62, 0, 0, 7); g.fill();
  g.fillStyle = c.side; g.beginPath(); g.ellipse(bx, by, r, r * cam.flat, 0, 0, Math.PI); g.lineTo(tx - r, ty); g.ellipse(tx, ty, r, r * cam.flat, 0, Math.PI, 0, true); g.closePath(); g.fill();
  g.fillStyle = c.top; g.beginPath(); g.ellipse(tx, ty, r, r * cam.flat, 0, 0, 7); g.fill();
}
function wrapText(g, text, width) { const out = []; let row = ''; for (const w of text.split(' ')) { const next = row ? `${row} ${w}` : w; if (row && g.measureText(next).width > width) { out.push(row); row = w; } else row = next; } if (row) out.push(row); return out; }
const alive = (scene, team, t) => scene.clip.out[team].filter((o) => !o || t < o).length;
const lineAt = (clip, t) => clip.say.findLast(([s]) => t >= s) || clip.say[0];
function coach(g, W0, H, scene, t, left) {
  const { clip } = scene, light = g.createRadialGradient(W0, 0, 0, W0, 0, W0 * .8), W = W0 - left, pad = left + clamp(W * .06, 20, 72);
  g.fillStyle = '#16203A'; g.fillRect(0, 0, W0, H); light.addColorStop(0, 'rgba(245,158,11,.34)'); light.addColorStop(1, 'rgba(245,158,11,0)'); g.fillStyle = light; g.fillRect(0, 0, W0, H);
  const at = clip.say.indexOf(lineAt(clip, t)), next = clip.say[at + 1];
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let size = Math.round(clamp(W * .066, 27, 80)), rows;
  do { g.font = `700 ${size}px "Chakra Petch", sans-serif`; rows = wrapText(g, clip.say[at][1], W0 - pad - (pad - left)); size -= 2; } while (rows.length * size * 1.06 > H * .52 && size > 18);
  g.fillStyle = TEXT; rows.forEach((row, i) => g.fillText(row, pad, H * .2 + size * .5 + i * size * 1.1));
  const y = H - clamp(H * .24, 78, 130), dot = clamp(W * .016, 7, 15);
  ['t', 'ct'].forEach((team, n) => { for (let i = 0; i < 5; i++) { g.fillStyle = i < alive(scene, team, t) ? TEAM[team].top : '#33415F'; g.beginPath(); g.arc(pad + dot + i * dot * 2.7, y + n * dot * 2.9, dot, 0, 7); g.fill(); } g.fillStyle = SOFT; g.font = `600 ${Math.round(dot * 1.7)}px Inter, sans-serif`; g.textBaseline = 'middle'; g.fillText(team.toUpperCase(), pad + dot * 14.6, y + n * dot * 2.9 + 1); });
  g.textBaseline = 'alphabetic'; g.fillStyle = SOFT; g.font = `600 ${Math.round(clamp(W * .018, 13, 21))}px Inter, sans-serif`;
  if (next) { g.fillText(`Nächste Ansage in ${Math.max(1, Math.ceil(next[0] - t))} s`, pad, H - clamp(H * .06, 18, 34)); }
}
function paint(g, W, H, scene, kind, t, plates, left) {
  if (kind === 'coach') { coach(g, W, H, scene, t, left); return; }
  const key = `${scene.id}${kind}${W}x${H}`;
  const all = Object.keys(scene.map.zones).map(scene.shape.at), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), cam = camera(kind, W, H, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], left);
  if (!plates[key]) { for (const k in plates) if (!k.endsWith(`${W}x${H}`)) delete plates[k]; const c = el('canvas', { width: g.canvas.width, height: g.canvas.height }), b = c.getContext('2d'); b.scale(g.canvas.width / W, g.canvas.height / H); board(b, W, H, scene, kind, cam); plates[key] = c; }
  g.drawImage(plates[key], 0, 0, W, H);
  if (kind === 'taktik') scene.t.forEach((track, i) => { const end = Math.min(t, scene.clip.out.t[i] || t); g.strokeStyle = 'rgba(245,158,11,.55)'; g.lineWidth = 4 * cam.s(0, 0); g.setLineDash([9, 8]); g.beginPath(); for (let s = 0, n = Math.ceil(end * 6); s <= n; s++) { const [x, y] = where(track, Math.min(s / 6, end)), a = i * 1.257, p = cam.at(x + Math.cos(a) * 25, y + Math.sin(a) * 25); if (s) g.lineTo(...p); else g.moveTo(...p); } g.stroke(); g.setLineDash([]); });
  const list = [];
  for (const team of ['ct', 't']) scene[team].forEach((track, i) => { const out = scene.clip.out[team][i], [x, y] = where(track, out ? Math.min(t, out) : t), a = i * 1.257 + (team === 'ct' ? .63 : 0), x1 = x + Math.cos(a) * 25, y1 = y + Math.sin(a) * 25; list.push([cam.at(x1, y1)[1], x1, y1, team, out ? t - out : 0]); });
  list.sort((a, b) => (b[4] > 0) - (a[4] > 0) || a[0] - b[0]).forEach(([, x, y, team, gone]) => actor(g, cam, kind, x, y, team, gone));
  for (const [from, to, zone] of scene.clip.smokes) {
    if (t < from || t > to) continue;
    const [x, y] = scene.shape.at(zone), q = Math.min(clamp((t - from) / .7, 0, 1), clamp((to - t) / .8, 0, 1)), k = cam.s(x, y);
    g.globalAlpha = .94 * q; g.fillStyle = '#E7ECF5';
    for (const [dx, dy, r] of [[-46, 8, 40], [-18, -18, 46], [22, -14, 48], [50, 10, 40], [4, 18, 48]]) { const [px, py] = cam.at(x + dx, y + dy, kind === 'main' ? 34 : 0); g.beginPath(); g.arc(px, py, r * k * (.5 + q * .5), 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
}

/* ---------- Player ---------- */
const CAMS = [['main', 'Main'], ['taktik', 'Taktik-Skizze'], ['coach', 'Coach-Cam']];
const ICON = { play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' };
/** Baut einen Player in host. list = Clip-Namen oder { id, from, len, rate } für Zeitlupen, alles läuft nacheinander.
    onTime(sekunde, abschnitt) folgt der Uhr. left = Platz links im Bild, zum Beispiel für die Umfrage. */
cs1.player = (host, list, { onTime, label = 'Taktik-Clip', left = 0 } = {}) => {
  let sum = 0; const parts = list.map((entry) => { const { id, from = 0, rate = 1, len } = typeof entry === 'string' ? { id: entry } : entry, scene = prepare(id), p = { scene, at: sum, from, rate, len: len || scene.clip.len }; sum += p.len; return p; }), inside = (p, s) => p.from + (s - p.at) * p.rate;
  host.innerHTML = `<div class="clip"><div class="clip__screen"><canvas role="img" aria-label="${esc(label)}"></canvas></div><p class="clip__say"></p><div class="clip__bar"><button type="button" class="clip__play" aria-label="Abspielen"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">${ICON.play}</svg></button><input type="range" min="0" max="${sum}" step="0.05" value="0" aria-label="Zeit"><output>0:00 / ${clockText(sum)}</output></div><div class="switch clip__cams"><div role="group" aria-label="Kamera">${CAMS.map(([k, n], i) => `<button type="button" data-cam="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div></div></div>`;
  const canvas = $('canvas', host), g = canvas.getContext('2d', { alpha: false }), bar = $('input', host), out = $('output', host), say = $('.clip__say', host), button = $('.clip__play', host), plates = {};
  let t = 0, W = 0, H = 0, cam = 'main', playing = false, fresh = true, said = '', stamp = '', jumps = null;
  const partAt = (s) => parts.findLast((p) => s >= p.at) || parts[0];
  function draw() {
    if (!W) return;
    const time = fresh ? parts[0].scene.clip.top : t, p = partAt(time);
    const moment = fresh ? time : inside(p, time);
    paint(g, W, H, p.scene, cam, moment, plates, W > 640 ? left : 0);
    const text = lineAt(p.scene.clip, moment)[1]; if (text !== said) say.textContent = said = text;
    const s = `${clockText(t)} / ${clockText(sum)}`; if (s !== stamp) out.textContent = stamp = s;
    bar.value = t; onTime?.(t, p, fresh);
  }
  const clock = loop((dt) => {
    if (!playing) return false;
    t += dt;
    if (jumps) { const j = jumps[0]; if (t >= j.to) { jumps.shift(); if (!jumps.length) { jumps = null; stop(); draw(); return false; } t = jumps[0].from; } }
    if (t >= sum) { t = sum; stop(); draw(); return false; }
    draw();
  });
  const face = () => { $('svg', button).innerHTML = playing ? ICON.pause : ICON.play; button.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen'); };
  function stop() { playing = false; face(); }
  function play(from) { if (from !== undefined) t = from; else if (t >= sum - .05) t = 0; fresh = false; playing = true; face(); clock.wake(); }
  button.addEventListener('click', () => { if (playing) { jumps = null; stop(); } else play(); });
  bar.addEventListener('input', () => { fresh = false; jumps = null; t = +bar.value; draw(); });
  $('.clip__cams', host).addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (!b) return; cam = b.dataset.cam; $$('[data-cam]', host).forEach((o) => o.setAttribute('aria-pressed', o === b)); draw(); });
  const size = () => { const r = canvas.parentNode.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio || 1, 2); W = Math.round(r.width); H = Math.round(r.height); canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); };
  new ResizeObserver(size).observe(canvas.parentNode);
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && playing) stop(); }).observe(canvas);
  document.fonts.load('700 40px "Chakra Petch"').then(() => { for (const k in plates) delete plates[k]; draw(); }).catch(() => {});
  size();
  return { seek(s) { jumps = null; play(s); }, sequence(list) { jumps = list; play(list[0].from); }, stop, parts, sum, get time() { return t; } };
};

/* ---------- Demo-Stream ---------- */
const POLLS = {
  execute: ['Was war hier am wichtigsten?', ['Der Smoke', 'Das Timing', 'Der Blick zurück'], { mira: 0, tobi: 1 }],
  trade: ['Wer hat das Duell entschieden?', ['Der Erste', 'Der Zweite', 'Beide zusammen'], { mira: 2, tobi: 2, lotte: 2 }],
  rotate: ['Wie viele sollen rotieren?', ['Einer', 'Zwei', 'Alle'], { mira: 0, tobi: 0, lotte: 1 }],
  retake: ['Worauf habt ihr gewartet?', ['Auf den Smoke', 'Auf alle fünf', 'Auf ein Wunder'], { tobi: 1, lotte: 2 }],
};
first('stream', () => {
  const pollBox = $('[data-poll]'), recap = $('[data-recap]'), order = ['trade', 'execute', 'rotate', 'retake'];
  let now = '';
  function paintPoll() {
    const [ask, options, demo] = POLLS[now], mine = data.polls[now], votes = options.map((_, i) => Object.values(demo).filter((v) => v === i).length + (mine === i ? 1 : 0)), all = votes.reduce((a, b) => a + b, 0);
    pollBox.innerHTML = `<h3>${ask}</h3>${options.map((o, i) => `<button type="button" data-vote="${i}" aria-pressed="${mine === i}"><i style="transform:scaleX(${mine === undefined ? 0 : votes[i] / all})"></i><span>${o}</span><b>${mine === undefined ? '' : votes[i]}</b></button>`).join('')}<p>${mine === undefined ? 'Nach deiner Stimme siehst du das Ergebnis.' : `${all} Stimmen, deine und die der Demo-Konten.`}</p>`;
  }
  /* Jede Runde läuft einmal in echt und danach die entscheidenden zehn Sekunden in halbem Tempo. */
  const slow = (id) => ({ id, from: clamp(cs1.CLIPS[id].top - 5, 0, cs1.CLIPS[id].len - 10), len: 20, rate: .5 });
  let marks = [], show = null;
  const heading = (part) => { const n = order.indexOf(part.scene.id) + 1; return `Runde ${n} von 4: ${part.scene.clip.title}${part.rate < 1 ? ', in Zeitlupe' : ''}`; };
  let shown = null;
  show = cs1.player($('[data-stream]'), order.flatMap((id) => [id, slow(id)]), { label: 'Demo-Stream mit vier gezeichneten Runden', left: 310, onTime(t, part) {
    if (part !== shown) { shown = part; $('[data-stream-title]').textContent = heading(part); if (part.scene.id !== now) { now = part.scene.id; paintPoll(); } }
    marks.forEach((m) => m.node.classList.toggle('is-now', t >= m.from && t < m.to));
  } });
  pollBox.addEventListener('click', (e) => { const b = e.target.closest('[data-vote]'); if (!b) return; data.polls[now] = +b.dataset.vote; save(); paintPoll(); });
  /* Sechs Momente zu je zehn Sekunden: aus jeder Runde die Entscheidung, dazu die zwei dichtesten in Zeitlupe. */
  {
    const busy = (p) => { const { out } = p.scene.clip; return [...out.t, ...out.ct].filter((o) => o && Math.abs(o - p.scene.clip.top) < 3).length; };
    const live = show.parts.filter((p) => p.rate === 1).map((p) => { const from = p.at + clamp(p.scene.clip.top - 6, 0, p.len - 10); return { from, to: from + 10, text: p.scene.clip.say.find(([s]) => s >= from - p.at)[1] }; });
    const again = show.parts.filter((p) => p.rate < 1).sort((a, b) => busy(b) - busy(a)).slice(0, 2).map((p) => ({ from: p.at + 6, to: p.at + 16, text: `Zeitlupe: ${p.scene.clip.title}` }));
    marks = [...live, ...again].sort((a, b) => a.from - b.from);
  }
  const total = marks.reduce((s, m) => s + m.to - m.from, 0);
  recap.append(...marks.map((m) => { const b = el('button', { type: 'button' }, el('time', { textContent: clockText(m.from) }), el('span', { textContent: m.text })); b.addEventListener('click', () => show.seek(m.from)); m.node = el('li', {}, b); return m.node; }));
  $('[data-recap-go]').textContent = `Recap in ${Math.round(total)} Sekunden`;
  $('[data-recap-go]').addEventListener('click', () => show.sequence(marks.map(({ from, to }) => ({ from, to }))));

  /* Stehplätze: Der Klang kommt aus der Richtung der Gruppe. Alles wird im Browser erzeugt. */
  const room = $('[data-room-map]'), me = el('button', { type: 'button', className: 'room__me', ariaLabel: 'Du. Mit den Pfeiltasten bewegen oder ziehen.' }), note = $('[data-room-note]'), sound = $('[data-room-sound]'), people = { ruhe: ['mira'], snacks: ['lotte'], nerds: ['tobi'] };
  const at = { x: .5, y: .36 }; let ctx = null, voices = [];
  room.innerHTML = cs1.STANDS.map((s) => `<button type="button" class="room__stand" data-stand="${s.id}" style="left:${s.x * 100}%;top:${s.y * 100}%"><b>${esc(s.name)}</b><small>${people[s.id].map((p) => cs1.PEOPLE[p].name).join(', ')}</small></button>`).join('');
  room.append(me);
  const near = () => cs1.STANDS.map((s) => [Math.hypot((s.x - at.x) * 1.5, s.y - at.y), s]).sort((a, b) => a[0] - b[0])[0];
  function place() {
    me.style.left = `${at.x * 100}%`; me.style.top = `${at.y * 100}%`; me.innerHTML = cs1.emblem(cs1.me().emblem, 24, '#0F172A');
    const [far, s] = near(), inside = far < .3;
    $$('[data-stand]', room).forEach((b) => b.classList.toggle('is-in', inside && b.dataset.stand === s.id));
    note.textContent = inside ? `Du stehst bei „${s.name}“. ${s.text}` : 'Du stehst dazwischen und hörst alle ein bisschen.';
    if (ctx) { const L = ctx.listener, T = ctx.currentTime; if (L.positionX) { L.positionX.setTargetAtTime(at.x * 10, T, .06); L.positionZ.setTargetAtTime(at.y * 7, T, .06); } else L.setPosition(at.x * 10, 0, at.y * 7); }
  }
  function start() {
    ctx = new AudioContext(); const master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const s of cs1.STANDS) {
      const pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1, rolloffFactor: 2.4, positionX: s.x * 10, positionZ: s.y * 7 }); pan.connect(master);
      const speak = () => {
        if (!ctx) return; const T = ctx.currentTime, gain = ctx.createGain(); gain.connect(pan);
        if (s.id === 'snacks') { const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(); src.buffer = noise; f.type = 'highpass'; f.frequency.value = 2600; src.connect(f); f.connect(gain); gain.gain.setValueAtTime(0, T); for (let i = 0; i < 6; i++) { const a = T + i * .06 + Math.random() * .03; gain.gain.linearRampToValueAtTime(.16 * Math.random() + .04, a); gain.gain.linearRampToValueAtTime(.004, a + .03); } src.start(T, Math.random() * .4, .6); }
        else { const base = s.id === 'ruhe' ? 130 : 205, n = s.id === 'ruhe' ? 4 : 9, step = s.id === 'ruhe' ? .24 : .11, o = ctx.createOscillator(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3; f.frequency.value = 620; o.connect(f); f.connect(gain); gain.gain.setValueAtTime(0, T); for (let i = 0; i < n; i++) { const a = T + i * step; o.frequency.setTargetAtTime(base * (.9 + Math.random() * .28), a, .02); f.frequency.setTargetAtTime(420 + Math.random() * 900, a, .03); gain.gain.setTargetAtTime(.34, a, .02); gain.gain.setTargetAtTime(.03, a + step * .55, .03); } gain.gain.setTargetAtTime(0, T + n * step, .05); o.start(T); o.stop(T + n * step + .4); }
        voices.push(setTimeout(speak, (s.id === 'ruhe' ? 2600 : s.id === 'snacks' ? 1500 : 1300) + Math.random() * 1200)); if (voices.length > 60) voices = voices.slice(-9);
      };
      voices.push(setTimeout(speak, Math.random() * 600));
    }
    place();
  }
  const stop = () => { voices.forEach(clearTimeout); voices = []; ctx?.close(); ctx = null; sound.setAttribute('aria-pressed', false); sound.textContent = 'Raumklang einschalten'; };
  sound.addEventListener('click', () => { if (ctx) { stop(); return; } start(); sound.setAttribute('aria-pressed', true); sound.textContent = 'Raumklang ausschalten'; });
  room.addEventListener('click', (e) => { const b = e.target.closest('[data-stand]'); if (!b) return; const s = cs1.STANDS.find((x) => x.id === b.dataset.stand); at.x = s.x + (s.x > .5 ? -.13 : s.x < .5 ? .13 : 0); at.y = s.y - (s.y > .6 ? .24 : -.2); place(); });
  me.addEventListener('pointerdown', (e) => { me.setPointerCapture(e.pointerId); me.classList.add('is-held'); });
  me.addEventListener('pointermove', (e) => { if (!me.hasPointerCapture(e.pointerId)) return; const r = room.getBoundingClientRect(); at.x = clamp((e.clientX - r.left) / r.width, .06, .94); at.y = clamp((e.clientY - r.top) / r.height, .1, .9); place(); });
  me.addEventListener('lostpointercapture', () => me.classList.remove('is-held'));
  me.addEventListener('keydown', (e) => { const s = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.07], ArrowDown: [0, .07] }[e.key]; if (!s) return; e.preventDefault(); at.x = clamp(at.x + s[0], .06, .94); at.y = clamp(at.y + s[1], .1, .9); place(); });
  cs1.on('me', place); place();
  onRoute((r) => { if (r.panel !== 'stream') { show.stop(); if (ctx) stop(); } });
});

/* ---------- Events ---------- */
const nextDay = (e) => { const [h, m] = e.time.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); d.setDate(d.getDate() + ((e.day - d.getDay() + 7) % 7)); if (d < new Date()) d.setDate(d.getDate() + 7); return d; };
const icsTime = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
/** Kalenderdatei nach RFC 5545: CRLF, maskierte Sonderzeichen, Zeilen höchstens 75 Byte. */
cs1.ics = (e) => {
  const start = nextDay(e), end = new Date(+start + e.min * 6e4), mask = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const fold = (line) => { const bytes = new TextEncoder(); let out = '', row = ''; for (const c of line) { if (bytes.encode(row + c).length > 73) { out += `${row}\r\n `; row = ''; } row += c; } return out + row; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//cs1//counterstrike.one//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${e.id}-${icsTime(start)}@counterstrike.one`, `DTSTAMP:${icsTime(new Date())}`, `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end)}`, `SUMMARY:${mask(`cs1: ${e.title} (Beispieltermin)`)}`, `DESCRIPTION:${mask(e.text)}`, `LOCATION:${mask(e.where)}`, 'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
};
cs1.saveFile = (name, content, type) => { const a = el('a', { href: URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
first('events', () => {
  const list = $('[data-events]');
  const paint = () => {
    list.innerHTML = [...cs1.EVENTS].sort((a, b) => nextDay(a) - nextDay(b)).map((e) => {
      const d = nextDay(e), on = data.events.includes(e.id), going = [...e.going.map((id) => cs1.PEOPLE[id].name), ...(on ? [cs1.me().name] : [])];
      return `<li class="${on ? 'is-on' : ''}"><p class="date"><span>${d.toLocaleDateString('de-DE', { weekday: 'short' })}</span><b>${d.getDate()}</b><span>${d.toLocaleDateString('de-DE', { month: 'short' })}</span></p><div class="date__pic">${cs1.photo(e.photo, { alt: '' })}</div><div><h3>${esc(e.title)}</h3><p class="date__where">${e.time} Uhr, ${esc(e.where)}</p><p>${esc(e.text)}</p><p class="date__who">${going.map((n) => `<span>${esc(n)}</span>`).join('')}<em>${going.length} dabei</em></p></div><div class="date__do"><button type="button" class="btn ${on ? 'btn--line' : 'btn--main'}" data-rsvp="${e.id}" aria-pressed="${on}">${on ? 'Doch nicht' : 'Ich bin dabei'}</button><button type="button" class="textbtn" data-ics="${e.id}">In den Kalender</button></div></li>`;
    }).join('');
  };
  list.addEventListener('click', (e) => {
    const r = e.target.closest('[data-rsvp]'), i = e.target.closest('[data-ics]');
    if (r) { const id = r.dataset.rsvp, on = data.events.includes(id); data.events = on ? data.events.filter((x) => x !== id) : [...data.events, id]; if (!on) cs1.earn('event'); save(); cs1.emit('me'); paint(); $(`[data-rsvp="${id}"]`, list).focus({ preventScroll: true }); if (!on) toast('Schön, dass du dabei bist.'); }
    if (i) { const ev = cs1.EVENTS.find((x) => x.id === i.dataset.ics); cs1.saveFile(`cs1-${ev.id}.ics`, cs1.ics(ev), 'text/calendar;charset=utf-8'); toast('Kalenderdatei gespeichert.'); }
  });
  onRoute((r) => { if (r.panel === 'events') paint(); });
});

/* ---------- Respect Cup ---------- */
const ROUNDS = ['Viertelfinale', 'Halbfinale', 'Finale'];
first('cup', () => {
  const box = $('[data-bracket]'), info = $('[data-match]'), ranks = $('[data-fair]'), join = $('[data-cup-join]');
  let picked = '1-0';
  const winner = (r, i) => { const m = side(r, i); return m.s ? m[m.s[0] > m.s[1] ? 'a' : 'b'] : null; };
  const side = (r, i) => { const m = cs1.CUP[r][i]; return r ? { ...m, a: winner(r - 1, i * 2), b: winner(r - 1, i * 2 + 1) } : m; };
  const name = (n) => (n === null || n === undefined ? 'noch offen' : cs1.TEAMS[n].name);
  function paint() {
    box.innerHTML = cs1.CUP.map((round, r) => `<div class="bracket__round"><h3>${ROUNDS[r]}</h3><ol>${round.map((_, i) => { const m = side(r, i), key = `${r}-${i}`, tip = data.cup.tips[key]; return `<li><button type="button" data-game="${key}" aria-pressed="${key === picked}">${['a', 'b'].map((s, n) => `<span class="${m.s && m.s[n] > m.s[1 - n] ? 'is-won' : ''}${tip === s ? ' is-tip' : ''}"><i>${esc(name(m[s]))}</i><b>${m.s ? m.s[n] : tip === s ? 'Tipp' : '–'}</b></span>`).join('')}</button></li>`; }).join('')}</ol></div>`).join('');
    const [r, i] = picked.split('-').map(Number), m = side(r, i), open = !m.s, both = m.a !== null && m.b !== null && m.a !== undefined, close = m.s && Math.abs(m.s[0] - m.s[1]) <= 3;
    info.innerHTML = `<h3>${esc(name(m.a))} gegen ${esc(name(m.b))}</h3><dl><div><dt>Runde</dt><dd>${ROUNDS[r]}</dd></div><div><dt>Map</dt><dd>${m.map}</dd></div><div><dt>Ergebnis</dt><dd>${m.s ? m.s.join(':') : 'offen'}</dd></div></dl><p>${m.s ? (close ? 'Eng bis zum Schluss. Danach gab es von beiden Seiten ein GG.' : 'Klarer Sieg, faires Match. Beide Teams haben sich im Voice verabschiedet.') : both ? 'Wer kommt weiter? Dein Tipp ist nur zum Spaß, es gibt nichts zu gewinnen und nichts zu verlieren.' : 'Die Teams stehen fest, sobald die Runde davor gespielt ist.'}</p>${open && both ? `<div class="actions">${['a', 'b'].map((s) => `<button type="button" class="btn ${data.cup.tips[picked] === s ? 'btn--main' : 'btn--line'}" data-tip="${s}" aria-pressed="${data.cup.tips[picked] === s}">${esc(name(m[s]))}</button>`).join('')}</div>` : `<p><a href="#academy/maps/${m.map.toLowerCase().replace(/\s?ii/, '2').replace(/\W/g, '')}">${m.map} im Spickzettel ansehen</a></p>`}`;
  }
  function paintJoin() {
    const { team, kind, checked } = data.cup;
    join.innerHTML = team ? `<h3>${esc(team)}</h3><p>${kind === 'solo' ? 'Du bist solo gemeldet. Wir würden dich einem Team mit freiem Platz zuordnen.' : 'Euer Team ist gemeldet.'} Die Anmeldung ist eine Demo und liegt nur auf diesem Gerät.</p><ol class="status"><li class="is-done">Gemeldet</li><li class="${checked ? 'is-done' : ''}">Eingecheckt</li><li>Erstes Match</li></ol><div class="actions"><button type="button" class="btn ${checked ? 'btn--line' : 'btn--main'}" data-check aria-pressed="${checked}">${checked ? 'Check-in zurücknehmen' : 'Jetzt einchecken'}</button><button type="button" class="textbtn" data-leave>Abmelden</button></div>`
      : `<h3>Mitspielen</h3><form><fieldset class="switch"><legend>Wie willst du antreten?</legend><div><label><input type="radio" name="kind" value="team" checked><span>Mit Team</span></label><label><input type="radio" name="kind" value="solo"><span>Solo</span></label></div></fieldset><label class="field"><span data-cup-label>Name eures Teams</span><input type="text" name="team" maxlength="22" autocomplete="off" required></label><label class="tick"><input type="checkbox" name="kodex" required><i><svg width="20" height="20" aria-hidden="true"><use href="#check"/></svg></i><span>Wir spielen nach dem <a href="#community/kodex">cs1-Kodex</a>.</span></label><button class="btn btn--main" type="submit">Anmelden</button></form>`;
  }
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-game]'); if (!b) return; picked = b.dataset.game; paint(); $(`[data-game="${picked}"]`, box).focus({ preventScroll: true }); });
  info.addEventListener('click', (e) => { const b = e.target.closest('[data-tip]'); if (!b) return; if (data.cup.tips[picked] === b.dataset.tip) delete data.cup.tips[picked]; else data.cup.tips[picked] = b.dataset.tip; save(); paint(); });
  join.addEventListener('change', (e) => { if (e.target.name === 'kind') { $('[data-cup-label]', join).textContent = e.target.value === 'solo' ? 'Dein Nick' : 'Name eures Teams'; if (e.target.value === 'solo') $('[name="team"]', join).value ||= cs1.me().name === 'Gast' ? '' : cs1.me().name; } });
  join.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.elements, team = f.team.value.trim(); if (!team) return; const bad = cs1.moderate?.(team); if (bad?.hits.length) { toast('Nimm bitte einen freundlicheren Namen.'); return; } data.cup = { ...data.cup, team, kind: f.kind.value, checked: false }; save(); paintJoin(); });
  join.addEventListener('click', (e) => { if (e.target.closest('[data-check]')) { data.cup.checked = !data.cup.checked; save(); paintJoin(); } if (e.target.closest('[data-leave]')) { data.cup = { ...data.cup, team: '', checked: false }; save(); paintJoin(); } });
  const order = [...cs1.TEAMS].sort((a, b) => b.fair - a.fair);
  ranks.innerHTML = order.map((t, i) => `<li><b>${i + 1}</b><span>${esc(t.name)}</span><i aria-hidden="true"><em style="transform:scaleX(${t.fair / 50})"></em></i><strong>${t.fair}</strong></li>`).join('');
  paint(); paintJoin();
});
})();
