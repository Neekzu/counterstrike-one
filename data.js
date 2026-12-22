/* counterstrike.one – Inhalte und Werte zum Pflegen. Hier steht keine Logik.
   Preise, Geldregeln und Konsolenbefehle: CS2-Spieldateien vom 16.12.2026
   (öffentlich gespiegelt unter github.com/SteamDatabase/GameTracking-CS2). */
'use strict';
window.cs1 = window.cs1 || {};

/* ---------- Geld und Preise ---------- */
cs1.ECONOMY = {
  stand: '16.12.2026',
  max: 16000,
  lossBonus: [1400, 1900, 2400, 2900, 3400],
  win: 3250,                           /* Mindestbetrag. Explodiert die Bombe, bekommen die T 3.500. */
  full: { T: 4600, CT: 4800 },         /* Gewehr, volle Rüstung, Granaten, bei CT mit Kit */
  rifle: { T: 3700, CT: 3900 },        /* Gewehr und volle Rüstung */
  items: {
    ak: ['AK-47', 2700], m4: ['M4A4 oder M4A1-S', 2900], galil: ['Galil AR', 1800], famas: ['FAMAS', 1950],
    mac: ['MAC-10', 1050], mp9: ['MP9', 1250], tec: ['Tec-9', 500], five: ['Five-SeveN', 500], p250: ['P250', 300],
    armor: ['Weste', 650], helmet: ['Weste und Helm', 1000], kit: ['Entschärfungs-Kit', 400],
    smoke: ['Smoke', 300], flash: ['Flash', 200], flash2: ['Zweite Flash', 200], molotov: ['Molotov', 400], inc: ['Brandgranate', 500], he: ['HE', 300],
  },
  /* Pakete nach Preis geordnet. Der Rechner nimmt das erste, das ins Budget passt, und füllt mit den Extras auf. */
  kits: {
    T: {
      full: [['ak', 'helmet'], ['ak', 'armor']],
      force: [['galil', 'helmet'], ['galil', 'armor'], ['mac', 'armor'], ['tec', 'armor'], ['p250', 'flash'], ['p250'], ['flash'], []],
      extras: ['smoke', 'flash', 'molotov', 'he', 'flash2'],
    },
    CT: {
      full: [['m4', 'helmet'], ['m4', 'armor']],
      force: [['famas', 'helmet'], ['famas', 'armor'], ['mp9', 'armor'], ['five', 'armor'], ['p250', 'flash'], ['p250'], ['flash'], []],
      extras: ['smoke', 'flash', 'kit', 'inc', 'he', 'flash2'],
    },
  },
};

/* ---------- Konsole: Übungsserver ---------- */
cs1.PRACTICE = [
  'sv_cheats 1', 'sv_infinite_ammo 1', 'mp_freezetime 0', 'mp_roundtime_defuse 60', 'mp_buytime 9999', 'mp_buy_anywhere 1',
  'sv_grenade_trajectory_prac_pipreview 1', 'sv_grenade_trajectory_prac_trailtime 8', 'bot_kick', 'mp_warmup_end', 'mp_restartgame 1',
];

/* ---------- Maps ----------
   zones: Kürzel: [x, y, Name, Erklärung], x und y in Prozent des Schemas, Norden oben.
   links: begehbare Wege. dash: Schächte und Tunnel. smoke: [von, nach]. posts: Startplätze der fünf CTs. */
