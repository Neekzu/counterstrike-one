/* counterstrike.one – Deck: 24 gezeichnete Karten, Packs, Album, Duell, Punkte-Shop.
   Karten sind reines SVG und reagieren auf Uhrzeit, Teamabend, Cup und Tagesziel.
   Packs gibt es nur für erspielte Punkte. Es gibt keinen Weg, dafür Geld auszugeben. */
(() => {
'use strict';
const { $, $$, el, clamp, toast, data, save, first, onRoute, esc, me, today, Spring, fly, drop, run, calm } = cs1;

const TACTIC = 'Taktik', MENTAL = 'Mental', COMMUNITY = 'Community', LEGEND = 'Legende';
const BASE = 'basis', RARE = 'selten', LEGENDARY = 'legende';
/* v = [Fokus, Teamplay, Ruhe] */
cs1.CARDS = [
  { id: 'smoke', name: 'Erste Smoke', cat: TACTIC, rar: BASE, v: [5, 6, 3], d: 'M28 70a17 17 0 1 1 4-33 21 21 0 0 1 40 3 15 15 0 1 1 0 30z', text: 'Sie sitzt. Beim dritten Versuch.' },
  { id: 'trade', name: 'Trade', cat: TACTIC, rar: BASE, v: [6, 7, 2], d: 'M36 50a18 18 0 1 0-.1 0M64 74a18 18 0 1 0-.1 0', text: 'Einer geht vor, einer passt auf ihn auf.' },
  { id: 'winkel', name: 'Winkel halten', cat: TACTIC, rar: BASE, v: [8, 3, 4], d: 'M20 82V20M20 82h62M20 82 66 36', text: 'Nichts passiert. Genau das ist der Job.' },
  { id: 'rotation', name: 'Rotation', cat: TACTIC, rar: BASE, v: [5, 7, 4], d: 'M80 50a30 30 0 1 1-10-22M72 10v20H52', text: 'Einer reicht. Der Rest bleibt stehen.' },
  { id: 'eco', name: 'Eco zusammen', cat: TACTIC, rar: BASE, v: [3, 8, 4], d: 'M18 74h.1M34 74h.1M50 74h.1M66 74h.1M82 74h.1M18 40l32-20 32 20', w: 15, text: 'Fünf Pistolen, ein Spot, viel Gelächter.' },
  { id: 'default', name: 'Default', cat: TACTIC, rar: RARE, v: [7, 7, 6], d: 'M50 50V16M50 50 20 76M50 50l30 26', text: 'Erst schauen, dann laufen.' },
  { id: 'retake', name: 'Retake', cat: TACTIC, rar: RARE, v: [7, 8, 5], d: 'M12 26l26 22M88 26 62 48M50 90V62M50 40h.1', text: 'Fünf Sekunden warten, dann alle.' },
  { id: 'fake', name: 'Fake', cat: TACTIC, rar: RARE, v: [8, 6, 5], d: 'M16 80C16 40 44 50 44 18M44 18 28 32M44 18l16 14M84 84C84 62 70 60 66 52', text: 'Laut auf A, leise auf B.' },
  { id: 'atmen', name: 'Tief atmen', cat: MENTAL, rar: BASE, v: [4, 2, 9], d: 'M50 20a30 30 0 1 0 .1 0M50 40a10 10 0 1 0 .1 0', text: 'Vier ein, vier halten, sechs aus.' },
  { id: 'reset', name: 'Reset', cat: MENTAL, rar: BASE, v: [5, 3, 7], d: 'M22 50a28 28 0 1 0 10-22M30 10v20h20', text: 'Neue Runde, neuer Kopf.' },
  { id: 'nacht', name: 'Nachtruhe', cat: MENTAL, rar: BASE, v: [3, 2, 10], d: 'M74 62A34 34 0 1 1 42 18a27 27 0 0 0 32 44z', text: 'Das Bett gewinnt immer 13:0.' },
  { id: 'fokus', name: 'Fokus', cat: MENTAL, rar: BASE, v: [9, 2, 4], d: 'M14 34V14h20M66 14h20v20M86 66v20H66M34 86H14V66M50 50h.1', text: 'Handy weg. Ja, auch das zweite.' },
  { id: 'mute', name: 'Mute-Taste', cat: MENTAL, rar: RARE, v: [7, 4, 9], d: 'M16 40v20h16l20 18V22L32 40zM68 40l20 20M88 40 68 60', text: 'Die stärkste Taste auf der Tastatur.' },
  { id: 'erste', name: 'Erste Runde weg', cat: MENTAL, rar: RARE, v: [6, 7, 8], d: 'M14 84h22V62h22V40h22V18h8', text: 'Es sind noch zwölf andere da.' },
  { id: 'ohrwurm', name: 'Ohrwurm', cat: COMMUNITY, rar: BASE, v: [2, 7, 6], d: 'M8 54c10-26 24-26 32 0s22 26 32 0 14-20 20-14', text: 'Ist nichts Schlechtes. Summ mit.' },
  { id: 'lachen', name: 'Zehntes Lachen', cat: COMMUNITY, rar: BASE, v: [2, 9, 5], d: 'M26 34v6M74 34v6M16 56c10 30 58 30 68 0', text: 'Jetzt lachen wirklich alle.' },
  { id: 'abend', name: 'Teamabend', cat: COMMUNITY, rar: BASE, v: [3, 9, 4], d: 'M18 68a32 32 0 0 1 64 0M8 84h84M50 14v8M20 28l6 6M80 28l-6 6', text: 'Wer bringt die Chips mit?' },
  { id: 'klopfen', name: 'Anklopfen', cat: COMMUNITY, rar: BASE, v: [4, 6, 6], d: 'M26 88V14h48v74M14 88h72M62 52h.1', text: 'Erst fragen, dann reinkommen.' },
  { id: 'ruhig', name: 'Ruhiger Callout', cat: COMMUNITY, rar: RARE, v: [7, 9, 7], d: 'M14 18h72v46H48L30 82V64H14zM34 41h32', text: 'Zwei Worte, fünf Leute wissen Bescheid.' },
  { id: 'willkommen', name: 'Willkommen', cat: COMMUNITY, rar: RARE, v: [5, 10, 7], d: 'M14 50h50M46 30l20 20-20 20M66 14h20v72H66', text: 'Setz dich. Wir haben noch Platz.' },
  { id: 'eins', name: 'Die offene Eins', cat: LEGEND, rar: LEGENDARY, v: [9, 9, 9], d: 'M38 22 52 12v26M52 62v26M12 50h26M66 50h22', text: 'Die Mitte bleibt frei. Für dich.' },
  { id: 'seit', name: 'Seit 2015', cat: LEGEND, rar: LEGENDARY, v: [7, 10, 9], d: 'M50 14v72M50 40 22 22M50 40l28-18M50 66 28 52M50 66l22-14', text: 'Klein gestartet, zu Hause geblieben.' },
  { id: 'clutch', name: 'Clutch in Ruhe', cat: LEGEND, rar: LEGENDARY, v: [10, 6, 10], d: 'M50 88V46M50 46h.1M16 20h.1M36 14h.1M64 14h.1M84 20h.1', w: 17, text: 'Eins gegen vier. Keiner redet rein.' },
  { id: 'one', name: 'We are one', cat: LEGEND, rar: LEGENDARY, v: [8, 10, 8], d: 'M50 50 50 20M50 50l28-10M50 50l18 26M50 50 32 76M50 50 22 40', text: 'Fünf Wege, ein Punkt.' },
];
const card = (id) => cs1.CARDS.find((c) => c.id === id), VALUES = ['Fokus', 'Teamplay', 'Ruhe'], RARITY = { basis: 'Basis', selten: 'Selten', legende: 'Legende' }, ODDS = { basis: 75, selten: 20, legende: 5 }, DUST = { basis: 10, selten: 25, legende: 60 }, CRAFT = { basis: 40, selten: 100, legende: 240 }, PRICE = 100;
cs1.card = card;

/* ---------- Live-Status ---------- */
const night = () => { const h = cs1.hour(); return h >= 22 || h < 6; };
/** Was gerade auf der Karte passiert: [Text, Wert-Bonus]. */
function state(c) {
  if (c.id === 'nacht' && night()) return ['Es ist Nacht', [0, 0, 2]];
  if (c.id === 'atmen' && data.earned.day === today() && data.earned.breath) return ['Heute geatmet', [1, 0, 0]];
  if (c.id === 'abend' && data.events.length) return [`${data.events.length}-mal dabei`, [0, 1, 0]];
  if (c.id === 'lachen' && cs1.coop().n >= cs1.GOAL) return ['Tagesziel geschafft', [0, 1, 1]];
  if (c.id === 'clutch' && data.cup.checked) return ['Im Cup eingecheckt', [0, 1, 0]];
  if (c.id === 'default' && data.quiz.length) return [`${data.quiz.length} Maps sicher`, [data.quiz.length > 3 ? 1 : 0, 0, 0]];
  if (c.id === 'eins') return [`${data.badges.length} Badges`, [0, 0, 0]];
  if (c.id === 'willkommen' && me().follows.length) return [`Du folgst ${me().follows.length}`, [0, 0, 0]];
  return null;
}
const values = (c) => { const s = state(c); return c.v.map((n, i) => n + (s ? s[1][i] : 0)); };
/* Farben je Gruppe: Bild und Fläche. Eine Karte hat immer genau einen Akzent. */
const LOOK = { [TACTIC]: { bg: '#1B2745', glow: '#F59E0B', shape: ['#F59E0B', '#7A4E08'], ink: '#F1F5FB', soft: '#B0BDD2', chip: '#F59E0B' }, [MENTAL]: { bg: '#1B2745', glow: '#10B981', shape: ['#10B981', '#0A6B4E'], ink: '#F1F5FB', soft: '#B0BDD2', chip: '#10B981' }, [COMMUNITY]: { bg: '#10B981', glow: '#5CE0B2', shape: ['#0F172A', '#0A6B4E'], ink: '#0F172A', soft: '#0B3B2E', chip: '#0F172A' }, [LEGEND]: { bg: '#F59E0B', glow: '#FFD27A', shape: ['#0F172A', '#8F5A06'], ink: '#0F172A', soft: '#5A3604', chip: '#0F172A' } };
function look(c) { const l = LOOK[c.cat]; return night() && (c.cat === MENTAL || c.cat === TACTIC) ? { ...l, bg: '#0E1630' } : l; }
let seq = 0;
/** Kartenbild als eigenständiges SVG. own = false: fremde Sammlung, also ohne den eigenen Live-Status. */
cs1.cardFace = (id, own = true) => {
  const c = card(id), l = look(c), s = own ? state(c) : null, v = own ? values(c) : c.v, u = `k${++seq}`, size = c.name.length > 13 ? 31 : c.name.length > 11 ? 34 : 42;
  const rim = c.rar === RARE ? `<rect x="11" y="11" width="278" height="398" rx="20" fill="none" stroke="${l.chip}" stroke-width="4"/>` : c.rar === LEGENDARY ? `<path d="M100 11H31a20 20 0 0 0-20 20v358a20 20 0 0 0 20 20h238a20 20 0 0 0 20-20V31a20 20 0 0 0-20-20h-69" fill="none" stroke="${l.chip}" stroke-width="5" stroke-linecap="round"/>` : '';
  const stars = night() ? '<g fill="#fff" opacity=".7"><circle cx="46" cy="60" r="2"/><circle cx="252" cy="96" r="2.500"/><circle cx="222" cy="38" r="1.800"/><circle cx="70" cy="196" r="2"/><circle cx="264" cy="206" r="1.800"/></g>' : '';
  return `<svg class="face" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420" role="img" aria-label="${esc(c.name)}, ${c.cat}, ${RARITY[c.rar]}: ${VALUES.map((n, i) => `${n} ${v[i]}`).join(', ')}"><defs><radialGradient id="${u}" cx="1" cy="0" r="1"><stop offset="0" stop-color="${l.glow}" stop-opacity="${c.cat === COMMUNITY || c.cat === LEGEND ? .9 : .5}"/><stop offset=".8" stop-color="${l.glow}" stop-opacity="0"/></radialGradient></defs><rect width="300" height="420" rx="26" fill="${l.bg}"/><rect width="300" height="420" rx="26" fill="url(#${u})"/>${stars}<g transform="translate(58 42) scale(1.9)">${cs1.solid(c.d, c.w || 12, l.shape, 12)}</g>${rim}
<g font-family="Chakra Petch, sans-serif" font-weight="700"><text x="28" y="290" font-size="${size}" fill="${l.ink}">${esc(c.name)}</text><text x="28" y="318" font-size="18" fill="${l.soft}">${s ? esc(s[0]) : c.cat}</text>${v.map((n, i) => `<text x="${28 + i * 86}" y="386" font-size="36" fill="${l.ink}">${n}</text>`).join('')}</g><g font-family="Inter, sans-serif" font-size="14" font-weight="600" fill="${l.soft}">${VALUES.map((n, i) => `<text x="${28 + i * 86}" y="350">${n}</text>`).join('')}</g></svg>`;
};
/** Kleine Fassung für die Player Card, 86 mal 120. */
cs1.miniCard = (id) => { const c = card(id); if (!c) return ''; const l = LOOK[c.cat]; return `<rect x="-4" y="5" width="86" height="120" rx="13" fill="#070C19"/><rect width="86" height="120" rx="13" fill="${l.bg === '#1B2745' ? '#24325A' : l.bg}"/><g transform="translate(16 30) scale(.56)">${cs1.solid(c.d, c.w || 13, l.shape, 8)}</g>`; };
const BACK = `<svg class="face" viewBox="0 0 300 420" aria-hidden="true"><rect width="300" height="420" rx="26" fill="#22304F"/><rect x="14" y="14" width="272" height="392" rx="18" fill="none" stroke="#3A4B78" stroke-width="4"/><g transform="translate(75 135) scale(1.5)">${cs1.solid('M38 22 52 12v26M52 62v26M12 50h26M66 50h22', 11, ['#4A5D91', '#141D36'], 10)}</g></svg>`;

/** Glanzlicht auf der Karte. Seltene schillern erst, wenn sie offen liegen. Vorher sieht jede Karte gleich aus. */
const glare = (id) => `<i class="glare${id && card(id).rar !== BASE ? ' glare--foil' : ''}" aria-hidden="true"><i></i></i>`;
/* Verpackung: Körper und Abreißstreifen sind zwei Teile derselben Zeichnung. */
const TEETH = (y, dir) => Array.from({ length: 21 }, (_, i) => `${i ? 'L' : 'M'}${i * 15} ${y + (i % 2 ? 7 * dir : 0)}`).join('');
const FOIL = `<defs><linearGradient id="foil" x1="0" x2="1"><stop offset="0" stop-color="#1A2648"/><stop offset=".22" stop-color="#33467F"/><stop offset=".5" stop-color="#223163"/><stop offset=".8" stop-color="#3A4F8E"/><stop offset="1" stop-color="#182343"/></linearGradient><linearGradient id="foil-a" x1="0" x2="1"><stop offset="0" stop-color="#C97B05"/><stop offset=".25" stop-color="#FFC357"/><stop offset=".6" stop-color="#F59E0B"/><stop offset="1" stop-color="#B96F04"/></linearGradient></defs>`;
const SEAM = (y) => Array.from({ length: 30 }, (_, i) => `M${5 + i * 10} ${y}v20`).join('');
const FOIL_TOP = `<svg viewBox="0 0 300 74" aria-hidden="true">${FOIL}<path d="${TEETH(7, -1)}V74H0z" fill="url(#foil)"/><path d="${SEAM(12)}" stroke="#0F1935" stroke-opacity=".5" stroke-width="3"/><path d="M0 73h300" stroke="#8FA3DA" stroke-width="2" stroke-dasharray="9 7"/><path d="M22 54h34M46 45l10 9-10 9" fill="none" stroke="#FFC357" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FOIL_BODY = `<svg viewBox="0 74 300 356" aria-hidden="true"><path d="M0 74h300v349${TEETH(423, 1).split('L').reverse().map((p) => `L${p.replace('M', '')}`).join('')}z" fill="url(#foil)"/><path d="${SEAM(396)}" stroke="#0F1935" stroke-opacity=".5" stroke-width="3"/><path d="M0 292h300v66H0z" fill="url(#foil-a)"/><text x="150" y="335" text-anchor="middle" font-family="Chakra Petch, sans-serif" font-weight="700" font-size="30" fill="#0F172A">Drei Karten</text><g transform="translate(72 96) scale(1.56)">${cs1.solid('M38 22 52 12v26M52 62v26M12 50h26M66 50h22', 11, ['#F1F5FB', '#0D1631'], 11)}</g></svg>`;

/* ---------- Sammlung ---------- */
const owned = () => cs1.CARDS.filter((c) => me().cards[c.id]).length;
function draw(not = []) {
  const roll = crypto.getRandomValues(new Uint32Array(2)), p = roll[0] / 2 ** 32 * 100, rar = p < ODDS.legende ? LEGENDARY : p < ODDS.legende + ODDS.selten ? RARE : BASE, pool = cs1.CARDS.filter((c) => c.rar === rar && !not.includes(c));
  return pool[roll[1] % pool.length];
}
/** Doppelte Karten werden sofort zu Staub. */
function give(c) { const p = me(), had = Boolean(p.cards[c.id]); if (had) p.dust += DUST[c.rar]; else p.cards[c.id] = 1; return !had; }
if (cs1.me() && !Object.keys(me().cards).length) { for (const id of ['smoke', 'atmen', 'ohrwurm']) me().cards[id] = 1; save(); }
cs1.on('me', () => { if (!Object.keys(me().cards).length) { for (const id of ['smoke', 'atmen', 'ohrwurm']) me().cards[id] = 1; save(); } });

/* ---------- Packs ---------- */
first('packs', () => {
  const table = $('[data-pack-table]'), free = $('[data-pack-free]'), buy = $('[data-pack-buy]'), note = $('[data-pack-note]'), odds = $('[data-odds]');
  let last = 0, busy = false;
  odds.innerHTML = Object.entries(ODDS).map(([k, n]) => { const count = cs1.CARDS.filter((c) => c.rar === k).length; return `<div><dt>${RARITY[k]}</dt><dd>${n} %</dd><i aria-hidden="true"><em style="transform:scaleX(${n / 100})"></em></i><p>${count} Karten. Jede einzelne: ${(n / count).toLocaleString('de-DE', { maximumFractionDigits: 2 })} % je Karte. Doppelt gibt ${DUST[k]} Staub.</p></div>`; }).join('');
  /* Das geschlossene Pack: ziehen, wackeln lassen, Streifen aufreißen. Der Knopf daneben kann dasselbe. */
  const lay = () => {
    table.classList.add('is-closed');
    table.innerHTML = `<div><div class="foil" data-foil aria-hidden="true"><div class="foil__body">${FOIL_BODY}</div><div class="foil__top" data-strip>${FOIL_TOP}</div>${glare()}</div><p class="foil__hint" data-foil-hint></p></div>`;
    grab($('[data-foil]', table)); hint();
  };
  const hint = () => { const h = $('[data-foil-hint]', table); if (h) h.textContent = me().pack === today() || cs1.blocked('pack') ? 'Für heute reicht das Gratis-Pack. Anfassen darfst du trotzdem.' : 'Zieh den Streifen nach rechts auf.'; };
  function grab(foil) {
    const strip = $('[data-strip]', foil), x = new Spring(0, 13, .42), y = new Spring(0, 13, .42), r = new Spring(0, 11, .34), tear = new Spring(0, 18, .5); let from = null, awake = false;
    const put = () => { foil.style.translate = `${x.x.toFixed(1)}px ${y.x.toFixed(1)}px`; foil.style.rotate = `${r.x.toFixed(2)}deg`; const t = clamp(tear.x, 0, 170); strip.style.transform = t > .3 ? `translate(${(t * .1).toFixed(1)}px, ${(-t * .16).toFixed(1)}px) rotate(${(-t * .13).toFixed(2)}deg)` : ''; };
    const go = () => { if (awake) return; awake = true; run((dt) => { const on = [x, y, r, tear].map((s) => s.step(dt)).some(Boolean); if (foil.isConnected) put(); awake = on && foil.isConnected; if (!awake && !from) foil.style.translate = foil.style.rotate = ''; return awake; }); };
    foil.addEventListener('pointerdown', (e) => { if (calm() || e.button) return; const rip = strip.contains(e.target); if (!rip && e.pointerType === 'touch') return; from = { x: e.clientX, y: e.clientY, rip, px: e.clientX, t: e.timeStamp }; foil.setPointerCapture(e.pointerId); foil.classList.add('is-held'); });
    foil.addEventListener('pointermove', (e) => {
      if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y, dt = Math.max(1, e.timeStamp - from.t);
      if (from.rip) { tear.to = tear.x = Math.max(0, dx); if (dx > foil.offsetWidth * .62) { from = null; foil.classList.remove('is-held'); if (!open('free')) { tear.to = 0; note.textContent = cs1.blocked('pack') || `Dein Gratis-Pack für heute ist offen. Ein weiteres kostet ${PRICE} Punkte, das geht nur über den Knopf.`; } } }
      else { x.to = dx * .55; y.to = dy * .55; r.to = clamp((e.clientX - from.px) / dt * 14, -16, 16); }
      if (from) { from.px = e.clientX; from.t = e.timeStamp; } go();
    });
    const off = () => { from = null; foil.classList.remove('is-held'); x.to = y.to = r.to = tear.to = 0; go(); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) foil.addEventListener(n, off);
  }
  /** Karte umdrehen: Klick, Taste oder mit dem Finger herumziehen. Die Drehung behält ihren Schwung. */
  function turn(b, flip) {
    const inner = $('.pack__in', b), a = new Spring(0, 13, .56); let from = null, awake = false, moved = false;
    const put = () => { inner.style.transform = `translateZ(${(Math.abs(Math.sin(a.x * Math.PI / 180)) * 70).toFixed(1)}px) rotateY(${a.x.toFixed(2)}deg)`; };
    const go = () => { if (awake) return; awake = true; run((dt) => { const on = a.step(dt) && b.isConnected; if (on) put(); else if (!from) inner.style.transform = ''; awake = on; return on; }); };
    const show = (to) => { if (!flip()) return; if (calm()) { inner.style.transform = ''; return; } a.to = to; go(); };
    b.addEventListener('click', () => { if (moved) { moved = false; return; } if (!b.classList.contains('is-open')) show(180); });
    b.addEventListener('pointerdown', (e) => { moved = false; if (calm() || e.button || b.classList.contains('is-open')) return; from = { x: e.clientX, id: e.pointerId, px: e.clientX, t: e.timeStamp, v: 0 }; });
    b.addEventListener('pointermove', (e) => {
      if (!from) return; const dx = e.clientX - from.x; if (!moved && Math.abs(dx) < 7) return;
      if (!moved) { moved = true; b.setPointerCapture(from.id); }
      from.v = from.v * .6 + (e.clientX - from.px) / Math.max(1, e.timeStamp - from.t) * 400; from.px = e.clientX; from.t = e.timeStamp;
      a.x = a.to = clamp(dx / b.offsetWidth * 165, -178, 178); a.v = 0; put();
    });
    const off = () => { if (!from) return; const v = from.v; from = null; if (!moved) return; a.v = v * 2; if (Math.abs(a.x + v * .12) > 70) show(a.x < 0 ? -180 : 180); else { a.to = 0; go(); } setTimeout(() => { moved = false; }, 0); };
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, off);
  }
  function paint() {
    const p = me(), why = cs1.blocked('pack'), g = cs1.guard();
    free.hidden = p.pack === today(); free.disabled = Boolean(why); buy.disabled = Boolean(why) || p.points < PRICE; buy.textContent = `Pack für ${PRICE} Punkte`;
    hint();
    if (!busy) note.textContent = why || (p.pack === today() ? `Dein Gratis-Pack für heute ist offen. Du hast ${p.points} Punkte. Heute noch ${g.packs - g.opened} von ${g.packs} Packs.` : `Heute wartet ein Gratis-Pack. Insgesamt noch ${g.packs - g.opened} von ${g.packs} Packs.`);
  }
  function open(kind) {
    const p = me(), g = cs1.guard(), why = cs1.blocked('pack');
    if (why || busy) { paint(); return false; }
    if (kind === 'free') { if (p.pack === today()) return false; p.pack = today(); } else { if (p.points < PRICE) return false; p.points -= PRICE; }
    g.row = Date.now() - last < 6e5 ? g.row + 1 : 1; last = Date.now(); g.opened++;
    const cards3 = []; while (cards3.length < 3) cards3.push(draw(cards3)); /* nie zweimal dieselbe im Pack */
    const list = cards3.map((c) => ({ c, fresh: give(c) }));
    cs1.touch(); busy = true;
    const old = $('[data-foil]', table), at = (old || table).getBoundingClientRect(); if (old) rip(old, at);
    table.classList.remove('is-closed');
    table.innerHTML = list.map(({ c, fresh }, i) => `<button type="button" class="pack pack--turn" style="--i:${i}" aria-label="Karte ${i + 1} umdrehen"><span class="pack__in"><span>${BACK}</span><span class="pack__front">${cs1.cardFace(c.id)}${glare(c.id)}</span></span><em>${fresh ? 'Neu' : `Doppelt, ${DUST[c.rar]} Staub`}</em></button>`).join('');
    note.textContent = 'Tippe die Karten an, wenn du so weit bist.'; free.hidden = true; buy.disabled = true;
    const cards = $$('.pack', table); let left = cards.length;
    /* Alle drei fallen aus derselben Stelle auf ihren Platz, in fester Reihenfolge und gleichem Tempo. */
    cards.forEach((b, i) => { const r = b.getBoundingClientRect(); fly(b, { x: at.left + at.width / 2 - r.left - r.width / 2, y: at.top + at.height * .4 - r.top - r.height / 2, r: (i - 1) * 16 - 8, s: .82, vy: -900, vr: (i - 1) * 160 }, { w: 11.5, z: .66, wait: i * .085 }); });
    cards.forEach((b, i) => turn(b, () => {
      if (b.classList.contains('is-open')) return false;
      b.classList.add('is-open'); b.setAttribute('aria-label', `${list[i].c.name}, ${list[i].fresh ? 'neu' : 'doppelt'}`);
      if (--left) return true;
      busy = false; paint(); note.textContent = `${note.textContent} Album: ${owned()} von 24.`;
      if (g.row >= 3 || cs1.hour() < 5) setTimeout(() => cs1.nudge(g.row >= 3 ? 'Drei Packs hintereinander' : 'Es ist schon spät'), 900);
      return true;
    }));
    cards[0].focus({ preventScroll: true });
    return true;
  }
  /** Die leere Folie fällt vom Tisch. */
  function rip(foil, at) {
    if (calm()) return;
    const piece = (html, y, v) => { const n = el('div', { className: 'foil foil--bit', innerHTML: html }); n.style.setProperty('--w', `${at.width}px`); drop(n, { x: at.left, y, h: at.width * .3, life: .75, ...v }); };
    piece(FOIL_TOP, at.top - 10, { vx: 330, vy: -760, vr: 260 }); piece(FOIL_BODY, at.top + at.height * .17, { vx: -240, vy: -260, vr: -70 });
  }
  free.addEventListener('click', () => open('free')); buy.addEventListener('click', () => open('points'));
  cs1.on('me', paint); cs1.on('guard', paint); lay(); paint();
  onRoute((r) => { if (r.panel === 'packs') { if (busy) { busy = false; lay(); } paint(); } });
});

/** Greifen und werfen mit Maus oder Stift. Die Karte hängt am Zeiger, schwingt nach und fällt zurück, wenn sie kein Ziel trifft. */
function carry(box, sel, on) {
  let from = null, stop = false;
  box.addEventListener('pointerdown', (e) => { const b = e.target.closest(sel); if (!b || e.pointerType === 'touch' || e.button || calm() || !on.can(b)) return; from = { b, x: e.clientX, y: e.clientY }; stop = false; });
  box.addEventListener('click', (e) => { if (stop) { stop = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  const move = (e) => {
    if (!from) return;
    if (!from.ghost) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) return;
      const r = from.b.getBoundingClientRect(), g = el('div', { className: 'dragcard', innerHTML: $('.face', from.b).outerHTML });
      g.style.setProperty('--w', `${r.width}px`); $('.fall').append(g); from.b.classList.add('is-held'); document.documentElement.classList.add('is-dragging'); stop = true;
      Object.assign(from, { ghost: g, home: r, x0: new Spring(r.left, 34, .8), y0: new Spring(r.top, 34, .8), r: new Spring(0, 12, .4) }); on.start?.();
      const f = from; run((dt) => {
        const go = [f.x0, f.y0, f.r].map((s) => s.step(dt)).some(Boolean); f.r.to = f.gone ? 0 : clamp(f.x0.v * .016, -22, 22);
        g.style.transform = `translate3d(${f.x0.x.toFixed(1)}px, ${f.y0.x.toFixed(1)}px, 0) rotate(${f.r.x.toFixed(2)}deg) scale(${f.gone ? 1 : 1.05})`;
        if (f.gone && !go) { g.remove(); f.b.classList.remove('is-held'); return false; } return true;
      });
    }
    from.x0.to = from.home.left + e.clientX - from.x; from.y0.to = from.home.top + e.clientY - from.y; from.hit = on.move(e.clientX, e.clientY, from);
  };
  const off = () => {
    if (!from) return; const f = from; from = null; if (!f.ghost) return; document.documentElement.classList.remove('is-dragging');
    setTimeout(() => { stop = false; }, 0);
    if (f.hit) { f.ghost.remove(); f.gone = true; f.b.classList.remove('is-held'); on.end?.(); stop = false; on.drop(f.b, f); return; }
    const r = f.b.getBoundingClientRect(); f.gone = true; f.x0.w = f.y0.w = 15; f.x0.z = f.y0.z = .7; f.x0.to = r.left; f.y0.to = r.top; on.end?.();
  };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', off); addEventListener('pointercancel', () => { if (from) from.hit = false; off(); });
}

/* ---------- Album ---------- */
first('album', () => {
  const list = $('[data-album]'), filter = $('[data-album-filter]'), count = $('[data-album-count]'), show = $('[data-show]');
  let cat = 'Alle', turned = '', made = '';
  filter.innerHTML = ['Alle', TACTIC, MENTAL, COMMUNITY, LEGEND].map((c) => `<button type="button" data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join('');
  function paint() {
    const p = me(); count.textContent = `${owned()} / 24`; $('[data-dust]').textContent = `${p.dust} Staub`;
    show.innerHTML = [0, 1, 2].map((i) => (p.pins[i] ? `<li><button type="button" data-unpin="${p.pins[i]}" aria-label="${esc(card(p.pins[i]).name)} abnehmen">${cs1.cardFace(p.pins[i])}${glare(p.pins[i])}</button></li>` : '<li class="is-free"><span>frei</span></li>')).join('');
    list.innerHTML = cs1.CARDS.filter((c) => cat === 'Alle' || c.cat === cat).map((c) => {
      const has = p.cards[c.id], pinned = p.pins.includes(c.id);
      return `<li class="${has ? '' : 'is-missing'}${turned === c.id ? ' is-turned' : ''}"><button type="button" class="album__card" data-turn="${c.id}" aria-expanded="${turned === c.id}" aria-label="${esc(c.name)}${has ? '' : ', fehlt noch'}"><span class="album__front">${cs1.cardFace(c.id)}</span>${has ? glare(c.id) : ''}</button><div class="album__back"><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p><p class="album__meta">${c.cat}, ${RARITY[c.rar]}</p>${has ? `<button type="button" class="btn btn--main" data-pin="${c.id}">${pinned ? 'Abnehmen' : 'Auf die Player Card'}</button>` : `<button type="button" class="btn btn--main" data-craft="${c.id}" ${p.dust < CRAFT[c.rar] ? 'disabled' : ''}>Herstellen, ${CRAFT[c.rar]} Staub</button>`}<button type="button" class="textbtn" data-turn="${c.id}">Umdrehen</button></div></li>`;
    }).join('');
  }
  $('.album').addEventListener('click', (e) => {
    const b = e.target.closest('button'), p = me(); if (!b) return; const { cat: c, turn, pin, unpin, craft } = b.dataset;
    if (c) { cat = c; $$('button', filter).forEach((o) => o.setAttribute('aria-pressed', o === b)); }
    if (turn) turned = turned === turn ? '' : turn;
    if (unpin || (pin && p.pins.includes(pin))) p.pins = p.pins.filter((x) => x !== (unpin || pin)); else if (pin) { if (p.pins.length > 2) { toast('Drei Karten passen auf die Player Card. Nimm erst eine ab.'); return; } p.pins.push(pin); toast(`${card(pin).name} ist auf deiner Player Card.`); }
    if (craft) { const k = card(craft); if (p.dust < CRAFT[k.rar]) return; p.dust -= CRAFT[k.rar]; p.cards[craft] = 1; toast(`${k.name} gehört jetzt dir.`); made = craft; }
    if (c || turn || pin || unpin || craft) { cs1.touch(); paint(); const again = turn && $(`.album__${turned ? 'back' : 'card'}${turned ? ' .btn' : `[data-turn="${turn}"]`}`, turned ? $('.is-turned', list) : list); again?.focus({ preventScroll: true }); }
    if (made) { turned = ''; paint(); const b = $(`.album__card[data-turn="${made}"]`, list); made = ''; if (b) { fly(b, { y: -70, r: -9, s: 1.22 }, { w: 14, z: .5 }); cs1.toss(7); b.focus({ preventScroll: true }); } }
  });
  /* Mit der Maus: Karte greifen und unten ablegen. Per Tipp oder Tastatur geht dasselbe über „Auf die Player Card“. */
  const dock = el('div', { className: 'dock', hidden: true }); document.body.append(dock);
  carry(list, '.album__card', {
    can: (b) => Boolean(me().cards[b.dataset.turn]),
    start() { const { pins } = me(); dock.innerHTML = `${[0, 1, 2].map((i) => `<div class="${pins[i] ? 'is-full' : ''}">${pins[i] ? cs1.cardFace(pins[i]) : ''}</div>`).join('')}<p>Auf deine Player Card</p>`; dock.hidden = false; fly(dock, { y: 160 }, { w: 17, z: .7 }); },
    move(x, y) { const r = dock.getBoundingClientRect(), on = x > r.left - 40 && x < r.right + 40 && y > r.top - 50; dock.classList.toggle('is-near', on); return on; },
    drop(b) { const id = b.dataset.turn; if (me().pins.includes(id)) toast(`${card(id).name} liegt schon auf deiner Player Card.`); else $(`[data-pin="${id}"]`, list).click(); },
    end() { dock.hidden = true; dock.classList.remove('is-near'); },
  });
  cs1.on('me', () => { if (document.documentElement.dataset.panel === 'album') paint(); }); onRoute((r) => { if (r.panel === 'album') { turned = ''; paint(); } });
});

