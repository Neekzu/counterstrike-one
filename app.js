/* counterstrike.one – ohne Abhängigkeiten.
   Animiert werden nur transform und opacity. Jede Schleife rechnet mit der echten
   Zeitdifferenz (dt) und schläft, sobald sich nichts mehr bewegt. */
(() => {
'use strict';

/* Hier Adressen und Links eintragen, sobald sie freigegeben sind.
   Beispiel: teamspeak: { url: 'ts3server://adresse', text: 'Verbinden' } */
const CHANNELS = {
  teamspeak: null,
  discord: null,
  twitch: null,
  instagram: null,
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** rAF-Schleife mit dt in Sekunden. step() gibt false zurück, wenn sie schlafen darf. */
function loop(step) {
  let id = 0, last = 0;
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    id = step(dt, now) === false ? 0 : requestAnimationFrame(frame);
  };
  return {
    wake() { if (!id) { last = performance.now(); id = requestAnimationFrame(frame); } },
    sleep() { cancelAnimationFrame(id); id = 0; },
  };
}

/* ---------- Navigation ---------- */
{
  const toggle = $('.bar__toggle'), nav = $('#nav');
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Schließen' : 'Menü';
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => e.target.closest('a, button') && setOpen(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });

  const links = new Map($$('a', nav).map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const link = links.get(target.id);
      if (isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54.9% 0px' });
  links.forEach((_, id) => spy.observe(document.getElementById(id)));
}

/* ---------- Hero: „Die offene Eins“ als räumlicher Körper ----------
   Läuft komplett in einem eigenen Thread (Worker + OffscreenCanvas), die Seite bleibt frei.
   Kann ein Browser das nicht, bleibt das flache SVG stehen. */
function heroWorker() {
  const FRAGMENT = `
precision highp float;
uniform vec2 uRes, uMid, uCam; uniform float uUnit, uGap;
const float D = .24, WALL = -.5, BEVEL = .022, R = .1;
const vec3 NIGHT = vec3(15., 23., 42.) / 255., AMBER = vec3(245., 158., 11.) / 255., TEAL = vec3(16., 185., 129.) / 255.;
const vec3 L = vec3(.42, .56, .714);

float seg(vec2 p, vec2 a, vec2 b) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
/* x = Abstand zur Eins (Amber), y = Abstand zu den drei übrigen Armen (Teal). Maße aus dem SVG. */
vec2 arms(vec2 p) {
  vec2 q = p - vec2(0., uGap);
  float one = min(seg(q, vec2(-.16, .76), vec2(.04, .88)), seg(q, vec2(.04, .88), vec2(.04, .28)));
  float rest = min(seg(p + vec2(0., uGap), vec2(.04, -.28), vec2(.04, -.88)),
               min(seg(p + vec2(uGap, 0.), vec2(-.88, 0.), vec2(-.28, 0.)), seg(p - vec2(uGap, 0.), vec2(.28, 0.), vec2(.88, 0.))));
  return vec2(one, rest) - R;
}
float solid(vec3 p) {
  vec2 a = arms(p.xy);
  vec2 w = vec2(min(a.x, a.y), abs(p.z + D * .5) - D * .5) + BEVEL;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - BEVEL;
}
vec3 wall(vec2 p, vec2 frag) {
  vec2 uv = frag / uRes, asp = uRes / max(uRes.x, uRes.y);
  vec2 a = (uv - vec2(1.04, 1.06)) * asp, t = (uv - vec2(-.06, .2)) * asp;
  float foot = smoothstep(0., .34, uv.y);
  /* Licht laut CI: Amber oben rechts, Teal unten links. Eng geführt, damit es leuchtet statt zu vermatschen. */
  vec3 c = mix(NIGHT, vec3(.80, .43, .03), .62 * exp(-length(a) * length(a) * 9.));
  c = mix(c, vec3(.05, .52, .37), .42 * exp(-dot(t, t) * 13.) * foot);
  vec2 near = arms(p);
  c += (AMBER * exp(-max(near.x, 0.) * 7.) + TEAL * exp(-max(near.y, 0.) * 7.)) * .13 * foot;
  float shade = 1.;
  for (int i = 0; i < 6; i++) {
    float h = mix(-WALL - D, -WALL, float(i) / 5.);
    vec2 s = arms(p + L.xy / L.z * h);
    shade = min(shade, smoothstep(-.1, .05 + h * .5, min(s.x, s.y)));
  }
  return mix(c, c * vec3(.36, .42, .58), (1. - shade) * foot);
}
vec3 scene(vec2 frag) {
  vec2 p = (frag - uMid) / uUnit;
  vec3 ro = vec3(uCam, 4.4), rd = normalize(vec3(p, 0.) - ro);
  float t = -ro.z / rd.z, far = (WALL - ro.z) / rd.z, d = 1.;
  if (max(abs(p.x), abs(p.y)) < 1.5) for (int i = 0; i < 40; i++) {
    d = solid(ro + rd * t);
    if (d < .0008 || t > far) break;
    t += d * .92;
  }
  if (d >= .002 || t > far) { vec3 w = ro + rd * far; return wall(w.xy, frag); }
  vec3 q = ro + rd * t; vec2 e = vec2(.0012, -.0012);
  vec3 n = normalize(e.xyy * solid(q + e.xyy) + e.yyx * solid(q + e.yyx) + e.yxy * solid(q + e.yxy) + e.xxx * solid(q + e.xxx));
  vec2 a = arms(q.xy);
  vec3 col = a.x < a.y ? AMBER : TEAL;
  float lit = max(dot(n, L), 0.) / L.z, side = 1. - smoothstep(.0, .5, n.z);
  float deep = mix(1., .72, side * clamp(-q.z / D, 0., 1.));
  float gloss = pow(max(dot(n, normalize(L - rd)), 0.), 40.) * (1. - n.z) * 2.6;
  return col * (.34 + .66 * min(lit, 1.16)) * deep + gloss * mix(col, vec3(1.), .6);
}
void main() {
  vec2 f = gl_FragCoord.xy, a = arms((f - uMid) / uUnit);
  vec3 c;
  /* Kanten vierfach abtasten, Flächen einfach. */
  if (abs(min(a.x, a.y)) < .14) c = .25 * (scene(f + vec2(.125, .375)) + scene(f + vec2(-.375, .125)) + scene(f + vec2(.375, -.125)) + scene(f + vec2(-.125, -.375)));
  else c = scene(f);
  c += (fract(52.9829189 * fract(dot(f, vec2(.06711056, .00583715)))) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}`;

  const REST = { x: -.95, y: -.7 };
  const cam = { x: REST.x, y: REST.y, vx: 0, vy: 0, tx: REST.x, ty: REST.y };
  let gl, at, canvas, calm, gap, gapV = 0, spread = 0, visible = true, frameId = 0, last = 0;

  /** Feder exakt gelöst (kritisch gedämpft), dadurch gleich bei 60 und 1000 Hz. */
  const spring = (x, v, target, w, dt) => {
    const o = x - target, k = v + w * o, e = Math.exp(-w * dt);
    return [target + (o + k * dt) * e, (v - w * k * dt) * e];
  };
  const draw = () => {
    gl.uniform2f(at.uCam, cam.x, cam.y);
    gl.uniform1f(at.uGap, gap);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    spread *= Math.exp(-7 * dt);
    [cam.x, cam.vx] = spring(cam.x, cam.vx, cam.tx, 9, dt);
    [cam.y, cam.vy] = spring(cam.y, cam.vy, cam.ty, 9, dt);
    [gap, gapV] = spring(gap, gapV, Math.min(spread, .2), 11, dt);
    const moving = Math.abs(cam.x - cam.tx) + Math.abs(cam.y - cam.ty) + Math.abs(cam.vx) + Math.abs(cam.vy) + gap + Math.abs(gapV) + spread > .004;
    if (!moving) { gap = spread = 0; cam.x = cam.tx; cam.y = cam.ty; }
    draw();
    frameId = moving && visible ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (at && visible && !calm && !frameId) { last = performance.now(); frameId = requestAnimationFrame(frame); } };

  let box = null;
  const place = () => {
    canvas.width = box.width; canvas.height = box.height;
    gl.viewport(0, 0, box.width, box.height);
    gl.uniform2f(at.uRes, box.width, box.height);
    gl.uniform2f(at.uMid, box.x, box.y);
    gl.uniform1f(at.uUnit, box.unit);
    draw();
  };

  async function start() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(['uRes', 'uMid', 'uCam', 'uUnit', 'uGap'].map((n) => [n, gl.getUniformLocation(program, n)]));
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frameId); at = null; postMessage('off'); });
    place();
    postMessage('live');
    wake();
  }
  onmessage = ({ data }) => {
    if (data.canvas) { canvas = data.canvas; calm = data.calm; gap = calm ? 0 : .5; box = data.box; start(); return; }
    if (data.box) { box = data.box; if (at) place(); }
    if ('visible' in data) visible = data.visible;
    if (data.move) { cam.tx = REST.x + data.move[0]; cam.ty = REST.y + data.move[1]; spread = Math.min(spread + data.move[2], .24); }
    wake();
  };
}

