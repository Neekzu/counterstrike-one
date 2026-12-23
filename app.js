/* counterstrike.one – Kern: Kanäle, Speicher, Navigation, Hero, Kodex, Einstieg, Atem-Reset, Updates.
   Ohne Abhängigkeiten. Animiert werden nur transform und opacity. Jede Schleife rechnet mit der
   echten Zeitdifferenz (dt) und schläft, sobald sich nichts mehr bewegt. */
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

/* ---------- Werkzeug ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const still = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const usd = (n) => `${Math.round(n).toLocaleString('de-DE')} $`;
const num = (n, digits = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Rückwärts gerechnet: Schlaf, 45 Minuten Ruhe, 50 Minuten Match. */
const lastMatch = ({ up, hours }) => {
  const [h, m] = up.split(':').map(Number), clock = (t) => { t = ((t % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }, sleep = h * 60 + m - hours * 60;
  return { start: clock(sleep - 95), end: clock(sleep - 45), sleep: clock(sleep) };
};

/** rAF-Schleife mit dt in Sekunden. step() gibt false zurück, wenn sie schlafen darf. */
function loop(step) {
  let id = 0, last = 0;
  const frame = (now) => {
    const dt = clamp((now - last) / 1000, 0, .05);
    last = now;
    id = step(dt, now) === false ? 0 : requestAnimationFrame(frame);
  };
  return {
    wake() { if (!id) { last = performance.now(); id = requestAnimationFrame(frame); } },
    sleep() { cancelAnimationFrame(id); id = 0; },
  };
}

const toastBox = $('[data-toast]');
let toastTimer = 0;
function toast(text) {
  toastBox.textContent = text;
  toastBox.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('is-on'), 2600);
}
/* Eine Meldung gehört zu der Ansicht, in der sie entstanden ist. */
addEventListener('hashchange', () => { clearTimeout(toastTimer); toastBox.classList.remove('is-on'); });
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* älterer Weg darunter */ }
  const box = el('textarea', { value: text, className: 'sr' });
  document.body.append(box); box.select();
  const ok = document.execCommand('copy');
  box.remove();
  return ok;
}