cs1.MAPS = [
  {
    id: 'ancient', name: 'Ancient', idea: 'Wer die Mitte hat, kommt zu beiden Spots.',
    zones: {
      ct: [50, 9, 'CT-Spawn', 'Start der CTs, fast gleich weit zu A und B.'],
      a: [20, 23, 'A', 'Bombenplatz A im Westen.'],
      donut: [38, 40, 'Donut', 'Runder Raum zwischen Mitte und A.'],
      amain: [13, 48, 'A Main', 'Hauptweg der T auf A.'],
      outa: [18, 73, 'Outside', 'Vorplatz vor A Main.'],
      top: [49, 66, 'Top Mid', 'Oberer Rand der Mitte, hier kommen die T an.'],
      mid: [56, 53, 'Mitte', 'Die Achse der Map.'],
      house: [59, 28, 'House', 'CT-Seite der Mitte, auch Red Room.'],
      cave: [73, 48, 'Cave', 'Seitengang von der Mitte zu B.'],
      water: [77, 80, 'Water', 'Weg der T Richtung B.'],
      ramp: [90, 62, 'Ramp', 'Rampe hoch auf B.'],
      b: [84, 30, 'B', 'Bombenplatz B im Osten.'],
      t: [47, 90, 'T-Spawn', 'Start der T im Süden.'],
    },
    links: ['t-outa', 'outa-amain', 'amain-a', 't-top', 'top-mid', 'mid-donut', 'donut-a', 'mid-house', 'house-ct', 'mid-cave', 'cave-b', 't-water', 'water-ramp', 'ramp-b', 'b-ct', 'a-ct'],
    smoke: ['t', 'top'],
    t: ['Top Mid zumachen', 'Wirf vom T-Spawn auf Top Mid. Die CTs sehen dann nicht mehr in die Mitte, und ihr könnt sie gemeinsam einnehmen.'],
    posts: ['a', 'donut', 'mid', 'b', 'b'],
    ct: ['Zwei A, einer Mitte, zwei B', 'Einer steht auf A, einer in Donut. Heb eine Brandgranate für den Ausgang von A Main auf und weich aus der Mitte zurück, sobald die Smoke fällt.'],
    error: 'Als T ohne Smoke in die Mitte laufen. Dort warten zu viele Winkel gleichzeitig.',
  },
  {
    id: 'anubis', name: 'Anubis', idea: 'Wasser und Brücke entscheiden, wer schneller rotiert.',
    zones: {
      ct: [54, 9, 'CT-Spawn', 'Start der CTs im Norden, zwischen den Spots.'],
      heaven: [86, 14, 'Heaven', 'Erhöhte Position über A.'],
      a: [84, 34, 'A', 'Bombenplatz A im Osten.'],
      b: [18, 32, 'B', 'Bombenplatz B im Westen.'],
      palace: [38, 24, 'Palace', 'Gebäude zwischen Mitte und B.'],
      window: [53, 37, 'Window', 'CT-Blick über das Wasser.'],
      con: [66, 49, 'Connector', 'Kürzester Weg von der Mitte auf A.'],
      canal: [40, 54, 'Canal', 'Wasserweg unter der Brücke.'],
      bridge: [56, 66, 'Bridge', 'Brücke der T in die Mitte.'],
      amain: [87, 58, 'A Main', 'Hauptweg der T auf A.'],
      street: [80, 78, 'Street', 'Straße vor A Main.'],
      bmain: [13, 57, 'B Main', 'Hauptweg der T auf B, auch B Long.'],
      ruins: [26, 77, 'Ruins', 'Ruinen auf dem Weg nach B.'],
      t: [54, 91, 'T-Spawn', 'Start der T im Süden.'],
    },
    links: ['t-street', 'street-amain', 'amain-a', 't-bridge', 'bridge-con', 'con-a', 'bridge-canal', 'canal-palace', 'palace-b', 'canal-window', 'window-ct', 't-ruins', 'ruins-bmain', 'bmain-b', 'palace-ct', 'a-heaven', 'heaven-ct', 'a-ct'],
    smoke: ['t', 'window'],
    t: ['Window zumachen', 'Wirf von der T-Seite auf Window. Ohne den CT-Blick über das Wasser kommt ihr sicher über die Brücke.'],
    posts: ['a', 'heaven', 'window', 'b', 'b'],
    ct: ['Zwei A, einer Mitte, zwei B', 'Der Mitte-Spieler schaut einmal, meldet und fällt Richtung Connector zurück. Rotiert über die CT-Seite statt durch die Mitte.'],
    error: 'Über die Brücke rennen, bevor die Smoke auf Window steht.',
  },
  {
    id: 'cache', name: 'Cache', idea: 'Drei klare Wege, die Mitte liegt genau dazwischen.',
    zones: {
      a: [28, 18, 'A', 'Bombenplatz A im Norden.'],
      amain: [54, 12, 'A Main', 'Haupteingang der T auf A.'],
      squeaky: [54, 27, 'Squeaky', 'Quietschende Tür auf A.'],
      outa: [77, 24, 'Outside A', 'Vorplatz, von hier geht es zu A Main und Squeaky.'],
      high: [35, 38, 'Highway', 'Rampe von der Mitte auf A.'],
      con: [28, 53, 'Connector', 'Kleiner Raum zwischen CT-Seite und Mitte.'],
      mid: [53, 48, 'Mitte', 'Offener Hof in der Mitte.'],
      garage: [74, 49, 'Garage', 'Weg der T in die Mitte.'],
      vent: [50, 63, 'Vent', 'Lüftungsschacht von der Mitte zu B.'],
      check: [45, 76, 'Checkers', 'Gang mit Karoboden vor B.'],
      bmain: [60, 90, 'B Main', 'Haupteingang der T auf B.'],
      sun: [77, 74, 'Sun Room', 'Seitenraum, gut für Granaten auf B.'],
      b: [24, 82, 'B', 'Bombenplatz B im Süden.'],
      heaven: [9, 66, 'Heaven', 'Erhöhter Blick auf B.'],
      ct: [12, 44, 'CT-Spawn', 'Start der CTs im Westen.'],
      t: [89, 57, 'T-Spawn', 'Start der T im Osten.'],
    },
    links: ['t-outa', 'outa-amain', 'amain-a', 'outa-squeaky', 'squeaky-a', 't-garage', 'garage-mid', 'mid-high', 'high-a', 'mid-con', 'con-ct', 'check-b', 't-sun', 'sun-bmain', 'bmain-b', 'bmain-check', 'ct-a', 'ct-heaven', 'heaven-b'],
    dash: ['mid-vent', 'vent-check'],
    smoke: ['t', 'con'],
    t: ['Connector zumachen', 'Wirf gleich zu Rundenbeginn vom T-Spawn auf Connector. Die CTs müssen dann durch die Smoke oder geben die Mitte ab.'],
    posts: ['a', 'high', 'con', 'b', 'heaven'],
    ct: ['Zwei A, einer Mitte, zwei B', 'Auf A deckt einer Main, der andere Squeaky und Highway. Auf B hält Heaven die Übersicht. Wer in der Mitte steht, meldet zuerst und kämpft danach.'],
    error: 'Den Schacht vergessen. Durch Vent steht schnell jemand hinter euch auf B.',
  },
  {
    id: 'dust2', name: 'Dust II', idea: 'Lange Wege, klare Linien, viel Geduld.',
    zones: {
      b: [17, 14, 'B', 'Bombenplatz B im Nordwesten.'],
      bdoors: [38, 17, 'B Doors', 'Türen zwischen CT-Mitte und B.'],
      ct: [60, 13, 'CT-Spawn', 'Start der CTs, näher an A als an B.'],
      a: [84, 15, 'A', 'Bombenplatz A im Nordosten.'],
      doors: [47, 31, 'Mid Doors', 'Doppeltür in der Mitte.'],
      short: [70, 35, 'Short', 'Kurzer Weg auf A, auch Catwalk.'],
      xbox: [55, 46, 'Xbox', 'Kiste am Aufgang zu Short.'],
      long: [90, 42, 'Long', 'Lange Gerade auf A.'],
      ldoors: [76, 62, 'Long Doors', 'Doppeltür vor Long.'],
      upper: [14, 44, 'Upper', 'Oberer Tunnel auf B.'],
      lower: [33, 53, 'Lower', 'Unterer Tunnel in die Mitte.'],
      top: [51, 66, 'Top Mid', 'Oberer Rand der Mitte.'],
      out: [17, 70, 'Outside', 'Vorplatz vor den Tunneln.'],
      t: [42, 90, 'T-Spawn', 'Start der T im Süden.'],
    },
    links: ['t-out', 'out-upper', 'upper-b', 'upper-lower', 'lower-xbox', 't-top', 'top-xbox', 'xbox-short', 'short-a', 'xbox-doors', 'doors-bdoors', 'bdoors-b', 'doors-ct', 'ct-a', 't-ldoors', 'ldoors-long', 'long-a'],
    smoke: ['t', 'xbox'],
    t: ['Xbox zumachen', 'Wirf vom T-Spawn auf Xbox. Die CTs an der Doppeltür sehen nicht mehr, wer nach Short geht.'],
    posts: ['long', 'short', 'doors', 'b', 'b'],
    ct: ['Zwei A, einer Mitte, zwei B', 'Einer hält Long, einer Short. Der Spieler an der Doppeltür meldet, sobald jemand die Mitte kreuzt. Geht Long verloren, fallt auf den Spot zurück.'],
    error: 'Als CT allein auf Long sterben. Zurückfallen und zu zweit den Spot halten ist fast immer besser.',
  },
  {
    id: 'inferno', name: 'Inferno', idea: 'Alles dreht sich um Banane.',
    zones: {
      b: [49, 15, 'B', 'Bombenplatz B im Norden.'],
      ct: [89, 27, 'CT-Spawn', 'Start der CTs im Osten.'],
      cons: [71, 20, 'Baustelle', 'CT-Zugang auf B, auch Construction.'],
      banana: [36, 38, 'Banane', 'Gebogener Aufgang zu B.'],
      arch: [73, 45, 'Arch', 'Bogen zwischen CT-Spawn, Mitte und A.'],
      lib: [90, 52, 'Library', 'Bibliothek mit Blick auf A.'],
      top: [56, 57, 'Top Mid', 'Oberer Rand der Mitte.'],
      mid: [33, 60, 'Mitte', 'Straße vor dem T-Spawn.'],
      second: [36, 78, 'Second Mid', 'Zweiter Weg, parallel zur Mitte.'],
      apps: [58, 88, 'Apartments', 'Wohnungen mit Balkon auf A.'],
      a: [79, 71, 'A', 'Bombenplatz A im Südosten.'],
      pit: [87, 90, 'Pit', 'Grube neben A.'],
      t: [10, 66, 'T-Spawn', 'Start der T im Westen.'],
    },
    links: ['t-mid', 'mid-banana', 'banana-b', 'mid-top', 'top-a', 'top-arch', 'arch-ct', 'arch-lib', 'lib-a', 'lib-ct', 'ct-cons', 'cons-b', 'mid-second', 't-second', 'second-apps', 'apps-a', 'apps-pit', 'pit-a'],
    smoke: ['banana', 'cons'],
    t: ['CT auf B zumachen', 'Habt ihr Banane, wirf von dort auf den CT-Zugang von B. Der Spot ist dann von der Verstärkung getrennt.'],
    posts: ['banana', 'b', 'arch', 'lib', 'pit'],
    ct: ['Zwei B, einer Arch, zwei A', 'Der Banane-Spieler verzögert mit Brandgranate und HE und fällt dann auf den Spot zurück. Arch hilft der Seite, auf der es wirklich losgeht.'],
    error: 'Beim ersten Geräusch auf Banane mit allen rotieren. Genau darauf warten die T vor A.',
  },
  {
    id: 'mirage', name: 'Mirage', idea: 'Mitte zuerst, dann ist alles offen.',
    zones: {
      apps: [48, 10, 'Apartments', 'Wohnungen der T auf B.'],
      b: [18, 20, 'B', 'Bombenplatz B im Nordwesten.'],
      short: [40, 28, 'Short', 'Weg von der Mitte zu B, auch Catwalk.'],
      market: [14, 46, 'Market', 'Laden zwischen CT-Seite und B.'],
      window: [36, 44, 'Window', 'CT-Fenster mit Blick auf Top Mid.'],
      top: [66, 40, 'Top Mid', 'Oberer Rand der Mitte.'],
      con: [50, 57, 'Connector', 'Verbindung von der Mitte zu A.'],
      jungle: [34, 68, 'Jungle', 'CT-Raum mit Blick auf A und Connector.'],
      ct: [12, 74, 'CT-Spawn', 'Start der CTs im Südwesten.'],
      a: [54, 81, 'A', 'Bombenplatz A im Süden.'],
      ramp: [78, 66, 'T-Ramp', 'Rampe der T auf A.'],
      palace: [82, 86, 'Palace', 'Gebäude mit Balkon auf A.'],
      t: [90, 36, 'T-Spawn', 'Start der T im Osten.'],
    },
    links: ['t-apps', 'apps-b', 't-top', 'top-short', 'short-b', 'top-con', 'con-jungle', 'con-a', 'jungle-a', 'jungle-ct', 'ct-market', 'market-b', 'market-window', 't-ramp', 'ramp-a', 't-palace', 'palace-a', 'ct-a'],
    smoke: ['t', 'window'],
    t: ['Window zumachen', 'Wirf vom T-Spawn auf Window. Top Mid gehört dann euch, und ihr könnt über Connector oder Short weiter.'],
    posts: ['a', 'jungle', 'window', 'market', 'b'],
    ct: ['Zwei A, einer Mitte, zwei B', 'Window schaut einmal auf Top Mid und fällt dann zurück. Eine Brandgranate auf T-Ramp kauft euch die Zeit für die Rotation.'],
    error: 'Als CT mehrmals durch dasselbe Fenster schauen, obwohl die T schon wissen, wo du stehst.',
  },
  {
    id: 'nuke', name: 'Nuke', idea: 'Zwei Etagen: B liegt in echt direkt unter A.',
    zones: {
      ramp: [48, 13, 'Ramp', 'Rampe von oben hinunter zu B.'],
      b: [80, 14, 'B', 'Bombenplatz B, untere Etage.'],
      lobby: [27, 36, 'Lobby', 'Eingangshalle der T.'],
      hut: [45, 34, 'Hut', 'Hütte zwischen Lobby und A.'],
      squeaky: [43, 53, 'Squeaky', 'Quietschende Tür auf A.'],
      a: [64, 42, 'A', 'Bombenplatz A, obere Etage.'],
      heaven: [84, 36, 'Heaven', 'Erhöhte CT-Position über A.'],
      ct: [88, 54, 'CT-Spawn', 'Start der CTs im Osten.'],
      mini: [62, 63, 'Mini', 'Kleiner Eingang vom Hof zu A.'],
      garage: [84, 73, 'Garage', 'CT-Zugang zum Hof.'],
      out: [45, 77, 'Outside', 'Großer Hof im Süden.'],
      secret: [68, 90, 'Secret', 'Treppe vom Hof hinunter zu B.'],
      t: [11, 58, 'T-Spawn', 'Start der T im Westen.'],
    },
    links: ['t-lobby', 'lobby-hut', 'hut-a', 'lobby-squeaky', 'squeaky-a', 'lobby-ramp', 'ramp-b', 't-out', 'out-mini', 'mini-a', 'out-garage', 'garage-ct', 'out-secret', 'a-ct', 'a-heaven', 'heaven-ct'],
    dash: ['a-b', 'secret-b'],
    smoke: ['t', 'out'],
    t: ['Wand auf Outside', 'Wirf vom T-Spawn die Smoke-Wand in den Hof. Dahinter kommt ihr ungesehen bis Secret.'],
    posts: ['hut', 'heaven', 'garage', 'ramp', 'b'],
    ct: ['Zwei A, einer Outside, einer Ramp, einer B', 'Rotiert drinnen über Heaven und den Lüftungsschacht statt quer über den Hof. Sag immer dazu, ob du oben oder unten meinst.'],
    error: 'Schritte der falschen Etage zuordnen. „Unten“ oder „oben“ gehört auf Nuke in jeden Callout.',
  },
];

