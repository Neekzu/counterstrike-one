/* counterstrike.one – Konto ohne Passwort, Punkte, Ausstattung, Player Card, Grenzen, Stimmung und Mate.
   Alles liegt in diesem Browser. Es gibt keine Cookies und keinen Server. */
(() => {
'use strict';
const { $, $$, el, clamp, toast, copy, data, save, watchers, onRoute } = cs1;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const today = () => new Date().toLocaleDateString('sv-SE');
const HEX = { amber: ['#F59E0B', '#7A4E08', '#FCD28A'], teal: ['#10B981', '#0A6B4E', '#79E3BC'] };
const heard = {};
/** Kleiner Nachrichtendienst zwischen den Dateien: on('spiel', fn), emit('spiel', wert). */
cs1.on = (name, fn) => (heard[name] ||= []).push(fn);
cs1.emit = (name, value) => (heard[name] || []).forEach((fn) => fn(value));
Object.assign(cs1, { esc, today, HEX });

/* ---------- Ausstattung: nur mit erspielten Punkten oder Codes ---------- */
cs1.KINDS = { r: 'Rahmen', b: 'Banner', t: 'Titel', e: 'Emblem' };
cs1.ITEMS = {
  r_schlicht: { name: 'Schlicht', price: 0 }, r_doppel: { name: 'Doppelt', price: 120 }, r_ecken: { name: 'Ecken', price: 160 }, r_strich: { name: 'Sechzig Striche', price: 260 },
  r_eins: { name: 'Offene Eins', price: 400 }, r_stoff: { name: 'Naht', how: 'Code aus dem Hoodie' },
  b_nacht: { name: 'Nacht', price: 0, accent: 'teal', d: '' }, b_wellen: { name: 'Wellen', price: 100, accent: 'teal', d: 'M-10 30c20-26 40-26 60 0s40 26 60 0 40-26 60 0 40 26 60 0M-10 70c20-26 40-26 60 0s40 26 60 0 40-26 60 0 40 26 60 0' },
  b_raster: { name: 'Raster', price: 100, accent: 'amber', d: 'M20-10v120M60-10v120M100-10v120M140-10v120M180-10v120M-10 25h220M-10 65h220' }, b_punkte: { name: 'Punkte', price: 100, accent: 'teal', d: 'M20 25h.1M60 25h.1M100 25h.1M140 25h.1M180 25h.1M40 65h.1M80 65h.1M120 65h.1M160 65h.1', w: 22 },
  b_treppe: { name: 'Treppe', price: 180, accent: 'amber', d: 'M-10 110V84h44V58h44V32h44V6h44v-30' }, b_eins: { name: 'Große Eins', price: 300, accent: 'amber', d: 'M118 24 146 6v100' }, b_matte: { name: 'Matte', accent: 'teal', d: 'M-10 90H150V40M150 20V-10', how: 'Code aus der Deskmat' },
  t_neu: { name: 'Neu hier', price: 0 }, t_smoke: { name: 'Smoke-Lieferdienst', price: 80 }, t_plan: { name: 'Hat einen Plan', price: 80 }, t_ruhe: { name: 'Ruhepol', price: 120 }, t_eco: { name: 'Eco-Profi', price: 80 }, t_nacht: { name: 'Eigentlich schon im Bett', price: 150 }, t_wurm: { name: 'Ohrwurmträger:in', price: 150 },
  t_gruender: { name: 'Gründer', how: 'Nur für CHRISP' }, t_sticker: { name: 'Klebt überall', how: 'Code vom Sticker-Bogen' },
  e_herz: { name: 'Herz', price: 0, d: 'M50 84C20 60 14 48 14 36a18 18 0 0 1 36-6 18 18 0 0 1 36 6c0 12-6 24-36 48z' }, e_blitz: { name: 'Blitz', price: 60, d: 'M56 10 26 54h22l-6 36 32-46H52z' }, e_blatt: { name: 'Blatt', price: 60, d: 'M20 82C16 36 40 16 84 16c0 44-20 66-54 58M20 82 56 46' }, e_mond: { name: 'Mond', price: 90, d: 'M72 62A34 34 0 1 1 42 18a27 27 0 0 0 30 44z' },
  e_eins: { name: 'Offene Eins', price: 200, d: 'M36 26 52 14v24M52 64v22M14 50h24M66 50h20' }, e_patch: { name: 'Teamabend', how: 'Code vom Patch', d: 'M50 10 84 30v40L50 90 16 70V30zM36 50h28M50 36v28' }, e_becher: { name: 'Becher', how: 'Code vom Becher', d: 'M20 26h46v54H20zM66 38h16v26H66' }, e_coop: { name: 'Gemeinsam', how: 'Tagesziel der Community', d: 'M34 50a16 16 0 1 0-.1 0M66 50a16 16 0 1 0-.1 0M14 84c4-20 34-20 38 0M48 84c4-20 34-20 38 0' },
};
const START = ['r_schlicht', 'b_nacht', 't_neu', 'e_herz'];
const blank = (name) => ({ name, bio: '', accent: 'teal', points: 60, dust: 20, cards: {}, own: [...START], frame: 'r_schlicht', banner: 'b_nacht', title: 't_neu', emblem: 'e_herz', pins: [], pack: '', follows: ['mira', 'tobi', 'lotte'], saves: [], since: today() });

/* ---------- Konten ---------- */
/** Ein Konto ist ein Schlüsselpaar. Der private Teil lässt sich nicht auslesen und bleibt in der IndexedDB. */
const store = (() => {
  let db;
  const open = () => (db ||= new Promise((yes, no) => { const r = indexedDB.open('cs1', 1); r.onupgradeneeded = () => { r.result.createObjectStore('keys'); r.result.createObjectStore('media', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; yes(r.result); }; r.onerror = () => { db = null; no(r.error); }; }));
  const run = async (name, mode, fn) => { const t = (await open()).transaction(name, mode), r = fn(t.objectStore(name)); return new Promise((yes, no) => { t.oncomplete = () => yes(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
  return {
    put: (name, value, key) => run(name, 'readwrite', (s) => s.put(value, key)), get: (name, key) => run(name, 'readonly', (s) => s.get(key)), del: (name, key) => run(name, 'readwrite', (s) => s.delete(key)), all: (name) => run(name, 'readonly', (s) => s.getAll()), clear: (name) => run(name, 'readwrite', (s) => s.clear()),
    has: async () => { try { return (await indexedDB.databases()).some((d) => d.name === 'cs1'); } catch { return true; } },
  };
})();
cs1.store = store;
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
async function makeKey() {
  if (!globalThis.crypto?.subtle) return '';
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', pair.publicKey), hash = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
  const id = `cs1_${[...hash.slice(0, 16)].map((b) => ALPHABET[b & 31]).join('')}`;
  await store.put('keys', pair, id);
  return id;
}
/** Anmelden heißt: eine Zufallszahl unterschreiben und die Unterschrift prüfen. */
async function prove(id) {
  try {
    const pair = await store.get('keys', id), nonce = crypto.getRandomValues(new Uint8Array(32)), algo = { name: 'ECDSA', hash: 'SHA-256' };
    return Boolean(pair) && await crypto.subtle.verify(algo, pair.publicKey, await crypto.subtle.sign(algo, pair.privateKey, nonce), nonce);
  } catch { return false; }
}
const person = (id) => data.people[id] || (cs1.PEOPLE[id] && (data.people[id] = { ...blank(cs1.PEOPLE[id].name), ...cs1.PEOPLE[id], own: [...START, ...['frame', 'banner', 'title', 'emblem'].map((k) => cs1.PEOPLE[id][k])], cards: Object.fromEntries(cs1.PEOPLE[id].pins.map((p) => [p, 1])) })) || null;
if (!data.people[data.me]) { if (!cs1.PEOPLE[data.me]) data.me = 'gast'; if (data.me === 'gast') data.people.gast = { ...blank('Gast'), name: data.mate.nick || 'Gast' }; }
const me = () => person(data.me);
const isMe = (id) => id === data.me;
/** Demo-Konten zeigen feste Beispielwerte, das eigene Profil zeigt, was auf diesem Gerät passiert ist. */
const bestOf = (id) => (cs1.PEOPLE[id] ? cs1.PEOPLE[id].best : data.best);
const badgesOf = (id) => (cs1.PEOPLE[id] ? cs1.PEOPLE[id].badges : data.badges);
Object.assign(cs1, { person, me, isMe, bestOf, badgesOf });
const touch = () => { save(); cs1.emit('me'); };
cs1.touch = touch; cs1.dayKey = today;

/* ---------- Punkte ---------- */
const PAY = { warmup: [20, 6], breath: [20, 3], quiz: [15, 4], drill: [15, 5], post: [10, 2], comment: [5, 4], event: [10, 2], duel: [15, 5], badge: [30, 12], review: [10, 2], daily: [25, 1] };
/** Jede Quelle zählt nur ein paarmal am Tag. Mehr spielen bringt danach keine Punkte mehr, das ist Absicht. */
function earn(kind) {
  if (data.earned.day !== today()) data.earned = { day: today() };
  const [points, cap] = PAY[kind], n = data.earned[kind] || 0;
  if (n >= cap) return 0;
  data.earned[kind] = n + 1; me().points += points; touch();
  return points;
}
cs1.PAY = PAY; cs1.earn = earn;
if (!data.days.includes(today())) { data.days.push(today()); setTimeout(() => earn('daily'), 0); }

/* Tagesziel der Community. Offene Tabs auf diesem Gerät zählen zusammen, im Live-Betrieb alle. */
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('cs1') : null;
cs1.GOAL = 12;
const coopDay = () => { if (data.coop.day !== today()) data.coop = { day: today(), n: 0 }; return data.coop; };
function chip(remote) {
  const c = coopDay(); c.n++;
  if (c.n === cs1.GOAL) unlock('e_coop', 'Tagesziel geschafft');
  touch(); cs1.emit('coop', c.n); if (!remote) channel?.postMessage('+1');
}
if (channel) channel.onmessage = ({ data: m }) => { if (m === '+1') chip(true); };
cs1.coop = coopDay;
function unlock(id, why) {
  const p = me(); if (p.own.includes(id)) return false;
  p.own.push(id); touch(); toast(`${why}: ${cs1.KINDS[id[0]]} „${cs1.ITEMS[id].name}“ gehört dir.`); return true;
}
cs1.unlock = unlock;
cs1.on('spiel', () => { earn('warmup'); chip(); });
cs1.on('atem', () => { data.atem++; earn('breath'); chip(); });
cs1.on('badge', () => earn('badge'));

/* ---------- Player Card als SVG ---------- */
const T = (x, y, size, text, fill, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${esc(text)}</text>`;
const HEAD = 'font-family="Chakra Petch, sans-serif" font-weight="700"', MONO = 'font-family="JetBrains Mono, monospace" font-weight="500"', BODY = 'font-family="Inter, sans-serif"';
function frame(kind, c) {
  const base = `fill="none" stroke="${c[0]}"`;
  return { r_schlicht: `<rect x="7" y="7" width="886" height="546" rx="34" fill="none" stroke="#4A5A80" stroke-width="4"/>`, r_doppel: `<rect x="8" y="8" width="884" height="544" rx="33" ${base} stroke-width="6"/><rect x="22" y="22" width="856" height="516" rx="22" ${base} stroke-width="3"/>`,
    r_ecken: `<path d="M12 130V46a34 34 0 0 1 34-34h84M770 12h84a34 34 0 0 1 34 34v84M888 430v84a34 34 0 0 1-34 34h-84M130 548H46a34 34 0 0 1-34-34v-84" ${base} stroke-width="14" stroke-linecap="round"/>`, r_strich: `<rect x="16" y="16" width="868" height="528" rx="28" ${base} stroke-width="16" stroke-dasharray="7 38.4"/>`,
    r_eins: `<path d="M330 12H46a34 34 0 0 0-34 34v468a34 34 0 0 0 34 34h284M570 548h284a34 34 0 0 0 34-34V46a34 34 0 0 0-34-34H570" ${base} stroke-width="14" stroke-linecap="round"/><path d="M438 26 456 12v30" ${base} stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`, r_stoff: `<rect x="12" y="12" width="876" height="536" rx="30" ${base} stroke-width="8" stroke-dasharray="26 14" stroke-linecap="round"/>` }[kind] || '';
}
const solid = (d, w, c, deep = 10) => `<g fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${Array.from({ length: deep }, (_, i) => `<path d="${d}" transform="translate(${-(deep - i) * .5} ${(deep - i) * .42})" stroke="${c[1]}"/>`).join('')}<path d="${d}" stroke="${c[0]}"/></g>`;
cs1.solid = solid;
cs1.emblem = (id, size = 20, color = 'currentColor') => `<svg class="emblem" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><path d="${cs1.ITEMS[id]?.d || ''}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** face = Kartenmotive aus cards.js. Die Karte ist eine eigenständige Datei und lässt sich so exportieren. */
function playerCard(id, extra = '') {
  const p = person(id), b = cs1.ITEMS[p.banner], c = HEX[b.accent || p.accent], best = bestOf(id), won = badgesOf(id).length, fame = cs1.fame(id), pins = p.pins.slice(0, 3);
  const size = p.name.length > 13 ? 62 : p.name.length > 9 ? 78 : 96, u = `u${id.replace(/\W/g, '')}`;
  const stat = (x, k, v) => T(x, 486, 19, k, '#B0BDD2', BODY) + T(x, 520, 32, v, '#F1F5FB', HEAD);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" width="900" height="560" role="img" aria-label="Player Card von ${esc(p.name)}">${extra}<defs><clipPath id="${u}a"><rect width="900" height="560" rx="38"/></clipPath><radialGradient id="${u}b" cx="1" cy="0" r="1"><stop offset="0" stop-color="${c[0]}" stop-opacity=".5"/><stop offset="1" stop-color="${c[0]}" stop-opacity="0"/></radialGradient></defs>
<g clip-path="url(#${u}a)"><rect width="900" height="560" fill="#24325A"/><rect width="900" height="560" fill="url(#${u}b)"/>${b.d ? `<g transform="translate(430 0) scale(2.6)">${solid(b.d, b.w || 13, c, 8)}</g>` : ''}<path d="M0 250h900v310H0z" fill="#1A2440"/></g>
<g transform="translate(56 54)"><rect x="-7" y="7" width="104" height="104" rx="26" fill="${c[1]}"/><rect width="104" height="104" rx="26" fill="${c[0]}"/><g transform="translate(16 16) scale(.72)"><path d="${cs1.ITEMS[p.emblem]?.d || ''}" fill="none" stroke="#0F172A" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g></g>
${T(54, 348, size, p.name, '#F1F5FB', HEAD)}${T(56, 392, 27, cs1.ITEMS[p.title]?.name || '', c[2], HEAD)}
${stat(56, 'Karma', fame.karma)}${stat(170, 'Awards', fame.total)}${stat(290, 'Badges', won)}${stat(405, 'Reaktion', best.react ? `${best.react} ms` : '–')}
${pins.map((k, i) => `<g transform="translate(${566 + i * 98} 292)">${cs1.miniCard(k)}</g>`).join('')}${pins.length ? '' : T(566, 392, 20, 'Noch keine Karten gepinnt', '#B0BDD2', BODY)}
${T(844, 520, 18, 'counterstrike.one', '#B0BDD2', `${MONO} text-anchor="end"`)}${frame(p.frame, c)}</svg>`;
}
cs1.playerCard = playerCard;

/* ---------- Grenzen: selbst gesetzt, danach wirklich fest ---------- */
const DAY = 864e5, guard = data.guard;
function guardDay() { if (guard.day !== today()) Object.assign(guard, { day: today(), opened: 0, used: 0, row: 0 }); if (guard.next && Date.now() >= guard.next.at) { guard.packs = guard.next.packs; guard.minutes = guard.next.minutes; guard.next = null; save(); } return guard; }
/** Strenger gilt sofort. Lockerer erst nach 24 Stunden, damit niemand im Frust die eigene Grenze aufhebt. */
function setLimits(packs, minutes) {
  const g = guardDay(), looser = packs > g.packs || minutes > g.minutes;
  g.packs = Math.min(g.packs, packs); g.minutes = Math.min(g.minutes, minutes); g.next = looser ? { at: Date.now() + DAY, packs, minutes } : null;
  save(); cs1.emit('guard'); return looser;
}
function lock(hours) { guardDay(); guard.lock = Math.max(guard.lock, Date.now() + hours * 36e5); save(); cs1.emit('guard'); }
/** Grund, warum gerade nichts geht, oder ''. what: 'pack' oder 'spiel' */
function blocked(what) {
  const g = guardDay(), left = g.lock - Date.now();
  if (left > 0) return `Deine Pause läuft noch bis ${new Date(g.lock).toLocaleString('de-DE', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} Uhr. Du hast sie dir selbst gesetzt.`;
  if (what === 'pack' && g.opened >= g.packs) return `${g.packs === 1 ? 'Ein Pack' : `${g.packs} Packs`} am Tag, das war deine Grenze. Morgen geht es weiter.`;
  if (g.used >= g.minutes * 60) return `${g.minutes} Minuten Spielzeit sind für heute um. Das war deine Grenze.`;
  return '';
}
Object.assign(cs1, { guard: guardDay, setLimits, lock, blocked });
/* Spielzeit zählt nur, wenn Warmup oder Deck offen und sichtbar ist. */
setInterval(() => {
  const view = document.documentElement.dataset.view;
  if (document.hidden || !['warmup', 'deck'].includes(view)) return;
  guardDay().used += 5; if (guard.used % 30 === 0) save();
  if (guard.used >= guard.minutes * 60) cs1.emit('guard');
}, 5000);

/* ---------- Stimmung und liebe Worte ---------- */
const hour = () => cs1.fakeHour ?? new Date().getHours();
cs1.hour = hour;
const root = document.documentElement;
function mood() {
  const h = hour(), m = data.vibe.mood === 'auto' ? (h >= 21 || h < 6 ? 'abend' : 'tag') : data.vibe.mood;
  root.dataset.mood = m; return m;
}
const pick = (list) => list[(new Date().getDate() + hour()) % list.length];
/** Ein Satz zur Uhrzeit. Kein Druck, keine verlorenen Serien, kein „Komm zurück“. */
function greeting() {
  const h = hour(), day = new Date().getDay(), name = me().name === 'Gast' ? '' : `, ${me().name}`, n = data.days.length;
  if (h < 5) return pick([`Es ist nach Mitternacht${name}. Dein Bett hat auch noch einen Slot frei.`, `Ganz schön spät${name}. Was du heute gelernt hast, ist morgen noch da.`]);
  if (h < 11) return pick([`Guten Morgen${name}. Erst Kaffee, dann Kopfhöhe.`, `Guten Morgen${name}. Schön, dass du da bist.`, n > 2 ? `Tag ${n} bei cs1${name}. Wir freuen uns jedes Mal.` : `Guten Morgen${name}. Mach es dir gemütlich.`]);
  if (h < 17) return pick([`Hallo${name}. Hast du heute schon Wasser getrunken?`, `Hallo${name}. Fünf Minuten Warmup, und die Hände sind wach.`, `Hallo${name}. Heute muss gar nichts.`]);
  if (h < 22) return day === 5 || day === 6 ? pick([`Schönes Wochenende${name}. Heute zählt nur, dass es Spaß macht.`, `Guten Abend${name}. Schnapp dir vier Leute und lacht viel.`]) : pick([`Guten Abend${name}. Wie war dein Tag?`, `Guten Abend${name}. Eine gute Runde reicht völlig.`, `Guten Abend${name}. Dein Team hat Glück mit dir.`]);
  return pick([`Es ist spät geworden${name}. Noch ein Match oder lieber eine gute Nacht?`, `Langsam wird es ruhig${name}. Atme einmal lang aus.`]);
}
cs1.greeting = greeting; cs1.mood = mood;
const CHEER = { close: ['Das war knapp. Knapp heißt, du bist nah dran.', 'So eng verliert nur, wer gut gespielt hat.'], breath: ['Schön, dass du dir die Minute genommen hast.', 'Eine Minute für dich. Gut gemacht.'] };
cs1.cheer = (kind) => { const list = CHEER[kind]; mateSay(list[Math.floor(Math.random() * list.length)]); };

/* ---------- Dein ruhiger Mate: nur auf Wunsch ---------- */
const mate = el('aside', { className: 'mate', hidden: true, ariaLabel: 'Dein ruhiger Mate' });
mate.innerHTML = `<p class="mate__say" role="status" hidden></p><button type="button" class="mate__body" aria-label="Mate antippen"><svg viewBox="0 0 100 100" width="76" height="76" aria-hidden="true"><path d="M50 10c28 0 38 20 38 42S74 90 50 90 12 74 12 52 22 10 50 10z" fill="#0A6B4E" transform="translate(-5 5)"/><path d="M50 10c28 0 38 20 38 42S74 90 50 90 12 74 12 52 22 10 50 10z" fill="#10B981"/><g class="mate__eyes" fill="#0F172A"><circle cx="38" cy="46" r="6"/><circle cx="62" cy="46" r="6"/></g><path d="M36 62c6 9 22 9 28 0" fill="none" stroke="#0F172A" stroke-width="5" stroke-linecap="round"/></svg></button>`;
document.body.append(mate);
let hush = 0;
function mateSay(text, long) {
  if (!data.vibe.mate) { if (!long) toast(text); return; }
  const p = $('.mate__say', mate); p.textContent = text; p.hidden = false;
  clearTimeout(hush); hush = setTimeout(() => { p.hidden = true; }, long ? 9000 : 6000);
}
$('.mate__body', mate).addEventListener('click', () => {
  const p = $('.mate__say', mate); if (!p.hidden) { p.hidden = true; return; }
  const fav = cs1.MAPS.find((m) => m.id === data.mate.map)?.name;
  mateSay([greeting(), fav ? `${fav} ist deine Lieblingsmap, oder? Gute Wahl.` : 'Ich bin einfach da.', data.vibe.pause ? `Ich melde mich alle ${data.vibe.pause} Minuten für eine Pause.` : 'Wenn du willst, erinnere ich dich an Pausen.'][Math.floor(Math.random() * 3)], true);
});
let awake = Date.now();
setInterval(() => { const m = data.vibe.pause; if (m && data.vibe.mate && !document.hidden && Date.now() - awake >= m * 6e4) { awake = Date.now(); mateSay(`${m} Minuten sind um. Kurz strecken?`, true); } }, 15000);
function paintVibe() { mood(); mate.hidden = !data.vibe.mate; }

/* ---------- Konto-Fenster ---------- */
const dialog = el('dialog', { className: 'sheet', id: 'konto' }); dialog.setAttribute('aria-labelledby', 'konto-titel'); document.body.append(dialog);
const accounts = () => ['gast', ...Object.keys(data.people).filter((id) => id.startsWith('cs1_')), ...Object.keys(cs1.PEOPLE)].filter((id) => person(id) && (id !== 'gast' || data.people.gast));
function paintDialog(note = '') {
  const p = me();
  dialog.innerHTML = `<div class="sheet__in"><div class="sheet__top"><h2 id="konto-titel">Dein Konto</h2><button class="btn btn--line" type="button" data-close>Schließen</button></div>
<div class="steam"><button class="btn steam__go" type="button" data-steam><svg class="i" width="22" height="22" aria-hidden="true"><use href="#i-key"/></svg>Mit Steam anmelden</button><p><b>Demo:</b> Es öffnet sich kein Steam, und es wird nichts gesendet. Du bekommst ein Beispielkonto auf diesem Gerät.</p></div>
<div class="konto"><div><h3>Mit Schlüssel, ohne Steam</h3><p>Funktioniert wie ein Passkey: Du bekommst einen eigenen Schlüssel. Kein Passwort, keine Mail, kein Cookie. Er bleibt auf diesem Gerät.</p><form data-new><label class="field"><span>Nick</span><input type="text" name="nick" maxlength="16" autocomplete="off" required value="${esc(data.mate.nick)}"></label><button class="btn btn--main" type="submit">Schlüssel erzeugen</button></form><p class="feedback" role="status" data-note>${esc(note)}</p></div>
<div><h3>Anmelden als</h3><ul class="konto__list">${accounts().map((id) => { const q = person(id); return `<li><button type="button" data-login="${id}" aria-pressed="${isMe(id)}">${cs1.emblem(q.emblem, 26)}<span><b>${esc(q.name)}</b><small>${cs1.PEOPLE[id] ? 'Demo-Konto' : id === 'gast' ? 'ohne Schlüssel' : `${q.via === 'steam' ? 'Steam-Demo, ' : ''}${esc(id.slice(0, 14))}`}</small></span></button></li>`; }).join('')}</ul></div></div>
<div class="stimmung"><h3>Stimmung</h3><div class="switch"><div role="group" aria-label="Stimmung der Seite">${[['auto', 'Nach Uhrzeit'], ['fokus', 'Klarer Fokus'], ['abend', 'Ruhiger Abend']].map(([k, n]) => `<button type="button" data-mood="${k}" aria-pressed="${data.vibe.mood === k}">${n}</button>`).join('')}</div></div>
<label class="tick"><input type="checkbox" data-mate-on ${data.vibe.mate ? 'checked' : ''}><i><svg width="20" height="20" aria-hidden="true"><use href="#check"/></svg></i><span><strong>Dein ruhiger Mate</strong>Sitzt unten in der Ecke und sagt ab und zu etwas Nettes. Er zählt nichts und wird nie traurig, wenn du gehst.</span></label>
<div class="switch" ${data.vibe.mate ? '' : 'hidden'}><div role="group" aria-label="An Pausen erinnern">${[[0, 'Keine Pausen'], [30, '30 Min.'], [60, '60 Min.'], [90, '90 Min.']].map(([k, n]) => `<button type="button" data-pause="${k}" aria-pressed="${(data.vibe.pause || 0) === k}">${n}</button>`).join('')}</div></div></div>
<p class="konto__links"><a href="#profil/${data.me}">Mein Profil</a><a href="#privat">Was hier gespeichert ist</a></p></div>`;
}
/** Legt ein Konto mit eigenem Schlüssel an. Was du als Gast erspielt hast, zieht mit um. */
async function enter(nick, more = {}) {
  let id = ''; try { id = await makeKey(); } catch { /* unten erklärt */ }
  if (!id) { $('[data-note]', dialog).textContent = 'Dein Browser gibt hier keinen Schlüssel frei. Öffne die Seite über https und nicht im privaten Fenster.'; return ''; }
  const guest = data.people.gast; data.people[id] = { ...(guest || blank(nick)), name: nick, ...more }; if (guest) data.people.gast = blank('Gast');
  data.me = id; touch(); return id;
}
dialog.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nick = e.target.elements.nick.value.trim(); if (!nick) return;
  const used = Object.values(cs1.PEOPLE).some((q) => q.name.toLowerCase() === nick.toLowerCase());
  if (used) { $('[data-note]', dialog).textContent = 'Der Name gehört einem Demo-Konto. Nimm bitte einen anderen.'; return; }
  const id = await enter(nick); if (!id) return;
  if (!data.mate.nick) { data.mate.nick = nick; save(); } paintDialog(`Willkommen, ${nick}. Deine ID: ${id}`);
});
dialog.addEventListener('click', async (e) => {
  const b = e.target.closest('button, a'); if (e.target === dialog || b?.matches('[data-close], a')) { dialog.close(); return; }
  if (!b) return;
  if ('steam' in b.dataset) {
    const old = Object.keys(data.people).find((k) => data.people[k].via === 'steam');
    if (old && await prove(old)) { data.me = old; touch(); paintDialog(`Willkommen zurück, ${me().name}.`); return; }
    b.disabled = true; const name = data.mate.nick || 'Steam-Demo'; if (await enter(name, { via: 'steam' })) paintDialog(`Angemeldet als ${name}. Das ist ein Demo-Konto ohne Verbindung zu Steam.`); else b.disabled = false;
    return;
  }
  if (b.dataset.login) { const id = b.dataset.login; if (id.startsWith('cs1_') && !await prove(id)) { $('[data-note]', dialog).textContent = 'Der Schlüssel zu diesem Konto fehlt auf diesem Gerät.'; return; } data.me = id; touch(); paintDialog(`Angemeldet als ${me().name}.`); }
  if (b.dataset.mood) { data.vibe.mood = b.dataset.mood; paintVibe(); save(); paintDialog(); }
  if (b.dataset.pause) { data.vibe.pause = +b.dataset.pause; awake = Date.now(); save(); paintDialog(); }
});
dialog.addEventListener('change', (e) => { if (!e.target.matches('[data-mate-on]')) return; data.vibe.mate = e.target.checked; save(); paintVibe(); paintDialog(); if (data.vibe.mate) mateSay('Hallo. Ich bin da, wenn du magst.'); });
const open = (note) => { paintDialog(typeof note === 'string' ? note : ''); if (!dialog.open) dialog.showModal(); };
cs1.openAccount = open;
$('[data-konto]').addEventListener('click', open); $('[data-join]').addEventListener('click', open);
const paintBar = () => { const p = me(), guest = data.me === 'gast';
  $('[data-konto]').innerHTML = guest ? `<svg class="i" width="20" height="20" aria-hidden="true"><use href="#i-key"/></svg><span>Anmelden<small>${esc(p.name)} <b>${p.points}</b></small></span>` : `${cs1.emblem(p.emblem, 22)}<span>${esc(p.name)}<small><b>${p.points}</b> Punkte</small></span>`;
  $('[data-konto]').setAttribute('aria-label', guest ? `Anmelden. Du bist ${p.name} mit ${p.points} Punkten` : `Konto von ${p.name}, ${p.points} Punkte`); $$('[data-greeting]').forEach(g => { g.textContent = greeting(); }); };
cs1.on('me', paintBar);
watchers.push(() => { const b = $('[data-konto] b'); if (b && +b.textContent !== me().points) paintBar(); });
cs1.fame = () => ({ karma: 0, total: 0, by: {} });
paintVibe(); paintBar();
onRoute(() => { if (dialog.open) dialog.close(); mood(); });
})();
