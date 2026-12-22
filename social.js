/* counterstrike.one – Feed, Kommentare, Awards, Meldungen, Reviews, Galerie, Clips, Profile.
   Eigene Beiträge liegen in localStorage, Bilder und Videos in der IndexedDB dieses Browsers. */
(() => {
'use strict';
const { $, $$, el, clamp, toast, copy, data, save, first, onRoute, esc, me, isMe, person, touch } = cs1;
const S = data.social, uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const icon = (d, fill) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const I = { heart: 'M12 20C5 14.500 3.500 11.500 3.500 8.500a4.300 4.300 0 0 1 8.500-1.500 4.300 4.300 0 0 1 8.500 1.500c0 3-1.500 6-8.500 11.500z', talk: 'M4 5h16v11h-9l-5 4v-4H4z', save: 'M6 4h12v16l-6-4.500L6 20z', award: 'M12 14a5.500 5.500 0 1 0-.1 0M8.500 13 7 21l5-2.500L17 21l-1.500-8' };

/* ---------- Alles, was im Feed stehen kann ---------- */
const news = cs1.UPDATES.map((u, i) => ({ id: `n${i}`, kind: 'news', by: '', tags: ['news', ...(u.cat === 'fairplay' ? ['fairplay'] : []), ...(u.cat === 'basics' ? ['einstieg'] : [])], text: `${u.title}. ${u.text}`, u }));
const reviews = () => [...S.reviews, ...cs1.REVIEWS];
const reviewItems = () => reviews().map((r) => ({ id: `f${r.id}`, kind: 'review', by: r.by, tags: ['review', ...(r.stars > 3 ? ['fairplay'] : [])], text: `${r.title}. ${r.text}`, r }));
const posts = () => [...S.posts, ...cs1.POSTS];
const postById = (id) => posts().find((p) => p.id === id);
const flat = (list) => list.flatMap((c) => [c, ...flat(c.replies || [])]);
const seedComments = (p) => flat(p.comments || []);
const likesOf = (x) => S.likes[x.id] || x.likes || [];
const awardsOf = (p) => S.awards[p.id] || p.awards || {};
const hidden = (id) => S.hidden.includes(id);
/** Ruf einer Person: Likes zählen 1, Awards 3, hilfreiche Reviews 1. */
cs1.fame = (id) => {
  let karma = 0, total = 0; const by = {};
  const add = (x) => { if (x.by === id) karma += likesOf(x).length; };
  for (const p of posts()) { add(p); seedComments(p).forEach(add); if (p.by === id) for (const [k, who] of Object.entries(awardsOf(p))) { by[k] = (by[k] || 0) + who.length; total += who.length; karma += who.length * 3; } }
  S.comments.forEach(add);
  for (const r of reviews()) if (r.by === id) karma += (S.helpful[r.id] || r.helpful || []).length;
  return { karma, total, by };
};
const face = (id, size = 44) => { const p = person(id); return `<span class="face-tag face-tag--${p?.accent || 'teal'} ring-${p?.frame || ''}" style="--s:${size}px">${cs1.emblem(p?.emblem || 'e_herz', size * .56)}</span>`; };
const nameLink = (id) => `<a class="who" href="#profil/${esc(id)}">${esc(person(id)?.name || 'Gelöschtes Konto')}</a>`;
const when = (at) => { if (!at) return 'Beispiel'; const m = Math.round((Date.now() - at) / 6e4); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : new Date(at).toLocaleDateString('de-DE'); };
Object.assign(cs1, { face, nameLink });

/* ---------- Eigene Grafiken ---------- */
cs1.artSvg = (id) => { const a = cs1.ARTS.find((x) => x.id === id), c = cs1.HEX[a.accent], n = cs1.ARTS.indexOf(a), u = `g${id}${Math.floor(Math.random() * 1e6)}`; return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" class="art" role="img" aria-label="${esc(a.title)}"><defs><radialGradient id="${u}" cx="${a.accent === 'amber' ? 1 : 0}" cy="${a.accent === 'amber' ? 0 : 1}" r="1.050"><stop offset="0" stop-color="${c[0]}" stop-opacity=".62"/><stop offset="1" stop-color="${c[0]}" stop-opacity="0"/></radialGradient></defs><rect width="400" height="300" fill="#16203A"/><rect width="400" height="300" fill="url(#${u})"/><g transform="translate(${[74, 90, 66, 82, 70, 76, 72, 78, 76][n]} ${[26, 18, 16, 22, 24, 14, 12, 26, 12][n]}) scale(2.55)">${cs1.solid(a.d, 13, c, 20)}</g></svg>`; };

/* ---------- Medien ---------- */
const urls = new Map();
const mediaUrl = (m) => { if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob)); return urls.get(m.id); };
/** Bilder werden neu gezeichnet und verkleinert. Dabei fallen Standort und Kameradaten weg. */
/** Eigene Hinweise sind deutsch, Meldungen des Browsers nicht. */
const fileNote = (err) => (err instanceof DOMException || !err.message ? 'Die Datei ließ sich nicht öffnen.' : err.message);
async function takeFile(file) {
  const base = { id: uid('m'), by: data.me, at: Date.now(), title: file.name.replace(/\.[^.]+$/, '').slice(0, 40) };
  if (file.type.startsWith('image/')) {
    const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); img.close();
    const blob = await new Promise((yes) => c.toBlob(yes, 'image/webp', .86));
    return { ...base, kind: 'image', blob, w: c.width, h: c.height };
  }
  if (file.type.startsWith('video/')) {
    if (file.size > 60 * 1048576) throw new Error('Das Video ist größer als 60 MB. Schneide es bitte etwas kürzer.');
    const v = el('video', { preload: 'metadata', muted: true, src: URL.createObjectURL(file) });
    await new Promise((yes, no) => { v.onloadedmetadata = yes; v.onerror = () => no(new Error('Dieses Videoformat kann dein Browser nicht abspielen.')); });
    const size = { w: v.videoWidth || 16, h: v.videoHeight || 9 }; URL.revokeObjectURL(v.src);
    return { ...base, kind: 'video', blob: file, ...size };
  }
  throw new Error('Bitte ein Bild oder ein Video auswählen.');
}
const media = new Map();
const loadMedia = cs1.store.has().then((yes) => (yes ? cs1.store.all('media') : [])).then((list) => list.forEach((m) => media.set(m.id, m))).catch(() => {});
async function keepMedia(m) { try { await cs1.store.put('media', m); } catch { toast('Der Speicher ist voll oder gesperrt. Das gilt nur bis zum Neuladen.'); } media.set(m.id, m); }
async function dropMedia(id) { media.delete(id); try { await cs1.store.del('media', id); } catch { /* war nur im Arbeitsspeicher */ } }
const mediaHtml = (m) => (!m ? '<p class="talk__lost">Diese Datei liegt nicht mehr auf dem Gerät.</p>' : m.kind === 'image' ? `<img src="${mediaUrl(m)}" width="${m.w}" height="${m.h}" alt="${esc(m.title)}">` : `<video src="${mediaUrl(m)}" width="${m.w}" height="${m.h}" controls playsinline preload="metadata"></video>`);

