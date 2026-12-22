/* counterstrike.one – Beispielinhalte für Feed, Reviews, Galerie, Clips, Events und Cup.
   Mira, Tobi und Lotte sind Demo-Konten. Texte von CHRISP stammen aus der cs1-Grundlage vom 3.12.2026.
   Im Live-Betrieb kommt statt dieser Datei die Datenbank, siehe ARCHITEKTUR.md. */
(() => {
'use strict';
const cs1 = window.cs1;

cs1.PEOPLE = {
  chrisp: { name: 'CHRISP', bio: 'Home of the beloved crazy ones, seit 2015.', accent: 'amber', frame: 'r_eins', banner: 'b_eins', title: 't_gruender', emblem: 'e_eins', pins: ['eins', 'seit', 'one'], best: {}, badges: ['kodex'], vibe: 'Offen für Talk' },
  mira: { name: 'Mira', bio: 'Support aus Überzeugung. Ich werf dir den Smoke, du machst den Rest.', accent: 'teal', frame: 'r_doppel', banner: 'b_wellen', title: 't_smoke', emblem: 'e_herz', pins: ['smoke', 'atmen', 'ruhig'], best: { react: 268, flick: 31, rhythm: 8 }, badges: ['kodex', 'breath', 'd3', 'd4', 'maps'], vibe: 'Suche entspannte Mates' },
  tobi: { name: 'Tobi', bio: 'Zeichnet Taktiken auf Bierdeckel. Verliert die Bierdeckel.', accent: 'amber', frame: 'r_ecken', banner: 'b_raster', title: 't_plan', emblem: 'e_blitz', pins: ['rotation', 'default', 'fake'], best: { react: 231, flick: 38, rhythm: 9 }, badges: ['kodex', 'd1', 'd2', 'd5', 'flick', 'rhythm'], vibe: 'Focus Mode' },
  lotte: { name: 'Lotte', bio: 'Drei Monate CS2, null Ahnung, sehr viel Spaß.', accent: 'teal', frame: 'r_schlicht', banner: 'b_punkte', title: 't_neu', emblem: 'e_blatt', pins: ['willkommen', 'ohrwurm', 'reset'], best: { react: 312, flick: 19, rhythm: 5 }, badges: ['kodex', 'd1'], vibe: 'Suche entspannte Mates' },
};

/* tags steuern den Feed: community, fairplay, taktik, einstieg, mental, humor, turnier, review, bild, clip, news */
cs1.POSTS = [
  { id: 'p1', by: 'chrisp', tags: ['community'], de: 'Welcome to cs1, home of the beloved crazy ones. Bitte macht das hier zu einem guten Ort für alle. Respekt und Menschlichkeit sind immer willkommen.', en: 'Welcome to cs1 – home of the beloved crazy ones. Please make this a happy place for everyone. Respect and humanism are always appreciated.', likes: ['mira', 'tobi', 'lotte'], awards: { Positivity: ['mira', 'lotte'] }, comments: [
    { id: 'p1a', by: 'lotte', de: 'Als Neue kann ich sagen: klappt bisher ganz gut hier.', en: 'As the new one I can say: works pretty well so far.', likes: ['mira', 'tobi'], replies: [{ id: 'p1b', by: 'tobi', de: 'Warte, bis du meine Bierdeckel siehst.', en: 'Wait until you see my beer mats.', likes: ['lotte'] }] }] },
  { id: 'p2', by: 'mira', tags: ['fairplay', 'mental'], de: 'Gestern nach einem Teamflash kam im Voice nur: „Sorry, mein Fehler.“ Zwei Sekunden, und die Stimmung war gerettet. So einfach kann das sein.', en: 'Yesterday after a teamflash all we heard on voice was: “Sorry, my bad.” Two seconds and the mood was saved. It can be that easy.', likes: ['tobi', 'lotte'], awards: { Fairplay: ['lotte'] }, photo: 'post-faustcheck', comments: [
    { id: 'p2a', by: 'tobi', de: 'Ich war’s. Ich steh dazu.', en: 'It was me. I own it.', likes: ['mira', 'lotte'], replies: [{ id: 'p2b', by: 'mira', de: 'Und den Clutch danach hast du auch gewonnen. Alles gut.', en: 'And you won the clutch right after. All good.', likes: ['tobi'] }] }] },
  { id: 'p13', by: 'lotte', tags: ['bild', 'einstieg'], de: 'Mein Platz nach drei Monaten CS2: Tee, Notizbuch und eine Liste mit Dingen, die ich mich noch nicht getraut habe zu fragen.', en: 'My spot after three months of CS2: tea, a notebook and a list of things I have not dared to ask yet.', likes: ['mira', 'tobi', 'chrisp'], awards: { Positivity: ['mira'] }, photo: 'desk-topdown', comments: [
    { id: 'p13a', by: 'mira', de: 'Frag. Wir haben alle mal gefragt, was ein Eco ist.', en: 'Ask. We all had to ask what an eco is once.', likes: ['lotte', 'tobi'], replies: [] }] },
  { id: 'p3', by: 'tobi', tags: ['taktik', 'clip'], de: 'Mirage, Connector smoken und dann zu dritt auf A. Sieht nach viel aus, sind aber nur drei Ansagen. Im Clip kannst du jeden Schritt einzeln ansehen.', en: 'Mirage: smoke Connector, then three of us go A. Looks like a lot, but it is only three calls. You can step through it in the clip.', likes: ['mira'], awards: { 'Perfekter Smoke': ['mira'] }, clip: 'execute', comments: [
    { id: 'p3a', by: 'lotte', de: 'Was mach ich, wenn der Smoke daneben geht?', en: 'What do I do if the smoke misses?', likes: [], replies: [{ id: 'p3b', by: 'tobi', de: 'Kurz sagen „Smoke offen“, dann eine Runde Default. Kein Drama.', en: 'Just say “smoke is open”, then play default. No drama.', likes: ['lotte', 'mira'] }] }] },
  { id: 'p4', by: 'lotte', tags: ['einstieg'], de: 'Ich drück beim Counter-Strafe die Gegentaste immer zu lang und lauf dann rückwärts. Hat jemand einen Trick?', en: 'When I counter-strafe I hold the opposite key too long and start running backwards. Any trick?', likes: ['mira'], awards: {}, go: ['#warmup/rhythmus', 'Rhythmus üben'], comments: [
    { id: 'p4a', by: 'mira', de: 'Nicht drücken, nur antippen. Zehnmal im Warmup, dann hast du es im Finger.', en: 'Don’t hold it, just tap it. Ten times in warmup and your finger knows it.', likes: ['lotte', 'tobi'], replies: [] }] },
  { id: 'p5', by: 'chrisp', tags: ['community', 'fairplay'], de: 'Stell dir vor, du triffst alle persönlich, beim Sport oder abends beim Ausgehen. Würdest du dann immer noch alles so laut sagen?', en: 'Imagine meeting everyone in person at a sport event, night out, etc. – would you still say everything and anything that loud?', likes: ['mira', 'tobi', 'lotte'], awards: { 'Mental-MVP': ['tobi'] }, comments: [] },
  { id: 'p6', by: 'tobi', tags: ['turnier'], spoiler: true, de: 'Beispiel-Cup, erstes Halbfinale: Kalte Pizza gewinnt 13:9 gegen Linke Maus. Danach haben sich alle zehn im Voice bedankt.', en: 'Example cup, first semi-final: Kalte Pizza beat Linke Maus 13–9. Afterwards all ten said thanks on voice.', likes: ['lotte'], awards: { Clutch: ['mira'] }, go: ['#live/cup', 'Zum Bracket'], comments: [] },
  { id: 'p7', by: 'mira', tags: ['bild'], de: 'Neues Bild für den Teamabend. Die Mitte bleibt frei, da kommt ihr rein.', en: 'New picture for team night. The centre stays open, that’s your spot.', likes: ['tobi', 'lotte'], awards: { Positivity: ['lotte'] }, art: 'mitte', comments: [] },
  { id: 'p8', by: 'lotte', tags: ['humor'], de: 'Bin heute dreimal in derselben Ecke gestorben. Die Ecke und ich sind jetzt per Du.', en: 'Died in the same corner three times today. The corner and I are on first-name terms now.', likes: ['mira', 'tobi'], awards: {}, comments: [
    { id: 'p8a', by: 'tobi', de: 'Grüß sie von mir.', en: 'Say hi from me.', likes: ['lotte', 'mira'], replies: [] }] },
  { id: 'p9', by: 'chrisp', tags: ['community', 'humor'], de: 'Ohrwürmer sind nichts Schlechtes.', en: 'Catchy tunes stuck in your head are not a bad thing.', likes: ['lotte', 'tobi'], awards: {}, comments: [] },
  { id: 'p10', by: 'tobi', tags: ['taktik', 'einstieg'], de: 'Wenn ihr Eco spielt, geht zusammen auf einen Spot. Fünf Pistolen an einer Stelle sind lästig, fünf einzelne sind Geschenke.', en: 'On an eco, go to one site together. Five pistols in one place are annoying, five alone are presents.', likes: ['mira', 'lotte'], awards: { 'Big Brain': ['lotte'] }, go: ['#academy/kaufen', 'Zum Buy-Rechner'], comments: [] },
  { id: 'p11', by: 'mira', tags: ['mental'], de: 'Nach zwei Niederlagen am Stück steh ich jetzt immer auf und hol mir Wasser. Das dritte Match läuft danach fast immer besser. Oder ich geh schlafen.', photo: 'wasserglas', en: 'After two losses in a row I now always get up and grab some water. The third match almost always goes better. Or I go to bed.', likes: ['tobi', 'lotte'], awards: { 'Mental-MVP': ['lotte'] }, comments: [] },
  { id: 'p12', by: 'chrisp', tags: ['community'], de: 'Neue Community-Admins können sich gerne vorstellen. Wir freuen uns, euch kennenzulernen.', en: 'New community admins are welcome to introduce themselves. We look forward to meeting you.', likes: ['mira'], awards: {}, go: ['#community/kodex', 'Zum Kodex'], comments: [] },
];

cs1.AWARDS = { Fairplay: 'M50 14v70M30 86h40M16 28h68M16 28 6 56h20zM84 28 74 56h20z', 'Mental-MVP': 'M50 14a36 36 0 1 0 .1 0M50 36a14 14 0 1 0 .1 0', Clutch: 'M56 10 26 54h22l-6 36 32-46H52z', 'Perfekter Smoke': 'M28 70a17 17 0 1 1 4-33 21 21 0 0 1 40 3 15 15 0 1 1 0 30z', 'Big Brain': 'M36 74V62a28 28 0 1 1 28 0v12zM40 90h20', Positivity: 'M26 34v6M74 34v6M20 58c10 26 50 26 60 0' };

/* Reviews: persönliche Eindrücke der Demo-Konten, keine Tests im Labor. */
cs1.REVIEWS = [
  { id: 'r1', by: 'mira', cat: 'Maps', title: 'Cache', pic: 'map:cache', stars: 4, text: 'Drei Wege, klare Namen, kaum Sackgassen. Wer neu ist, findet sich hier am schnellsten zurecht.', pro: 'Leicht zu lernen', con: 'Squeaky quietscht bis in den Schlaf', helpful: ['lotte', 'tobi'], go: ['#academy/maps/cache', 'Map ansehen'] },
  { id: 'r2', by: 'lotte', cat: 'Maps', title: 'Nuke', pic: 'map:nuke', stars: 2, text: 'Zwei Etagen, und ich bin immer auf der falschen. Mit fünf Leuten, die reden, macht es trotzdem Spaß.', pro: 'Belohnt gute Ansagen', con: 'Oben oder unten? Ja.', helpful: ['mira'], go: ['#academy/maps/nuke', 'Map ansehen'] },
  { id: 'r3', by: 'tobi', cat: 'Updates', title: 'Crosshair in Pixeln', pic: 'stream-doc', stars: 4, text: 'Endlich sieht das Kreuz so aus, wie die Zahl sagt. Man muss sein altes nur einmal neu bauen.', pro: 'Schärfer, klarer, ehrlicher', con: 'Alte Codes sind hin', helpful: ['mira'], go: ['#academy/crosshair', 'Neu bauen'] },
  { id: 'r4', by: 'lotte', cat: 'Updates', title: 'Map-Guides im Pausemenü', pic: 'post-zuruecklehnen', stars: 5, text: 'Ich steh da, halte die Maus auf den Punkt, werfe, und der Smoke sitzt. Mein ganzes Team war verwirrt.', pro: 'Lernen im echten Match', con: 'Nur die ersten Runden', helpful: ['mira', 'tobi'], go: ['#academy/maps', 'Zu den Maps'] },
  { id: 'r5', by: 'mira', cat: 'Audio', title: 'Push-to-Talk auf der Maus', pic: 'haende-maus', stars: 5, text: 'Daumentaste statt Tastatur. Seitdem redet mein Team nicht mehr über meine Tastatur.', pro: 'Finger bleiben auf WASD', con: 'Eine Woche Umgewöhnung', helpful: ['tobi', 'lotte'], go: ['#community/einstieg', 'Audio-Liste'] },
  { id: 'r6', by: 'tobi', cat: 'Gear', title: 'Großes Mauspad', pic: 'desk-topdown', stars: 4, text: 'Hat mir mehr gebracht als jede neue Maus. Erst ausrechnen, wie viel Platz deine Sens braucht, dann kaufen.', pro: 'Günstig, hält ewig', con: 'Kein Platz mehr für Pizza', helpful: ['lotte'], go: ['#academy/crosshair', 'Platz ausrechnen'] },
];

/* Galerie: eigene Grafiken aus demselben Baukasten wie die Seitenköpfe. */
cs1.ARTS = [
  { id: 'mitte', title: 'Die Mitte ist frei', accent: 'teal', d: 'M50 12v22M50 66v22M12 50h22M66 50h22' },
  { id: 'treppe', title: 'Runde für Runde', accent: 'amber', d: 'M14 84h22V62h22V40h22V18h8' },
  { id: 'welle', title: 'Ohrwurm', accent: 'teal', d: 'M8 54c10-26 24-26 32 0s22 26 32 0 14-20 20-14' },
  { id: 'route', title: 'Der lange Weg', accent: 'amber', d: 'M18 86V58h30V34h34V14' },
  { id: 'gespraech', title: 'Erst reden', accent: 'teal', d: 'M14 18h52v34H42L28 66V52H14zM78 40h10v32h-6v14L68 74H54' },
  { id: 'sonne', title: 'Freitagabend', accent: 'amber', d: 'M18 68a32 32 0 0 1 64 0M8 84h84M50 14v8M20 28l6 6M80 28l-6 6' },
  { id: 'paar', title: 'Trade', accent: 'amber', d: 'M36 50a18 18 0 1 0-.1 0M64 74a18 18 0 1 0-.1 0' },
  { id: 'pause', title: 'Zwei Minuten', accent: 'teal', d: 'M34 18v64M66 18v64' },
  { id: 'lachen', title: 'Zehntes Lachen', accent: 'amber', d: 'M28 30v8M72 30v8M14 54c12 34 60 34 72 0' },
];

/* Fotos in der Galerie, in dieser Reihenfolge vor den Grafiken. */
cs1.SHOTS = [['lan-abend', 'Einer von diesen Abenden'], ['stream-mira', 'Mikro an'], ['altstadt-gasse', 'Fast wie Inferno'], ['post-faustcheck', 'Gut gespielt'], ['fenster-atmen', 'Kurz raus'], ['wuestenhof', 'Goldene Stunde'], ['stream-lotte', 'Konzentriert'], ['freunde-sofa', 'Clutch gewonnen'], ['desk-topdown', 'Aufgeräumt für zehn Minuten'], ['haende-maus', 'Warmgespielt'], ['stream-doc', 'Demo läuft'], ['post-zuruecklehnen', 'Feierabend'], ['wasserglas', 'Wichtigstes Zubehör']];

/* Taktik-Clips. Jede Figur läuft von Ort zu Ort: [Sekunde, Ort]. Orte und Wege stehen in data.js. */
cs1.CLIPS = {
  execute: { map: 'mirage', title: 'A über Connector', by: 'tobi', len: 18, top: 11, tags: ['taktik'],
    t: [[[0, 't'], [4, 'ramp'], [9, 'ramp'], [12, 'a']], [[0, 't'], [4, 'palace'], [9.5, 'palace'], [12.5, 'a']], [[0, 't'], [4, 'top'], [8, 'con'], [12, 'a']], [[0, 't'], [4, 'top']], [[0, 't'], [5, 'ramp'], [10, 'ramp'], [13.5, 'a']]],
    ct: [[[0, 'ct'], [3, 'a']], [[0, 'ct'], [3.5, 'jungle'], [13, 'jungle'], [16, 'a']], [[0, 'ct'], [3, 'market'], [6, 'window']], [[0, 'ct'], [3, 'market'], [6, 'b'], [11, 'market'], [14, 'ct']], [[0, 'ct'], [4, 'a']]],
    out: { t: [0, 0, 0, 0, 0], ct: [12.6, 16.4, 0, 0, 13.4] }, smokes: [[6.5, 18, 'jungle']],
    say: [[0, 'Alle warten, bis der Smoke liegt.'], [6.5, 'Smoke auf Jungle. Jungle sieht nichts mehr.'], [9.5, 'Ramp und Palace gehen gleichzeitig.'], [13, 'Einer schaut weiter auf Connector.'], [16.4, 'Bombe liegt. Geredet haben nur zwei.']] },
  trade: { map: 'dust2', title: 'Zu zweit ist besser', by: 'mira', len: 14, top: 8.4, tags: ['taktik', 'einstieg'],
    t: [[[0, 't'], [3, 'ldoors'], [7, 'long']], [[0, 't'], [3.6, 'ldoors'], [7.8, 'long'], [12, 'a']], [[0, 't'], [4, 'top'], [9, 'top']], [[0, 't'], [4, 'top']], [[0, 't'], [4.4, 'ldoors'], [9.6, 'long'], [13, 'a']]],
    ct: [[[0, 'ct'], [3, 'a'], [6, 'long']], [[0, 'ct'], [4, 'a'], [11, 'ct']], [[0, 'ct'], [3, 'doors']], [[0, 'ct'], [2.5, 'bdoors'], [5, 'b']], [[0, 'ct'], [2.5, 'bdoors'], [5.5, 'b']]],
    out: { t: [7.6, 0, 0, 0, 0], ct: [8.4, 0, 0, 0, 0] }, smokes: [],
    say: [[0, 'Zwei gehen zusammen auf Long.'], [6, 'Der Erste nimmt das Duell an.'], [7.6, 'Er fällt. Eine Sekunde später ist er gerächt.'], [10, 'Vier gegen vier, und Long gehört euch.']] },
  rotate: { map: 'inferno', title: 'Ruhig bleiben auf B', by: 'mira', len: 18, top: 12.5, tags: ['taktik', 'mental'],
    t: [[[0, 't'], [3, 'mid'], [8, 'banana'], [13, 'b']], [[0, 't'], [3.4, 'mid'], [8.6, 'banana'], [13.6, 'b']], [[0, 't'], [3.8, 'mid'], [9.2, 'banana']], [[0, 't'], [3, 'mid'], [6, 'top']], [[0, 't'], [4, 'second'], [8, 'apps']]],
    ct: [[[0, 'ct'], [3, 'cons'], [6, 'b']], [[0, 'ct'], [3.4, 'cons'], [6.6, 'b']], [[0, 'ct'], [3, 'arch'], [9.4, 'arch'], [11.4, 'ct'], [15, 'cons']], [[0, 'ct'], [3, 'lib'], [6, 'a']], [[0, 'ct'], [3, 'lib'], [6, 'a'], [14, 'a']]],
    out: { t: [13.2, 0, 14.6, 0, 0], ct: [0, 0, 0, 0, 0] }, smokes: [[7.6, 18, 'banana']],
    say: [[0, 'Zwei auf B, zwei auf A, einer dazwischen.'], [8, 'Drei in Banane. Das ist die Ansage.'], [9.4, 'Nur einer rotiert. Der Rest bleibt stehen.'], [13.4, 'B hält, weil niemand in Panik gerät.']] },
  retake: { map: 'ancient', title: 'Warten, dann zurückholen', by: 'tobi', len: 16, top: 12, tags: ['taktik'],
    t: [[[0, 'b']], [[0, 'cave'], [6, 'b']], [[0, 'ramp']], [[0, 'b'], [5, 'ramp'], [9, 'b']], [[0, 'mid'], [6, 'cave']]],
    ct: [[[0, 'a'], [5, 'ct'], [9.6, 'ct'], [12, 'b']], [[0, 'ct'], [9.6, 'ct'], [12.2, 'b']], [[0, 'donut'], [4, 'mid'], [9.6, 'mid'], [12, 'cave']], [[0, 'house'], [4, 'ct'], [10, 'ct'], [13, 'b']], [[0, 'a'], [6, 'ct'], [10.4, 'ct'], [13.4, 'b']]],
    out: { t: [12.2, 13.2, 0, 12.8, 12.1], ct: [0, 0, 0, 13.6, 0] }, smokes: [[8.6, 16, 'ramp']],
    say: [[0, 'B ist weg. Keiner läuft allein hinterher.'], [5, 'Alle sammeln sich am CT-Spawn.'], [9.6, 'Smoke auf Ramp, dann zusammen los.'], [13.6, 'Geschafft, und fünf Sekunden Geduld waren der Grund.']] },
};

cs1.EVENTS = [
  { id: 'e1', title: 'Premier-Abend für Neue', photo: 'freunde-sofa', day: 5, time: '20:00', min: 150, where: 'TeamSpeak 3, Raum „Spielrunden“', online: true, text: 'Fünf Plätze, ein Voice. Wir spielen zwei Maps und reden danach zehn Minuten.', going: ['mira', 'lotte'] },
  { id: 'e2', title: 'Demo-Review mit Tobi', photo: 'stream-doc', day: 0, time: '18:30', min: 60, where: 'TeamSpeak 3 und Stream', online: true, text: 'Bring eine Demo mit. Erst zwei gute Dinge, dann eine Sache zum Üben.', going: ['tobi', 'lotte'] },
  { id: 'e3', title: 'Teamabend, online und vor Ort', photo: 'lan-abend', day: 6, time: '19:00', min: 240, where: 'Ort folgt, dazu ein offener Voice-Raum', online: false, text: 'Einige treffen sich, die anderen sind per Voice dabei. Gespielt wird gemischt, niemand sitzt allein.', going: ['mira', 'tobi', 'lotte'] },
];

cs1.TEAMS = [
  { name: 'Kalte Pizza', fair: 49 }, { name: 'Zweiter Monitor', fair: 44 }, { name: 'Linke Maus', fair: 48 }, { name: 'Mama ruft', fair: 47 },
  { name: 'Eco Friends', fair: 50 }, { name: 'Late Rotate', fair: 41 }, { name: 'Brot und Smoke', fair: 46 }, { name: 'Leise Tasten', fair: 45 },
];
cs1.CUP = [
  [{ a: 0, b: 1, s: [13, 7], map: 'Mirage' }, { a: 2, b: 3, s: [13, 11], map: 'Inferno' }, { a: 4, b: 5, s: [13, 10], map: 'Cache' }, { a: 6, b: 7, s: [9, 13], map: 'Nuke' }],
  [{ s: [13, 9], map: 'Ancient' }, { map: 'Dust II' }],
  [{ map: 'Mirage' }],
];

cs1.STANDS = [
  { id: 'ruhe', name: 'Ruhige Analyse', text: 'Wenig Worte, viel Zuhören.', x: .2, y: .34 },
  { id: 'snacks', name: 'Chill & Snacks', text: 'Tüten rascheln. Das gehört so.', x: .8, y: .34 },
  { id: 'nerds', name: 'Taktik-Nerds', text: 'Hier wird jede Smoke besprochen.', x: .5, y: .75 },
];

/* Merch ist ein Entwurf ohne Preis und ohne Kauf. */
cs1.MERCH = [
  { id: 'patch', name: 'Teamabend-Patch', text: 'Gestickt, zum Aufbügeln oder Aufnähen.', opts: ['Amber', 'Teal'], label: 'Farbe', gives: 'e_patch', code: 'CS1-PATCH-2026' },
  { id: 'hoodie', name: 'Hoodie „Offene Eins“', text: 'Schwere Baumwolle, Zeichen auf der Brust.', opts: ['S', 'M', 'L', 'XL', 'XXL'], label: 'Größe', gives: 'r_stoff', code: 'CS1-HOODIE-2026' },
  { id: 'mat', name: 'Deskmat', text: '90 mal 40 cm. Mit Markierung für deine 180°.', opts: ['Nacht', 'Teal'], label: 'Farbe', gives: 'b_matte', code: 'CS1-MATTE-2026' },
  { id: 'becher', name: 'Emaille-Becher', text: 'Für das Wasser zwischen zwei Matches.', opts: ['Nacht', 'Weiß'], label: 'Farbe', gives: 'e_becher', code: 'CS1-BECHER-2026' },
  { id: 'sticker', name: 'Sticker-Bogen', text: 'Zwölf Badges, die du wirklich in der Hand hast.', opts: ['Bogen'], label: 'Variante', gives: 't_sticker', code: 'CS1-STICKER-2026' },
];
cs1.DROPS = [
  { id: 'd_mitte', name: 'Die Mitte ist frei', d: 'M50 12v22M50 66v22M12 50h22M66 50h22', votes: ['mira', 'lotte'] },
  { id: 'd_wurm', name: 'Ohrwurm', d: 'M8 54c10-26 24-26 32 0s22 26 32 0 14-20 20-14', votes: ['tobi'] },
  { id: 'd_pause', name: 'Zwei Minuten Pause', d: 'M34 18v64M66 18v64', votes: [] },
];
})();