function startHero() {
  const hero = $('.hero'), canvas = $('.hero__gl'), mark = $('.hero__mark');
  if (!canvas.transferControlToOffscreen || !window.Worker) return;
  const worker = new Worker(URL.createObjectURL(new Blob([`(${heroWorker})()`], { type: 'text/javascript' })));
  const measure = () => {
    const h = hero.getBoundingClientRect(), m = mark.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (h.width * h.height)));
    return { width: Math.round(h.width * scale), height: Math.round(h.height * scale), unit: m.width / 2 * scale,
      x: (m.left - h.left + m.width / 2) * scale, y: (h.bottom - m.top - m.height / 2) * scale };
  };
  worker.onmessage = ({ data }) => hero.classList.toggle('is-live', data === 'live');
  const off = canvas.transferControlToOffscreen();
  worker.postMessage({ canvas: off, calm: still.matches, box: measure() }, [off]);
  new ResizeObserver(() => worker.postMessage({ box: measure() })).observe(hero);
  new IntersectionObserver(([e]) => worker.postMessage({ visible: e.isIntersecting })).observe(hero);
  if (still.matches) return;

  /* Wie im Spiel: Bewegung öffnet das Fadenkreuz, Ruhe schließt es. */
  let px = null, py = null;
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const way = px === null ? 0 : Math.hypot(e.clientX - px, e.clientY - py) * .0011;
    px = e.clientX; py = e.clientY;
    worker.postMessage({ move: [(px / innerWidth - .5) * 2.6, -(py / innerHeight - .5) * 2, way] });
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { px = null; worker.postMessage({ move: [0, 0, 0] }); });
}
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
if (document.readyState === 'complete') idle(startHero); else addEventListener('load', () => idle(startHero), { once: true });