/* ---------- Badges ---------- */
cs1.BADGES = [
  { id: 'd1', name: 'Kopfhöhe', how: 'Übung 1: drei von vier Türen treffen', to: '#academy/uebungen', drill: 1, icon: 'M50 12v22M50 66v22M12 50h22M66 50h22' },
  { id: 'd2', name: 'Standfest', how: 'Übung 2: drei saubere Stopps', to: '#academy/uebungen', drill: 2, icon: 'M14 34h52M50 16l18 18-18 18M86 66H34M50 48 32 66l18 18' },
  { id: 'd3', name: 'Ein Wurf', how: 'Übung 3: eine Granate notieren', to: '#academy/uebungen', drill: 3, icon: 'M14 80C22 30 60 16 78 44M78 44l6-24M78 44 56 38' },
  { id: 'd4', name: 'Klare Ansage', how: 'Übung 4: alle Situationen lösen', to: '#academy/uebungen', drill: 4, icon: 'M16 20h68v44H46L28 82V64H16z' },
  { id: 'd5', name: 'Kassenwart', how: 'Übung 5: einen Eco-Satz kopieren', to: '#academy/uebungen', drill: 5, icon: 'M22 82V58M50 82V38M78 82V16' },
  { id: 'react', name: 'Hellwach', how: 'Reaktions-Check ohne Fehlstart beenden', to: '#warmup/reaktion', icon: 'M56 10 26 54h22l-6 36 32-46H52z' },
  { id: 'flick', name: 'Ruhige Hand', how: 'Aim-Arena: 20 Treffer bei 80 % Präzision', to: '#warmup/aim', icon: 'M50 18a32 32 0 1 0 .1 0M50 42a8 8 0 1 0 .1 0' },
  { id: 'rhythm', name: 'Im Takt', how: 'Rhythmus: acht von zehn im Stand treffen', to: '#warmup/rhythmus', icon: 'M10 50h16l12-32 20 64 12-32h20' },
  { id: 'maps', name: 'Ortskundig', how: 'Callout-Quiz auf drei Maps fehlerfrei', to: '#academy/maps', icon: 'M50 90C26 62 20 50 20 40a30 30 0 0 1 60 0c0 10-6 22-30 50zM50 38v4' },
  { id: 'setup', name: 'Eigenes Kreuz', how: 'Dein Crosshair kopieren', to: '#academy/crosshair', icon: 'M20 20h60v60H20zM50 38v24M38 50h24' },
  { id: 'breath', name: 'Durchgeatmet', how: 'Den Atem-Reset beenden', to: '#mental', icon: 'M50 14a36 36 0 1 0 .1 0M50 36a14 14 0 1 0 .1 0' },
  { id: 'kodex', name: 'Eine Runde', how: 'Dem cs1-Kodex zustimmen', to: '#kodex', icon: 'M50 10 84 22v28c0 22-14 34-34 42C30 84 16 72 16 50V22zM36 50l10 10 20-22' },
];