/* ---------- Melden ---------- */
const report = el('dialog', { className: 'sheet' }); report.setAttribute('aria-labelledby', 'melden-titel'); document.body.append(report);
let reportId = '', reportFrom = null;
const REASONS = ['Beleidigung', 'Cheat-Vorwurf', 'Spam', 'Private Daten', 'Etwas anderes'];
function openReport(id) {
  reportId = id; reportFrom = document.activeElement;
  report.innerHTML = `<div class="sheet__in"><div class="sheet__top"><h2 id="melden-titel">${id ? 'Beitrag melden' : 'Deine Meldungen'}</h2><button type="button" class="btn btn--line" data-close>Schließen</button></div>${id ? `<form><fieldset class="chips"><legend>Was stört dich?</legend><div>${REASONS.map((r, i) => `<label><input type="radio" name="reason" value="${r}" ${i ? '' : 'checked'}><span>${r}</span></label>`).join('')}</div></fieldset><label class="tick"><input type="checkbox" name="hide" checked><i><svg width="20" height="20" aria-hidden="true"><use href="#check"/></svg></i><span>Den Beitrag für mich ausblenden</span></label><button type="submit" class="btn btn--main">Melden</button><p class="source">In der Demo landet die Meldung in deiner Liste auf diesem Gerät. Im Live-Betrieb geht sie an das Admin-Team.</p></form>` : ''}<h3>Protokoll</h3>${S.reports.length ? `<ul class="modlog">${S.reports.map((r) => `<li><div><b>${esc(r.reason)}</b><p>„${esc(r.text)}“</p><time>${new Date(r.at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</time></div>${hidden(r.id) ? `<button type="button" class="textbtn" data-unhide="${r.id}">Wieder zeigen</button>` : '<span>sichtbar</span>'}</li>`).join('')}</ul>` : '<p>Noch nichts gemeldet. Schön.</p>'}</div>`;
  if (!report.open) report.showModal();
}
report.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.elements, x = postById(reportId) || findComment(reportId) || {}; S.reports.unshift({ id: reportId, reason: f.reason.value, text: (x.text || x.de || '').slice(0, 90), at: Date.now() }); if (f.hide.checked && !hidden(reportId)) S.hidden.push(reportId); save(); report.close(); paintFeed(); toast('Danke fürs Melden.'); });
report.addEventListener('click', (e) => { if (e.target === report || e.target.closest('[data-close]')) report.close(); const u = e.target.closest('[data-unhide]'); if (u) { S.hidden = S.hidden.filter((x) => x !== u.dataset.unhide); save(); openReport(''); paintFeed(); } });
report.addEventListener('close', () => reportFrom?.isConnected && reportFrom.focus({ preventScroll: true }));
const findComment = (id) => S.comments.find((c) => c.id === id) || cs1.POSTS.flatMap(seedComments).find((c) => c.id === id);

