/* counterstrike.one – Schutz und Vertrauen: Case-Rechner, eigene Grenzen, Selbstcheck, Datenblick, Rechtliches. */
(() => {
'use strict';
const { $, $$, el, num, toast, data, first, onRoute, esc, me } = cs1;

/* ---------- Case-Realität ---------- */
/* 2017 über Perfect World veröffentlicht. Valve nennt die Werte im Spiel selbst nicht. */
const ODDS = [['Blau', 79.92], ['Lila', 15.98], ['Pink', 3.2], ['Rot', .64], ['Gold', .26]], GOLD = .0026;
first('schutz', () => {
  const box = $('[data-case]'), field = $('[data-case-n]'), price = $('[data-case-price]'), dots = $('[data-case-dots]'), out = Object.fromEntries($$('[data-c]').map((n) => [n.dataset.c, n]));
  dots.innerHTML = '<i></i>'.repeat(384) + '<i class="is-gold"></i>';
  const cash = (n) => `${num(n, n < 100 ? 2 : 0)} $`;
  const paint = () => {
    const n = +field.value, p = Math.max(0, Math.min(99, +price.value.replace(',', '.') || 0)), none = (1 - GOLD) ** n * 100, half = Math.ceil(Math.log(.5) / Math.log(1 - GOLD));
    $('[data-case-label]').textContent = `${n} ${n === 1 ? 'Case' : 'Cases'}`; $$('[data-quick]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.quick === n));
    out.cost.textContent = cash(n * p); out.none.textContent = `${num(none, none > 99 || none < 10 ? 1 : 0)} %`; out.bar.style.transform = `scaleX(${none / 100})`;
    out.expect.textContent = `Im Schnitt ${num(n * .7992, 0)}-mal Blau und ${num(n * GOLD, n < 40 ? 2 : 1)}-mal Gold.`;
    out.half.textContent = `Erst nach ${half} Cases steht die Chance auf wenigstens einmal Gold bei 50 %. Das sind ${cash(half * p)}, und in jedem zweiten Fall hast du trotzdem keins.`;
  };
  box.addEventListener('input', paint); box.addEventListener('submit', (e) => e.preventDefault());
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-quick]'); if (b) { field.value = b.dataset.quick; paint(); } });
  $('[data-case-odds]').innerHTML = ODDS.map(([n, p]) => `<li><span>${n}</span><b>${num(p, 2)} %</b></li>`).join(''); paint();
});

/* ---------- Eigene Grenzen und Selbstcheck ---------- */
const QUESTIONS = ['Hast du zuletzt mehr Geld für Cases oder Skins ausgegeben, als du wolltest?', 'Hast du schon mal Verlorenes wieder reinholen wollen?', 'Verheimlichst du manchmal, wie viel du spielst oder ausgibst?', 'Wirst du unruhig oder gereizt, wenn du nicht spielen oder öffnen kannst?', 'Hast du dir dafür schon Geld geliehen oder etwas verkauft?', 'Kommen Schlaf, Schule, Arbeit oder Freunde deshalb zu kurz?'];
first('grenzen', () => {
  const form = $('[data-limits]'), out = $('[data-limits-out]'), test = $('[data-selftest]'), verdict = $('[data-selftest-out]'), nameOf = (m) => (m > 900 ? 'ohne Grenze' : `${m} Minuten`), packs = (n) => (n === 0 ? 'keine Packs' : n === 1 ? '1 Pack' : `${n} Packs`);
  let sure = '';
  const mins = (n) => (n === 1 ? 'eine Minute' : `${n} Minuten`);
  const paint = () => {
    const g = cs1.guard(), locked = g.lock > Date.now(), left = Math.max(0, g.minutes * 60 - g.used);
    $$('input', form).forEach((i) => { i.checked = +i.value === (g.next ? g.next[i.name] : g[i.name]); });
    $('[data-limits-now]').textContent = `Heute gilt: ${packs(g.packs)}, ${nameOf(g.minutes)}. Benutzt: ${packs(g.opened)}, ${mins(Math.floor(g.used / 60))}.${g.minutes < 900 ? ` Es ${Math.ceil(left / 60) === 1 ? 'bleibt' : 'bleiben'} ${mins(Math.ceil(left / 60))}.` : ''}`;
    if (g.next) out.textContent = `Mehr gilt erst ab ${new Date(g.next.at).toLocaleString('de-DE', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} Uhr. So entscheidet dein ausgeschlafenes Ich.`;
    $('[data-lock-state]').textContent = locked ? cs1.blocked('pack') : 'Gerade ist keine Pause aktiv.';
    $$('[data-lock]').forEach((b) => { b.textContent = sure === b.dataset.lock ? 'Ja, wirklich sperren' : b.dataset.lock === '24' ? '24 Stunden Pause' : '7 Tage Pause'; });
  };
  form.addEventListener('change', () => { const f = form.elements, looser = cs1.setLimits(+f.packs.value, +f.minutes.value); if (!looser) out.textContent = 'Gilt ab sofort.'; paint(); });
  $('.locks').addEventListener('click', (e) => { const b = e.target.closest('[data-lock]'); if (!b) return; if (sure !== b.dataset.lock) { sure = b.dataset.lock; paint(); setTimeout(() => { if (sure) { sure = ''; paint(); } }, 6000); return; } sure = ''; cs1.lock(+b.dataset.lock); paint(); toast('Pause ist an. Gute Entscheidung.'); });
  test.innerHTML = QUESTIONS.map((q, i) => `<label class="tick"><input type="checkbox" value="${i}"><i><svg width="20" height="20" aria-hidden="true"><use href="#check"/></svg></i><span>${q}</span></label>`).join('');
  const judge = () => { const n = $$('input:checked', test).length; verdict.innerHTML = n === 0 ? 'Tippe an, was auf dich zutrifft. Nichts davon wird gespeichert.' : n < 3 ? `${n === 1 ? 'Eine Sache' : 'Zwei Sachen'} von sechs. Schau in den nächsten Wochen genauer hin und setz dir oben eine Grenze. Reden hilft auch schon jetzt.` : `${n} von sechs. Das solltest du nicht allein mit dir ausmachen. Ruf am besten heute an: <a href="tel:08001372700">0800 1 37 27 00</a>, kostenlos und anonym.`; };
  test.addEventListener('change', judge); judge(); cs1.on('guard', paint); onRoute((r) => { if (r.panel === 'grenzen') { $$('input', test).forEach((i) => { i.checked = false; }); judge(); out.textContent = ''; paint(); } });
});

/* Sanfter Hinweis nach mehreren Packs oder spät in der Nacht. Er sperrt nichts, er fragt nur. */
const nudge = el('dialog', { className: 'sheet sheet--small' }); nudge.setAttribute('aria-labelledby', 'nudge-titel'); document.body.append(nudge);
cs1.nudge = (title) => { if ($('dialog[open]')) return; nudge.innerHTML = `<div class="sheet__in"><h2 id="nudge-titel">${esc(title)}</h2><p>Die Karten sind morgen auch noch da. Magst du kurz durchatmen, bevor es weitergeht?</p><div class="actions"><button type="button" class="btn btn--main" data-breath-open>60 Sekunden atmen</button><button type="button" class="btn btn--line" data-close>Mir geht’s gut</button></div><p><a href="#mental/grenzen">Eigene Grenze setzen</a></p></div>`; nudge.showModal(); };
nudge.addEventListener('click', (e) => { if (e.target === nudge || e.target.closest('button, a')) nudge.close(); });

/* ---------- Datenblick ---------- */
/* Jeder gespeicherte Bereich taucht hier auf. Was in keiner Gruppe steht, landet von selbst unter „Sonstiges“. */
const AREAS = [['Konten, Punkte, Karten', ['me', 'people']], ['Beiträge, Likes, Meldungen', ['social']], ['Tage und Tagesziel', ['days', 'earned', 'coop', 'atem', 'seen']], ['Warmup', ['best', 'runs']], ['Academy und Notizen', ['done', 'notes', 'quiz', 'goal', 'audio']], ['Badges', ['badges']], ['Deine Grenzen', ['guard']], ['Stimmung und Mate', ['vibe', 'mate']], ['Crosshair, Sens, Schlaf', ['cross', 'sens', 'bed']], ['Umfragen, Events, Cup', ['polls', 'events', 'cup']], ['Korb, Codes, Voting', ['cart', 'wish', 'codes', 'votes']], ['GG-Wand', ['kudos']]];
const rest = Object.keys(data).filter((k) => !AREAS.some(([, keys]) => keys.includes(k))); if (rest.length) AREAS.push(['Sonstiges', rest]);
const area = (i) => Object.fromEntries(AREAS[i][1].map((k) => [k, data[k]]));
first('privat', () => {
  const list = $('[data-areas]'), raw = $('[data-raw]'), size = (n) => (n < 1024 ? `${n} Byte` : n < 1048576 ? `${num(n / 1024, 1)} KB` : `${num(n / 1048576, 1)} MB`); let open = 0, sure = 0;
  async function paint() {
    list.innerHTML = AREAS.map(([n], i) => `<li><button type="button" data-area="${i}" aria-pressed="${i === open}"><span>${n}</span><b>${size(JSON.stringify(area(i)).length)}</b></button></li>`).join('');
    raw.textContent = JSON.stringify(area(open), null, 2);
    const all = JSON.stringify(data), away = performance.getEntriesByType('resource').filter((r) => /^https?:/.test(r.name) && !r.name.startsWith(location.origin)).length;
    let files = []; try { if (await cs1.store.has()) files = await cs1.store.all('media'); } catch { /* gesperrt */ }
    $('[data-p="cookies"]').textContent = document.cookie ? document.cookie.split(';').length : 0; $('[data-p="calls"]').textContent = away; $('[data-p="size"]').textContent = size(new Blob([all]).size + files.reduce((s, f) => s + f.blob.size, 0)); $('[data-p="files"]').textContent = files.length;
  }
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-area]'); if (!b) return; open = +b.dataset.area; $$('button', list).forEach((o) => o.setAttribute('aria-pressed', o === b)); raw.textContent = JSON.stringify(area(open), null, 2); });
  $('[data-export]').addEventListener('click', async () => { let files = []; try { if (await cs1.store.has()) files = (await cs1.store.all('media')).map(({ blob, ...m }) => ({ ...m, bytes: blob.size, type: blob.type })); } catch { /* gesperrt */ } cs1.saveFile(`cs1-meine-daten-${cs1.today()}.json`, JSON.stringify({ exportiert: new Date().toISOString(), daten: data, medien: files }, null, 2), 'application/json'); toast('Deine Daten liegen in den Downloads.'); });
  $('[data-wipe-all]').addEventListener('click', (e) => { if (sure) { cs1.wipe(); return; } e.target.textContent = 'Wirklich alles löschen?'; sure = setTimeout(() => { sure = 0; e.target.textContent = 'Alles löschen'; }, 4000); });
  let queued = 0; cs1.watchers.push(() => { if (document.documentElement.dataset.view === 'privat' && !queued) queued = setTimeout(() => { queued = 0; paint(); }, 200); });
  onRoute((r) => { if (r.view === 'privat') paint(); });
});

/* ---------- Rechtliches: Vorlagen mit Platzhaltern, keine Rechtsberatung ---------- */
const DOCS = {
  impressum: ['Impressum', 'Hier steht, wer hinter der Seite steckt und wie man die Person erreicht.', [['Angaben nach § 5 DDG', '[Vor- und Nachname], [Straße und Hausnummer], [PLZ und Ort]'], ['Kontakt', 'E-Mail: [Adresse folgt]. Telefon oder ein anderer schneller Weg: [folgt]'], ['Verantwortlich nach § 18 Abs. 2 MStV', '[Name und Anschrift, falls journalistisch-redaktionelle Inhalte erscheinen]'], ['Marken', 'Counter-Strike ist eine Marke der Valve Corporation. counterstrike.one ist ein unabhängiges Community-Projekt und steht in keiner Verbindung zu Valve.'], ['Bilder', 'Die Fotos sind Pilotbilder. Vor dem öffentlichen Start werden sie durch echte Community-Fotos ersetzt, mit Einwilligung der gezeigten Personen und Namen der Fotografierenden: [folgt]']]],
  datenschutz: ['Datenschutz', 'Alles, was du hier eingibst, bleibt auf deinem Gerät, und du kannst es jederzeit selbst löschen.', [['Verantwortlich', '[Name und Anschrift wie im Impressum]'], ['Was gespeichert wird', 'Einstellungen, Beiträge, Spielstände und Demo-Konten liegen im localStorage deines Browsers. Schlüssel und hochgeladene Medien liegen in der IndexedDB. Die Seite sendet diese Daten nicht. Gespeichert wird erst, wenn du etwas antippst oder eintippst. Grundlage ist § 25 Abs. 2 Nr. 2 TDDDG [Einordnung prüfen lassen].'], ['Cookies und Tracking', 'Keine Cookies, keine Analyse, keine Schriften oder Skripte von anderen Servern.'], ['Hosting', 'Beim Abruf verarbeitet der Hoster technisch nötige Daten wie IP-Adresse und Zeitpunkt. Anbieter, Ort, Dauer und Vertrag: [folgt mit der Wahl des Hosters]. Grundlage: Art. 6 Abs. 1 lit. f DSGVO.'], ['Mikrofon', 'Der Pegel-Check fragt vorher um Erlaubnis, nimmt nichts auf und sendet nichts.'], ['Deine Rechte', 'Auskunft, Berichtigung, Löschung, Einschränkung, Übertragbarkeit, Widerspruch und Beschwerde bei einer Aufsichtsbehörde (Art. 15 bis 21 und 77 DSGVO). Für alles auf deinem Gerät geht das sofort unter „Meine Daten“.']]],
  regeln: ['Nutzungsregeln', 'Sei nett, spiel fair, poste nur, was dir gehört.', [['Geltung', 'Diese Regeln gelten für counterstrike.one und die zugehörigen Kanäle. Stand: Entwurf.'], ['Verhalten', 'Es gilt der cs1-Kodex. Nicht erlaubt sind Beleidigungen, Diskriminierung, öffentliche Cheat-Vorwürfe gegen Personen, private Daten anderer und unerlaubte Hilfsmittel.'], ['Deine Inhalte', 'Du behältst die Rechte an deinen Beiträgen. Lade nur hoch, was du selbst gemacht hast oder verwenden darfst.'], ['Punkte und Karten', 'Punkte, Karten und Staub haben keinen Geldwert. Man kann sie weder kaufen noch verkaufen, tauschen oder auszahlen.'], ['Haftung', '[Klausel nach rechtlicher Prüfung]']]],
  admins: ['Admin-Guidelines', 'Admins sind bekannt, erklären ihre Entscheidungen und bannen nur, wenn nichts anderes mehr hilft.', [['Wer Admin ist', 'Das Community-Admin-Team ist persönlich bekannt und verifiziert. Alle haben sich den Community-Guidelines verpflichtet.'], ['Vorgehen', 'Erst reden, dann verwarnen. Gekickt oder gebannt wird nur bei grobem Fehlverhalten.'], ['Begründung', 'Vorschlag für den Live-Betrieb: Jede Maßnahme bekommt einen kurzen Grund, und die betroffene Person kann widersprechen. Eine zweite Person aus dem Team schaut darauf. [Freigabe durch das Admin-Team offen]'], ['Was als grobes Fehlverhalten gilt', '[Liste folgt durch das Admin-Team]']]],
  spielerschutz: ['Spielerschutz', 'Bei cs1 gibt es nichts zu verzocken, und wenn dir Cases zu viel werden, helfen wir dir raus.', [['Unser Versprechen', 'Keine Case-Seiten, keine Skin-Wetten, keine Codes dafür, keine Packs gegen Geld. Auch nicht mit Partnern.'], ['Unsere Packs', 'Karten-Packs gibt es täglich gratis oder für erspielte Punkte. Die Chancen stehen offen daneben. Es gibt kein Beinahe-Gewinnen und keine Serien, die verfallen.'], ['Grenzen', 'Du kannst Packs und Spielzeit begrenzen. Strenger gilt sofort, lockerer erst nach 24 Stunden. Eine Sperre bleibt bestehen, auch wenn du deine Daten löschst.'], ['Hilfe', 'check-dein-spiel.de, 0800 1 37 27 00, kostenlos und anonym.']]],
  werbung: ['Werbung und Partner', 'Bezahltes steht immer als Anzeige da, und manche Angebote nehmen wir nie an.', [['Kennzeichnung', 'Bezahlte Inhalte tragen direkt am Inhalt das Wort „Anzeige“, Partner das Wort „Partner“. Das gilt auch für Produkte, die wir gestellt bekommen.'], ['Was wir ablehnen', 'Case-Seiten, Skin-Glücksspiel, Wetten, unerlaubte Hilfsmittel und Produkte mit Gesundheitsversprechen.'], ['Einfluss', 'Partner bestimmen keine Reviews. Derzeit gibt es keine Partner.']]],
  barrierefrei: ['Barrierefreiheit', 'Die Seite soll für alle funktionieren. Wenn etwas hakt, sag uns Bescheid.', [['Ziel', 'Wir richten uns nach WCAG 2.2, Stufe AA. Eine externe Prüfung gab es noch nicht.'], ['Was schon geht', 'Bedienung mit Tastatur und Touch, sichtbarer Fokus, weniger Bewegung nach Systemeinstellung, Texte zu allen gezeichneten Inhalten.'], ['Was noch fehlt', 'Aim-Arena und Reaktions-Check brauchen Sehen und schnelles Tippen. Für sie gibt es noch keine gleichwertige Alternative.'], ['Feedback', '[Kontaktadresse folgt]']]],
  jugendschutz: ['Jugendschutz', 'Für Jüngere gibt es hier nichts zu kaufen, nichts zu verzocken und immer jemanden zum Reden.', [['Alter', 'Für Counter-Strike 2 gelten die Altersangaben der Plattform, auf der du spielst. [Mindestalter für die Community festlegen]'], ['Kontakt', 'Private Daten gehören nicht in den Voice und nicht in Beiträge. Wer bedrängt wird, meldet sich bei einem Admin.'], ['Hilfe', 'Nummer gegen Kummer für Kinder und Jugendliche: 116 111. Fürs Mobbing im Netz auch juuuport.de.'], ['Beauftragte Person', '[Falls nötig: Jugendschutzbeauftragte Person benennen]']]],
  transparenz: ['Transparenzbericht', 'Hier steht später, wie oft gemeldet und eingegriffen wurde.', null],
  kontakt: ['Kontakt', 'Am schnellsten triffst du uns auf TeamSpeak.', [['Community', 'Unser Zuhause ist der TeamSpeak-3-Server. Die Adresse folgt nach der Freigabe.'], ['Admin-Team', '[Kontaktweg folgt]'], ['Presse und Partner', '[Kontaktweg folgt]'], ['Rechtliches und Meldungen', '[Kontaktweg folgt, auch für Hinweise nach dem Digital Services Act]']]],
};
first('legal', () => {
  const nav = $('[data-legal-nav]'), main = $('[data-legal]'), tabs = $$('[data-legal-mode]'); let id = 'impressum', plain = false;
  nav.innerHTML = Object.entries(DOCS).map(([k, d]) => `<a href="#legal/${k}">${d[0]}</a>`).join('');
  const paint = () => {
    const [title, short, parts] = DOCS[id], S = data.social, rows = parts || [['Dieses Gerät', `Meldungen: ${S.reports.length}. Von dir ausgeblendet: ${S.hidden.length}. Eigene Beiträge: ${S.posts.length}.`], ['Live-Betrieb', 'Geplant ist ein Bericht je Quartal: Meldungen, Maßnahmen, Widersprüche und wie lange eine Antwort gedauert hat. Zahlen gibt es erst, wenn es sie wirklich gibt.']];
    main.innerHTML = `<h2>${title}</h2>${plain ? `<p class="legal__plain">${short}</p>` : rows.map(([h, p]) => `<h3>${h}</h3><p>${p}</p>`).join('')}`;
    tabs.forEach((b) => b.setAttribute('aria-pressed', (b.dataset.legalMode === 'plain') === plain)); $$('a', nav).forEach((a) => (a.hash === `#legal/${id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  };
  tabs.forEach((b) => b.addEventListener('click', () => { plain = b.dataset.legalMode === 'plain'; paint(); }));
  onRoute((r) => { if (r.view === 'legal') { id = DOCS[r.rest] ? r.rest : 'impressum'; paint(); } });
});
cs1.DOCS = DOCS;
})();