/* ---------- Mental: Tilt-Check, Entscheidungsbaum, Ziele, Sätze ---------- */
cs1.TILT = [
  'Ich ärgere mich noch über die letzte Runde.',
  'Ich rede schneller oder lauter als sonst.',
  'Ich pushe allein, damit endlich was passiert.',
  'Ich schaue ständig aufs Scoreboard.',
  'Ich suche den Fehler nur bei anderen.',
  'Ich spiele weiter, obwohl ich keine Lust mehr habe.',
];
cs1.SWAPS = [
  ['Warum guckt da keiner?', 'Nächste Runde nehm ich Short.'],
  ['Der cheatet doch.', 'Der steht oft in Jungle. Lasst uns das smoken.'],
  ['Kauft doch mal mit!', 'Ich spar. Wer spart mit?'],
  ['GG, ist eh vorbei.', 'Wir brauchen zwei Runden, dann reicht ihr Geld nicht mehr.'],
];
cs1.TREE = {
  start: { q: 'Ist das eine Drohung oder geht es gegen Herkunft, Geschlecht oder Identität?', yes: 'hart', no: 'info' },
  info: { q: 'Bekommst du von der Person noch Infos, die ihr braucht?', yes: 'reden', no: 'stumm' },
  reden: { q: 'Hast du schon einmal ruhig etwas gesagt?', yes: 'stumm', no: 'satz' },
  hart: { end: 'Stummschalten und melden', text: 'Du musst das nicht aushalten und auch nicht diskutieren. Melde es über die Punktetafel. Passiert es auf unserem Server, sag dem Admin-Team Bescheid.' },
  stumm: { end: 'Stummschalten und weiterspielen', text: 'Stummschalten ist keine Niederlage. Pings und Chat reichen für den Rest des Matches. Erklär es nicht groß, mach es einfach.' },
  satz: { end: 'Einen ruhigen Satz sagen', text: '„Lass uns auf die nächste Runde schauen.“ Mehr braucht es nicht. Kommt danach wieder etwas, schalte stumm.' },
};
cs1.GOALS = [
  'Ich sage jede Runde an, was ich sehe.',
  'Ich stehe still, bevor ich schieße.',
  'Ich werfe pro Halbzeit fünf nützliche Granaten.',
  'Ich kaufe nur, wenn das Team kauft.',
  'Ich lobe jede Runde eine Sache.',
];