/* ---------- Ein Beitrag ---------- */
const lang = new Map(), openTalk = new Set(), openAward = new Set();
const bodyText = (x) => lang.get(x.id)?.text ?? (x.text || x.de);
const nativeOf = (x) => x.lang || (x.text ? cs1.guessLang(x.text) : 'de');
const turnLabel = (x) => (lang.has(x.id) ? 'Original' : nativeOf(x) === 'de' ? 'Auf Englisch' : 'Auf Deutsch');
const turnNote = (x) => { const l = lang.get(x.id); return l ? (l.rough ? 'Grob Wort für Wort, ohne Internet. CS-Begriffe bleiben.' : 'Übersetzt. CS-Begriffe bleiben.') : ''; };
function comment(c, depth, kids) {
  const mine = isMe(c.by), liked = likesOf(c).includes(data.me);
  return `<li class="say-it" data-comment="${c.id}">${face(c.by, 34)}<div><p class="say-it__who">${nameLink(c.by)}<small>${esc(cs1.ITEMS[person(c.by)?.title]?.name || '')}</small><time>${when(c.at)}</time></p>${hidden(c.id) ? '<p class="talk__lost">Von dir ausgeblendet.</p>' : `<p data-text="${c.id}">${esc(bodyText(c))}</p><p class="talk__note" data-note="${c.id}">${turnNote(c)}</p>`}<p class="say-it__do"><button type="button" data-like="${c.id}" aria-pressed="${liked}" aria-label="Gefällt mir, ${likesOf(c).length}">${icon(I.heart, liked)}${likesOf(c).length || ''}</button>${depth < 2 ? `<button type="button" data-reply="${c.id}">Antworten</button>` : ''}<button type="button" data-turn="${c.id}">${turnLabel(c)}</button>${mine ? `<button type="button" data-erase="${c.id}">Löschen</button>` : `<button type="button" data-report="${c.id}">Melden</button>`}</p>${kids.length ? `<ul>${kids.join('')}</ul>` : ''}</div></li>`;
}
function thread(p) {
  const own = S.comments.filter((c) => c.post === p.id), build = (list, parent, depth) => [...(list || []).map((c) => comment(c, depth, build(c.replies, c.id, depth + 1))), ...own.filter((c) => (c.parent || '') === parent).map((c) => comment(c, depth, build([], c.id, depth + 1)))];
  return build(p.comments, '', 0).join('');
}
const countTalk = (p) => seedComments(p).length + S.comments.filter((c) => c.post === p.id).length;
function foot(p) {
  const likes = likesOf(p), liked = likes.includes(data.me), aw = Object.entries(awardsOf(p)).filter(([, who]) => who.length), saved = me().saves.includes(p.id), n = countTalk(p), mine = isMe(p.by);
  return `${aw.length ? `<ul class="awards">${aw.map(([k, who]) => `<li title="von ${who.map((w) => esc(person(w)?.name || '')).join(', ')}"><svg viewBox="0 0 100 100" width="22" height="22" aria-hidden="true"><path d="${cs1.AWARDS[k]}"/></svg>${esc(k)}${who.length > 1 ? ` ${who.length}` : ''}</li>`).join('')}</ul>` : ''}
<div class="talk__do"><button type="button" data-like="${p.id}" aria-pressed="${liked}" aria-label="Gefällt mir, ${likes.length}">${icon(I.heart, liked)}<span>${likes.length}</span></button><button type="button" data-open="${p.id}" aria-expanded="${openTalk.has(p.id)}" aria-label="Kommentare, ${n}">${icon(I.talk)}<span>${n}</span></button><button type="button" data-award="${p.id}" aria-expanded="${openAward.has(p.id)}" ${mine ? 'disabled' : ''}>${icon(I.award)}<span>Award</span></button><button type="button" data-save="${p.id}" aria-pressed="${saved}">${icon(I.save, saved)}<span>${saved ? 'Gemerkt' : 'Merken'}</span></button>${p.de || p.en || p.text ? `<button type="button" class="is-text" data-turn="${p.id}">${turnLabel(p)}</button>` : ''}${mine ? `<button type="button" class="is-text" data-erase="${p.id}">Löschen</button>` : `<button type="button" class="is-text" data-report="${p.id}">Melden</button>`}</div>
${openAward.has(p.id) ? `<div class="award-pick" role="group" aria-label="Award verleihen">${Object.entries(cs1.AWARDS).map(([k, d]) => { const on = (awardsOf(p)[k] || []).includes(data.me); return `<button type="button" data-give="${esc(k)}" data-for="${p.id}" aria-pressed="${on}"><svg viewBox="0 0 100 100" width="34" height="34" aria-hidden="true"><path d="${d}"/></svg>${esc(k)}</button>`; }).join('')}</div>` : ''}
${openTalk.has(p.id) ? `<ul class="thread">${thread(p)}</ul><form class="reply" data-reply-form="${p.id}"><label class="field"><span data-reply-to>Dein Kommentar</span><input type="text" name="text" maxlength="280" autocomplete="off" required></label><button type="submit" class="btn btn--main">Senden</button><div class="mod" data-mod hidden></div></form>` : ''}`;
}
function article(p) {
  if (p.kind === 'news') { const { u } = p; return `<article class="talk talk--news">${u.pic ? `<div class="talk__pic">${cs1.newsPic(u)}</div>` : ''}<p class="talk__who"><b>CS2-News</b>${u.date ? `<time>${u.date.split('-').reverse().join('.')}</time>` : ''}</p><h3>${esc(u.title)}</h3><p>${esc(u.text)}</p><p class="talk__links">${u.go ? `<a href="${u.go[0]}"${u.go[2] ? ` data-drill="${u.go[2]}"` : ''}>${esc(u.go[1])}</a>` : ''}${u.url ? `<a href="${u.url}" target="_blank" rel="noopener noreferrer">${esc(u.link)}</a>` : ''}</p></article>`; }
  if (p.kind === 'review') return `<article class="talk talk--review"><p class="talk__who">${face(p.by)}${nameLink(p.by)}<small>Review, ${esc(p.r.cat)}</small></p><h3>${esc(p.r.title)}</h3>${stars(p.r.stars)}<p>${esc(p.r.text)}</p><p class="talk__links"><a href="#feed/reviews">Alle Reviews</a></p></article>`;
  if (hidden(p.id)) return `<article class="talk talk--off"><p>Diesen Beitrag hast du ausgeblendet.</p><button type="button" class="textbtn" data-unhide="${p.id}">Wieder zeigen</button></article>`;
  return `<article class="talk" data-post="${p.id}"><p class="talk__who">${face(p.by)}${nameLink(p.by)}<small>${esc(cs1.ITEMS[person(p.by)?.title]?.name || '')}</small><time>${when(p.at)}</time></p><p class="talk__text" data-text="${p.id}">${esc(bodyText(p))}</p><p class="talk__note" data-note="${p.id}">${turnNote(p)}</p>${p.art ? `<a class="talk__art" href="#feed/bilder">${cs1.artSvg(p.art)}</a>` : ''}${p.photo ? `<button type="button" class="talk__photo" data-shot-open="${p.photo}" aria-label="Bild groß ansehen">${cs1.photo(p.photo)}</button>` : ''}${p.clip ? `<div class="talk__clip" data-clip-host="${p.clip}"></div>` : ''}${p.media ? `<div class="talk__media">${mediaHtml(media.get(p.media))}</div>` : ''}${p.go ? `<p class="talk__links"><a href="${p.go[0]}">${esc(p.go[1])}</a></p>` : ''}<div data-foot>${foot(p)}</div></article>`;
}
const stars = (n) => `<p class="stars" role="img" aria-label="${n} von 5 Sternen">${[1, 2, 3, 4, 5].map((i) => `<svg viewBox="0 0 24 24" width="24" height="24" class="${i <= n ? 'is-on' : ''}" aria-hidden="true"><path d="m12 3 2.700 5.800 6.300.8-4.600 4.400 1.200 6.200L12 17.100 6.400 20.200l1.200-6.200L3 9.600l6.300-.8z"/></svg>`).join('')}</p>`;
const mountClips = (root) => $$('[data-clip-host]', root).forEach((h) => { if (!h.firstChild) cs1.player(h, [h.dataset.clipHost], { label: cs1.CLIPS[h.dataset.clipHost].title }); });

