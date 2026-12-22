/* counterstrike.one – Warmup: Reaktions-Check, Aim-Arena, Counter-Strafe-Rhythmus.
   Ein gemeinsames Canvas, ein gemeinsamer Raum. Gemessen wird mit den Zeitstempeln der Eingaben,
   nicht mit dem nächsten Bild. So bleibt das Ergebnis bei 60 und bei 1000 Hz dasselbe. */
(() => {
'use strict';
const { $, $$, el, clamp, still, loop, num, toast, data, save, badge, first, onRoute } = cs1;

first('warmup', () => {
const canvas = $('[data-arcade-canvas]'), g = canvas.getContext('2d', { alpha: false }), box = $('[data-arcade]'), card = $('[data-arcade-card]');
const ui = { title: $('[data-a-title]'), text: $('[data-a-text]'), stats: $('[data-a-stats]'), verdict: $('[data-a-verdict]'), go: $('[data-a-go]'), real: $('[data-a-real]'), stop: $('[data-a-stop]'), keys: $('[data-a-keys]'), spark: $('[data-a-spark]'), hz: $('[data-hz]'), note: $('[data-a-note]'), a: $('[data-hud-a]'), b: $('[data-hud-b]') };
const NIGHT = [15, 23, 42], AMBER = [245, 158, 11], TEAL = [16, 185, 129], WHITE = [248, 250, 252];
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`;
const rgba = (c, a) => `rgba(${c.join()},${a})`;
const mean = (list) => (list.length ? list.reduce((s, n) => s + n, 0) / list.length : 0);
let W = 0, H = 0, F = 0, mode = '', running = null, frameMs = 1000 / 60;

/* ---------- Raum ----------
   Echte Perspektive mit dem senkrechten Sichtfeld von CS2 (73,74°). Kamera im Ursprung, z zeigt nach vorn. */
const NEAR = .12;
let cam = { yaw: 0, pitch: 0, x: 0 };
function toCam([x, y, z]) {
  x -= cam.x;
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}
const project = ([x, y, z]) => [W / 2 + x / z * F, H / 2 - y / z * F];
function face(points, fill) {
  const p = points.map(toCam), out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    if (a[2] > NEAR) out.push(project(a));
    if ((a[2] > NEAR) !== (b[2] > NEAR)) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push(project([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR])); }
  }
  if (out.length < 3) return;
  g.fillStyle = fill; g.beginPath(); out.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
}
const block = (x0, x1, y0, y1, z0, z1, tone) => {
  if (x0 > cam.x) face([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], tone(.5));
  if (x1 < cam.x) face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], tone(1.5));
  if (y1 < 0) face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], tone(2));
  face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], tone(1));
};
/** Kühle Wände, der Akzent sitzt nur in den Lichtkanten. flood taucht den ganzen Raum in den Akzent. */
function room(accent = AMBER, flood = 0) {
  const X = 6.5, LOW = -1.7, TOP = 2.9, Z = 9;
  const tone = (n) => (flood ? mix(NIGHT, accent, clamp(flood * (.5 + n * 2.6), 0, 1)) : mix(NIGHT, [126, 150, 205], n * 2.1));
  const glow = mix(accent, WHITE, flood ? .7 : .12);
  g.fillStyle = tone(.03); g.fillRect(0, 0, W, H);
  face([[-X, TOP, -2], [X, TOP, -2], [X, TOP, Z], [-X, TOP, Z]], tone(.02));
  face([[-X, LOW, -2], [X, LOW, -2], [X, LOW, Z], [-X, LOW, Z]], tone(.075));
  face([[X, LOW, -2], [X, TOP, -2], [X, TOP, Z], [X, LOW, Z]], tone(.045));
  face([[-X, LOW, -2], [-X, TOP, -2], [-X, TOP, Z], [-X, LOW, Z]], tone(.13));
  face([[-X, LOW, Z], [X, LOW, Z], [X, TOP, Z], [-X, TOP, Z]], tone(.1));
  /* Lichtfeld von rechts oben, über Wand und Boden */
  face([[.4, LOW, Z], [3.4, LOW, Z], [6.1, TOP, Z], [3.1, TOP, Z]], tone(.17));
  face([[-2.2, LOW, 3.4], [1.2, LOW, 3.4], [3.4, LOW, Z], [.4, LOW, Z]], tone(.13));
  for (let z = 1; z < Z; z += 1.6) face([[-X, LOW, z], [X, LOW, z], [X, LOW, z + .035], [-X, LOW, z + .035]], tone(.02));
  for (let x = -5.2; x < X; x += 1.3) face([[x, LOW, 0], [x + .03, LOW, 0], [x + .03, LOW, Z], [x, LOW, Z]], tone(.02));
  face([[-X, TOP - .3, -2], [-X, TOP - .16, -2], [-X, TOP - .16, Z], [-X, TOP - .3, Z]], glow);
  face([[X, TOP - .3, -2], [X, TOP - .16, -2], [X, TOP - .16, Z], [X, TOP - .3, Z]], glow);
  face([[-X, TOP - .3, Z], [X, TOP - .3, Z], [X, TOP - .16, Z], [-X, TOP - .16, Z]], glow);
  const stone = (k) => tone(.085 * k);
  block(4.1, 5.2, LOW, TOP, 6.9, 8, stone);
  block(-5.4, -3.1, LOW, -.35, 6.7, 8.1, stone);
  block(-5.0, -4.1, -.35, .55, 7, 7.9, stone);
}
/** Unbewegte Räume liegen fertig im Speicher, dann kostet ein Bild nur eine Kopie. */
const plates = new Map();
function plate(name, accent, flood) {
  if (!plates.has(name)) {
    const keep = cam; cam = { yaw: 0, pitch: 0, x: 0 };
    room(accent, flood); cam = keep;
    const c = el('canvas', { width: canvas.width, height: canvas.height });
    c.getContext('2d').drawImage(canvas, 0, 0);
    plates.set(name, c);
  }
  g.drawImage(plates.get(name), 0, 0, W, H);
}
function ball(p, r, accent, pop = 1) {
  const c = toCam(p); if (c[2] <= NEAR) return null;
  const [x, y] = project(c), px = r / c[2] * F * pop, wall = toCam([p[0] - .55, p[1] - .5, 8.9]);
  if (wall[2] > NEAR) { const [sx, sy] = project(wall); g.fillStyle = rgba([5, 9, 18], .5); g.beginPath(); g.ellipse(sx, sy, px * .8, px * .8, 0, 0, 7); g.fill(); }
  const light = g.createRadialGradient(x + px * .35, y - px * .4, px * .05, x, y, px);
  light.addColorStop(0, mix(accent, WHITE, .75)); light.addColorStop(.35, rgba(accent, 1)); light.addColorStop(1, mix(accent, NIGHT, .5));
  g.fillStyle = light; g.beginPath(); g.arc(x, y, px, 0, 7); g.fill();
  return [x, y, px];
}
const say = (text, y, size, color = '#F8FAFC') => { g.font = `700 ${size}px "Chakra Petch", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, W / 2, y); };

function size() {
  const r = canvas.getBoundingClientRect(), dpr = clamp(devicePixelRatio || 1, 1, 2);
  if (!r.width) return;
  W = r.width; H = r.height; F = H / 2 / Math.tan(73.74 * Math.PI / 360);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  plates.clear();
  if (running) running.resize?.(); else rest();
}

/* ---------- Drills ---------- */
const DRILLS = {
  /* Fünf Runden. Gezählt wird ab dem Bild, das den Wechsel zeigt. */
  react: {
    title: 'Reaktions-Check', text: 'Fünf Runden. Klick, sobald der Raum von Amber auf Teal springt. Die Leertaste geht auch.', unit: 'ms', less: true,
    start() {
      const times = []; let phase = '', due = 0, t0 = 0, early = 0;
      const clock = loop((dt, now) => {
        if (phase === 'wait' && now >= due) { phase = 'go'; t0 = now + frameMs; draw(); return false; }
        if (phase === 'pause' && now >= due) arm(now);
      });
      const hud = () => { ui.a.textContent = `Runde ${Math.min(times.length + 1, 5)} von 5`; ui.b.textContent = times.length ? `Ø ${Math.round(mean(times))} ms` : ''; };
      function arm(now) { phase = 'wait'; due = now + 1300 + Math.random() * 2400; hud(); draw(); }
      function draw(text) {
        const s = clamp(W / 11, 34, 84);
        if (phase === 'go') { plate('go', TEAL, .86); say('Jetzt!', H / 2, s * 1.5, '#0F172A'); } else { plate('aim', AMBER, 0); ball([0, .55, 5.2], .95, AMBER); say(text || 'Warte auf Teal', H * .76, s * .8); }
      }
      function press(t) {
        if (phase === 'pause') return;
        const ms = t - t0;
        if (phase === 'wait' || ms < 100) { early++; phase = 'pause'; due = performance.now() + 1000; draw('Zu früh'); clock.wake(); return; }
        times.push(ms); hud();
        if (times.length === 5) {
          clock.sleep();
          const avg = Math.round(mean(times));
          finish('react', avg, `${avg} ms im Schnitt`, [['Schnellste', `${Math.round(Math.min(...times))} ms`], ['Langsamste', `${Math.round(Math.max(...times))} ms`], ['Fehlstarts', early]], !early);
          return;
        }
        phase = 'pause'; due = performance.now() + 800; draw(`${Math.round(ms)} ms`); clock.wake();
      }
      arm(performance.now()); clock.wake();
      return { press, stop: () => clock.sleep(), resize: () => draw() };
    },
  },

  /* 30 Sekunden, immer ein Ziel. Mit Maussperre dreht sich die Kamera wie in CS2. */
  flick: {
    title: 'Aim-Arena', text: '30 Sekunden, immer ein Ziel. Die Maus trägt dein Kreuz aus dem Studio. Erst treffen, dann schneller werden.', unit: 'Treffer',
    start() {
      const LONG = 30, Z = 5.2, touch = matchMedia('(pointer: coarse)').matches, locked = document.pointerLockElement === canvas, deg = Math.PI / 180;
      const R = touch ? Math.max(.27, 27 / F * Z) : .235, reach = Math.min(4.2, (W / 2 - 46) / F * Z), low = -Math.min(1.15, (H / 2 - 60) / F * Z), high = Math.min(1.5, (H / 2 - 74) / F * Z);
      let target = [0, 0, Z], born = 0, seen = false, hits = 0, shots = 0, begin = 0, left = -1; const times = [], marks = [];
      cam = { yaw: 0, pitch: 0, x: 0 };
      const place = () => {
        const [x, y] = target; let p;
        do { const a = Math.random() * 6.283, d = .8 + Math.random() * 2.1; p = [x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * .7]; } while (Math.abs(p[0]) > reach || p[1] < low || p[1] > high);
        target = [...p, Z]; seen = false;
      };
      const hud = () => { ui.a.textContent = `${hits} Treffer`; ui.b.textContent = `${Math.max(left, 0)} s`; };
      const clock = loop((dt, now) => {
        if (!begin) begin = now;
        const rest = LONG - (now - begin) / 1000;
        if (Math.ceil(rest) !== left) { left = Math.ceil(rest); hud(); }
        if (rest <= 0) { end(); return false; }
        if (locked) room(); else plate('aim', AMBER, 0);
        if (!seen) { seen = true; born = now; }
        const age = (now - born) / 1000;
        for (let i = marks.length; i--;) { const m = marks[i]; m.t += dt; if (m.t > .35) { marks.splice(i, 1); continue; } const q = m.t / .35, c = toCam(m.p); if (c[2] > NEAR) { const [x, y] = project(c); g.strokeStyle = rgba(m.hit ? AMBER : WHITE, (1 - q) * .9); g.lineWidth = m.hit ? 4 : 2; g.beginPath(); g.arc(x, y, m.hit ? 18 + q * 34 : 5 + q * 6, 0, 7); g.stroke(); } }
        ball(target, R, AMBER, still.matches ? 1 : 1 - .45 * Math.exp(-age * 38));
        if (locked) { const s = Math.max(1, Math.round(1 / (canvas.width / W))); cs1.drawCross(g, data.cross, Math.round(W / 2), Math.round(H / 2), s); }
      });
      function press(t, x, y) {
        if (!begin) return;
        if (locked || x === undefined) { x = W / 2; y = H / 2; }
        const c = toCam(target), [tx, ty] = project(c), hit = c[2] > NEAR && Math.hypot(x - tx, y - ty) <= R / c[2] * F + 1.5;
        shots++;
        if (hit) { hits++; times.push(Math.max(0, t - born)); marks.push({ p: target, t: 0, hit: true }); place(); } else {
          const dx = (x - W / 2) / F, dy = (H / 2 - y) / F, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), y1 = dy * cp + sp, z1 = cp - dy * sp, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
          marks.push({ p: [(dx * cy + z1 * sy) * Z, y1 * Z, (z1 * cy - dx * sy) * Z], t: 0 });
        }
        hud();
      }
      const move = (e) => { const k = data.sens.sens * .022 * deg; cam.yaw = clamp(cam.yaw + e.movementX * k, -1.4, 1.4); cam.pitch = clamp(cam.pitch - e.movementY * k, -1.2, 1.2); };
      if (locked) canvas.addEventListener('mousemove', move);
      const stop = () => { clock.sleep(); canvas.removeEventListener('mousemove', move); cam = { yaw: 0, pitch: 0, x: 0 }; };
      function end() {
        stop();
        const p = shots ? hits / shots * 100 : 0;
        finish('flick', hits, `${hits} Treffer`, [['Präzision', `${num(p)} %`], ['Ø bis zum Treffer', times.length ? `${Math.round(mean(times))} ms` : '–'], ['Schüsse', shots]], hits >= 20 && p >= 80);
      }
      hud(); clock.wake();
      return { press, stop };
    },
  },

  /* Zehn Schüsse. Laufen, gegenhalten, im Stand schießen. Die Kamera läuft mit, wie im Spiel. */
  rhythm: {
    title: 'Counter-Strafe-Rhythmus', text: 'Lauf los, halt die Gegentaste, schieß im Stand. Zehnmal, immer im Wechsel nach rechts und links.', unit: 'von 10',
    start() {
      const { MAX, LIMIT } = cs1.WALK, SPAN = 2600, down = { a: 0, d: 0 }, trace = [], shots = [];
      let v = 0, x = 0, t = performance.now(), want = 1, armed = false, stood = 0, over = 0, hole = null, hint = '';
      ui.keys.hidden = false;
      /* Rechnet bis zum Zeitpunkt der Eingabe, auch mitten zwischen zwei Bildern. */
      function advance(to) {
        const dt = clamp(to - t, 0, 60); if (!dt) return;
        const from = to - dt; t = to;
        [v, x] = cs1.walk(v, x, down.d - down.a, dt / 1000, (speed, s) => {
          if (!armed && speed * want > MAX * .9) { armed = true; stood = 0; hint = ''; }
          if (armed && !stood && Math.abs(speed) <= LIMIT * MAX) stood = from + s * 1000;
          if (armed && stood && Math.abs(speed) > LIMIT * MAX) stood = 0;
        });
        trace.push([t, Math.abs(v) / MAX]);
        while (trace.length && t - trace[0][0] > SPAN) trace.shift();
      }
      const hud = () => { const ok = shots.filter((s) => s.ok); ui.a.textContent = `Schuss ${Math.min(shots.length + 1, 10)} von 10`; ui.b.textContent = `${ok.length} im Stand`; };
      function press(at) {
        if (over) return;
        advance(at);
        const speed = Math.abs(v) / MAX;
        if (!armed) { hint = 'Erst richtig loslaufen'; return; }
        const ok = speed <= LIMIT, a = Math.random() * 6.283, far = ok ? .05 : .3 + speed * .75;
        shots.push({ t: at, ok, ms: ok ? at - stood : 0, speed });
        hole = { x: Math.cos(a) * far, y: Math.sin(a) * far * .7, ok, t: at };
        hint = ok ? (at - stood < 90 ? 'Sauber' : `Steht. ${Math.round(at - stood)} ms früher ging es schon`) : `Noch ${Math.round(speed * 100)} % Tempo`;
        want = -want; armed = false; stood = 0; hud();
        if (shots.length === 10) over = at + 900;
      }
      const clock = loop((dt, now) => {
        advance(now);
        if (over && now > over) { end(); return false; }
        cam = { yaw: 0, pitch: 0, x: x * .011 };
        cam.yaw = Math.atan2(cam.x * -1, 5.2) ; room();
        const spot = [0, .1, 5.2];
        ball(spot, .5, AMBER);
        if (hole) { const c = toCam([spot[0] + hole.x, spot[1] + hole.y, 4.72]), [hx, hy] = project(c), q = clamp((now - hole.t) / 260, 0, 1); g.fillStyle = hole.ok ? '#0F172A' : '#F8FAFC'; g.beginPath(); g.arc(hx, hy, 6, 0, 7); g.fill(); g.strokeStyle = rgba(WHITE, 1 - q); g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, 8 + q * 26, 0, 7); g.stroke(); }
        const s = clamp(W / 26, 19, 34);
        say(over ? 'Geschafft' : !armed ? (want > 0 ? 'Lauf nach rechts' : 'Lauf nach links') : 'Gegenhalten und schießen', H * .16 + 10, s);
        if (hint) say(hint, H * .16 + 12 + s * 1.15, s * .62, 'rgb(203,213,225)');
        graph(now);
      });
      /* Tempo der letzten Sekunden. Unter der Kante trifft ein Gewehr. */
      function graph(now) {
        const h = clamp(H * .27, 92, 158), y0 = H - h, y = (q) => H - 14 - q * (h - 34), px = (at) => W - 40 - (now - at) / SPAN * (W - 40), edge = y(LIMIT);
        g.fillStyle = 'rgb(9,14,27)'; g.fillRect(0, y0, W, h);
        g.fillStyle = rgba(AMBER, .2); g.fillRect(0, edge, W, H - edge);
        g.strokeStyle = rgba(AMBER, .85); g.lineWidth = 2; g.beginPath(); g.moveTo(0, edge); g.lineTo(W, edge); g.stroke();
        g.font = '600 15px Inter, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgb(253,230,190)'; g.fillText('Hier triffst du', 16, (edge + H) / 2);
        g.fillStyle = 'rgb(203,213,225)'; g.fillText('Dein Tempo', 16, y0 + 18);
        g.strokeStyle = '#F8FAFC'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
        /* Höchstens ein Punkt je Pixel, damit die Linie auch bei 1000 Hz leicht bleibt. */
        let lastX = -9; for (let i = 0; i < trace.length; i++) { const X = px(trace[i][0]); if (X - lastX < 1 && i < trace.length - 1) continue; if (lastX < 0 && !i) g.moveTo(X, y(trace[i][1])); else g.lineTo(X, y(trace[i][1])); lastX = X; }
        g.stroke();
        for (const s of shots) { const X = px(s.t); if (X < 0) continue; g.fillStyle = s.ok ? rgba(AMBER, 1) : '#F8FAFC'; g.beginPath(); g.arc(X, y(s.speed), 8, 0, 7); g.fill(); if (!s.ok) { g.fillStyle = 'rgb(9,14,27)'; g.beginPath(); g.arc(X, y(s.speed), 4, 0, 7); g.fill(); } }
      }
      const key = (name, on, at) => { advance(at); down[name] = on ? 1 : 0; $(`[data-akey="${name}"]`, ui.keys).classList.toggle('is-down', on); };
      const stop = () => { clock.sleep(); ui.keys.hidden = true; $$('.is-down', ui.keys).forEach((n) => n.classList.remove('is-down')); cam = { yaw: 0, pitch: 0, x: 0 }; };
      function end() {
        stop();
        const ok = shots.filter((s) => s.ok);
        finish('rhythm', ok.length, `${ok.length} von 10 im Stand`, [['Ø nach dem Stopp', ok.length ? `${Math.round(mean(ok.map((s) => s.ms)))} ms` : '–'], ['Schnellster', ok.length ? `${Math.round(Math.min(...ok.map((s) => s.ms)))} ms` : '–'], ['Zu früh', 10 - ok.length]], ok.length >= 8);
      }
      hud(); clock.wake();
      return { press, key, stop };
    },
  },
};