/* ---------- Duell ---------- */
first('duell', () => {
  const box = $('[data-duel]'), mix = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let game = null;
  function deal() {
    const mine = mix(cs1.CARDS.filter((c) => me().cards[c.id])), lent = mix(cs1.CARDS.filter((c) => !me().cards[c.id] && c.rar === BASE)), hand = [...mine, ...lent].slice(0, 4), sum = (c) => values(c).reduce((a, b) => a + b, 0), power = hand.reduce((s, c) => s + sum(c), 0) / 4;
    /* Der Bot bekommt Karten, die ungefähr so stark sind wie deine. So bleibt es fair, auch mit kleinem Album. */
    const bot = mix(mix(cs1.CARDS.filter((c) => !hand.includes(c))).sort((a, b) => Math.abs(sum(a) - power) - Math.abs(sum(b) - power)).slice(0, 7)).slice(0, 4);
    game = { hand, bot, lent: hand.filter((c) => !me().cards[c.id]).length, order: mix([0, 1, 2]), round: 0, log: [], pick: null };
  }
  const score = () => [game.log.filter((l) => l.win > 0).length, game.log.filter((l) => l.win < 0).length];
  function play(id) {
    const what = game.order[game.round], c = game.hand.find((x) => x.id === id), best = [...game.bot].sort((a, b) => values(b)[what] - values(a)[what]), b = Math.random() < .55 ? best[0] : best[1 + Math.floor(Math.random() * (best.length - 1))], x = values(c)[what], y = values(b)[what];
    game.hand = game.hand.filter((k) => k !== c); game.bot = game.bot.filter((k) => k !== b); game.log.push({ c, b, x, y, what, win: Math.sign(x - y) }); game.pick = game.log.at(-1); game.round++;
    if (game.round === 3) { const [a, z] = score(); cs1.earn('duel'); if (a <= z && z - a <= 1) cs1.cheer('close'); }
    paint(); clash(game.pick); $('[data-next]', box)?.focus({ preventScroll: true });
  }
  /** Beide Karten prallen in der Mitte zusammen. Wer verliert, wird zurückgeworfen, beim Gleichstand prallen beide gleich ab. */
  function clash({ win }) {
    const [a, b] = $$('.duel__clash figure', box), one = a.getBoundingClientRect(), two = b.getBoundingClientRect(), side = two.left > one.right, far = side ? (two.left - one.right) / 2 : (two.top - one.bottom) / 2, k = side ? 'x' : 'y';
    fly(a, { [k]: far + 14, r: 7, s: win < 0 ? .98 : 1.08, [`v${k}`]: -far * (win < 0 ? 6 : 2), vr: win < 0 ? -520 : -90 }, { w: 10, z: win < 0 ? .4 : .74, base: win < 0 ? .9 : 1 });
    fly(b, { [k]: -far - 14, r: -7, s: win > 0 ? .98 : 1.08, [`v${k}`]: far * (win > 0 ? 6 : 2), vr: win > 0 ? 520 : 90 }, { w: 10, z: win > 0 ? .4 : .74, base: win > 0 ? .9 : 1 });
  }
  /** Holt Runde und Hand ganz ins Bild, falls sie unten herausragen. */
  const frame = () => { const top = $('#deck .sub').getBoundingClientRect().top - $('.bar').offsetHeight; if (box.getBoundingClientRect().bottom > innerHeight && top > 0) scrollBy({ top, behavior: calm() ? 'instant' : 'smooth' }); };
  const dealt = () =>$$('.duel__hand button', box).forEach((n, i) => fly(n, { x: (1.5 - i) * 110, y: -190, r: 12 - i * 9, vy: 400 }, { w: 12.5, z: .64, wait: i * .07 }));
  carry(box, '[data-play]', { can: () => true, move: (x, y, f) => f.y - y > 110, drop: (b) => play(b.dataset.play) });
  function paint() {
    if (!game) { const why = cs1.blocked('spiel'); box.innerHTML = `<div class="duel__start"><div class="duel__fan" aria-hidden="true">${['trade', 'atmen', 'eins'].map((id) => cs1.cardFace(id)).join('')}</div><div><h2>Drei Runden gegen den cs1-Bot</h2><p>Jede Runde zählt ein Wert: Fokus, Teamplay oder Ruhe. Die Reihenfolge siehst du vorher. Du hast vier Karten und behältst eine übrig.</p><button type="button" class="btn btn--main" data-deal ${why ? 'disabled' : ''}>Karten geben</button><p class="feedback">${why || 'Es geht um nichts als Spaß. Dein Album kann nichts verlieren.'}</p></div></div>`; return; }
    const [a, z] = score(), over = game.round === 3 && !game.pick, shown = game.pick, now = VALUES[game.order[game.round]];
    const head = `<ol class="duel__rounds">${game.order.map((w, i) => { const l = game.log[i]; return `<li class="${i === game.round && !shown ? 'is-now' : ''}"><b>${VALUES[w]}</b><span>${l ? (l.win > 0 ? 'du' : l.win < 0 ? 'Bot' : 'gleich') : i === game.round ? 'jetzt' : 'gleich danach'}</span></li>`; }).join('')}</ol>`;
    if (over) { box.innerHTML = `${head}<div class="duel__end"><h2>${a > z ? 'Gewonnen' : a === z ? 'Unentschieden' : 'Diesmal der Bot'}</h2><p>${a}:${z}. ${a > z ? 'Der Bot sagt GG und meint es auch so.' : a === z ? 'Fairer geht es kaum.' : z - a <= 1 ? 'Eine einzige Runde hat gefehlt.' : 'Neue Karten, neues Glück. Oder kurz strecken?'}</p><div class="actions"><button type="button" class="btn btn--main" data-deal>Noch ein Duell</button><button type="button" class="btn btn--line" data-breath-open>Erst kurz atmen</button></div></div>`; return; }
    if (shown) { box.innerHTML = `${head}<div class="duel__clash"><figure class="${shown.win >= 0 ? 'is-up' : ''}">${cs1.cardFace(shown.c.id)}<figcaption>Du <b>${shown.x}</b></figcaption></figure><div><h2>${shown.win > 0 ? 'Runde für dich' : shown.win < 0 ? 'Runde für den Bot' : 'Gleichstand'}</h2><p>${VALUES[shown.what]}: ${shown.x} gegen ${shown.y}</p><button type="button" class="btn btn--main" data-next>${game.round === 3 ? 'Zum Ergebnis' : 'Weiter'}</button></div><figure class="${shown.win <= 0 ? 'is-up' : ''}">${cs1.cardFace(shown.b.id)}<figcaption>Bot <b>${shown.y}</b></figcaption></figure></div>`; return; }
    box.innerHTML = `${head}<h2 class="duel__ask">Es zählt ${now}. Welche Karte spielst du?</h2><ul class="duel__hand">${game.hand.map((c) => `<li><button type="button" data-play="${c.id}">${cs1.cardFace(c.id)}${glare(c.id)}</button></li>`).join('')}</ul>${game.lent ? `<p class="feedback">${game.lent === 1 ? 'Eine Karte ist' : `${game.lent} Karten sind`} geliehen, bis dein Album größer ist.</p>` : ''}`;
  }
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('deal' in b.dataset) { if (cs1.blocked('spiel')) { game = null; paint(); return; } deal(); paint(); frame(); dealt(); $('[data-play]', box).focus({ preventScroll: true }); } if (b.dataset.play) play(b.dataset.play); if ('next' in b.dataset) { game.pick = null; paint(); $('[data-play], [data-deal]', box)?.focus({ preventScroll: true }); } });
  cs1.on('guard', () => { if (!game) paint(); });
  onRoute((r) => { if (r.panel === 'duell') { if (game?.round === 3) game = null; paint(); } });
});