/* ---------- Kodex ---------- */
$('[data-joke]').addEventListener('click', (e) => {
  const heard = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', heard);
  e.currentTarget.textContent = heard ? 'Noch mal von vorn' : 'Der zehnten Person zuhören';
  e.currentTarget.closest('.rule').classList.toggle('is-heard', heard);
  $('.faces').setAttribute('aria-label', heard ? 'Zehn Gesichter: Alle lachen.' : 'Zehn Gesichter: Neun lachen, eins nicht.');
  $('[data-joke-text]').textContent = heard ? 'Zehn von zehn. Jetzt ist er lustig.' : 'Neun von zehn reichen dafür nicht.';
});

/* ---------- Einstieg ---------- */
{
  const rooms = $$('[data-room]'), steps = $$('[data-step]');
  const show = (level) => {
    steps.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.step === level));
    rooms.forEach((r) => r.classList.toggle('is-open', +r.dataset.room <= level));
  };
  steps.forEach((b) => b.addEventListener('click', () => show(+b.dataset.step)));
  show(1);

  for (const [name, channel] of Object.entries(CHANNELS)) {
    if (!channel) continue;
    const link = Object.assign(document.createElement('a'), { className: 'slots__state', href: channel.url, textContent: channel.text });
    if (channel.url.startsWith('http')) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    $(`[data-channel="${name}"] .slots__state`).replaceWith(link);
  }
}

/* ---------- Training: Rahmen und Fortschritt ---------- */
const store = {
  key: 'cs1.training',
  data: { done: [], notes: {} },
  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.key));
      if (Array.isArray(saved?.done)) this.data.done = saved.done.filter((n) => n >= 1 && n <= 5);
      if (saved?.notes && typeof saved.notes === 'object') this.data.notes = saved.notes;
    } catch { /* Speicher gesperrt oder beschädigt: ohne Verlauf starten */ }
  },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch { /* nur für diesen Besuch */ } },
};
store.load();

const tabs = $$('[role="tab"]'), drills = $$('.drill'), doneButton = $('[data-done-toggle]');
let current = 1;
const onShow = {};

function paintProgress() {
  const { done } = store.data, bar = $('.progress');
  tabs.forEach((t, i) => t.classList.toggle('is-done', done.includes(i + 1)));
  bar.setAttribute('aria-valuenow', done.length);
  bar.firstElementChild.style.transform = `translateX(${done.length * 20 - 100}%)`;
  $('[data-done]').textContent = done.length;
  const isDone = done.includes(current);
  doneButton.setAttribute('aria-pressed', isDone);
  doneButton.lastElementChild.textContent = isDone ? 'Geschafft' : 'Als geschafft abhaken';
}
function setDone(n, value = true) {
  const set = new Set(store.data.done);
  if (value) set.add(n); else set.delete(n);
  store.data.done = [...set].sort();
  store.save();
  paintProgress();
}
function openDrill(n, focus) {
  current = n;
  tabs.forEach((t, i) => { const on = i + 1 === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
  drills.forEach((d, i) => d.classList.toggle('is-active', i + 1 === n));
  paintProgress();
  onShow[n]?.();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => openDrill(i + 1));
  t.addEventListener('keydown', (e) => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: 4 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    openDrill((to + 5) % 5 + 1, true);
  });
});
doneButton.addEventListener('click', () => setDone(current, !store.data.done.includes(current)));
$$('[data-goto-drill]').forEach((a) => a.addEventListener('click', () => openDrill(+a.dataset.gotoDrill)));