/* ---------- Speicher: ein Eintrag, nur in diesem Browser ---------- */
const KEY = 'cs1.v2';
const fresh = () => ({
  done: [], notes: {}, badges: [], best: {}, runs: {}, quiz: [], audio: [], kudos: [], goal: '',
  cross: { shape: 'cross', len: 6, thick: 2, gap: 3, alpha: 255, line: 1, color: '#00FFFF', dot: false },
  sens: { dpi: 800, sens: 1.25, pad: 45 }, bed: { up: '07:00', hours: 8 },
  mate: { nick: '', role: 'Flex', map: 'mirage', vibe: 'Suche entspannte Mates', cross: '' },
  /* Plattform: angemeldetes Konto, Personen, Beiträge, Tageswerte, Grenzen */
  me: 'gast', people: {}, days: [], earned: {}, coop: { day: '', n: 0 }, vibe: { mood: 'auto', mate: false, pause: 0 },
  social: { posts: [], comments: [], likes: {}, awards: {}, helpful: {}, reviews: [], reports: [], hidden: [], rules: [] },
  guard: { packs: 3, minutes: 120, next: null, lock: 0, day: '', opened: 0, used: 0, row: 0 },
  atem: 0, seen: [],
  polls: {}, events: [], cup: { team: '', kind: 'team', checked: false, tips: {} }, cart: [], wish: [], codes: [], votes: { pick: '', keep: [] },
});
const data = fresh();
const sameKind = (a, b) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b) && b !== null;
(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {}, first = JSON.parse(localStorage.getItem('cs1.training')) || {};
    for (const source of [first, saved]) for (const k of Object.keys(data)) if (sameKind(data[k], source[k])) {
      data[k] = typeof data[k] === 'object' && !Array.isArray(data[k]) ? { ...data[k], ...source[k] } : source[k];
    }
    data.done = data.done.filter((n) => n >= 1 && n <= 5);
    data.badges = data.badges.filter((id) => cs1.BADGES.some((b) => b.id === id));
  } catch { /* Speicher gesperrt oder beschädigt: ohne Verlauf starten */ }
})();
const watchers = [];
let saveTimer = 0;
/** Vor der ersten Berührung schreibt die Seite nichts auf das Gerät. */
const touched = () => navigator.userActivation?.hasBeenActive ?? true;
const write = () => { clearTimeout(saveTimer); saveTimer = 0; if (!touched()) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* gilt dann nur für diesen Besuch */ } };
/** Merkt sich den Stand und frischt abhängige Anzeigen auf. Regler lösen das gebündelt aus. */
function save() { if (!saveTimer) saveTimer = setTimeout(write, 120); watchers.forEach((fn) => fn()); }
addEventListener('pagehide', () => { if (saveTimer > 0) write(); });
function badge(id) {
  if (data.badges.includes(id)) return;
  data.badges.push(id);
  save();
  toast(`Neues Badge: ${cs1.BADGES.find((b) => b.id === id).name}`);
  cs1.emit?.('badge', id);
}
/** Löscht alles auf dem Gerät. Nur eine laufende Selbstsperre bleibt, sonst wäre sie mit einem Klick wertlos. */
async function wipe() {
  clearTimeout(saveTimer); saveTimer = -1;
  const { lock } = data.guard, left = fresh(); left.guard.lock = lock;
  try { localStorage.removeItem(KEY); localStorage.removeItem('cs1.training'); if (lock > Date.now()) localStorage.setItem(KEY, JSON.stringify({ guard: left.guard })); } catch { /* nichts zu löschen */ }
  /* Schlüssel und Medien liegen in der IndexedDB. Erst wenn sie weg ist, lädt die Seite neu. */
  await new Promise((yes) => { setTimeout(yes, 900); try { const r = indexedDB.deleteDatabase('cs1'); r.onsuccess = r.onerror = yes; } catch { yes(); } });
  history.replaceState(null, '', location.pathname + location.search);
  location.reload();
}

/* ---------- Bereiche und Adressen ---------- */
const TITLES = {
  start: 'we are one', academy: 'Academy', warmup: 'Warmup', mental: 'Mental', community: 'Community', kodex: 'Kodex', feed: 'Feed', live: 'Live', deck: 'Deck', store: 'Store', profil: 'Profil', privat: 'Meine Daten', legal: 'Rechtliches',
  alle: 'Feed', mein: 'Dein Feed', news: 'CS2-News', reviews: 'Reviews', bilder: 'Bilder', clips: 'Clips', stream: 'Streams ohne Geschrei', events: 'Events', cup: 'cs1 Respect Cup',
  packs: 'Packs', album: 'Album', duell: 'Deck-Duell', shop: 'Punkte-Shop', merch: 'Merch', code: 'Code einlösen', voting: 'Nächster Druck', partner: 'Partner', quiz: 'Callouts und Eco', schutz: 'Cases und Zufall', grenzen: 'Eigene Grenzen',
  kaufen: 'Buy-Rechner', crosshair: 'Sens und Crosshair', maps: 'Maps', uebungen: 'Übungen', badges: 'Badges',
  reaktion: 'Reaktions-Check', aim: 'Aim-Arena', rhythmus: 'Counter-Strafe-Rhythmus', tilt: 'Tilt stoppen', toxicity: 'Umgang mit Toxicity', druck: 'Druck und Cheater-Frust', schlaf: 'Schlaf, Hände, Fokus',
  einstieg: 'TeamSpeak', mate: 'Mate-Karte', gg: 'GG verschicken', formate: 'Formate',
};
const handlers = [], navLinks = $$('.nav a'), subLinks = $$('.sub a');
let route = null;
/** fn(route) läuft bei jedem Wechsel. first(name, fn) nur beim ersten Öffnen, so bleibt der Start leicht. */
const onRoute = (fn) => { handlers.push(fn); if (route) fn(route); };
const first = (name, fn) => { let did = false; onRoute((r) => { if (!did && (r.view === name || r.panel === name)) { did = true; fn(r); } }); };