/* ---------- Punkte-Shop ---------- */
first('shop', () => {
  const list = $('[data-shop]'), preview = $('[data-shop-card]'), tabs = $('[data-shop-tabs]'), out = $('[data-shop-out]'), SLOT = { r: 'frame', b: 'banner', t: 'title', e: 'emblem' };
  let kind = 'r', look = '';
  tabs.innerHTML = Object.entries(cs1.KINDS).map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${n}</button>`).join('');
  const face = (id) => { const it = cs1.ITEMS[id]; if (id[0] === 'e') return `<svg viewBox="-14 -8 128 116" aria-hidden="true">${cs1.solid(it.d, 12, ['var(--accent)', '#7A4E08'], 10)}</svg>`; if (id[0] === 't') return `<strong>${esc(it.name)}</strong>`; const keep = { ...me() }; const p = me(); p[SLOT[id[0]]] = id; const svg = cs1.playerCard(data.me); Object.assign(p, keep); return svg; };
  function paint() {
    const p = me(), keep = { ...p }; if (look) p[SLOT[look[0]]] = look; preview.innerHTML = cs1.playerCard(data.me); Object.assign(p, keep);
    $('[data-shop-points]').textContent = `${p.points} Punkte`;
    list.innerHTML = Object.entries(cs1.ITEMS).filter(([id]) => id[0] === kind).map(([id, it]) => { const has = p.own.includes(id), on = p[SLOT[kind]] === id, can = it.price !== undefined; return `<li class="shop__${kind}${look === id ? ' is-seen' : ''}"><button type="button" class="shop__face" data-look="${id}" aria-label="${esc(it.name)} ansehen">${face(id)}</button><div><h3>${esc(it.name)}</h3>${has ? `<button type="button" class="textbtn" data-wear="${id}" ${on ? 'disabled' : ''}>${on ? 'Trägst du' : 'Anlegen'}</button>` : can ? `<button type="button" class="textbtn" data-buy-item="${id}" ${p.points < it.price ? 'disabled' : ''}>${it.price} Punkte</button>` : `<p>${esc(it.how)}</p>`}</div></li>`; }).join('');
  }
  $('.shop').addEventListener('click', (e) => {
    const b = e.target.closest('button'), p = me(); if (!b) return; const { kind: k, look: l, wear, buyItem } = b.dataset;
    if (k) { kind = k; look = ''; $$('button', tabs).forEach((o) => o.setAttribute('aria-pressed', o === b)); }
    if (l) { look = l; out.textContent = `Vorschau: ${cs1.ITEMS[l].name}`; }
    if (buyItem) { const it = cs1.ITEMS[buyItem]; if (p.points < it.price || p.own.includes(buyItem)) return; p.points -= it.price; p.own.push(buyItem); p[SLOT[buyItem[0]]] = buyItem; look = ''; out.textContent = `${it.name} gehört dir und ist angelegt.`; cs1.touch(); }
    if (wear) { p[SLOT[wear[0]]] = wear; look = ''; out.textContent = `${cs1.ITEMS[wear].name} ist angelegt. Du siehst es auch in Kommentaren.`; cs1.touch(); }
    if (k || l || wear || buyItem) { const key = wear || buyItem || l; paint(); if (key) $(`[data-look="${key}"]`, list)?.focus({ preventScroll: true }); }
  });
  cs1.on('me', () => { if (document.documentElement.dataset.panel === 'shop') paint(); }); onRoute((r) => { if (r.panel === 'shop') { look = ''; paint(); } });
});

/* ---------- Kopf des Bereichs ---------- */
first('deck', () => { const paint = () => { $('[data-deck-count]').textContent = `${owned()} von 24 Karten, ${me().points} Punkte, ${me().dust} Staub`; }; cs1.on('me', paint); paint(); });
})();