/* ---------- Übung 1: Crosshair-Höhe ---------- */
const aim = (() => {
  /* Maße in Spieleinheiten: Augen- und Kopfhöhe liegen bei etwa 64. */
  const EYE = 64, FOCAL = 520, HALF = 130, CEIL = 176;
  const DOORS = [
    { far: 420, floor: 0, horizon: 235, note: 'Der Boden ist eben, also liegt der Kopf auf deiner Augenhöhe.' },
    { far: 1150, floor: 0, horizon: 180, note: 'Die Tür ist weiter weg, die Kopfhöhe bleibt trotzdem auf Augenhöhe.' },
    { far: 620, floor: 44, horizon: 265, note: 'Die Tür steht höher, also muss auch das Crosshair höher.' },
    { far: 640, floor: -44, horizon: 170, note: 'Es geht nach unten, also muss das Crosshair tiefer.' },
  ];
  const scene = $('.aim__scene'), stage = $('[data-aim]'), rail = $('.aim__rail'), range = $('[data-aim-range]'), check = $('[data-aim-check]'), out = $('[data-aim-out]');
  let index = 0, hits = 0, checked = false;

  const at = (x, y, z, h) => `${(400 + FOCAL * x / z).toFixed(1)},${(h - FOCAL * (y - EYE) / z).toFixed(1)}`;
  const face = (fill, h, ...pts) => `<polygon fill="${fill}" points="${pts.map((p) => at(...p, h)).join(' ')}"/>`;
  const target = () => { const d = DOORS[index]; return d.horizon - FOCAL * d.floor / d.far; };

  function build() {
    const { far, floor, horizon: h } = DOORS[index], near = 60, step = far * .7;
    let s = face('#2F3D60', h, [-HALF, CEIL, far], [HALF, CEIL, far], [HALF, Math.min(floor, 0), far], [-HALF, Math.min(floor, 0), far]);
    s += face('#F59E0B', h, [-40, floor, far], [40, floor, far], [40, floor + 114, far], [-40, floor + 114, far]);
    s += face('#0B1120', h, [-34, floor, far], [34, floor, far], [34, floor + 108, far], [-34, floor + 108, far]);
    s += face('#22304F', h, [-HALF, CEIL, near], [-HALF, CEIL, far], [-HALF, Math.min(floor, 0), far], [-HALF, -60, near]);
    s += face('#17223B', h, [HALF, CEIL, near], [HALF, CEIL, far], [HALF, Math.min(floor, 0), far], [HALF, -60, near]);
    s += face('#0B1120', h, [-HALF, CEIL, near], [HALF, CEIL, near], [HALF, CEIL, far], [-HALF, CEIL, far]);
    const end = floor ? step : far;
    if (floor > 0) {
      s += face('#4A5A80', h, [-HALF, floor, step], [HALF, floor, step], [HALF, floor, far], [-HALF, floor, far]);
      s += face('#2C3957', h, [-HALF, 0, step], [HALF, 0, step], [HALF, floor, step], [-HALF, floor, step]);
    }
    s += face('#3A4768', h, [-HALF, 0, near], [HALF, 0, near], [HALF, 0, end], [-HALF, 0, end]);
    for (let z = 120; z < end; z += 110) s += face('#33405F', h, [-HALF, 0, z], [HALF, 0, z], [HALF, 0, Math.min(z + 55, end)], [-HALF, 0, Math.min(z + 55, end)]);
    scene.innerHTML = s;
  }
  /* Regler nach rechts = höher. y zählt im Bild von oben. */
  const height = () => 420 - range.value;
  const move = () => { rail.style.transform = `translateY(${height() / 4.2}%)`; };
  function start(i) {
    index = i; checked = false;
    range.value = 420 - [330, 330, 330, 90][i];
    range.disabled = false;
    rail.classList.remove('is-hit');
    check.textContent = 'Prüfen';
    build(); move();
  }
  function reset() { hits = 0; start(0); out.textContent = 'Tür 1 von 4'; }
  range.addEventListener('input', move);
  const drag = (e) => {
    if (checked || (e.type === 'pointermove' && !stage.hasPointerCapture(e.pointerId))) return;
    const box = stage.getBoundingClientRect();
    range.value = 420 - (e.clientY - box.top) / box.height * 420;
    move();
  };
  stage.addEventListener('pointerdown', (e) => { stage.setPointerCapture(e.pointerId); drag(e); });
  stage.addEventListener('pointermove', drag);
  check.addEventListener('click', () => {
    if (checked) {
      if (index === 3) { reset(); return; }
      start(index + 1);
      out.textContent = `Tür ${index + 1} von 4`;
      return;
    }
    checked = true;
    range.disabled = true;
    const { far, note } = DOORS[index], y = target(), off = height() - y, room = Math.max(FOCAL * 9 / far, 8);
    const hit = Math.abs(off) <= room;
    if (hit) hits++;
    rail.classList.toggle('is-hit', hit);
    scene.insertAdjacentHTML('beforeend', `<path d="M0 ${y}H800" stroke="#E7ECF5" stroke-width="3" stroke-dasharray="1 12" stroke-linecap="round"/>`);
    const verdict = hit ? 'Sitzt.' : off > 0 ? 'Etwas zu tief.' : 'Etwas zu hoch.';
    const last = index === 3;
    if (last && hits >= 3) setDone(1);
    out.textContent = `${verdict} ${note}${last ? ` Du hast ${hits} von 4 getroffen.` : ''}`;
    check.textContent = last ? 'Noch mal' : 'Nächste Tür';
  });
  return { reset };
})();