/* Ein gemeinsamer Zuhörer für alle Orte, an denen Beiträge stehen. */
function refresh(id, focus) { const node = $(`.view:not([hidden]) [data-post="${id}"]`) && $$(`[data-post="${id}"]`); (node || []).forEach((n) => { const reply = $('[name="text"]', n)?.value || ''; $('[data-foot]', n).innerHTML = foot(postById(id)); const f = $('[name="text"]', n); if (f) { f.value = reply; bindReply(n); } }); if (focus) node?.find((n) => n.offsetParent)?.querySelector(focus)?.focus({ preventScroll: true }); }
function bindReply(n) { const f = $('[data-reply-form]', n); if (!f || f.dataset.on) return; f.dataset.on = '1'; const b = $('[type="submit"]', f); cs1.guardText(f.elements.text, $('[data-mod]', f), (ok) => { b.disabled = !ok; }); }
const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const postOf = (node) => node.closest('[data-post]')?.dataset.post;
async function turn(id) {
  const x = postById(id) || findComment(id); if (!x) return;
  if (lang.has(id)) lang.delete(id);
  else { const to = nativeOf(x) === 'de' ? 'en' : 'de', r = x.de ? { text: x.en } : await cs1.translate(x.text, to); if (r.same) { toast('Das ist schon in dieser Sprache.'); return; } lang.set(id, r); }
  $$(`[data-text="${id}"]`).forEach((n) => { n.textContent = bodyText(x); n.lang = lang.has(id) ? (nativeOf(x) === 'de' ? 'en' : 'de') : nativeOf(x); }); $$(`[data-note="${id}"]`).forEach((n) => { n.textContent = turnNote(x); }); $$(`[data-turn="${id}"]`).forEach((n) => { n.textContent = turnLabel(x); });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.talk button, .profile button'); if (!b) return; const d = b.dataset, pid = postOf(b);
  if (d.like) { const x = postById(d.like) || findComment(d.like); S.likes[d.like] = toggle(likesOf(x), data.me); touch(); refresh(pid, `[data-like="${d.like}"]`); }
  if (d.open) { if (openTalk.has(d.open)) openTalk.delete(d.open); else openTalk.add(d.open); refresh(d.open, `[data-open="${d.open}"]`); $$(`[data-post="${d.open}"]`).forEach(bindReply); }
  if (d.award) { if (openAward.has(d.award)) openAward.delete(d.award); else openAward.add(d.award); refresh(d.award, `[data-award="${d.award}"]`); }
  if (d.give) { const p = postById(d.for), all = { ...awardsOf(p) }, had = (all[d.give] || []).includes(data.me); all[d.give] = toggle(all[d.give] || [], data.me); S.awards[p.id] = all; openAward.delete(p.id); touch(); refresh(p.id, `[data-award="${p.id}"]`); if (!had) toast(`${d.give} für ${person(p.by).name}. Schöne Geste.`); }
  if (d.save) { me().saves = toggle(me().saves, d.save); touch(); refresh(d.save, `[data-save="${d.save}"]`); }
  if (d.turn) turn(d.turn);
  if (d.report) openReport(d.report);
  if (d.unhide) { S.hidden = S.hidden.filter((x) => x !== d.unhide); save(); paintFeed(); }
  if (d.reply) { const n = b.closest('[data-post]'), f = $('[data-reply-form]', n); f.dataset.parent = d.reply; $('[data-reply-to]', f).textContent = `Antwort an ${person(findComment(d.reply).by).name}`; f.elements.text.focus(); }
  if (d.erase) { const gone = d.erase, p = S.posts.find((x) => x.id === gone); if (p) { if (p.media) dropMedia(p.media); S.posts = S.posts.filter((x) => x !== p); S.comments = S.comments.filter((c) => c.post !== gone); touch(); paintFeed(); cs1.emit('posts'); } else { const lost = new Set([gone]); for (let grew = true; grew;) { grew = false; for (const c of S.comments) if (!lost.has(c.id) && lost.has(c.parent)) { lost.add(c.id); grew = true; } } S.comments = S.comments.filter((c) => !lost.has(c.id)); touch(); refresh(pid, `[data-open="${pid}"]`); } toast('Gelöscht.'); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-reply-form]'); if (!f) return; e.preventDefault();
  const text = f.elements.text.value.trim(), post = f.dataset.replyForm; if (!text || $('[type="submit"]', f).disabled) return;
  const parent = f.dataset.parent || ''; f.elements.text.value = ''; S.comments.push({ id: uid('c'), post, parent, by: data.me, text, at: Date.now() }); cs1.earn('comment'); touch(); refresh(post, '[data-reply-form] input');
});

