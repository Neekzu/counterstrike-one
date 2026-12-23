/* counterstrike.one – Physik: Federn, Schwerkraft und ein Licht, das dem Zeiger folgt.
   Eine einzige Schleife für alles. Jede Feder ist exakt gelöst, darum fühlt sie sich bei 60 und 1000 Hz gleich an.
   Bewegt werden nur transform, translate, rotate, scale und opacity. Ruht alles, schläft die Schleife.
   Bei „Bewegung reduzieren“ und in der Stimmung „Klarer Fokus“ bleibt alles still. Jede Funktion geht auch ohne Ziehen. */
(() => {
'use strict';
const { $, $$, el, clamp, still, loop, data, watchers, onRoute } = cs1;
const root = document.documentElement;
const calm = () => still.matches || root.dataset.mood === 'fokus';
const paintCalm = () => root.classList.toggle('fx', !calm());
paintCalm(); still.addEventListener('change', paintCalm);
new MutationObserver(paintCalm).observe(root, { attributeFilter: ['data-mood'] });

/* ---------- Kern ---------- */
const live = new Set();
const engine = loop((dt) => { for (const step of live) if (step(dt) === false) live.delete(step); return live.size > 0; });
const run = (step) => { live.add(step); engine.wake(); };

/** Gedämpfte Feder. w = Tempo (rad/s), z = Dämpfung: 1 kommt ohne Nachschwingen an, darunter federt sie. */
class Spring {
  constructor(x = 0, w = 14, z = 1) { this.x = this.to = x; this.v = 0; this.w = w; this.z = z; }
  step(dt) {
    const { w, z, v } = this, o = this.x - this.to, e = Math.exp(-z * w * dt);
    if (z >= 1) { const k = v + w * o; this.x = this.to + (o + k * dt) * e; this.v = (v - w * k * dt) * e; return this.moving; }
    const d = w * Math.sqrt(1 - z * z), c = Math.cos(d * dt), s = Math.sin(d * dt);
    this.x = this.to + e * (o * c + (v + z * w * o) / d * s);
    this.v = e * (v * c - (z * w * v + w * w * o) / d * s);
    return this.moving;
  }
  get moving() { return Math.abs(this.x - this.to) > this.eps || Math.abs(this.v) > this.eps * this.w; }
  end() { this.x = this.to; this.v = 0; }
}
Spring.prototype.eps = .04;
const fine = (s) => { s.eps = .0006; return s; };

/** Lässt ein Element aus einer Lage an seinen Platz fallen. from: { x, y, r, s, v }. Danach gelten wieder nur die CSS-Regeln. */
function fly(node, from, { w = 15, z = .62, wait = 0, base = 1 } = {}) {
  if (calm() || !node) return;
  const x = new Spring(0, w, z), y = new Spring(0, w, z), r = new Spring(0, w * .85, z * .9), s = fine(new Spring(0, w, .9)); let rest = wait;
  x.x = from.x || 0; y.x = from.y || 0; r.x = from.r || 0; s.x = (from.s || base) - base; x.v = from.vx || 0; y.v = from.vy || 0; r.v = from.vr || 0;
  const put = () => { node.style.translate = `${x.x.toFixed(2)}px ${y.x.toFixed(2)}px`; node.style.rotate = `${r.x.toFixed(3)}deg`; node.style.scale = (1 + s.x / base).toFixed(4); };
  put();
  run((dt) => {
    if (!node.isConnected) return false;
    if (rest > 0) { rest -= dt; return true; }
    const go = [x, y, r, s].map((k) => k.step(dt)).some(Boolean);
    if (go) { put(); return true; }
    node.style.translate = node.style.rotate = node.style.scale = ''; return false;
  });
}

/* ---------- Schwerkraft: ein paar Teile fallen, prallen ab und bleiben kurz liegen ---------- */
const floor = el('div', { className: 'fall' }); floor.setAttribute('aria-hidden', 'true'); document.body.append(floor);
let last = { x: innerWidth / 2, y: innerHeight * .6 };
/** Ein Körper: freier Fall ist exakt gerechnet, am Boden bleibt 42 % des Tempos. */
function drop(node, { x, y, vx, vy, r = 0, vr = 0, h = 12, life = 1.7 }) {
  if (floor.childElementCount > 40) return;
  const G = 2700; let age = 0; floor.append(node);
  const put = () => { node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${r.toFixed(1)}deg)`; };
  put();
  run((dt) => {
    const ground = innerHeight - h;
    age += dt; x += vx * dt; y += vy * dt + G / 2 * dt * dt; vy += G * dt; r += vr * dt;
    if (y > ground && vy > 0) { y = ground; vy = vy > 130 ? -vy * .42 : 0; vx *= .7; vr *= .55; if (!vy) { vx *= Math.exp(-9 * dt); vr = 0; } }
    put();
    if (age > life) node.style.opacity = Math.max(0, 1 - (age - life) / .35).toFixed(3);
    if (age > life + .35) { node.remove(); return false; }
    return true;
  });
}
/** Dank zum Anfassen: kleine Fadenkreuz-Arme springen aus der zuletzt berührten Stelle. Rein schmückend, nie bei Packs. */
function toss(n = 9, at = last) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - .5) * 1.9, v = 620 + (i * 137 % 5) * 90;
    drop(el('i', { className: `bit bit--${i % 3}` }), { x: at.x, y: at.y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, r: i * 40, vr: (i % 2 ? 1 : -1) * (240 + i * 40) });
  }
}
addEventListener('pointerdown', (e) => { last = { x: e.clientX, y: e.clientY }; }, { passive: true, capture: true });

/* Nur wenn wirklich etwas dazukommt: ein GG, eine Zusage, ein Badge, das gemeinsame Tagesziel. */
const tally = () => [data.kudos.length, data.events.length, data.badges.length];
let before = tally();
watchers.push(() => { const now = tally(); if (now.some((v, i) => v > before[i])) toss(); before = now; });
cs1.on('coop', (n) => { if (n === cs1.GOAL) toss(15, { x: innerWidth / 2, y: innerHeight * .55 }); });

/* ---------- Druck und Zug: Knöpfe geben nach und lehnen sich zum Zeiger ---------- */
const PRESS = '.btn, .filter button, .sub a, .bar__breath, .bar__me, .bell__open, .chips label, .switch button, .duel__hand button, .album__card', PULL = '.btn';
const held = new Map();
const pushed = (node) => {
  let s = held.get(node);
  if (!s) { s = { k: fine(new Spring(1, 26, .42)), x: new Spring(0, 20, .5), y: new Spring(0, 20, .5) }; held.set(node, s); }
  return s;
};
function settle(node) {
  const s = pushed(node); if (s.on) return; s.on = true;
  run((dt) => {
    const go = [s.k, s.x, s.y].map((k) => k.step(dt)).some(Boolean);
    if (go && node.isConnected) { node.style.scale = s.k.x.toFixed(4); if (s.pull) node.style.translate = `${s.x.x.toFixed(2)}px ${s.y.x.toFixed(2)}px`; return true; }
    s.on = false;
    if (s.k.to === 1 && !s.x.to && !s.y.to) { node.style.scale = ''; if (s.pull) node.style.translate = ''; held.delete(node); }
    return false;
  });
}
let down = null, pull = null, box = null;
const up = () => { if (!down) return; pushed(down).k.to = 1; settle(down); down = null; };
document.addEventListener('pointerdown', (e) => {
  const node = calm() ? null : e.target.closest(PRESS); if (!node || node.disabled || e.button) return;
  down = node; pushed(node).k.to = node.offsetWidth > 220 ? .975 : .945; settle(node);
}, { passive: true });
for (const name of ['pointerup', 'pointercancel', 'dragstart', 'blur']) addEventListener(name, up, { passive: true });
const letGo = () => { if (!pull) return; const s = pushed(pull); s.x.to = s.y.to = 0; settle(pull); pull = null; };

/* ---------- Licht: Karten in der Nähe fangen am Rand Licht, Gegenstände neigen sich, Bilder bekommen Tiefe ---------- */
const LIGHT = '.fcard, .tile, .kpi, .talk, .talks, .reviews li, .reviewform, .compose, .wishbox, .coop, .match, .cupjoin, .buy__in, .rooms, .server, .partners li, .steam, .shotline, .nextup a, .rule:not(.rule--person)';
const TILT = '.pack--turn, .foil, .album__card, .album__show button, .duel__hand button, .merch__pic, .gallery li > button, .shopgrid__view > div, .profile__card, .date__pic, .tile__face .face, .codecard';
const DEPTH = '.fcard__img > :is(img, .mapart), .talk__photo img, .talk__pic > *, .review__pic > *, .tile__shot img';
let mx = 0, my = 0, near = [], obj = null, deep = null;

const lamp = (card) => {
  let i = card.lamp;
  if (!i || i.parentNode !== card) { i = el('i', { className: 'lit' }, el('i', { className: 'lit__in' }), el('i', { className: 'lit__rim' }, el('i'))); i.setAttribute('aria-hidden', 'true'); card.prepend(i); card.lamp = i; }
  return i;
};
function shine() {
  for (const c of near) {
    const r = c.getBoundingClientRect(), dx = Math.max(r.left - mx, 0, mx - r.right), dy = Math.max(r.top - my, 0, my - r.bottom), far = Math.hypot(dx, dy);
    /* Eine Lampe entsteht erst, wenn das Licht die Karte erreicht, und nie auf Flächen, die höher als der Bildschirm sind. */
    if (far >= 220 || r.height > innerHeight * 1.2) { if (c.lamp) c.lamp.style.opacity = 0; continue; }
    const i = lamp(c); i.style.opacity = (1 - far / 220).toFixed(3);
    { const t = `translate3d(${(mx - r.left).toFixed(1)}px, ${(my - r.top).toFixed(1)}px, 0)`; i.firstChild.style.transform = t; i.lastChild.firstChild.style.transform = t; }
  }
}
/* Beim allerersten Licht übersetzt die Grafikkarte ihre Shader, das hielt die Seite bis zu 200 ms an.
   Deshalb brennt kurz nach dem Laden eine unsichtbar schwache Probelampe, solange noch nichts in Bewegung ist. */
const warm = () => {
  if (calm() || !matchMedia('(hover: hover)').matches) return;
  const probe = el('i', { className: 'warm' }); probe.setAttribute('aria-hidden', 'true'); document.body.append(probe);
  const i = lamp(probe); i.style.opacity = 1; i.firstChild.style.transform = i.lastChild.firstChild.style.transform = 'translate3d(40px, 40px, 0)';
  setTimeout(() => probe.remove(), 700);
};
(window.requestIdleCallback || setTimeout)(warm, { timeout: 400 });
const dim = () => { for (const c of near) if (c.lamp) c.lamp.style.opacity = 0; near = []; };

const poses = new WeakMap();
const posed = (node, make) => { let p = poses.get(node); if (!p) { p = make(); poses.set(node, p); } return p; };
/** Neigung mit Glanzlicht. Die Lage aus dem Stylesheet bleibt darunter erhalten. */
function tilt(node, on) {
  const p = posed(node, () => { const css = getComputedStyle(node).transform; return { a: new Spring(0, 15, .55), b: new Spring(0, 15, .55), z: new Spring(0, 15, .7), css: css === 'none' ? '' : css, w: node.offsetWidth }; });
  if (on) {
    const r = p.box, u = clamp((mx - r.left) / r.width, 0, 1) - .5, v = clamp((my - r.top) / r.height, 0, 1) - .5, amp = clamp(3400 / r.width, 5, 20);
    p.a.to = -v * amp; p.b.to = u * amp; p.z.to = 18; p.gx = u; p.gy = v;
  } else { p.a.to = p.b.to = p.z.to = 0; p.gx = 0; p.gy = -.8; }
  if (p.on) return; p.on = true;
  const glare = $(':scope > .glare > i, .pack__front > .glare > i', node);
  run((dt) => {
    const go = [p.a, p.b, p.z].map((s) => s.step(dt)).some(Boolean);
    if (go && node.isConnected) {
      node.style.transform = `perspective(900px) translateZ(${p.z.x.toFixed(2)}px) rotateX(${p.a.x.toFixed(3)}deg) rotateY(${p.b.x.toFixed(3)}deg) ${p.css}`;
      if (glare) glare.style.transform = `translate3d(${(p.b.x * 3.4).toFixed(2)}%, ${(-p.a.x * 3.4).toFixed(2)}%, 0)`;
      return true;
    }
    p.on = false; if (!p.z.to) { node.style.transform = ''; poses.delete(node); }
    return false;
  });
}
/** Das Foto liegt hinter dem Rahmen und wandert gegen den Zeiger. Der Text bleibt dabei unbewegt und scharf. */
function sink(node, on) {
  const p = posed(node, () => ({ x: new Spring(0, 11), y: new Spring(0, 11), s: fine(new Spring(1, 11)) }));
  if (on) { const r = p.box; p.x.to = -(clamp((mx - r.left) / r.width, 0, 1) - .5) * 16; p.y.to = -(clamp((my - r.top) / r.height, 0, 1) - .5) * 12; p.s.to = 1.05; } else { p.x.to = p.y.to = 0; p.s.to = 1; }
  if (p.on) return; p.on = true;
  run((dt) => {
    const go = [p.x, p.y, p.s].map((s) => s.step(dt)).some(Boolean);
    if (go && node.isConnected) { node.style.transform = `translate3d(${p.x.x.toFixed(2)}px, ${p.y.x.toFixed(2)}px, 0) scale(${p.s.x.toFixed(4)})`; return true; }
    p.on = false; if (p.s.to === 1) { node.style.transform = ''; poses.delete(node); }
    return false;
  });
}
const hold = (node, was, act) => {
  if (node === was) return was;
  if (was) act(was, false);
  if (node) { const r = node.getBoundingClientRect(); act(node, false); poses.get(node).box = { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height }; poses.get(node).page = true; }
  return node;
};
/* Zeiger je Bild nur einmal auswerten, egal wie oft die Maus meldet. */
let fresh = false, over = null;
const look = () => {
  fresh = false;
  if (near.length) shine();
  for (const [node, act] of [[obj, tilt], [deep, sink]]) if (node) {
    const p = poses.get(node); if (!p?.box) continue;
    const b = p.box; p.box = { left: b.left - scrollX, top: b.top - scrollY, width: b.width, height: b.height }; act(node, true); p.box = b;
  }
  if (pull && box) { const s = pushed(pull); s.pull = true; s.x.to = clamp((mx + scrollX - box.x) * .16, -6, 6); s.y.to = clamp((my + scrollY - box.y) * .2, -5, 5); settle(pull); }
  for (const s of scenes) s.aim();
  return false;
};
const glance = () => { if (!fresh) { fresh = true; run(look); } };
/* Beim Scrollen läuft die Seite unter dem Zeiger durch. Neue Lampen und Neigungen warten, bis sie wieder steht. */
let rolling = 0, waits = false;
addEventListener('scroll', () => { rolling = performance.now(); }, { passive: true });
const later = () => { const rest = 110 - (performance.now() - rolling); if (rest > 0) { setTimeout(later, rest); return; } waits = false; if (over?.isConnected) enter(over); glance(); };
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch' || calm()) return;
  over = e.target;
  if (performance.now() - rolling < 110) { if (!waits) { waits = true; if (near.length) dim(); setTimeout(later, 110); } return; }
  enter(over);
}, { passive: true });
function enter(over) {
  if (calm()) return;
  const t = over.closest ? over : null; if (!t || t.closest('dialog, .arcade, .trainer__stage')) { obj = hold(null, obj, tilt); deep = hold(null, deep, sink); letGo(); return; }
  const card = t.closest(LIGHT);
  if (card) {
    const group = card.parentElement.closest('ul, ol, .fcards, .mag__grid, .today__grid, .posts, [data-posts]') || card.parentElement, set = $$(LIGHT, group).filter((c) => !c.parentElement.closest(LIGHT)).slice(0, 14);
    if (!set.includes(card)) set.push(card);
    for (const c of near) if (!set.includes(c) && c.lamp) c.lamp.style.opacity = 0;
    near = set;
  }
  const thing = t.closest(TILT); obj = hold(thing && !thing.classList.contains('is-held') ? thing : null, obj, tilt);
  const frame = t.closest('.fcard, .talk__photo, .talk__pic, .review__pic, .tile--talk'); deep = hold(frame && $(DEPTH, frame), deep, sink);
  const b = t.closest(PULL); if (b !== pull) { letGo(); if (b && !b.disabled) { const r = b.getBoundingClientRect(); pull = b; box = { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }; } }
}
document.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; glance(); }, { passive: true });
root.addEventListener('pointerleave', () => { dim(); obj = hold(null, obj, tilt); deep = hold(null, deep, sink); letGo(); for (const s of scenes) s.home(); });

/* ---------- Titelfotos: Der Zeiger leuchtet das Foto an seiner Stelle auf ----------
   Eine hellere Fassung desselben Bilds liegt deckungsgleich dahinter und ist nur im weichen Lichtkegel zu sehen.
   Kegel und Bild fahren gegeneinander, das kostet nur Compositing. Der dunkle Verlauf unter dem Text bleibt darüber. */
const scenes = [];
function relight(view) {
  const scene = $(`#${view} [data-scene]`); if (!scene || scene.lamp || calm()) return;
  const img = $('img', scene), R = 340, HOME = { cover: [.86, .6], head: [.72, .42] }[scene.dataset.scene];
  const copy = img.cloneNode(); copy.alt = ''; copy.removeAttribute('fetchpriority'); copy.loading = 'eager';
  const cone = el('div', { className: 'cone' }, copy); cone.setAttribute('aria-hidden', 'true');
  const x = new Spring(0, 9), y = new Spring(0, 9); let w = 0, h = 0, ox = 0, oy = 0, awake = false, top = 0, left = 0;
  const put = () => { cone.style.transform = `translate3d(${(x.x - R).toFixed(1)}px, ${(y.x - R).toFixed(1)}px, 0)`; copy.style.transform = `translate3d(${(R - x.x + ox).toFixed(1)}px, ${(R - y.x + oy).toFixed(1)}px, 0)`; };
  const go = () => { if (awake) return; awake = true; run((dt) => { const on = [x.step(dt), y.step(dt)].some(Boolean); put(); awake = on; return on; }); };
  const home = () => { x.to = w * HOME[0]; y.to = h * HOME[1] + scrollY * .3; go(); };
  const measure = () => {
    if (!scene.offsetWidth) return; w = scene.offsetWidth; h = scene.offsetHeight; ox = img.offsetLeft; oy = img.offsetTop;
    copy.style.width = `${img.offsetWidth}px`; copy.style.height = `${img.offsetHeight}px`;
    const r = scene.parentElement.getBoundingClientRect(); top = r.top + scrollY; left = r.left + scene.offsetLeft;
    if (!w || (!x.x && !y.x)) { x.x = w * HOME[0]; y.x = h * HOME[1]; } put(); home();
  };
  scene.append(cone); scene.lamp = cone;
  new ResizeObserver(measure).observe(scene); measure();
  scenes.push({ view, home, aim() { if (root.dataset.view !== view) return; const px = mx - left, py = my + scrollY - top; if (py < -40 || py > h + 60 || scrollY > h + top) return home(); x.to = px; y.to = innerWidth < 761 ? Math.min(py, h * .3) : py; go(); }  /* schmal steht der Text im unteren Teil des Fotos */, scroll() { if (root.dataset.view === view && scrollY < h + top + 200 && (!over || !scene.parentElement.contains(over))) home(); } });
}
addEventListener('scroll', () => { for (const s of scenes) s.scroll(); if (near.length || obj || deep) glance(); }, { passive: true });

/* ---------- Bereichswechsel: Kopf und Inhalt setzen sich, der Strich in der Navigation wandert mit ---------- */
const GLIDE = 'linear(0, .012 1.6%, .05 3.4%, .231 8.3%, .69 18.4%, .878 23.6%, .993 28.9%, 1.03 32.7%, 1.045 36.9%, 1.043 42%, 1.012 56.3%, .999 68%, 1)';
const play = (node, frames, options) => { try { node?.animate(frames, options); } catch { /* sehr alter Browser: Ansicht steht sofort */ } };
let link = $('.nav a[aria-current]'), shown = '';
onRoute((r) => {
  dim(); obj = deep = null; letGo();
  const now = $('.nav a[aria-current]'), first = !shown, view = r.view !== shown.split('/')[0]; shown = `${r.view}/${r.panel}`;
  requestAnimationFrame(() => relight(r.view));
  if (first || calm()) { link = now; return; }
  if (now && link && now !== link && now.offsetWidth && innerWidth > 1239) { const dx = link.offsetLeft - now.offsetLeft; play(now, [{ transform: `translateX(${dx}px) scaleX(${(link.offsetWidth / now.offsetWidth).toFixed(3)})` }, { transform: 'none' }], { duration: 620, easing: GLIDE, pseudoElement: '::after' }); }
  if (now) link = now;
  const area = $(`#${r.view}`);
  if (view) { play($('.head__in, .head > .wrap, .cover__copy', area), [{ transform: 'translateY(22px)' }, { transform: 'none' }], { duration: 640, easing: GLIDE }); play($('[data-scene] img', area), [{ transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16, 1, .3, 1)' }); }
  if (r.panel) play($(`#p-${r.panel}`), [{ transform: `translateY(${view ? 34 : 16}px)` }, { transform: 'none' }], { duration: view ? 700 : 480, easing: GLIDE });
});

/* ---------- Am Ende jedes Bereichs: ein klares Ende und eine Tür weiter ---------- */
{
  const DAY = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], day = () => new Date().getDay();
  const NEXT = {
    feed: ['live', 'Live', 'freunde-sofa', () => { const e = [...cs1.EVENTS].sort((a, b) => (a.day - day() + 7) % 7 - (b.day - day() + 7) % 7)[0]; return `${e.day === day() ? 'Heute' : DAY[e.day]}, ${e.time} Uhr: ${e.title}. Beispieltermin.`; }],
    live: ['academy', 'Academy', 'haende-maus', () => (data.done.length ? `${data.done.length} von 5 Übungen hast du schon.` : 'Fünf kurze Übungen für deine ersten Matches.')],
    academy: ['warmup', 'Warmup', 'hero-setup', () => (data.best.react ? `Deine beste Reaktion: ${data.best.react} ms.` : 'Fünf Runden Reaktion, dann sind die Hände wach.')],
    warmup: ['deck', 'Deck', 'desk-topdown', () => `${Object.keys(cs1.me().cards).length} von 24 Karten liegen in deinem Album.`],
    deck: ['mental', 'Mental', 'fenster-atmen', () => 'Eine Minute atmen. Danach spielt es sich leichter.'],
    mental: ['community', 'Community', 'lan-abend', () => 'Niemand muss allein queuen. TeamSpeak ist offen für Gäste.'],
    community: ['store', 'Store', 'headset-wasser', () => 'Stimm ab, was als Nächstes gedruckt wird.'],
    store: ['start', 'Start', 'post-zuruecklehnen', () => 'Das war die Runde. Einmal zurück zum Anfang.'],
  };
  for (const [view, [to, name, pic, text]] of Object.entries(NEXT)) {
    const line = el('span', { className: 'nextup__text' }), a = el('a', { href: `#${to}` });
    a.innerHTML = `<span class="nextup__pic">${cs1.photo(pic, { alt: '' })}</span><span class="nextup__in"><small>Hier ist Schluss. Nebenan:</small><strong>${name}<svg class="i" width="30" height="30" aria-hidden="true"><use href="#i-next"/></svg></strong></span>`;
    a.lastElementChild.append(line); $(`#${view}`).append(el('aside', { className: 'nextup' }, a)); $(`#${view} > .nextup`).setAttribute('aria-label', 'Weiter');
    const say = () => { if (root.dataset.view === view) line.textContent = text(); };
    onRoute(say); cs1.on('me', say); document.addEventListener('DOMContentLoaded', say);
  }
}

Object.assign(cs1, { Spring, fly, toss, drop, run, calm, fineSpring: fine });
})();