/* ---------- Übung 2: Counter-Strafe ---------- */
const strafe = (() => {
  /* Vereinfachtes Laufmodell nach der Source-Engine: Reibung, Beschleunigung, Höchsttempo. */
  const MAX = 225, FRICTION = 5.2, ACCEL = 5.5, STOP = 80, LIMIT = .34;
  const stage = $('[data-strafe]'), out = $('[data-strafe-out]'), bar = $('[data-strafe-bar]'), floor = $('[data-strafe-floor]');
  const cross = $('.strafe__cross'), pins = $$('i', cross), keys = Object.fromEntries($$('[data-key]').map((b) => [b.dataset.key, b]));
  const down = { a: false, d: false };
  let v = 0, x = 0, fullAt = -1e9, streak = 0;

  const paint = () => {
    const share = Math.abs(v) / MAX, gap = 34 + share * 62;
    pins[0].style.transform = `translateY(${-gap}px)`;
    pins[1].style.transform = `translateY(${gap}px)`;
    pins[2].style.transform = `translateX(${-gap}px) rotate(90deg)`;
    pins[3].style.transform = `translateX(${gap}px) rotate(90deg)`;
    bar.style.transform = `scaleX(${share})`;
    floor.style.transform = `translateX(${-(x % 80)}px)`;
    cross.classList.toggle('is-still', share <= LIMIT);
  };
  const run = loop((dt, now) => {
    /* Feine Teilschritte halten das Ergebnis bei jeder Bildrate gleich. */
    const n = Math.max(1, Math.ceil(dt / .002)), h = dt / n, dir = down.d - down.a;
    for (let i = 0; i < n; i++) {
      const speed = Math.abs(v);
      if (speed) v *= Math.max(speed - Math.max(speed, STOP) * FRICTION * h, 0) / speed;
      if (dir) v += dir * clamp(MAX - v * dir, 0, ACCEL * MAX * h);
      x += v * h;
    }
    if (Math.abs(v) > MAX * .9) fullAt = now;
    paint();
    return Boolean(dir) || Math.abs(v) > .01;
  });
  const press = (k, on) => {
    if (down[k] === on) return;
    down[k] = on;
    keys[k].classList.toggle('is-down', on);
    run.wake();
  };
  const release = () => { press('a', false); press('d', false); };
  const fire = () => {
    const share = Math.abs(v) / MAX, ms = Math.round(performance.now() - fullAt);
    if (ms > 1200) { streak = 0; out.textContent = 'Lauf erst voll an, dann stoppen und schießen.'; return; }
    if (share > LIMIT) { streak = 0; out.textContent = `Noch ${Math.round(share * 100)} % Tempo. Tippe erst die Gegentaste, dann schießt du genau.`; return; }
    fullAt = -1e9;
    if (ms > 260) { streak = 0; out.textContent = `Du stehst, aber erst nach ${ms} ms. Mit der Gegentaste geht es schneller.`; return; }
    streak++;
    out.textContent = streak >= 3 ? `Drei saubere Stopps, der letzte in ${ms} ms. Das sitzt.` : `Sauber, in ${ms} ms gestanden. Noch ${3 - streak}.`;
    if (streak === 3) setDone(2);
  };

  const keyOf = (e) => ({ a: 'a', arrowleft: 'a', d: 'd', arrowright: 'd', ' ': 'fire' })[e.key.toLowerCase()];
  const active = () => current === 2 && stage.matches('.is-seen') && !$('dialog[open]');
  addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (!k || !active() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, [role="tab"]')) return;
    if (k === 'fire' && e.target.closest('button, a, summary')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (k === 'fire') fire(); else press(k, true);
  });
  addEventListener('keyup', (e) => { const k = keyOf(e); if (k === 'a' || k === 'd') press(k, false); });
  addEventListener('blur', release);
  for (const k of ['a', 'd']) {
    keys[k].addEventListener('pointerdown', (e) => { keys[k].setPointerCapture(e.pointerId); press(k, true); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) keys[k].addEventListener(end, () => press(k, false));
    keys[k].addEventListener('contextmenu', (e) => e.preventDefault());
  }
  keys.fire.addEventListener('pointerdown', fire);
  keys.fire.addEventListener('click', (e) => { if (e.detail === 0) fire(); });
  new IntersectionObserver(([e]) => { stage.classList.toggle('is-seen', e.isIntersecting); if (!e.isIntersecting) release(); }, { threshold: .4 }).observe(stage);
  paint();
  return { reset() { streak = 0; out.textContent = 'Schaffst du drei saubere Stopps?'; } };
})();

/* ---------- Übung 3: eine Utility pro Map ---------- */
const util = (() => {
  const MAPS = ['Ancient', 'Anubis', 'Cache', 'Dust II', 'Inferno', 'Mirage', 'Nuke'];
  const form = $('[data-util]'), list = $('[data-util-list]'), out = $('[data-util-out]');
  $('[data-util-maps]').innerHTML = MAPS.map((m, i) => `<label><input type="radio" name="map" value="${m}"${i ? '' : ' checked'}><span>${m}</span></label>`).join('');
  function paint() {
    const { notes } = store.data, saved = MAPS.filter((m) => notes[m]);
    list.replaceChildren(...saved.map((m) => {
      const li = document.createElement('li'), name = document.createElement('b'), text = document.createElement('span'), del = document.createElement('button');
      name.textContent = m;
      text.textContent = `${notes[m].type}: ${notes[m].note}`;
      Object.assign(del, { type: 'button', className: 'textbtn', textContent: 'Löschen' });
      del.setAttribute('aria-label', `Wurf für ${m} löschen`);
      del.addEventListener('click', () => { delete notes[m]; store.save(); paint(); form.elements.note.focus(); });
      li.append(name, text, del);
      return li;
    }));
    out.textContent = saved.length ? `${saved.length} von 7 Maps vorbereitet.` : 'Noch kein Wurf notiert.';
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { map, type, note } = form.elements;
    if (!note.value.trim()) { note.value = ''; note.reportValidity(); return; }
    store.data.notes[map.value] = { type: type.value, note: note.value.trim() };
    note.value = '';
    setDone(3);
    paint();
  });
  paint();
  return { reset: paint };
})();