/* ---------- Mate-Karte und GG ---------- */
cs1.ROLES = ['Entry', 'Support', 'IGL', 'Lurk', 'AWP', 'Flex'];
cs1.VIBES = ['Suche entspannte Mates', 'Focus Mode', 'Offen für Talk', 'Kurze Pause'];
cs1.GG = [
  { id: 'Clutch', line: 'Ganz allein, ganz ruhig, ganz stark.' },
  { id: 'Perfekter Smoke', line: 'Dahinter war die Welt in Ordnung.' },
  { id: 'Fairplay', line: 'So macht Counter-Strike Spaß.' },
  { id: 'Mental-MVP', line: 'Du hast die Stimmung gerettet.' },
  { id: 'Big Brain', line: 'Das hat niemand kommen sehen.' },
  { id: 'Gute Comms', line: 'Mit dir wusste jeder, was los ist.' },
];

/* ---------- Updates ---------- */
{
  const steam = (id) => `https://steamcommunity.com/games/CSGO/announcements/detail/${id}`;
  cs1.UPDATES = [
    { cat: 'patchnotes', date: '2026-12-16', title: 'Kleine Fixes auf Cache, Mirage und Inferno', pic: 'altstadt-gasse', text: 'Auf Inferno wurde der Bereich unter dem Kanaldeckel für Granaten angepasst, also teste deine Würfe dort neu.', url: steam('697658505892463123'), link: 'Valve-Notes' },
    { cat: 'map-pool', date: '2026-11-17', title: 'Cobblestone ist zurück', pic: 'altstadt-gasse', text: 'Du findest die Map unter anderem in Competitive, Wingman und Deathmatch, aber nicht im aktiven Pool für Premier.', url: steam('687522235410286588'), link: 'Valve-Beitrag' },
    { cat: 'fairplay', date: '2026-09-24', title: 'Neue Regeln bei Teamschaden', pic: 'post-faustcheck', text: 'Valve hat angepasst, wann Teamschaden zum Kick führt. Pass bei Granaten also besonders auf dein Team auf.', url: steam('674006995886409096'), link: 'Valve-Notes' },
    { cat: 'patchnotes', date: '2026-09-22', title: 'Das Crosshair rechnet jetzt in Pixeln', pic: 'haende-maus', text: 'Länge und Dicke sind seitdem echte Pixelwerte, neue Formen kamen dazu. Alte Befehle und Codes passen nicht mehr.', url: steam('674006995886407686'), link: 'Valve-Notes', go: ['#academy/crosshair', 'Neu einstellen'] },
    { cat: 'map-pool', date: '2026-09-22', title: 'Premier: Maps wählen statt bannen', pic: 'wuestenhof', text: 'Beide Teams wählen je zwei Maps, dann entscheidet das Los. Einigt euch vor der Wahl auf zwei Favoriten.', url: steam('711161056325533827'), link: 'Valve-Beitrag' },
    { cat: 'fairplay', date: '2026-07-29', title: 'VACnet-Lücke geschlossen', pic: 'hero-setup', text: 'Valve hat einen Fehler behoben, mit dem sich manche der Prüfung durch VACnet entziehen konnten.', url: steam('692016318956699786'), link: 'Valve-Notes' },
    { cat: 'map-pool', date: '2026-07-08', title: 'Cache ersetzt Overpass', pic: 'map:cache', text: 'Seit Season 5 gehört Cache zum aktiven Pool. Fang dort mit einer einzigen Smoke an.', url: steam('701021228894257509'), link: 'Valve-Beitrag', go: ['#academy/maps/cache', 'Cache ansehen'] },
    { cat: 'patchnotes', date: '2026-07-08', title: 'Die Bombe explodiert als Druckwelle', pic: 'lan-abend', text: 'Die Welle verliert um Ecken an Kraft und geht nicht durch Wände. Deine Lebensanzeige zeigt vorab, wie es ausgeht.', url: steam('701021228894257509'), link: 'Valve-Beitrag' },
    { cat: 'basics', date: '2026-03-18', title: 'Map-Guides direkt im Match', pic: 'map:mirage', text: 'Im Pausemenü liegen offizielle Guides mit Wurfpositionen. In Competitive helfen sie in den ersten fünf Runden jeder Halbzeit.', url: steam('532126482488623354'), link: 'Valve-Beitrag', go: ['#academy/maps', 'Maps öffnen'] },
    { cat: 'fairplay', date: '2024-08-19', title: 'Counter-Strafe nur von Hand', pic: 'haende-maus', text: 'Automatisches Counter-Strafing per Hardware führt auf offiziellen Servern zum Kick. Selbst üben lohnt sich also.', url: steam('6500469346429581892'), link: 'Valve-Notes', go: ['#warmup/rhythmus', 'Jetzt üben'] },
    { cat: 'fairplay', title: 'Melden statt anklagen', pic: 'post-zuruecklehnen', text: 'Öffne die Punktetafel, klick auf den Namen und melde den Verdacht. Danach spielst du einfach weiter.', url: 'https://help.steampowered.com/faqs/view/2F3F-25EE-2AC6-30E7', link: 'Steam-Support', go: ['#mental/druck', 'So gehst du vor'] },
    { cat: 'basics', title: 'Auch Verlieren bringt Geld', pic: 'freunde-sofa', text: 'Der Bonus steigt mit jeder verlorenen Runde in Folge von 1.400 bis auf 3.400 Dollar. Darum lohnt sich gemeinsames Sparen.', go: ['#academy/kaufen', 'Zum Rechner'] },
    { cat: 'basics', title: 'Kopfhöhe ist Augenhöhe', pic: 'stream-doc', text: 'Auf ebenem Boden liegt ein Kopf fast genau auf deiner Augenhöhe, egal wie weit er weg ist.', go: ['#academy/uebungen', 'Höhe üben', 1] },
  ];
}
