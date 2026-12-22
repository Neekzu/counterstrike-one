/* counterstrike.one – Startseite „Heute“: ein Blick in Feed, Events, Deck und Tagesziel. Lädt als letzte Datei. */
(() => {
'use strict';
const { $, data, onRoute, esc } = cs1;
const box = $('[data-today]');
function paint() {
  const day = new Date(), now = day.getDay(), next = [...cs1.EVENTS].sort((a, b) => (a.day - now + 7) % 7 - (b.day - now + 7) % 7)[0], card = cs1.CARDS[(day.getDate() * 7 + day.getMonth() * 3) % 24], talk = data.social.posts[0] || cs1.POSTS[1 + day.getDate() % 3], c = cs1.coop(), date = (next.day - now + 7) % 7;
  box.innerHTML = `<a class="tile tile--talk" href="#feed">${talk.photo ? `<div class="tile__shot">${cs1.photo(talk.photo, { alt: '' })}</div>` : cs1.face(talk.by, 52)}<blockquote>${esc((talk.text || talk.de || 'Neues im Feed').slice(0, 170))}</blockquote><span>${esc(cs1.person(talk.by)?.name || '')} im Feed</span></a>
<a class="tile tile--card" href="#deck/album"><span class="tile__face">${cs1.cardFace(card.id)}</span><strong>Karte des Tages</strong><span>${esc(card.text)}</span></a>
<a class="tile tile--event" href="#live/events"><b>${date === 0 ? 'Heute' : date === 1 ? 'Morgen' : ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][next.day]}</b><strong>${esc(next.title)}</strong><span>${next.time} Uhr, Beispieltermin</span></a>
<a class="tile tile--coop" href="#warmup"><b>${Math.min(c.n, cs1.GOAL)}<small> von ${cs1.GOAL}</small></b><strong>Heute gemeinsam</strong><span>Jedes Warmup zählt für alle.</span></a>`;
}
cs1.on('me', () => { if (document.documentElement.dataset.view === 'start') paint(); });
onRoute((r) => { if (r.view === 'start') paint(); });
/* Ab hier steht alles. Erst jetzt zeigt CSS auch direkt aufgerufene Unterseiten, damit nichts nachrutscht. */
document.documentElement.classList.add('is-ready');
cs1.center(document.documentElement.dataset.view);
})();