/* ---------- Übung 4: ruhige Callouts ---------- */
const calls = (() => {
  const SCENES = [
    { text: 'Du siehst zwei Gegner auf B und einen in Banane.', right: 'Zwei B, einer Banane.', wrong: ['Da sind voll viele, kommt mal alle her!', 'Warum guckt da eigentlich keiner hin?'], why: 'Zahl und Ort reichen. Alle wissen sofort, was los ist.' },
    { text: 'Du bist raus. Dein Teammitglied spielt allein gegen einen angeschossenen Gegner auf A.', right: 'Einer A, angeschossen. Du machst das.', wrong: ['Links! Nein, rechts! Dreh dich um!', 'Den hätte ich längst gehabt.'], why: 'Einmal ansagen, dann still sein. Jetzt zählen Schritte und Geräusche.' },
    { text: 'Ihr verliert die dritte Runde in Folge.', right: 'Alles gut. Wir sparen zusammen und kaufen danach.', wrong: ['Einer von denen cheatet doch.', 'Dann spiel ich jetzt eben allein.'], why: 'Ein Plan hilft dem Team mehr als ein Schuldiger.' },
  ];
  const sceneBox = $('[data-call-scene]'), box = $('[data-call]'), out = $('[data-call-out]');
  let index = 0, first = 0;
  function show(i, focus) {
    index = i;
    let clean = true;
    const { text, right, wrong, why } = SCENES[i];
    sceneBox.textContent = text;
    out.textContent = `Situation ${i + 1} von 3`;
    const options = [...wrong]; options.splice([1, 0, 2][i], 0, right);
    box.replaceChildren(...options.map((option) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = option;
      b.addEventListener('click', () => {
        if (option !== right) { clean = false; b.classList.add('is-wrong'); b.disabled = true; out.textContent = 'Das hilft deinem Team gerade nicht. Versuch es ruhiger.'; return; }
        if (clean) first++;
        b.classList.add('is-right');
        $$('button', box).forEach((o) => { o.disabled = true; });
        out.textContent = why;
        const last = i === 2, next = document.createElement('button');
        if (last) { setDone(4); out.textContent += ` ${first} von 3 direkt getroffen.`; }
        Object.assign(next, { type: 'button', className: 'call__next', textContent: last ? 'Noch mal' : 'Nächste Situation' });
        next.addEventListener('click', () => { if (last) first = 0; show(last ? 0 : i + 1, true); });
        box.append(next);
        next.focus({ preventScroll: true });
      });
      return b;
    }));
    if (focus) box.firstElementChild.focus({ preventScroll: true });
  }
  show(0);
  return { reset() { first = 0; show(0); } };
})();