/* ---------- Feed ---------- */
const ASKS = ['Nur ruhige News ohne Turnier-Spoiler', 'Nur Fairplay und Reviews', 'Alles von CHRISP', 'Taktik und Clips', 'Etwas zum Lachen'];
let paintFeed = () => {};
function mixAll() {
  /* Ohne Filter: nach je drei Beiträgen kommt etwas aus News oder Reviews. */
  const extra = [news[0], reviewItems()[0], news[1], reviewItems()[2], news[2]], out = [];
  posts().forEach((p, i) => { out.push(p); if (i % 3 === 2 && extra.length) out.push(extra.shift()); }); return out;
}
first('feed', () => {
  const list = $('[data-posts]'), chips = $('[data-rules]'), wish = $('[data-wish]'), form = $('[data-compose]'), text = form.elements.text, send = $('[data-send]', form), mod = $('[data-mod]', form), count = $('[data-len]', form), pre = $('[data-attach]', form), out = $('[data-feed-count]');
  let attached = null, mode = 'alle', ok = true;
  $('[data-asks]').innerHTML = ASKS.map((a) => `<button type="button" data-ask="${a}">${a}</button>`).join('');
  $('[data-topics]').innerHTML = cs1.TOPICS.filter(([id]) => !['news', 'review', 'bild', 'clip'].includes(id)).map(([id, n], i) => `<label><input type="radio" name="topic" value="${id}" ${id === 'community' ? 'checked' : ''}><span>${n}</span></label>`).join('');
  const paintRules = () => { chips.innerHTML = S.rules.length ? S.rules.map((r, i) => `<li><button type="button" data-drop="${i}" aria-label="${esc(cs1.ruleName(r))} entfernen">${esc(cs1.ruleName(r))}<i aria-hidden="true">×</i></button></li>`).join('') + '<li><button type="button" class="textbtn" data-drop="all">Alle Regeln entfernen</button></li>' : ''; $$('[data-ask]').forEach((b) => b.setAttribute('aria-pressed', JSON.stringify(cs1.readWish(b.dataset.ask)) === JSON.stringify(S.rules))); };
  paintFeed = () => {
    const mine = mode === 'mein', p = me(), all = mine ? posts().filter((x) => p.follows.includes(x.by) || p.saves.includes(x.id) || isMe(x.by)) : S.rules.length ? [...posts(), ...reviewItems(), ...news] : mixAll(), shown = all.filter((x) => cs1.fitsRules(x, S.rules));
    list.innerHTML = shown.length ? shown.map(article).join('') : `<div class="talk talk--off"><p>${mine ? 'Hier ist es noch leer. Folge jemandem oder merk dir einen Beitrag.' : 'Dazu gibt es gerade nichts. Nimm oben eine Regel weg.'}</p></div>`;
    out.textContent = S.rules.length ? `${shown.length} von ${all.length} Beiträgen passen` : mine ? 'Leute, denen du folgst, und alles, was du dir gemerkt hast' : ''; out.hidden = !out.textContent;
    mountClips(list); $$('[data-post]', list).forEach(bindReply); paintRules();
  };
  const apply = (value) => { S.rules = cs1.readWish(value); save(); paintFeed(); };
  $('[data-wish-form]').addEventListener('submit', (e) => { e.preventDefault(); apply(wish.value); });
  let wait = 0; wish.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => apply(wish.value), 180); });
  $('[data-asks]').addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (!b) return; const on = b.getAttribute('aria-pressed') === 'true'; wish.value = on ? '' : b.dataset.ask; apply(wish.value); });
  chips.addEventListener('click', (e) => { const b = e.target.closest('[data-drop]'); if (!b) return; S.rules = b.dataset.drop === 'all' ? [] : S.rules.filter((_, i) => i !== +b.dataset.drop); if (!S.rules.length) wish.value = ''; save(); paintFeed(); wish.focus({ preventScroll: true }); });
  /* Schreiben */
  const ready = () => { send.disabled = !ok || !(text.value.trim() || attached); count.textContent = 500 - text.value.length; };
  cs1.guardText(text, mod, (fine) => { ok = fine; ready(); });
  text.addEventListener('input', () => { text.style.height = 'auto'; text.style.height = `${text.scrollHeight + 4}px`; form.classList.add('is-open'); });
  text.addEventListener('focus', () => form.classList.add('is-open'));
  const showAttach = () => { pre.hidden = !attached; pre.innerHTML = attached ? `<div class="talk__media">${mediaHtml(attached)}</div><button type="button" class="textbtn" data-detach>Entfernen</button>` : ''; ready(); };
  $('[data-file]', form).addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { attached = await takeFile(f); form.classList.add('is-open'); showAttach(); } catch (err) { toast(fileNote(err)); } });
  pre.addEventListener('click', (e) => { if (e.target.closest('[data-detach]')) { attached = null; showAttach(); } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (send.disabled) return;
    const value = text.value.trim(), topic = form.elements.topic.value, m = attached; attached = null; if (m) await keepMedia(m);
    S.posts.unshift({ id: uid('u'), by: data.me, at: Date.now(), text: value, tags: [topic, ...(m ? [m.kind === 'image' ? 'bild' : 'clip'] : [])], likes: [], awards: {}, comments: [], ...(m ? { media: m.id } : {}) });
    text.value = ''; text.style.height = ''; form.classList.remove('is-open'); showAttach(); text.dispatchEvent(new Event('input')); form.classList.remove('is-open'); S.rules = []; wish.value = '';
    cs1.earn('post'); touch(); paintFeed(); cs1.emit('posts'); toast('Gepostet. Sichtbar auf diesem Gerät.');
  });
  $('[data-modlog]').addEventListener('click', () => openReport(''));
  /* Seitenleiste */
  const side = () => {
    const c = cs1.coop(), left = Math.max(0, cs1.GOAL - c.n);
    $('[data-coop]').innerHTML = `<h2>Heute gemeinsam</h2><p class="coop__n"><b>${Math.min(c.n, cs1.GOAL)}</b> von ${cs1.GOAL}</p><div class="coop__bar" aria-hidden="true">${Array.from({ length: cs1.GOAL }, (_, i) => `<i class="${i < c.n ? 'is-on' : ''}"></i>`).join('')}</div><p>${left ? `Jedes Warmup und jede Atempause zählt. Noch ${left}, dann gibt es das Emblem „Gemeinsam“.` : 'Geschafft. Das Emblem „Gemeinsam“ gehört dir.'}</p><p class="coop__note">In der Demo zählen alle offenen Tabs auf diesem Gerät.</p>`;
    $('[data-people]').innerHTML = Object.keys(cs1.PEOPLE).filter((id) => !isMe(id)).map((id) => { const on = me().follows.includes(id); return `<li>${face(id, 48)}<div>${nameLink(id)}<small>${esc(cs1.PEOPLE[id].vibe)}</small></div><button type="button" data-follow="${id}" aria-pressed="${on}">${on ? 'Folgst du' : 'Folgen'}</button></li>`; }).join('');
    $('[data-me-face]').innerHTML = face(data.me, 48); $('[data-as]').textContent = me().name;
  };
  $('[data-people]').addEventListener('click', (e) => { const b = e.target.closest('[data-follow]'); if (!b) return; follow(b.dataset.follow); $(`[data-people] [data-follow="${b.dataset.follow}"]`).focus({ preventScroll: true }); if (mode === 'mein') paintFeed(); });
  cs1.on('me', side); cs1.on('coop', side); side();
  let who = data.me; cs1.on('me', () => { if (who !== data.me) { who = data.me; paintFeed(); } });
  loadMedia.then(() => { if (S.posts.some((p) => p.media)) paintFeed(); });
  onRoute((r) => { if (r.view === 'feed' && ['alle', 'mein'].includes(r.panel)) { mode = r.panel; paintFeed(); } });
});
const follow = (id) => { me().follows = toggle(me().follows, id); touch(); };

