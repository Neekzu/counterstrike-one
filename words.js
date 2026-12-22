/* counterstrike.one – Sprache auf dem Gerät: Moderation vor dem Posten, Übersetzung, Feed in eigenen Worten.
   Es arbeiten offene Regeln und Wortlisten, kein Server und kein Sprachmodell. Deshalb steht auch immer
   dabei, warum etwas angezeigt wird, und man kann es überstimmen. */
(() => {
'use strict';
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
/** Tarnschreibweisen wie n00b oder tr@sh auflösen, damit die Liste kurz bleiben kann. */
const unmask = (s) => plain(s).replace(/[@4](?=[a-z])/g, 'a').replace(/(?<=[a-z])0(?=[a-z0])|0(?=[a-z])/g, 'o').replace(/(?<=[a-z])[1!](?=[a-z])/g, 'i').replace(/(?<=[a-z])3(?=[a-z])/g, 'e').replace(/\$(?=[a-z])/g, 's').replace(/([a-z])\1{2,}/g, '$1$1');

/* ---------- Moderation ---------- */
const RULES = [
  { id: 'hart', stop: true, find: /\b(hurens\w*|wichs\w*|missgeb\w*|spast\w*|fotze\w*|schwuchtel\w*|kanak\w*|kys|kill (yourself|urself)|bring dich um|geh sterben|verreck\w*|vergas\w*|retard\w*|faggot\w*|nigg\w*)\b/g, why: 'Das verletzt Menschen und hat bei cs1 keinen Platz.', better: ['Ich bin gerade wütend und mach kurz Pause.', 'Das Match hat mich echt geärgert. Morgen wieder.'] },
  { id: 'pranger', find: /\b(cheat\w*|hack\w*|wallhack\w*|walls|aimbot\w*|spinbot\w*|er cheatet|sie cheatet)\b/g, skip: /\b(ohne|gegen|kein\w*|nicht|frust|anti|no|melde\w*|report\w*|umgang|regel\w*|tag|soundtrack|life|akzeptier\w*|pauschal)\b/, why: 'Das klingt nach einem Cheat-Vorwurf. Melden hilft, öffentlich beschuldigen nicht.', better: ['Die Szene kam mir komisch vor. Ich schau mir die Demo an und melde es im Spiel.', 'Der hat heute gut getroffen. Ich will wissen, wie er das spielt.', 'Hat jemand Lust, sich mit mir die Demo anzusehen?'] },
  { id: 'flame', find: /\b(noobs?|nubs?|trash\w*|mull|dreck\w*|lappen|opfer|honk\w*|idiot\w*|depp\w*|vollpfosten|behindert\w*|dumm\w*|blod\w*|scheiss\w*|halt (die|deine) (fresse|klappe)|fresse|stfu|garbage|useless|loser\w*|bots? im team|ez|l2p|uninstall|deinstallier\w*|sucks?|unfahig\w*|peinlich\w*|nutzlos\w*)\b/g, self: true, why: 'Das trifft eher die Person als das Problem.', better: ['Das lief gerade nicht gut. Nächste Runde spielen wir enger zusammen.', 'Da fehlt noch Übung. Soll ich dir zeigen, wie ich das spiele?', 'Ich brauch beim nächsten Mal früher eine Ansage von dir.'] },
];
const SELF = /\b(ich bin|bin ich|ich war|war ich|mein\w*|i am|i'm|im|my) (\w+ ){0,3}$/;
/** Gibt Treffer mit Stelle im Originaltext zurück. Meint jemand sich selbst („ich bin so ein Noob“), bleibt es still. */
cs1.moderate = (text) => {
  const flat = unmask(text), hits = [];
  /* unmask kann die Länge ändern. Dann zeigen wir den Grund, aber keine Stelle. */
  const same = flat.length === text.length;
  for (const rule of RULES) for (const m of flat.matchAll(rule.find)) {
    const before = flat.slice(Math.max(0, m.index - 44), m.index), around = flat.slice(Math.max(0, m.index - 34), m.index + m[0].length + 26);
    if (rule.self && SELF.test(before)) continue;
    if (rule.skip && rule.skip.test(around)) continue;
    hits.push({ rule, word: same ? text.slice(m.index, m.index + m[0].length) : m[0], at: same ? m.index : -1, end: m.index + m[0].length });
  }
  const letters = text.replace(/[^A-Za-zÄÖÜäöü]/g, ''), loud = letters.length > 14 && letters.replace(/[^A-ZÄÖÜ]/g, '').length / letters.length > .7;
  if (loud && !hits.length) hits.push({ loud: true, rule: { id: 'laut', why: 'Alles groß geschrieben liest sich wie Schreien.', better: [text.toLowerCase().replace(/(^|[.!?]\s+)([a-zäöü])/g, (_, a, b) => a + b.toUpperCase())] } });
  return { hits, stop: hits.some((h) => h.rule.stop) };
};
/** Nur das Wort streichen, der Rest bleibt, wie er war. */
cs1.soften = (text) => { const { hits } = cs1.moderate(text); let out = text; [...hits].filter((h) => h.at >= 0).sort((a, b) => b.at - a.at).forEach((h) => { out = out.slice(0, h.at) + out.slice(h.end); }); return out.replace(/\s+([,.!?])/g, '$1').replace(/\s{2,}/g, ' ').replace(/^[\s,.!?]+/, '').trim(); };
/** Baut die Hilfe unter ein Textfeld. onChange meldet, ob gepostet werden darf. */
cs1.guardText = (field, box, onChange = () => {}) => {
  let accepted = '';
  const paint = () => {
    const { hits, stop } = cs1.moderate(field.value), quiet = !hits.length || accepted === field.value;
    box.hidden = quiet; onChange(quiet, hits); if (quiet) { box.replaceChildren(); return; }
    const rule = (hits.find((h) => h.rule.stop) || hits[0]).rule, word = hits.find((h) => h.word)?.word, cut = cs1.soften(field.value);
    box.innerHTML = `<p><strong>${word ? `„${cs1.esc(word)}“` : 'Kurz durchatmen?'}</strong> ${rule.why}</p><div>${rule.better.map((b) => `<button type="button" data-better="${cs1.esc(b)}">${cs1.esc(b)}</button>`).join('')}${!stop && word && cut.split(' ').length > 2 ? `<button type="button" data-better="${cs1.esc(cut)}">Nur das Wort streichen</button>` : ''}</div>${stop ? '' : '<button type="button" class="textbtn" data-anyway>So war das nicht gemeint, trotzdem posten</button>'}`;
  };
  field.addEventListener('input', paint);
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-better]'); if (b) { field.value = b.dataset.better; field.dispatchEvent(new Event('input', { bubbles: true })); field.focus(); } if (e.target.closest('[data-anyway]')) { accepted = field.value; paint(); field.focus(); } });
  paint();
  return paint;
};

/* ---------- Übersetzung ----------
   Beispielbeiträge bringen beide Sprachen mit. Für eigene Texte nutzt die Seite den Übersetzer im Browser,
   falls er schon installiert ist, sonst ein kleines Wörterbuch. CS-Begriffe bleiben immer stehen. */
const SLANG = /^(eco|smokes?|flash\w*|nade\w*|molly|awp\w*|ak|m4|deagle|clutch\w*|ace|rush\w*|peek\w*|push\w*|trade\w*|rotat\w*|retake\w*|execute|default|lurk\w*|entry|igl|gg|wp|glhf|nt|ns|tilt\w*|premier|faceit|counter-?strafe\w*|spray\w*|tap\w*|headshot\w*|callout\w*|spot|site|long|short|banana|connector|ramp|palace|pit|mid|cs1|cs2|cs|ct|t|kd|hp|ping|lag\w*|mvp|voice|teamspeak|discord|stream\w*|demo\w*|map|maps|drop\w*|buy|save|nice|sorry|crosshair)$/i;
const PAIRS = 'ich=I|du=you|er=he|sie=they|wir=we|ihr=you|mich=me|mir=me|dich=you|dir=you|uns=us|euch=you|mein=my|meine=my|meinen=my|dein=your|deine=your|unser=our|unsere=our|ist=is|bin=am|sind=are|seid=are|war=was|waren=were|habe=have|hab=have|hat=has|haben=have|hatte=had|hatten=had|kann=can|kannst=can|können=can|könnt=can|will=want to|wollen=want to|muss=must|müssen=must|soll=should|sollte=should|mag=like|der=the|die=the|das=the|den=the|dem=the|des=of the|ein=a|eine=a|einen=a|einem=a|einer=a|kein=no|keine=no|keinen=no|nicht=not|und=and|oder=or|aber=but|weil=because|wenn=when|dass=that|ob=whether|als=as|wie=how|was=what|wer=who|wo=where|warum=why|wann=when|heute=today|gestern=yesterday|morgen=tomorrow|jetzt=now|immer=always|nie=never|oft=often|wieder=again|noch=still|schon=already|auch=also|nur=only|sehr=very|so=so|mehr=more|viel=a lot|viele=many|wenig=little|gut=good|gute=good|guter=good|gutes=good|besser=better|schlecht=bad|schön=nice|toll=great|neu=new|neue=new|neuen=new|alt=old|groß=big|klein=small|schnell=fast|langsam=slow|ruhig=calm|einfach=simply|schwer=hard|leicht=easy|zusammen=together|allein=alone|mit=with|ohne=without|für=for|auf=on|an=at|in=in|im=in the|am=at the|zu=to|zum=to the|zur=to the|von=from|vom=from the|nach=after|vor=before|bei=at|über=about|unter=under|durch=through|gegen=against|bis=until|hier=here|da=there|dort=there|dann=then|danach=afterwards|alle=everyone|alles=everything|jemand=someone|niemand=nobody|etwas=something|nichts=nothing|spiel=game|spiele=play|spielen=play|spielt=plays|gespielt=played|runde=round|runden=rounds|team=team|gewonnen=won|verloren=lost|gewinnen=win|verlieren=lose|gelernt=learned|lernen=learn|üben=practice|geübt=practised|sagen=say|sagt=says|gesagt=said|reden=talk|geredet=talked|hören=hear|sehen=see|gesehen=seen|gehen=go|geht=goes|gegangen=gone|kommen=come|kommt=comes|machen=do|macht=does|gemacht=done|brauche=need|brauchen=need|suche=looking for|suchen=looking for|finde=find|gefunden=found|danke=thanks|bitte=please|hallo=hello|ja=yes|nein=no|vielleicht=maybe|wirklich=really|spaß=fun|lust=in the mood|zeit=time|abend=evening|nacht=night|tag=day|woche=week|leute=people|freunde=friends|hilfe=help|tipp=tip|trick=trick|frage=question|fehler=mistake|plan=plan|ecke=corner|maus=mouse|tastatur=keyboard|pause=break|wasser=water|schlafen=sleep|erste=first|ersten=first|zweite=second|letzte=last|letzten=last|nächste=next|nächsten=next|zwei=two|drei=three|vier=four|fünf=five|zehn=ten|minuten=minutes|sekunden=seconds|stunden=hours|gerade=just now|endlich=finally|mal=once|war’s=was it|geil=awesome|krass=insane'.split('|').map((p) => p.split('='));
const DICT = { en: new Map(PAIRS), de: new Map([...PAIRS].reverse().map(([a, b]) => [b.toLowerCase(), a])) };
const guess = (text) => { const words = text.toLowerCase().match(/[\p{L}’']+/gu) || []; let de = /[äöüß]/i.test(text) ? 2 : 0, en = 0; for (const w of words) { if (DICT.en.has(w) && !DICT.de.has(w)) de++; if (DICT.de.has(w) && !DICT.en.has(w)) en++; } return en > de ? 'en' : 'de'; };
cs1.guessLang = guess;
function wordByWord(text, to) {
  let hit = 0, all = 0;
  const out = text.replace(/[\p{L}’'-]+/gu, (w) => { all++; if (SLANG.test(w)) { hit++; return w; } const t = DICT[to].get(w.toLowerCase()); if (!t) return w; hit++; return t; });
  return { text: out.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase()), rough: true, share: all ? hit / all : 1 };
}
/** Übersetzt nach `to`. Schützt CS-Begriffe, indem sie dem Browser-Übersetzer als Zeichen übergeben werden. */
cs1.translate = async (text, to) => {
  const from = guess(text); if (from === to) return { text, same: true };
  try {
    const pair = { sourceLanguage: from, targetLanguage: to };
    if ('Translator' in self && await Translator.availability(pair) === 'available') {
      const kept = [], t = await Translator.create(pair), masked = text.replace(/[\p{L}-]+/gu, (w) => (SLANG.test(w) ? `⟦${kept.push(w) - 1}⟧` : w)), done = await t.translate(masked); t.destroy?.();
      if (kept.every((_, i) => done.includes(`⟦${i}⟧`))) return { text: done.replace(/⟦(\d+)⟧/g, (_, i) => kept[i]) };
      return { text: await (await Translator.create(pair)).translate(text) };
    }
  } catch { /* dann das Wörterbuch */ }
  return wordByWord(text, to);
};

/* ---------- Feed in eigenen Worten ---------- */
const TOPICS = [
  ['news', 'News', /\b(news|neuigkeit\w*|update\w*|patch\w*)\b/], ['fairplay', 'Fairplay', /\b(fair\s?play|fair\w*|respekt\w*|nett\w*|freundlich\w*|positiv\w*)\b/], ['review', 'Reviews', /\b(review\w*|test\w*|bewertung\w*|stern\w*)\b/],
  ['taktik', 'Taktik', /\b(taktik\w*|strat\w*|smoke\w*|plan|execute\w*|eco)\b/], ['einstieg', 'Einstieg', /\b(einstieg|anfang\w*|einsteiger\w*|neuling\w*|beginner\w*|grundlagen|lernen|tipps?)\b/], ['mental', 'Mental', /\b(mental\w*|kopf|ruhe|pause\w*|tilt\w*|schlaf\w*)\b/],
  ['humor', 'Humor', /\b(humor|lustig\w*|witz\w*|lachen|spass)\b/], ['turnier', 'Turnier', /\b(turnier\w*|cup|bracket|match\w*|ergebnis\w*)\b/], ['bild', 'Bilder', /\b(bild\w*|foto\w*|galerie|kunst|artwork\w*)\b/], ['clip', 'Clips', /\b(clip\w*|video\w*|szene\w*)\b/], ['community', 'Community', /\b(community|leute|mates|kennenlernen|teamabend)\b/],
];
/** „Nur ruhige News ohne Turnier-Spoiler“ → lesbare Regeln, die man einzeln wieder entfernen kann. */
cs1.readWish = (text) => {
  const flat = plain(text), rules = [], names = Object.entries(cs1.PEOPLE);
  /* Erst die Ausschlüsse: alles hinter „ohne“, „kein“, „nicht“ bis zum nächsten „aber/nur/dafür“. */
  const parts = []; let rest = flat.replace(/\b(ohne|keine?n?|nicht|weniger|bloss nicht|no|without)\b(.*?)(?=\b(aber|nur|dafur|mit|sondern|but)\b|$)/g, (_, a, b) => { parts.push(b); return ' '; });
  for (const p of parts) { if (/spoiler\w*/.test(p)) rules.push({ kind: 'spoiler' }); for (const [id, , re] of TOPICS) if (re.test(p) && !(id === 'turnier' && /spoiler/.test(p))) rules.push({ kind: 'not', id }); for (const [id, q] of names) if (new RegExp(`\\b${plain(q.name)}\\b`).test(p)) rules.push({ kind: 'notby', id }); }
  if (/\bspoilerfrei\b/.test(rest)) rules.push({ kind: 'spoiler' });
  if (/\b(ruhig\w*|leise\w*|entspannt\w*|ohne geschrei|gemutlich\w*)\b/.test(rest) || /geschrei/.test(flat)) rules.push({ kind: 'calm' });
  if (/\b(kurz\w*|knapp\w*)\b/.test(rest)) rules.push({ kind: 'short' });
  for (const [id, , re] of TOPICS) if (re.test(rest)) rules.push({ kind: 'topic', id });
  for (const [id, q] of names) if (new RegExp(`\\b${plain(q.name)}s?\\b`).test(rest)) rules.push({ kind: 'by', id });
  if (/\b(folge\w*|freunde\w*|meine leute)\b/.test(rest)) rules.push({ kind: 'following' });
  /* Nichts erkannt: Dann zählt der Text als Suche. */
  if (!rules.length && flat.trim()) rules.push({ kind: 'word', id: flat.trim().slice(0, 40) });
  return rules.filter((r, i) => rules.findIndex((o) => o.kind === r.kind && o.id === r.id) === i);
};
cs1.ruleName = (r) => ({ spoiler: 'Turnier-Spoiler weg', calm: 'Nur Ruhiges', short: 'Nur Kurzes', following: 'Leute, denen du folgst', topic: `Thema: ${TOPICS.find((t) => t[0] === r.id)?.[1]}`, not: `Ohne ${TOPICS.find((t) => t[0] === r.id)?.[1]}`, by: `Von ${cs1.PEOPLE[r.id]?.name}`, notby: `Ohne ${cs1.PEOPLE[r.id]?.name}`, word: `Enthält „${r.id}“` })[r.kind];
/** Themen und Personen gelten als „eins davon“, alles andere muss zutreffen. */
cs1.fitsRules = (post, rules) => {
  const topics = rules.filter((r) => r.kind === 'topic'), by = rules.filter((r) => r.kind === 'by'), text = post.text || post.de || '';
  return (!topics.length || topics.some((r) => post.tags.includes(r.id))) && (!by.length || by.some((r) => post.by === r.id)) && rules.every((r) => ({ spoiler: !post.spoiler, calm: !post.tags.includes('turnier') && !/!{2,}/.test(text) && !cs1.moderate(text).hits.length, short: text.length < 130, following: cs1.me().follows.includes(post.by), not: !post.tags.includes(r.id), notby: post.by !== r.id, word: plain(`${text} ${post.en || ''}`).includes(r.id) }[r.kind] ?? true));
};
cs1.plain = plain; cs1.TOPICS = TOPICS;
})();