/* ---------- Übung 5: Eco-Absprache ---------- */
const eco = (() => {
  const BONUS = [1400, 1900, 2400, 2900, 3400], FULL = 4500, TOP = 9400;
  const money = $('[data-eco-range]'), losses = $('[data-eco-loss]'), say = $('[data-eco-say]'), out = $('[data-eco-out]');
  const usd = (n) => `${n.toLocaleString('de-DE')} $`;
  function paint() {
    const now = +money.value, next = now + BONUS[+losses.value];
    $('[data-eco-money]').textContent = usd(now);
    $('[data-eco-losses]').textContent = losses.value;
    $('[data-eco-total]').textContent = `Nach einer gesparten und verlorenen Runde: ${usd(next)}`;
    $('[data-eco-now]').style.transform = `scaleX(${now / TOP})`;
    $('[data-eco-next]').style.transform = `scaleX(${next / TOP})`;
    say.textContent = now >= FULL ? `„Ich hab ${usd(now)} und kann voll kaufen. Wer braucht was?“`
      : next >= FULL ? `„Ich hab ${usd(now)}. Lasst uns zusammen sparen, nächste Runde hab ich mindestens ${usd(next)}.“`
      : `„Ich hab ${usd(now)}, nächste Runde ${usd(next)}. Wir sparen zusammen. Kann mir danach jemand droppen?“`;
  }
  const change = () => { paint(); out.textContent = 'Gerechnet ohne Ausgaben und Kill-Prämien.'; };
  money.addEventListener('input', change);
  losses.addEventListener('input', change);
  $('[data-eco-copy]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(say.textContent.slice(1, -1)); out.textContent = 'Kopiert. Noch besser: einfach im Voice sagen.'; }
    catch { getSelection().selectAllChildren(say); out.textContent = 'Der Satz ist markiert, du kannst ihn jetzt kopieren.'; }
    setDone(5);
  });
  paint();
  return { reset() { money.value = 2100; losses.value = 1; change(); } };
})();

$('[data-training-reset]').addEventListener('click', () => {
  store.data = { done: [], notes: {} };
  store.save();
  [aim, strafe, util, calls, eco].forEach((drill) => drill.reset());
  openDrill(1);
});
aim.reset();
openDrill([1, 2, 3, 4, 5].find((n) => !store.data.done.includes(n)) || 1);