/* ---------- Karte, Ergebnis, Verlauf ---------- */
const LINKS = { reaktion: 'react', aim: 'flick', rhythmus: 'rhythm' };
const label = (m, n) => (m === 'react' ? `${n} ms` : m === 'flick' ? `${n} Treffer` : `${n} von 10`);
function paintBest() {
  const runs = data.runs[mode] || [], best = data.best[mode], top = Math.max(...runs, 1);
  ui.spark.replaceChildren(...(runs.length ? runs.map((n) => { const bar = el('span', { className: n === best ? 'is-best' : '' }, el('b', { textContent: n }), el('i')); bar.lastChild.style.transform = `scaleY(${Math.max(n / top, .04)})`; return bar; }) : [el('p', { textContent: 'Noch keine. Nach der ersten Runde siehst du hier deinen Verlauf.' })]));
}
function rest() {
  cam = { yaw: 0, pitch: 0, x: 0 };
  plate('aim', AMBER, 0);
  if (mode === 'flick') [[2.1, 1.1], [3.7, -.75], [.9, -.6]].forEach(([x, y]) => ball([x, y, 5.2], .235, AMBER));
}
function show() {
  const d = DRILLS[mode], why = cs1.blocked('spiel');
  card.hidden = false; box.classList.remove('is-live', 'is-done');
  ui.title.textContent = d.title; ui.text.textContent = why || d.text; ui.go.hidden = !!why; ui.text.hidden = false; ui.stats.hidden = true; ui.verdict.textContent = '';
  ui.go.textContent = 'Start'; ui.stop.hidden = true; ui.keys.hidden = true; ui.a.textContent = ui.b.textContent = '';
  ui.real.hidden = !!why || mode !== 'flick' || !canvas.requestPointerLock || matchMedia('(pointer: coarse)').matches;
  canvas.style.cursor = '';
  paintBest(); rest();
}
function halt() {
  const run = running; running = null;
  run?.stop();
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}
function finish(m, value, title, stats, won) {
  halt(); show();
  const old = data.best[m], better = old === undefined || (DRILLS[m].less ? value < old : value > old), had = data.badges.length;
  if (better) data.best[m] = value;
  data.runs[m] = [...(data.runs[m] || []), value].slice(-12);
  if (won) badge(m);
  save(); paintBest(); cs1.emit('spiel', m);
  box.classList.add('is-done');
  ui.title.textContent = title; ui.text.hidden = true; ui.stats.hidden = false;
  ui.stats.replaceChildren(...stats.map(([k, n]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: n }))));
  const gap = Math.abs(value - old);
  if (old !== undefined && !better && gap && gap <= (m === 'react' ? 15 : 1)) cs1.cheer('close');
  ui.verdict.textContent = old === undefined ? 'Dein erster Wert. Ab jetzt vergleichst du dich mit dir selbst.' : better ? `Neuer Bestwert. Vorher waren es ${label(m, old)}.` : !gap ? 'Genau dein Bestwert.' : `Dein Bestwert liegt bei ${label(m, data.best[m])}.`;
  if (had === data.badges.length && better && old !== undefined) toast('Neuer Bestwert');
  ui.go.textContent = 'Noch mal';
  /* Ein später Klick aus dem Drill soll nicht sofort neu starten. */
  ui.go.disabled = true; setTimeout(() => { ui.go.disabled = false; ui.go.focus({ preventScroll: true }); }, 450);
}
/** Das eigene Kreuz als Mauszeiger: Den zeichnet das Betriebssystem, schneller geht es nicht. */
function cursor() {
  const x = data.cross, e = clamp(x.gap + x.len + x.thick + 3, 8, 60), rects = cs1.crossRects(x), o = x.line === 1 ? 2 : 1;
  const rect = (add) => rects.map(([l, t, w, h]) => `<rect x="${e + l - (add ? 1 : 0)}" y="${e + t - (add ? 1 : 0)}" width="${w + (add ? o : 0)}" height="${h + (add ? o : 0)}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${e * 2}" height="${e * 2}" shape-rendering="crispEdges">${x.line ? `<g fill="#000">${rect(true)}</g>` : ''}<g fill="${x.color}">${rect(false)}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${e} ${e}, crosshair`;
}
function begin() {
  card.hidden = true; box.classList.add('is-live'); box.classList.remove('is-done'); ui.stop.hidden = false;
  if (mode === 'flick') canvas.style.cursor = cursor();
  running = DRILLS[mode].start();
  const r = box.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) box.scrollIntoView({ block: 'center', behavior: 'instant' });
}
async function start() {
  const wish = mode, why = cs1.blocked('spiel');
  if (why) { show(); return; }
  if (mode === 'flick' && !ui.real.hidden && $('input', ui.real).checked) {
    try { await canvas.requestPointerLock({ unadjustedMovement: true }); } catch {
      try { await canvas.requestPointerLock(); toast('Ohne Rohdaten der Maus kann die Sens leicht abweichen.'); } catch { toast('Die Maus ließ sich nicht sperren. Du spielst mit dem Mauszeiger.'); }
    }
  }
  if (mode === wish && !running) begin();
}
ui.go.addEventListener('click', start);
ui.stop.addEventListener('click', () => { halt(); show(); ui.go.focus({ preventScroll: true }); });
document.addEventListener('pointerlockchange', () => { if (running && mode === 'flick' && !document.pointerLockElement && $('input', ui.real).checked) { halt(); show(); } });