/* ---------- Reviews ---------- */
first('reviews', () => {
  const list = $('[data-reviews]'), tabs = $('[data-review-tabs]'), form = $('[data-review-form]'), CATS = ['Alle', 'Maps', 'Updates', 'Audio', 'Gear'], button = $('[type="submit"]', form); let cat = 'Alle', ok = true;
  tabs.innerHTML = CATS.map((c) => `<button type="button" data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join('');
  const paint = () => {
    const all = reviews().filter((r) => cat === 'Alle' || r.cat === cat), avg = all.reduce((s, r) => s + r.stars, 0) / (all.length || 1);
    $('[data-review-avg]').textContent = `${avg.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Sterne aus ${all.length} ${all.length === 1 ? 'Meinung' : 'Meinungen'}`;
    list.innerHTML = all.map((r) => { const help = S.helpful[r.id] || r.helpful || [], on = help.includes(data.me); return `<li>${r.pic ? `<div class="review__pic">${cs1.pic(r.pic, { alt: '' })}</div>` : ''}<div class="review__top"><h3>${esc(r.title)}</h3>${stars(r.stars)}</div><p>${esc(r.text)}</p><dl><div><dt>Gut</dt><dd>${esc(r.pro || '–')}</dd></div><div><dt>Nicht so gut</dt><dd>${esc(r.con || '–')}</dd></div></dl><p class="review__by">${face(r.by, 34)}${nameLink(r.by)}<small>${esc(r.cat)}${r.at ? '' : ', Beispiel'}</small></p><p class="review__do">${r.go ? `<a href="${r.go[0]}">${esc(r.go[1])}</a>` : ''}${isMe(r.by) ? `<button type="button" class="textbtn" data-gone="${r.id}">Löschen</button>` : `<button type="button" data-help="${r.id}" aria-pressed="${on}">Hilfreich <b>${help.length}</b></button>`}</p></li>`; }).join('');
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; cat = b.dataset.cat; $$('button', tabs).forEach((o) => o.setAttribute('aria-pressed', o === b)); paint(); });
  list.addEventListener('click', (e) => { const h = e.target.closest('[data-help]'), g = e.target.closest('[data-gone]'); if (h) { const r = reviews().find((x) => x.id === h.dataset.help); S.helpful[r.id] = toggle(S.helpful[r.id] || r.helpful || [], data.me); touch(); paint(); $(`[data-help="${r.id}"]`, list).focus({ preventScroll: true }); } if (g) { S.reviews = S.reviews.filter((x) => x.id !== g.dataset.gone); touch(); paint(); } });
  cs1.guardText(form.elements.text, $('[data-mod]', form), (fine) => { ok = fine; button.disabled = !ok; });
  form.addEventListener('submit', (e) => { e.preventDefault(); const f = form.elements, val = (n) => f[n].value.trim(); if (!ok || !val('title') || !val('text')) return; S.reviews.unshift({ id: uid('v'), by: data.me, at: Date.now(), cat: f.cat.value, title: val('title'), stars: +f.stars.value, text: val('text'), pro: val('pro'), con: val('con'), helpful: [] }); form.reset(); cs1.earn('review'); touch(); cat = 'Alle'; $$('button', tabs).forEach((o, i) => o.setAttribute('aria-pressed', !i)); paint(); toast('Danke für deine Meinung.'); list.scrollIntoView({ block: 'center' }); });
  onRoute((r) => { if (r.panel === 'reviews') paint(); });
});

/* ---------- Lichtkasten: für Galerie, Beiträge und jede Fotokarte ---------- */
const light = el('dialog', { className: 'light' }); light.setAttribute('aria-label', 'Bild groß ansehen'); document.body.append(light);
{
  let items = [], at = 0, back = null;
  const show = (n) => { at = (n + items.length) % items.length; const x = items[at], one = items.length === 1; light.innerHTML = `<div class="light__in"><figure>${x.html}<figcaption>${esc(x.title)}<span>${one ? x.by : `${at + 1} von ${items.length}`}</span></figcaption></figure><div class="light__do">${one ? '' : '<button type="button" class="btn btn--line" data-step="-1">Zurück</button>'}<button type="button" class="btn btn--line" data-close>Schließen</button>${one ? '' : '<button type="button" class="btn btn--line" data-step="1">Weiter</button>'}</div></div>`; if (!light.open) light.showModal(); $(one ? '[data-close]' : '[data-step="1"]', light).focus(); };
  cs1.lightbox = (list, n, from) => { items = list; back = from; show(n); };
  light.addEventListener('click', (e) => { const s = e.target.closest('[data-step]'); if (s) { show(at + +s.dataset.step); $(`[data-step="${s.dataset.step}"]`, light).focus(); } else if (e.target === light || e.target.closest('[data-close]')) light.close(); });
  light.addEventListener('keydown', (e) => { if (items.length < 2) return; if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  light.addEventListener('close', () => { const b = typeof back === 'function' ? back(at) : back; b?.focus({ preventScroll: true }); });
  onRoute(() => { if (light.open) light.close(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-shot-open]'); if (b) cs1.lightbox([{ title: cs1.PHOTOS[b.dataset.shotOpen][2], by: 'Pilotbild', html: cs1.photo(b.dataset.shotOpen, { big: true }) }], 0, b); });
}

/* ---------- Galerie ---------- */
first('bilder', () => {
  const grid = $('[data-gallery]'), tabs = $('[data-gallery-tabs]'), KINDS = [['alle', 'Alle'], ['foto', 'Fotos'], ['grafik', 'Grafiken'], ['eigen', 'Deine']];
  let items = [], kind = 'alle';
  const paint = () => {
    items = [...[...media.values()].filter((m) => m.kind === 'image').sort((a, b) => b.at - a.at).map((m) => ({ kind: 'eigen', title: m.title, by: 'nur hier', html: mediaHtml(m), own: m.id })), ...cs1.SHOTS.map(([id, title]) => ({ kind: 'foto', title, by: 'Pilotbild', html: cs1.photo(id) })), ...cs1.ARTS.map((a) => ({ kind: 'grafik', title: a.title, by: 'cs1', html: cs1.artSvg(a.id) }))].filter((x) => kind === 'alle' || x.kind === kind);
    tabs.innerHTML = KINDS.map(([k, n]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}">${n}</button>`).join('');
    grid.innerHTML = items.map((x, i) => `<li><button type="button" data-big="${i}" aria-label="${esc(x.title)} groß ansehen">${x.html}</button><p><b>${esc(x.title)}</b>${x.own ? `<button type="button" class="textbtn" data-gone="${x.own}">Löschen</button>` : `<span>${x.by}</span>`}</p></li>`).join('') || '<li class="is-empty">Noch kein eigenes Bild. Es bleibt auf diesem Gerät, wenn du eins hinzufügst.</li>';
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-kind]'); if (b) { kind = b.dataset.kind; paint(); $(`[data-kind="${kind}"]`, tabs).focus({ preventScroll: true }); } });
  grid.addEventListener('click', async (e) => { const b = e.target.closest('[data-big]'), g = e.target.closest('[data-gone]'); if (b) cs1.lightbox(items, +b.dataset.big, () => $(`[data-big="${b.dataset.big}"]`, grid)); if (g) { await dropMedia(g.dataset.gone); paint(); } });
  $('[data-gallery-file]').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const m = await takeFile(f); if (m.kind !== 'image') throw new Error('Videos kommen unter „Clips“.'); await keepMedia(m); paint(); toast('Dein Bild ist in der Galerie. Es bleibt auf diesem Gerät.'); } catch (err) { toast(fileNote(err)); } });
  loadMedia.then(paint); paint(); onRoute((r) => { if (r.panel === 'bilder') paint(); });
});