/* ---------- Atem-Reset ---------- */
{
  $$('.dial__ticks').forEach((box) => {
    box.append(...Array.from({ length: 60 }, (_, n) => { const i = document.createElement('i'); i.style.setProperty('--n', n); return i; }));
  });
  const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-seen', e.isIntersecting)));
  $$('.dial--idle').forEach((d) => seen.observe(d));

  /* 4 Sekunden ankommen + vier Runden zu 4-4-6 = 60 Sekunden. */
  const PHASES = [{ name: 'Ankommen', from: 0, to: 4, scale: .56 }];
  for (let r = 0; r < 4; r++) {
    const t = 4 + r * 14;
    PHASES.push({ name: 'Einatmen', from: t, to: t + 4, scale: 1 }, { name: 'Halten', from: t + 4, to: t + 8, scale: 1 }, { name: 'Ausatmen', from: t + 8, to: t + 14, scale: .56 });
  }
  const dialog = $('#breath'), disc = $('.dial__disc', dialog), ticks = $$('.dial__ticks i', dialog);
  const phaseText = $('[data-phase]'), count = $('[data-count]'), hint = $('[data-hint]'), go = $('[data-breath-go]'), soundButton = $('[data-breath-sound]');
  let clock = null, phase = null, second = -1, finished = false, sound = false, audio = null;

  /* Ton: zwei leise Sinustöne, steigen beim Einatmen und sinken beim Ausatmen. */
  const tone = {
    start() {
      if (audio) return;
      const ctx = new AudioContext(), gain = ctx.createGain(), osc = [146.8, 220].map((f) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gain); o.start(); return o; });
      gain.gain.value = 0; gain.connect(ctx.destination);
      audio = { ctx, gain, osc };
    },
    follow(p, left) {
      if (!audio) return;
      const { ctx, gain, osc } = audio, t = ctx.currentTime, up = p.scale === 1;
      gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(up ? .06 : .012, t + left);
      osc.forEach((o, i) => { const f = [146.8, 220][i] * (up ? 1.122 : 1); o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.linearRampToValueAtTime(f, t + left); });
    },
    stop() {
      if (!audio) return;
      const { ctx, gain } = audio; audio = null;
      gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, .08);
      setTimeout(() => ctx.close(), 500);
    },
  };

  /* Die Web-Animation ist zugleich die Uhr. Sie läuft im Compositor, der Text folgt ihr. */
  const tick = loop(() => {
    const t = (clock?.currentTime ?? 0) / 1000;
    if (!clock) return false;
    if (t >= 60) { finish(); return false; }
    const p = PHASES.find((q) => t < q.to);
    if (p !== phase) { phase = p; phaseText.textContent = p.name; tone.follow(p, p.to - t); }
    if (Math.floor(t) !== second) {
      second = Math.floor(t);
      count.textContent = Math.ceil(p.to - t);
      ticks.forEach((i, n) => i.classList.toggle('is-spent', n < second));
    }
    return true;
  });
  function start() {
    reset();
    const frames = still.matches
      ? [{ transform: 'scale(1)', offset: 0 }, { transform: 'scale(1)', offset: 1 }]
      : [{ transform: 'scale(.56)', offset: 0 }, ...PHASES.map((p) => ({ transform: `scale(${p.scale})`, offset: p.to / 60 }))];
    frames.forEach((f) => { f.easing = 'cubic-bezier(.45,0,.55,1)'; });
    clock = disc.animate(frames, { duration: 60000, fill: 'forwards' });
    if (sound) tone.start();
    go.textContent = 'Stopp';
    hint.textContent = 'Schultern locker, Blick weg vom Scoreboard';
    tick.wake();
  }
  function reset() {
    tick.sleep(); clock?.cancel(); clock = null; phase = null; second = -1; finished = false;
    dialog.classList.remove('is-finished');
    tone.stop();
    ticks.forEach((i) => i.classList.remove('is-spent'));
    phaseText.textContent = 'Bereit?'; count.textContent = '60'; go.textContent = 'Start';
    hint.textContent = '4 Sekunden ein, 4 halten, 6 aus';
  }
  function finish() {
    reset();
    finished = true;
    dialog.classList.add('is-finished');
    phaseText.textContent = 'Geschafft'; count.textContent = '';
    hint.textContent = 'Neue Runde, neuer Kopf.';
    go.textContent = 'Zurück in die Runde';
  }
  $$('[data-breath-open]').forEach((b) => b.addEventListener('click', () => { reset(); dialog.showModal(); go.focus(); }));
  go.addEventListener('click', () => { if (finished) dialog.close(); else if (clock) reset(); else start(); });
  $('[data-breath-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', reset);
  soundButton.addEventListener('click', () => {
    sound = !sound;
    soundButton.setAttribute('aria-pressed', sound);
    soundButton.textContent = sound ? 'Ton ist an' : 'Ton ist aus';
    if (!clock) return;
    if (sound) { tone.start(); tone.follow(phase, phase.to - clock.currentTime / 1000); } else tone.stop();
  });
}

/* ---------- Updates filtern ---------- */
{
  const items = $$('.feed article'), buttons = $$('[data-filter]');
  buttons.forEach((b) => b.addEventListener('click', () => {
    buttons.forEach((o) => o.setAttribute('aria-pressed', o === b));
    const shown = items.filter((a) => !(a.hidden = b.dataset.filter !== 'alles' && a.dataset.cat !== b.dataset.filter));
    $('[data-filter-out]').textContent = `${shown.length} Beiträge`;
  }));
}
})();