const active = () => running && document.documentElement.dataset.view === 'warmup' && !$('dialog[open]');
canvas.addEventListener('pointerdown', (e) => {
  if (!active() || e.button) return;
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  running.press(e.timeStamp, e.clientX - r.left, e.clientY - r.top);
});
const LETTER = { KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd' };
addEventListener('keydown', (e) => {
  if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { ui.stop.click(); return; }
  if (LETTER[e.code] && running.key) { e.preventDefault(); if (!e.repeat) running.key(LETTER[e.code], true, e.timeStamp); }
  if (e.code === 'Space' && mode !== 'flick' && e.target !== ui.stop) { e.preventDefault(); if (!e.repeat) running.press(e.timeStamp); }
});
addEventListener('keyup', (e) => { if (running?.key && LETTER[e.code]) running.key(LETTER[e.code], false, e.timeStamp); });
addEventListener('blur', () => { if (running?.key) { const t = performance.now(); running.key('a', false, t); running.key('d', false, t); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && running) { halt(); show(); } });
$$('[data-akey]').forEach((b) => {
  const name = b.dataset.akey;
  b.addEventListener('pointerdown', (e) => { if (!running?.key) return; e.preventDefault(); if (e.isPrimary || e.pointerType === 'touch') try { b.setPointerCapture(e.pointerId); } catch { /* geht auch ohne */ } if (name === 'fire') { b.classList.add('is-down'); running.press(e.timeStamp); } else running.key(name, true, e.timeStamp); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, (e) => { if (name === 'fire') b.classList.remove('is-down'); else running?.key?.(name, false, e.timeStamp); });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});

/* ---------- Bildrate ehrlich zeigen ---------- */
function measure() {
  const stamps = []; let n = 0;
  const step = (now) => {
    stamps.push(now);
    if (++n < 70) { requestAnimationFrame(step); return; }
    const gaps = stamps.slice(10).map((s, i, a) => s - a[i - 1]).slice(1).sort((a, b) => a - b), ms = gaps[gaps.length >> 1];
    if (!(ms > 0)) return;
    frameMs = ms;
    ui.hz.textContent = Math.round(1000 / ms);
    ui.note.textContent = `Alle ${num(ms, 1)} ms kommt ein neues Bild. Kleinere Unterschiede zwischen zwei Reaktionszeiten sind Zufall.`;
  };
  requestAnimationFrame(step);
}

new ResizeObserver(size).observe(box);
onRoute((r) => {
  const next = r.view === 'warmup' ? LINKS[r.panel] || '' : '';
  if (next === mode) return;
  halt(); mode = next;
  if (mode) { show(); size(); measure(); }
});
});

})();
