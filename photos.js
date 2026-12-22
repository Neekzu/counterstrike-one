/* counterstrike.one – Fotos aus dem Piloten vom 3.12.2026. Alle liegen lokal in img/.
   Vor dem öffentlichen Start durch echte Community-Fotos ersetzen: gleiche Dateinamen genügen, Maße und Alt-Text hier anpassen. */
(() => {
'use strict';
const cs1 = window.cs1;
/* Name: [Breite, Höhe, Alt-Text, Ausschnitt] */
cs1.PHOTOS = {
  'altstadt-gasse': [960, 537, 'Sonnige Altstadtgasse mit Torbogen, Holztür und Olivenbaum'],
  'desk-topdown': [1024, 573, 'Schreibtisch von oben: Tastatur, Headset, Notizbuch, Tee und Mauspad'],
  'fenster-atmen': [1024, 573, 'Junger Mensch mit Kopfhörern atmet am offenen Fenster bei Sonnenuntergang durch'],
  'freunde-sofa': [1024, 573, 'Vier Freunde klatschen auf dem Sofa beim gemeinsamen Spielen ab'],
  'haende-maus': [1024, 573, 'Hände auf Tastatur und Maus in warmem Licht'],
  'headset-wasser': [1024, 573, 'Headset neben einem Glas Wasser auf einem Holztisch'],
  'lan-abend': [1024, 573, 'LAN-Abend: viele Leute an ihren Rechnern unter Lichterketten'],
  'physio-handgelenk': [1024, 573, 'Eine Person untersucht das Handgelenk eines jungen Gamers'],
  'post-faustcheck': [896, 1120, 'Zwei Mates geben sich vor ihren Bildschirmen einen Faustcheck', '50% 78%'],
  'post-zuruecklehnen': [896, 1120, 'Gamer lehnt sich nach dem Match mit den Händen am Hinterkopf zurück', '50% 78%'],
  'praxis-raum': [1024, 573, 'Heller Praxisraum mit Liege, Pflanzen und Fenster'],
  'stream-doc': [1024, 573, 'Streamender Mensch mit Mütze von hinten vor drei Monitoren und Mikrofon'],
  'stream-lotte': [1024, 573, 'Gamerin im Rollstuhl an ihrem Schreibtisch mit warmer Lampe'],
  'stream-mira': [1024, 573, 'Streamerin mit Headset und Mikrofon in warmem Licht'],
  'supplement': [1024, 573, 'Dunkelblaue Dose ohne Marke neben Kapseln und einem Glas Wasser'],
  'wasserglas': [1024, 573, 'Glas Wasser vor einer beleuchteten Tastatur'],
  'wuestenhof': [1024, 573, 'Lehmgebäude mit Palmen in der Abendsonne'],
  'hero-setup': [1344, 752, 'Gamer mit Headset an seinem Rechner, daneben eine warme Lampe und Pflanzen'],
};
/** Fertiges <img>. Wird erst geladen, wenn es in die Nähe des Bildschirms kommt. */
cs1.photo = (id, { alt, big } = {}) => {
  const [w, h, text, at] = cs1.PHOTOS[id];
  return `<img src="img/${id}.webp" width="${w}" height="${h}" alt="${alt ?? text}" decoding="async"${big ? '' : ' loading="lazy"'}${at ? ` style="object-position:${at}"` : ''}>`;
};
/* Für Maps ohne passendes Foto zeichnet die Seite das Schema aus data.js als Bild. */
cs1.mapArt = (id) => {
  const m = cs1.MAPS.find((x) => x.id === id), z = m.zones;
  const line = (l) => l.split('-').map((k, i) => `${i ? 'L' : 'M'}${z[k][0]} ${z[k][1]}`).join('');
  return `<svg class="mapart" viewBox="-42 -4 184 104" role="img" aria-label="Vereinfachtes Schema von ${m.name}"><rect x="-42" y="-4" width="184" height="104" fill="#16203A"/><path d="${m.links.map(line).join('')}" fill="none" stroke="#3E5080" stroke-width="7" stroke-linecap="round"/>${Object.entries(z).map(([k, [x, y]]) => (k === 'a' || k === 'b' ? `<circle cx="${x}" cy="${y}" r="8.500" fill="#F59E0B"/><text x="${x}" y="${y + 3.6}" text-anchor="middle" font-family="Chakra Petch, sans-serif" font-weight="700" font-size="10" fill="#0F172A">${k.toUpperCase()}</text>` : `<circle cx="${x}" cy="${y}" r="3.400" fill="#8FA3CF"/>`)).join('')}</svg>`;
};
/** 'map:cache' zeichnet das Schema, alles andere ist ein Foto. */
cs1.pic = (name, more) => (name.startsWith('map:') ? cs1.mapArt(name.slice(4)) : cs1.photo(name, more));
cs1.newsPic = (u) => (u.pic ? cs1.pic(u.pic, { alt: '' }) : '');
})();