/* ---------- Clips ---------- */
first('clips', () => {
  const stage = $('[data-clip-stage]'), nav = $('[data-clip-nav]'), own = $('[data-clip-own]'), ids = Object.keys(cs1.CLIPS); let now = null;
  nav.innerHTML = ids.map((id) => { const c = cs1.CLIPS[id]; return `<button type="button" data-clip="${id}"><b>${esc(c.title)}</b><span>${cs1.MAPS.find((m) => m.id === c.map).name}, ${c.len} s, von ${person(c.by).name}</span></button>`; }).join('');
  const show = (id) => { now?.stop(); now = cs1.player(stage, [id], { label: cs1.CLIPS[id].title }); $$('[data-clip]', nav).forEach((b) => b.setAttribute('aria-pressed', b.dataset.clip === id)); $('[data-clip-map]').href = `#academy/maps/${cs1.CLIPS[id].map}`; };
  nav.addEventListener('click', (e) => { const b = e.target.closest('[data-clip]'); if (b) show(b.dataset.clip); });
  const paintOwn = () => { const list = [...media.values()].filter((m) => m.kind === 'video').sort((a, b) => b.at - a.at); own.innerHTML = list.length ? list.map((m) => `<li>${mediaHtml(m)}<p><b>${esc(m.title)}</b><button type="button" class="textbtn" data-gone="${m.id}">Löschen</button></p></li>`).join('') : '<li class="is-empty">Noch kein eigener Clip. Bis 60 MB, das Video bleibt auf diesem Gerät.</li>'; };
  own.addEventListener('click', async (e) => { const g = e.target.closest('[data-gone]'); if (g) { await dropMedia(g.dataset.gone); paintOwn(); } });
  $('[data-clip-file]').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const m = await takeFile(f); if (m.kind !== 'video') throw new Error('Bilder kommen in die Galerie.'); await keepMedia(m); paintOwn(); toast('Dein Clip ist da.'); } catch (err) { toast(fileNote(err)); } });
  show(ids[0]); loadMedia.then(paintOwn); onRoute((r) => { if (r.panel !== 'clips') now?.stop(); else paintOwn(); });
});

