/* counterstrike.one – Startseite „Was gerade in CS2 passiert“, Zahlenkarte im Titelbild und die Glocke in der Kopfzeile.
   Meldungen kommen aus data.js (mit Quelle), Termine aus seed.js (Beispiele). */
(() => {
'use strict';
const { $, $$, esc, data, save, watchers, onRoute, num } = cs1;
const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const ahead = (e) => (e.day - new Date().getDay() + 7) % 7;
const dayName = (e) => { const n = ahead(e); return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : DAYS[e.day]; };
const coming = () => [...cs1.EVENTS].sort((a, b) => ahead(a) - ahead(b));
const isStart = () => document.documentElement.dataset.view === 'start';

/* ---------- Karten ---------- */
const NAMES = { patchnotes: 'Patchnotes', 'map-pool': 'Map-Pool', 'anti-cheat': 'Anti-Cheat', events: 'Event' };
/* Welche Meldung in welche Schublade gehört. Reihenfolge = Reihenfolge auf der Seite. „top“ steht auch unter „Alles“. */
const PICKS = [
  ['Kleine Fixes auf Cache, Mirage und Inferno', 'patchnotes', 'top'], ['Premier: Maps wählen statt bannen', 'map-pool', 'top'], ['VACnet-Lücke geschlossen', 'anti-cheat', 'top'],
  ['Das Crosshair rechnet jetzt in Pixeln', 'patchnotes', 'top'], ['Die Bombe explodiert als Druckwelle', 'patchnotes'],
  ['Cobblestone ist zurück', 'map-pool'], ['Cache ersetzt Overpass', 'map-pool'],
  ['Counter-Strafe nur von Hand', 'anti-cheat'], ['Melden statt anklagen', 'anti-cheat'],
];
const stories = () => {
  const news = PICKS.map(([title, cat, top]) => { const u = cs1.UPDATES.find((x) => x.title === title); return { cat, top, title, text: u.text, pic: u.pic, when: u.date ? u.date.split('-').reverse().join('.') : 'immer aktuell', by: 'Quelle: Valve', href: u.go?.[0] || '#feed/news', src: u.url, link: u.link }; });
  const dates = coming().map((e, i) => ({ cat: 'events', top: i < 2, title: e.title, text: e.text, pic: e.id === 'e1' ? 'stream-mira' : e.photo, when: `${dayName(e)}, ${e.time} Uhr`, by: 'Beispieltermin', href: '#live/events' }));
  return [...news, ...dates];
};
const box = $('[data-mag-cards]'), tabs = $('[data-mag-filter]');
let cat = 'alles';
function story(s, first) {
  return `<article class="fcard${first ? ' fcard--big' : ''}${s.cat === 'events' || s.cat === 'anti-cheat' ? ' fcard--teal' : ''}"><div class="fcard__img">${cs1.pic(s.pic, { alt: '', big: first })}</div><div class="fcard__body"><p class="fcard__meta"><b>${NAMES[s.cat]}</b>${esc(s.when)}<span>${esc(s.by)}</span></p><h3><a href="${s.href}">${esc(s.title)}</a></h3><p>${esc(s.text)}</p>${s.src ? `<div class="fcard__do"><a class="textlink" href="${s.src}" target="_blank" rel="noopener noreferrer">${esc(s.link)}<svg class="i" width="18" height="18" aria-hidden="true"><use href="#out"/></svg></a></div>` : ''}</div></article>`;
}
function paintCards() {
  const all = stories(), list = cat === 'alles' ? (() => { const top = all.filter((s) => s.top), ev = top.filter((s) => s.cat === 'events'), rest = top.filter((s) => s.cat !== 'events'); return [rest[0], rest[1], ev[1], rest[2], rest[3]]; })() : all.filter((s) => s.cat === cat);
  box.innerHTML = list.map((s, i) => story(s, i === 0)).join('');
}
tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-mag]'); if (!b) return; cat = b.dataset.mag; $$('[data-mag]', tabs).forEach((o) => o.setAttribute('aria-pressed', o === b)); paintCards(); });

/* Rechte Spalte: Twitch, nächster Termin, Gespräche */
if (cs1.CHANNELS.twitch?.url) { const t = $('[data-twitch]'), a = document.createElement('a'); Object.assign(a, { className: 'btn btn--line', href: cs1.CHANNELS.twitch.url, target: '_blank', rel: 'noopener noreferrer', textContent: cs1.CHANNELS.twitch.text || 'Zum Kanal' }); t.replaceWith(a); }
const answers = (p) => { const n = p.comments.reduce((sum, c) => sum + 1 + (c.replies?.length || 0), 0); return n === 1 ? '1 Antwort' : `${n} Antworten`; };
function paintSide() {
  const e = coming()[0], on = data.events.includes(e.id);
  $('[data-mag-next]').innerHTML = `<div class="fcard__img">${cs1.photo(e.id === 'e3' ? 'lan-abend' : e.photo === 'freunde-sofa' ? 'post-faustcheck' : e.photo, { alt: '' })}<span class="soon soon--date">${dayName(e)}</span></div><div class="fcard__body"><p class="eyebrow eyebrow--quiet">Nächster Termin · Beispiel</p><h3><a href="#live/events">${esc(e.title)}</a></h3><p>${e.time} Uhr, ${esc(e.where)}${on ? '. Du bist dabei.' : ''}</p></div>`;
  const talks = [...cs1.POSTS].filter((p) => p.comments.length).sort((a, b) => b.likes.length + b.comments.length * 2 - a.likes.length - a.comments.length * 2).slice(0, 5);
  $('[data-mag-talks]').innerHTML = talks.map((p) => `<li><a href="#feed/alle">${cs1.face(p.by, 34)}<span><span>${esc(p.de)}</span><small>${esc(cs1.person(p.by).name)}, ${answers(p)}</small></span></a></li>`).join('');
}

/* ---------- Zahlenkarte: Beispielwerte plus das, was auf diesem Gerät wirklich passiert ist ---------- */
const gg = $('[data-kpi="gg"]'), atem = $('[data-kpi="atem"]'), own = $('[data-kpi-own]');
const paintKpi = () => { gg.textContent = num(8434 + data.kudos.length); atem.textContent = num(611 + data.atem); own.hidden = !(data.kudos.length || data.atem); };
watchers.push(paintKpi);

/* ---------- Glocke ---------- */
const bell = $('[data-bell]'), open = $('.bell__open', bell), list = $('.bell__list', bell), count = $('[data-bell-n]', bell);
/** Hinweise entstehen aus dem Stand auf diesem Gerät. Nichts davon drängt, nichts verfällt. */
function notes() {
  const e = coming()[0], u = cs1.UPDATES[0], day = new Date().toDateString(), out = [];
  out.push({ id: `event:${e.id}:${day}`, icon: 'date', title: `${dayName(e)}, ${e.time} Uhr: ${e.title}`, text: data.events.includes(e.id) ? 'Du hast zugesagt. Beispieltermin.' : 'Beispieltermin im Piloten.', href: '#live/events' });
  if (cs1.me().pack !== cs1.dayKey?.() && !cs1.blocked?.('pack')) out.push({ id: `pack:${day}`, icon: 'heart', title: 'Dein Gratis-Pack liegt bereit', text: 'Kein Stress, morgen gibt es wieder eins.', href: '#deck/packs' });
  out.push({ id: `news:${u.date}`, icon: 'chat', title: u.title, text: `CS2-News vom ${u.date.split('-').reverse().join('.')}`, href: '#feed/news' });
  if (data.me === 'gast') out.push({ id: 'login', icon: 'key', title: 'Punkte behalten', text: 'Leg dir ein Demo-Konto an, dann ziehen deine Gast-Punkte mit um.', join: true });
  return out;
}
const unread = () => notes().filter((n) => !data.seen.includes(n.id));
function paintBell() {
  const all = notes(), n = unread().length;
  count.hidden = !n; count.textContent = n; open.setAttribute('aria-label', n ? `Neuigkeiten, ${n} ungelesen` : 'Neuigkeiten, alles gelesen');
  if (list.hidden) return;
  list.innerHTML = `<div class="bell__top"><h2>Neuigkeiten</h2><button type="button" class="textbtn" data-read ${n ? '' : 'disabled'}>${n ? 'Alle gelesen' : 'Alles gelesen'}</button></div><ul>${all.map((x) => { const inner = `<svg class="i" width="22" height="22" aria-hidden="true"><use href="#i-${x.icon}"/></svg><span><b>${esc(x.title)}</b>${esc(x.text)}</span>`, cls = data.seen.includes(x.id) ? '' : ' class="is-new"'; return `<li${cls}>${x.join ? `<button type="button" data-note-id="${x.id}" data-note-join>${inner}</button>` : `<a href="${x.href}" data-note-id="${x.id}">${inner}</a>`}</li>`; }).join('')}</ul>`;
}
const read = (ids) => { const live = notes().map((n) => n.id); data.seen = [...new Set([...data.seen.filter((id) => live.includes(id)), ...ids])]; save(); paintBell(); };
const setOpen = (on, back) => { list.hidden = !on; open.setAttribute('aria-expanded', on); if (on) paintBell(); else if (back) open.focus(); };
open.addEventListener('click', () => setOpen(list.hidden));
list.addEventListener('click', (e) => {
  if (e.target.closest('[data-read]')) { read(notes().map((n) => n.id)); open.focus(); return; }
  const n = e.target.closest('[data-note-id]'); if (!n) return;
  read([n.dataset.noteId]); setOpen(false); if ('noteJoin' in n.dataset) cs1.openAccount();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) setOpen(false, true); });
document.addEventListener('pointerdown', (e) => { if (!list.hidden && !bell.contains(e.target)) setOpen(false); });
bell.addEventListener('focusout', (e) => { if (!list.hidden && e.relatedTarget && !bell.contains(e.relatedTarget)) setOpen(false); });

const paintStart = () => { paintSide(); paintKpi(); };
cs1.on('me', () => { paintBell(); if (isStart()) paintStart(); });
onRoute((r) => { setOpen(false); paintBell(); if (r.view === 'start') { if (!box.firstChild) paintCards(); paintStart(); } });
})();