/** Aktiven Reiter in der schmalen Ansicht ins Bild holen, ohne die Seite zu bewegen. */
const center = (view) => $$(`#${view} .sub .wrap, #${view} .tabline`).forEach((row) => {
  const tab = $('[aria-current]', row);
  if (tab && row.scrollWidth > row.clientWidth) row.scrollLeft += tab.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - tab.offsetWidth) / 2;
});
cs1.center = center;
const jump = (y) => scrollTo({ top: y, behavior: 'instant' });
function render(y, focus) {
  const before = route;
  route = cs1.resolve(location.hash);
  cs1.mark(route);
  const { view, panel } = route;
  navLinks.forEach((a) => (a.hash === `#${view}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  subLinks.forEach((a) => (a.hash === `#${view}/${panel}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.title = `${TITLES[panel] || TITLES[view]} – counterstrike.one`;
  handlers.forEach((fn) => fn(route));
  center(view);
  const sub = $(`#${view} .sub`);
  if (y !== undefined) jump(y);
  else if (before?.view !== view) jump(0);
  else if (sub && before.panel !== panel) { const top = sub.getBoundingClientRect().top + scrollY - $('.bar').offsetHeight; if (scrollY > top) jump(top); }
  if (focus && before?.view !== view) { const h = $(`#${view} h1`); h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
function go(hash) {
  if (hash === location.hash) { if (hash === '#start') jump(0); return; }
  history.replaceState({ y: scrollY }, '');
  history.pushState(null, '', hash);
  render(undefined, true);
}
history.scrollRestoration = 'manual';
addEventListener('popstate', () => render(history.state?.y ?? 0));
addEventListener('pagehide', () => history.replaceState({ y: scrollY }, ''));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if ('skip' in a.dataset) { $('#inhalt').focus(); return; }
  if (a.dataset.drill) cs1.openDrill(+a.dataset.drill);
  go(a.hash);
});
{
  const toggle = $('.bar__toggle'), nav = $('#nav');
  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Schließen' : 'Menü';
  };
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => e.target.closest('a') && setOpen(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); } });
}

/* ---------- Große Formen im Seitenkopf: aus einem Pfad gestapelt, Licht wie im Hero von rechts oben ---------- */
$$('[data-relief]').forEach((svg) => {
  const d = svg.dataset.relief, layers = [];
  layers.push(`<path class="relief__shade" d="${d}" transform="translate(-15 13)"/>`);
  for (let i = 12; i > 0; i--) layers.push(`<path class="relief__side" d="${d}" transform="translate(${-i * .5} ${i * .42})"/>`);
  layers.push(`<path class="relief__top" d="${d}"/>`);
  svg.innerHTML = layers.join('');
});

/* ---------- Startseite: aktueller Stand ---------- */
{
  const live = Object.fromEntries($$('[data-live]').map((n) => [n.dataset.live, n])), rest = Object.fromEntries(Object.entries(live).map(([k, n]) => [k, n.textContent]));
  const paint = () => {
    const { best, goal, badges, done, kudos, quiz } = data;
    live.react.textContent = best.react ? `${best.react} ms` : rest.react;
    live.flick.textContent = best.flick ? `${best.flick} Treffer` : rest.flick;
    live.rhythm.textContent = best.rhythm !== undefined ? `${best.rhythm} von 10` : rest.rhythm;
    live.maps.textContent = quiz.length ? `${quiz.length} von 7 sicher` : rest.maps;
    live.goal.textContent = goal ? 'steht' : rest.goal;
    live.kudos.textContent = kudos.length ? `${kudos.length} verschickt` : rest.kudos;
    live.drills.textContent = `${done.length} von 5`;
    live.badges.textContent = `${badges.length} von 12`;
    live.bed.textContent = data.bed.set ? `${lastMatch(data.bed).start} Uhr` : rest.bed;
    $$('[data-best]').forEach((n) => { const b = best[n.dataset.best]; n.textContent = b === undefined ? '' : { react: `${b} ms`, flick: `${b} Treffer`, rhythm: `${b} von 10`, quiz: `${b} von 10` }[n.dataset.best]; });
  };
  watchers.push(paint); paint();
}