/* ---------- Profil ---------- */
first('profil', () => {
  const root = $('#profil'); let id = '', tab = '';
  const TABS = [['beitraege', 'Beiträge'], ['gespeichert', 'Gespeichert'], ['karten', 'Karten'], ['badges', 'Badges']];
  const fontCss = async () => { const get = async (f, w, n) => { const b = new Uint8Array(await (await fetch(`fonts/${f}`)).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/woff2;base64,${btoa(s)})}`; }; try { return `<style>${(await Promise.all([get('chakra-petch-latin-700-normal.woff2', 700, 'Chakra Petch'), get('inter-latin-400-normal.woff2', 400, 'Inter'), get('jetbrains-mono-latin-500-normal.woff2', 500, 'JetBrains Mono')])).join('')}</style>`; } catch { return ''; } };
  const intro = (md) => { const p = person(id), f = cs1.fame(id), b = cs1.bestOf(id), B = md ? '**' : '[b]', E = md ? '**' : '[/b]'; return [`${B}${p.name}${E} (${cs1.ITEMS[p.title].name})`, p.bio, `Karma ${f.karma}, Awards ${f.total}, Badges ${cs1.badgesOf(id).length} von 12${b.react ? `, Reaktion ${b.react} ms` : ''}`, p.pins.length && `Karten: ${p.pins.map((c) => cs1.card(c).name).join(', ')}`, md ? '<https://counterstrike.one>' : '[url=https://counterstrike.one]counterstrike.one[/url]'].filter(Boolean).join('\n'); };
  function body() {
    const p = person(id);
    if (tab === 'karten') { const mine = cs1.CARDS.filter((c) => p.cards[c.id]); return `<ul class="album__grid">${mine.map((c) => `<li>${cs1.cardFace(c.id, isMe(id))}</li>`).join('')}</ul>${isMe(id) ? '<p class="talk__links"><a href="#deck/album">Zum ganzen Album</a></p>' : ''}`; }
    if (tab === 'badges') { const won = cs1.badgesOf(id); return won.length ? `<ul class="shelf">${cs1.BADGES.filter((b) => won.includes(b.id)).map((b) => `<li><a href="${b.to}" class="is-won"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${b.icon}"/></svg><strong>${esc(b.name)}</strong><span>${esc(b.how)}</span></a></li>`).join('')}</ul>` : '<div class="talk talk--off"><p>Noch keine Badges. Das erste gibt es für eine Minute Atmen.</p></div>'; }
    if (tab === 'gespeichert' && !isMe(id)) return `<div class="talk talk--off"><p>Was ${esc(p.name)} sich merkt, bleibt privat.</p></div>`;
    const list = tab === 'gespeichert' ? posts().filter((x) => p.saves.includes(x.id)) : posts().filter((x) => x.by === id);
    return list.length ? `<div class="stream-list">${list.map(article).join('')}</div>` : `<div class="talk talk--off"><p>${tab === 'gespeichert' ? 'Noch nichts gemerkt.' : 'Noch keine Beiträge.'}</p></div>`;
  }
  function paint() {
    const p = person(id);
    if (!p) { root.innerHTML = '<section class="profile"><div class="wrap"><h1>Dieses Profil gibt es hier nicht</h1><p class="lead">Konten liegen nur auf dem Gerät, auf dem sie entstanden sind.</p><a class="btn btn--main" href="#feed">Zum Feed</a></div></section>'; return; }
    const f = cs1.fame(id), b = cs1.bestOf(id), mine = isMe(id), on = me().follows.includes(id), aw = Object.entries(f.by);
    root.dataset.accent = cs1.ITEMS[p.banner].accent;
    root.innerHTML = `<section class="profile"><div class="wrap"><div class="profile__top"><div class="profile__card">${cs1.playerCard(id)}</div><div class="profile__info"><h1>${esc(p.name)}</h1><p class="lead">${mine && !p.bio ? 'Schreib in einem Satz, wer du bist.' : esc(p.bio)}</p>${cs1.PEOPLE[id] ? '<p class="profile__demo">Demo-Konto</p>' : id === 'gast' ? '<p class="profile__demo">Gast, ohne Schlüssel</p>' : `<p class="profile__demo">${esc(id)}</p>`}<dl class="profile__stats"><div><dt>Karma</dt><dd>${f.karma}</dd></div><div><dt>Reaktion</dt><dd>${b.react ? `${b.react} ms` : '–'}</dd></div><div><dt>Aim</dt><dd>${b.flick ?? '–'}</dd></div><div><dt>Rhythmus</dt><dd>${b.rhythm === undefined ? '–' : `${b.rhythm}/10`}</dd></div></dl>${aw.length ? `<ul class="awards">${aw.map(([k, n]) => `<li><svg viewBox="0 0 100 100" width="22" height="22" aria-hidden="true"><path d="${cs1.AWARDS[k]}"/></svg>${esc(k)} ${n}</li>`).join('')}</ul>` : ''}<div class="actions">${mine ? '<a class="btn btn--main" href="#deck/shop">Karte gestalten</a><button type="button" class="btn btn--line" data-bio>Satz ändern</button>' : `<button type="button" class="btn ${on ? 'btn--line' : 'btn--main'}" data-follow="${id}" aria-pressed="${on}">${on ? 'Nicht mehr folgen' : 'Folgen'}</button>`}</div></div></div>
<div class="profile__share"><h2>Mitnehmen</h2><div><button type="button" data-take="svg">Als SVG speichern</button><button type="button" data-take="embed">Einbetten</button><button type="button" data-take="ts">Text für TeamSpeak</button><button type="button" data-take="dc">Text für Discord</button></div><p role="status" data-take-out></p></div>
<nav class="tabline" aria-label="Profil">${TABS.map(([k, n]) => `<a href="#profil/${esc(id)}/${k}" ${tab === k ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><div class="profile__body">${body()}</div></div></section>`;
    mountClips(root); $$('[data-post]', root).forEach(bindReply);
  }
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const out = $('[data-take-out]', root);
    if (b.dataset.follow) { follow(b.dataset.follow); paint(); $('[data-follow]', root).focus({ preventScroll: true }); }
    if ('bio' in b.dataset) { const p = $('.lead', root), input = el('input', { type: 'text', maxLength: 90, value: me().bio, ariaLabel: 'Dein Satz' }), form = el('form', { className: 'profile__bio' }, input, el('button', { type: 'submit', className: 'btn btn--main', textContent: 'Speichern' })); p.replaceWith(form); input.focus(); form.addEventListener('submit', (x) => { x.preventDefault(); if (cs1.moderate(input.value).hits.length) { toast('Schreib es bitte etwas freundlicher.'); return; } me().bio = input.value.trim(); touch(); paint(); }); }
    const slug = person(id)?.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') || 'cs1';
    if (b.dataset.take === 'svg') { cs1.saveFile(`cs1-player-card-${slug}.svg`, cs1.playerCard(id, await fontCss()), 'image/svg+xml'); out.textContent = 'Die Datei enthält ihre Schriften und sieht überall gleich aus.'; }
    if (b.dataset.take === 'embed') { const svg = cs1.playerCard(id), snippet = `<a href="https://counterstrike.one/"><img width="450" height="280" alt="Player Card von ${esc(person(id).name)}" src="data:image/svg+xml;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(svg)))}"></a>`; out.textContent = await copy(snippet) ? `HTML kopiert, ${Math.round(snippet.length / 1024)} KB. Es lädt nichts nach und verfolgt niemanden.` : 'Kopieren hat nicht geklappt.'; }
    if (b.dataset.take === 'ts' || b.dataset.take === 'dc') out.textContent = await copy(intro(b.dataset.take === 'dc')) ? `Kopiert. Füg den Text in ${b.dataset.take === 'dc' ? 'Discord' : 'deine TeamSpeak-Beschreibung'} ein.` : 'Kopieren hat nicht geklappt.';
  });
  cs1.on('posts', () => { if (id && document.documentElement.dataset.view === 'profil') paint(); });
  cs1.on('me', () => { if (document.documentElement.dataset.view === 'profil' && !root.contains(document.activeElement)) paint(); });
  onRoute((r) => { if (r.view !== 'profil') return; id = r.rest || data.me; tab = TABS.some(([k]) => k === r.tab) ? r.tab : 'beitraege'; paint(); });
});
cs1.emit('me');
})();