/* ---------- Hero: „Die offene Eins“ als räumlicher Körper ----------
   Läuft komplett in einem eigenen Thread (Worker + OffscreenCanvas), die Seite bleibt frei.
   Kann ein Browser das nicht, bleibt das flache SVG stehen. */
function heroWorker() {
  const FRAGMENT = `
precision highp float;
uniform vec2 uRes, uMid, uCam; uniform float uUnit, uGap; uniform vec3 uLight;
const float D = .24, WALL = -.5, BEVEL = .022, R = .1;
const vec3 NIGHT = vec3(15., 23., 42.) / 255., AMBER = vec3(245., 158., 11.) / 255., TEAL = vec3(16., 185., 129.) / 255.;
/* Licht kommt von rechts oben und wandert mit dem Zeiger. Schatten, Kanten und Glanz folgen ihm. */
#define L uLight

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
  const LAMP = [.42, .56], sun = { x: LAMP[0], y: LAMP[1], vx: 0, vy: 0, tx: LAMP[0], ty: LAMP[1] };
  let roll = 0;
  let gl, at, canvas, calm, gap, gapV = 0, spread = 0, visible = true, frameId = 0, last = 0;

  /** Feder exakt gelöst (kritisch gedämpft), dadurch gleich bei 60 und 1000 Hz. */
  const spring = (x, v, target, w, dt) => {
    const o = x - target, k = v + w * o, e = Math.exp(-w * dt);
    return [target + (o + k * dt) * e, (v - w * k * dt) * e];
  };
  const draw = () => {
    gl.uniform2f(at.uCam, cam.x, cam.y);
    gl.uniform1f(at.uGap, gap);
    const n = Math.hypot(sun.x, sun.y, .714);
    gl.uniform3f(at.uLight, sun.x / n, sun.y / n, .714 / n);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    spread *= Math.exp(-7 * dt);
    [cam.x, cam.vx] = spring(cam.x, cam.vx, cam.tx, 9, dt);
    [cam.y, cam.vy] = spring(cam.y, cam.vy, cam.ty + roll, 9, dt);
    [sun.x, sun.vx] = spring(sun.x, sun.vx, sun.tx, 7, dt);
    [sun.y, sun.vy] = spring(sun.y, sun.vy, sun.ty, 7, dt);
    [gap, gapV] = spring(gap, gapV, Math.min(spread, .2), 11, dt);
    const moving = Math.abs(cam.x - cam.tx) + Math.abs(cam.y - cam.ty - roll) + Math.abs(sun.x - sun.tx) + Math.abs(sun.y - sun.ty) + Math.abs(sun.vx) + Math.abs(sun.vy) + Math.abs(cam.vx) + Math.abs(cam.vy) + gap + Math.abs(gapV) + spread > .004;
    if (!moving) { gap = spread = 0; cam.x = cam.tx; cam.y = cam.ty + roll; sun.x = sun.tx; sun.y = sun.ty; }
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
    /* Übersetzen dauert beim ersten Besuch bis zu einer Sekunde. Der Browser macht das nebenher, gefragt wird erst,
       wenn er fertig ist. Eine frühere Frage würde die ganze Seite anhalten. */
    const side = gl.getExtension('KHR_parallel_shader_compile');
    gl.linkProgram(program);
    if (side) while (!gl.getProgramParameter(program, side.COMPLETION_STATUS_KHR)) await new Promise((yes) => setTimeout(yes, 24));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(['uRes', 'uMid', 'uCam', 'uUnit', 'uGap', 'uLight'].map((n) => [n, gl.getUniformLocation(program, n)]));
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frameId); at = null; postMessage('off'); });
    place();
    postMessage('live');
    wake();
  }
  onmessage = ({ data }) => {
    if (data.canvas) { canvas = data.canvas; calm = data.calm; gap = calm ? 0 : .5; box = data.box; start(); return; }
    if (data.box) { box = data.box; if (at) place(); }
    if ('visible' in data) visible = data.visible;
    if (data.move) { cam.tx = REST.x + data.move[0]; cam.ty = REST.y + data.move[1]; spread = Math.min(spread + data.move[2], .24); [sun.tx, sun.ty] = data.lamp || LAMP; }
    if ('roll' in data) roll = data.roll;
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
  /* Das Licht steht dort, wo der Zeiger ist, gesehen von der Mitte der Marke. */
  const lampAt = (e) => { const m = mark.getBoundingClientRect(); return [Math.max(-.75, Math.min(.75, (e.clientX - m.left - m.width / 2) / m.width * 1.1)), Math.max(-.6, Math.min(.75, -(e.clientY - m.top - m.height / 2) / m.height * 1.1 + .15))]; };
  /* Beim Scrollen dreht sich der Körper leicht mit, auch ohne Maus. */
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(hero);
  addEventListener('scroll', () => { if (near) { const r = hero.getBoundingClientRect(); worker.postMessage({ roll: Math.max(-1, Math.min(1, (r.top + r.height / 2) / innerHeight - .5)) * 1.1 }); } }, { passive: true });
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const way = px === null ? 0 : Math.hypot(e.clientX - px, e.clientY - py) * .0011;
    px = e.clientX; py = e.clientY;
    worker.postMessage({ move: [(px / innerWidth - .5) * 2.6, -(py / innerHeight - .5) * 2, way], lamp: lampAt(e) });
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { px = null; worker.postMessage({ move: [0, 0, 0] }); });
}
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
/* Die Marke liegt weiter unten auf der Startseite. Der Thread startet erst, wenn sie in die Nähe kommt. */
new IntersectionObserver((seen, watch) => { if (seen.some((e) => e.isIntersecting)) { watch.disconnect(); idle(startHero); } }, { rootMargin: '1800px 0px' }).observe($('.hero'));

/* ---------- Kodex ---------- */
$('[data-joke]').addEventListener('click', (e) => {
  const heard = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', heard);
  e.currentTarget.textContent = heard ? 'Noch mal von vorn' : 'Der zehnten Person zuhören';
  e.currentTarget.closest('.rule').classList.toggle('is-heard', heard);
  $('.faces').setAttribute('aria-label', heard ? 'Zehn Gesichter: Alle lachen.' : 'Zehn Gesichter: Neun lachen, eins nicht.');
  $('[data-joke-text]').textContent = heard ? 'Zehn von zehn. Jetzt ist er lustig.' : 'Neun von zehn reichen dafür nicht.';
});
{
  const button = $('[data-pledge]'), text = $('[data-pledge-text]');
  const paint = () => {
    const on = data.badges.includes('kodex');
    button.setAttribute('aria-pressed', on);
    button.textContent = on ? 'Du bist dabei' : 'Ich bin dabei';
    text.textContent = on ? 'Schön, dass du da bist.' : 'Klingt nach dir?';
  };
  button.addEventListener('click', () => { if (data.badges.includes('kodex')) { data.badges = data.badges.filter((b) => b !== 'kodex'); save(); } else badge('kodex'); });
  watchers.push(paint); paint();
}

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
    const link = el('a', { className: 'slots__state', href: channel.url, textContent: channel.text });
    if (channel.url.startsWith('http')) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    $(`[data-channel="${name}"] .slots__state`).replaceWith(link);
  }
}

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
    badge('breath');
    cs1.emit('atem');
    cs1.cheer('breath');
    hint.textContent = 'Neue Runde, neuer Kopf.';
    go.textContent = 'Zurück in die Runde';
  }
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-breath-open]')) return; $$('dialog[open]').forEach((d) => d.close()); reset(); dialog.showModal(); go.focus(); });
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

/* ---------- News: Filter und Suche ---------- */
first('news', () => {
  const NAMES = { patchnotes: 'Patchnotes', 'map-pool': 'Map-Pool', fairplay: 'Fairplay', basics: 'Basics' };
  const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  const outIcon = '<svg width="18" height="18" aria-hidden="true"><use href="#out"/></svg>';
  $('[data-pool]').append(...cs1.MAPS.map((m) => el('li', {}, el('a', { href: `#academy/maps/${m.id}`, textContent: m.name }))));

  const items = cs1.UPDATES.map((u) => {
    const meta = el('p', { className: 'feed__meta' }, el('span', { textContent: NAMES[u.cat] }));
    if (u.date) meta.append(el('time', { dateTime: u.date, textContent: u.date.split('-').reverse().join('.') }));
    const title = el('h3'), text = el('p'), links = el('div', { className: 'feed__links' });
    if (u.go) { const a = el('a', { href: u.go[0], textContent: u.go[1] }); if (u.go[2]) a.dataset.drill = u.go[2]; links.append(a); }
    if (u.url) { const a = el('a', { href: u.url, target: '_blank', rel: 'noopener noreferrer', textContent: u.link }); a.insertAdjacentHTML('beforeend', outIcon); links.append(a); }
    const pic = el('div', { className: 'feed__pic' }); pic.innerHTML = cs1.newsPic(u);
    return { u, title, text, node: el('article', {}, pic, meta, el('div', {}, title, text), links), find: plain(`${u.title} ${u.text} ${NAMES[u.cat]} ${u.date ? u.date.split('-').reverse().join('.') : ''}`) };
  });
  const none = el('p', { className: 'feed__none', hidden: true });
  $('[data-feed]').append(...items.map((i) => i.node), none);

  /* Fundstellen markieren. Text bleibt Text, es wird kein HTML aus der Eingabe gebaut. */
  const paintText = (node, value, words) => {
    const flat = [...value].map((c) => plain(c)).join('');
    if (!words.length || flat.length !== value.length) { node.textContent = value; return; }
    const hot = new Array(value.length).fill(false);
    for (const w of words) for (let at = flat.indexOf(w); at >= 0; at = flat.indexOf(w, at + 1)) hot.fill(true, at, at + w.length);
    node.replaceChildren();
    for (let i = 0; i < value.length;) { let j = i; while (j < value.length && hot[j] === hot[i]) j++; node.append(hot[i] ? el('mark', { textContent: value.slice(i, j) }) : value.slice(i, j)); i = j; }
  };
  const field = $('[data-search]'), buttons = $$('[data-filter]'), count = $('[data-filter-out]');
  let cat = 'alles';
  const paint = () => {
    const words = plain(field.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const i of items) {
      const on = (cat === 'alles' || i.u.cat === cat) && words.every((w) => i.find.includes(w));
      i.node.hidden = !on;
      if (on) { shown++; paintText(i.title, i.u.title, words); paintText(i.text, i.u.text, words); }
    }
    count.textContent = shown === 1 ? '1 Beitrag' : `${shown} Beiträge`;
    none.hidden = shown > 0;
    none.textContent = `Nichts gefunden zu „${field.value.trim()}“. Versuch ein kürzeres Wort oder den Filter „Alles“.`;
  };
  field.addEventListener('input', paint);
  buttons.forEach((b) => b.addEventListener('click', () => { cat = b.dataset.filter; buttons.forEach((o) => o.setAttribute('aria-pressed', o === b)); paint(); }));
  paint();
});

Object.assign(cs1, { $, $$, el, clamp, still, loop, usd, num, lastMatch, toast, copy, data, save, badge, wipe, watchers, onRoute, first, go, CHANNELS, openDrill() {} });
render(history.state?.y);
})();
