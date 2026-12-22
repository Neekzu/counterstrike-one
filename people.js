/* counterstrike.one – Mental und Community: Tilt-Check, Entscheidungsbaum, Ziele, Schlaf, Augen,
   Mikrofon-Pegel, Mate-Karte und GG. Alles bleibt in diesem Browser. */
(() => {
'use strict';
const { $, $$, el, clamp, loop, num, toast, copy, data, save, watchers, first, onRoute } = cs1;
const CHECK = '<svg width="20" height="20" aria-hidden="true"><use href="#check"/></svg>';
const tick = (props, ...text) => { const mark = el('i'); mark.innerHTML = CHECK; return el('label', { className: 'tick' }, el('input', props), mark, el('span', {}, ...text)); };

/* ---------- Tilt ---------- */
first('tilt', () => {
  const list = $('[data-tilt]'), bars = $$('#p-tilt .gauge i'), out = $('[data-tilt-out]'), button = $('[data-tilt-breath]');
  list.append(...cs1.TILT.map((text) => tick({ type: 'checkbox' }, text)));
  const paint = () => {
    const n = $$('input:checked', list).length;
    bars.forEach((b, i) => b.classList.toggle('is-on', i < n));
    out.textContent = n === 0 ? 'Nichts davon? Dann viel Spaß im nächsten Match.' : n <= 2 ? 'Ein bisschen Ärger ist normal. Atme einmal lang aus und sag deinem Team den Plan für die nächste Runde.' : n <= 4 ? 'Das kippt gerade. Mach nach dieser Runde eine Minute Pause, am besten jetzt gleich.' : 'Spiel dieses Match ruhig zu Ende. Danach machst du heute besser etwas anderes.';
    button.classList.toggle('btn--main', n > 0); button.classList.toggle('btn--line', !n);
  };
  list.addEventListener('change', paint); paint();
  $('[data-swaps]').append(...cs1.SWAPS.map(([bad, good]) => el('li', {}, el('p', { className: 'swaps__bad' }, el('span', { className: 'sr', textContent: 'Statt: ' }), bad), el('p', { className: 'swaps__good' }, el('span', { className: 'sr', textContent: 'Lieber: ' }), good))));
});

/* ---------- Reden, stummschalten, melden ---------- */
first('toxicity', () => {
  const tree = $('[data-tree]');
  const show = (id, path, focus) => {
    const node = cs1.TREE[id], again = () => show('start', [], true), kids = [];
    if (path.length) kids.push(el('ol', { className: 'tree__path' }, ...path.map(([q, a]) => el('li', {}, el('span', { textContent: q }), el('b', { textContent: a })))));
    if (node.end) {
      const b = el('button', { type: 'button', className: 'btn btn--line', textContent: 'Von vorn' }); b.addEventListener('click', again);
      kids.push(el('div', { className: 'tree__end' }, el('h3', { textContent: node.end, tabIndex: -1 }), el('p', { textContent: node.text })), b);
    } else {
      const pick = (text, next) => { const b = el('button', { type: 'button', className: 'btn btn--main', textContent: text }); b.addEventListener('click', () => show(next, [...path, [node.q, text]], true)); return b; };
      kids.push(el('h3', { textContent: node.q, tabIndex: -1 }), el('div', { className: 'actions' }, pick('Ja', node.yes), pick('Nein', node.no)));
    }
    tree.replaceChildren(...kids);
    if (focus) $('h3', tree).focus({ preventScroll: true });
  };
  show('start', []);
  const grid = $('[data-hundred]'), n = +grid.dataset.hundred;
  grid.append(...Array.from({ length: 100 }, (_, i) => el('i', { className: i < n ? 'is-on' : '' })));
});

/* ---------- Ziel ---------- */
first('druck', () => {
  const box = $('[data-goals]'), out = $('[data-goal-out]');
  box.append(...cs1.GOALS.map((text) => { const b = el('button', { type: 'button' }); b.innerHTML = `<i>${CHECK}</i>`; b.append(el('span', { textContent: text })); b.addEventListener('click', () => { data.goal = data.goal === text ? '' : text; save(); paint(); }); return b; }));
  const paint = () => {
    $$('button', box).forEach((b) => b.setAttribute('aria-pressed', b.textContent === data.goal));
    out.textContent = data.goal ? 'Steht. Nach dem Match fragst du dich nur: Hab ich das gemacht?' : 'Noch nichts ausgewählt.';
  };
  paint();
});

/* ---------- Schlaf und Augen ---------- */
first('schlaf', () => {
  const form = $('[data-bed]'), f = form.elements;
  const paint = (e) => {
    if (!f.up.value) return;
    data.bed = { up: f.up.value, hours: +f.hours.value, set: Boolean(e) || data.bed.set };
    const t = cs1.lastMatch(data.bed);
    $('[data-bed-out]').textContent = `${t.start} Uhr`;
    $('[data-bed-note]').textContent = `Später solltest du kein Match mehr starten. Gegen ${t.end} Uhr bist du fertig, kommst zur Ruhe und schläfst ab ${t.sleep} Uhr ${data.bed.hours} Stunden.`;
    save();
  };
  f.up.value = data.bed.up; f.hours.value = data.bed.hours;
  form.addEventListener('input', paint); form.addEventListener('submit', (e) => e.preventDefault());
  paint();

  const button = $('[data-eyes]'), bar = $('[data-eyes-bar]'), out = $('[data-eyes-out]');
  let run = null, timer = 0;
  const stop = (text) => { clearInterval(timer); run?.cancel(); run = null; button.textContent = 'Blick in die Ferne'; out.textContent = text; };
  button.addEventListener('click', () => {
    if (run) { stop('Such dir jetzt einen Punkt am Fenster.'); return; }
    run = bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 20000, fill: 'both' });
    button.textContent = 'Abbrechen'; out.textContent = 'Schau jetzt weit weg. Du musst nicht mitzählen.';
    run.onfinish = () => { stop('Fertig. Zurück zum Bildschirm, wenn du magst.'); toast('20 Sekunden sind um.'); };
    timer = setInterval(() => { const left = Math.ceil(20 - run.currentTime / 1000); if (left === 10) out.textContent = 'Noch die Hälfte. Blinzeln nicht vergessen.'; }, 1000);
  });
  onRoute((r) => { if (run && r.panel !== 'schlaf') stop('Such dir jetzt einen Punkt am Fenster.'); });
});

/* ---------- TeamSpeak: Liste und Pegel ---------- */
first('einstieg', () => {
  const box = $('[data-audio]');
  $$('input', box).forEach((i) => { i.checked = data.audio.includes(i.value); });
  box.addEventListener('change', () => { data.audio = $$('input:checked', box).map((i) => i.value); save(); });

  const button = $('[data-mic]'), bar = $('[data-mic-bar]'), mark = $('[data-mic-peak]'), out = $('[data-mic-out]');
  let stream = null, audio = null, node = null, level = 0, peak = 0, loudest = -99, frames = null, asked = false, said = 0;
  const step = loop((dt, now) => {
    node.getFloatTimeDomainData(frames);
    let sum = 0; for (const s of frames) sum += s * s;
    const db = 10 * Math.log10(sum / frames.length + 1e-9), goal = clamp((db + 60) / 60, 0, 1);
    level += (goal - level) * (1 - Math.exp(-dt * (goal > level ? 40 : 9)));
    peak = Math.max(peak - dt * .22, level); loudest = Math.max(loudest, db);
    bar.style.transform = `scaleX(${level})`; mark.style.transform = `translateX(${peak * 100}%)`;
    if (now - said > 1200) { said = now; out.textContent = loudest < -45 ? 'Es kommt kaum etwas an. Ist das richtige Mikrofon gewählt?' : loudest < -32 ? 'Etwas leise. Geh näher ran oder dreh die Aufnahme lauter.' : loudest < -11 ? 'Das passt. So hört man dich gut.' : 'Zu laut. Geh etwas weg oder dreh die Aufnahme leiser.'; loudest = -99; }
  });
  function stop(text) {
    if (!stream) return;
    step.sleep(); stream.getTracks().forEach((t) => t.stop()); audio.close(); stream = null; level = peak = 0;
    bar.style.transform = 'scaleX(0)'; mark.style.transform = 'none'; button.textContent = 'Mikrofon testen'; out.textContent = text;
  }
  button.addEventListener('click', async () => {
    if (stream) { stop('Beendet. Das Mikrofon ist wieder aus.'); return; }
    if (asked) return;
    asked = true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (document.documentElement.dataset.panel !== 'einstieg') { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s; audio = new AudioContext(); node = audio.createAnalyser(); node.fftSize = 2048; frames = new Float32Array(node.fftSize);
      audio.createMediaStreamSource(s).connect(node); audio.resume();
      button.textContent = 'Test beenden'; out.textContent = 'Sag mal was.'; said = performance.now(); loudest = -99; step.wake();
    } catch { out.textContent = 'Kein Zugriff auf das Mikrofon. Erlaube ihn in den Browser-Einstellungen oder nutze den Mikrofontest in TeamSpeak.'; } finally { asked = false; }
  });
  onRoute((r) => { if (r.panel !== 'einstieg') stop('Das Mikrofon ist aus.'); });
});

/* ---------- Karten zeichnen ----------
   Eine Farbe, eine große Form. Der Körper entsteht aus versetzten Lagen wie im Seitenkopf. */
const INK = { night: '#0F172A', plate: '#1D2947', side: '#0A6B4E', teal: '#10B981', mint: '#79E3BC', text: '#F1F5FB', soft: '#B0BDD2' };
const fonts = () => Promise.all(['700 80px "Chakra Petch"', '600 40px Inter', '500 34px "JetBrains Mono"'].map((f) => document.fonts.load(f))).catch(() => {});
function ground(g, w, h) {
  g.fillStyle = INK.plate; g.fillRect(0, 0, w, h);
  const light = g.createRadialGradient(0, h, 0, 0, h, w * .95);
  light.addColorStop(0, 'rgba(16,185,129,.34)'); light.addColorStop(1, 'rgba(16,185,129,0)');
  g.fillStyle = light; g.fillRect(0, 0, w, h);
}
/** Text so groß wie möglich, höchstens max. */
function fit(g, text, max, width, font = '"Chakra Petch"', weight = 700) {
  let size = max; g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(text).width; if (w > width) size = Math.floor(size * width / w);
  g.font = `${weight} ${size}px ${font}`; return size;
}
function lines(g, text, width) {
  const out = []; let row = '';
  for (const word of text.split(' ')) { const next = row ? `${row} ${word}` : word; if (row && g.measureText(next).width > width) { out.push(row); row = word; } else row = next; }
  if (row) out.push(row); return out;
}
/** paint(style, dx, dy) zeichnet eine Lage. Licht von rechts oben, also wächst der Körper nach links unten. */
function solid(g, depth, paint) {
  g.save(); g.filter = 'blur(22px)'; paint('rgba(3,7,16,.6)', -depth * 1.7, depth * 1.7); g.restore();
  for (let i = depth; i > 0; i -= 2) paint(INK.side, -i, i * .85);
  paint(INK.teal, 0, 0);
}
const footer = (g, w, h, left) => {
  g.textBaseline = 'alphabetic'; g.fillStyle = INK.soft; g.font = '500 32px "JetBrains Mono"'; g.textAlign = 'left'; g.fillText(left, 80, h - 74);
  g.textAlign = 'right'; g.fillStyle = INK.text; g.fillText('counterstrike.one', w - 80, h - 74); g.textAlign = 'left';
};
function download(canvas, name) {
  canvas.toBlob((blob) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cs1';
const options = (box, name, items, now) => box.append(...items.map(([value, text]) => el('label', {}, el('input', { type: 'radio', name, value, checked: value === now }), el('span', { textContent: text }))));

/* ---------- Mate-Karte ---------- */
first('mate', () => {
  const form = $('[data-mate]'), f = form.elements, canvas = $('[data-mate-canvas]'), g = canvas.getContext('2d'), out = $('[data-mate-out]');
  options($('[data-mate-roles]'), 'role', cs1.ROLES.map((r) => [r, r]), data.mate.role);
  options($('[data-mate-maps]'), 'map', cs1.MAPS.map((m) => [m.id, m.name]), data.mate.map);
  options($('[data-mate-vibes]'), 'vibe', cs1.VIBES.map((v) => [v, v]), data.mate.vibe);
  const studio = () => { const x = data.cross; return `Studio: ${x.shape === 'dot' ? `Punkt ${x.thick}` : `Länge ${x.len}, Dicke ${x.thick}, Gap ${x.gap}`}, ${x.color}`; };
  let queued = false;
  function draw() {
    queued = false;
    const w = 1200, h = 1500, m = data.mate, map = cs1.MAPS.find((x) => x.id === m.map) || cs1.MAPS[0], { at } = cs1.mapShape(map);
    ground(g, w, h);
    /* Die Wege der Lieblings-Map füllen den oberen Teil der Karte. */
    const pts = Object.keys(map.zones).map(at), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), sw = Math.max(...xs) - x0, sh = Math.max(...ys) - y0, s = Math.min(1010 / sw, 610 / sh), ox = (w - sw * s) / 2 + 14, oy = 96 + (610 - sh * s) / 2;
    const place = ([x, y]) => [ox + (x - x0) * s, oy + (y - y0) * s];
    g.lineCap = g.lineJoin = 'round';
    solid(g, 40, (style, dx, dy) => {
      g.strokeStyle = g.fillStyle = style; g.lineWidth = 42; g.beginPath();
      for (const pair of map.links) { const [a, b] = pair.split('-').map(at).map(place); g.moveTo(a[0] + dx, a[1] + dy); g.lineTo(b[0] + dx, b[1] + dy); }
      g.stroke();
      for (const id of ['a', 'b']) { const [x, y] = place(at(id)); g.beginPath(); g.roundRect(x - 62 + dx, y - 62 + dy, 124, 124, 30); g.fill(); }
    });
    g.fillStyle = INK.night; g.font = '700 82px "Chakra Petch"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const id of ['a', 'b']) { const [x, y] = place(at(id)); g.fillText(id.toUpperCase(), x, y + 5); }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const nick = m.nick || 'Dein Nick';
    g.fillStyle = INK.text; fit(g, nick, 168, w - 160); g.fillText(nick, 74, 952);
    g.font = '700 54px "Chakra Petch"'; g.fillStyle = INK.mint; g.fillText(`${m.role}  /  ${map.name}`, 80, 1030);
    g.fillStyle = INK.teal; g.beginPath(); g.roundRect(80, 1082, w - 160, 108, 26); g.fill();
    g.fillStyle = INK.night; g.textBaseline = 'middle'; fit(g, m.vibe, 58, w - 230); g.fillText(m.vibe, 114, 1139); g.textBaseline = 'alphabetic';
    /* Badges als Zeichen, daneben das eigene Kreuz. */
    const won = cs1.BADGES.filter((b) => data.badges.includes(b.id));
    if (won.length) {
      const size = Math.min(62, (w - 160 - (won.length - 1) * 18) / won.length);
      won.forEach((b, i) => { g.save(); g.translate(80 + i * (size + 18), 1226); g.scale(size / 100, size / 100); g.strokeStyle = INK.mint; g.lineWidth = 9; g.stroke(new Path2D(b.icon)); g.restore(); });
    } else { g.fillStyle = INK.soft; g.font = '400 32px Inter'; g.fillText('Neu hier. Badges folgen.', 80, 1270); }
    if (m.cross) {
      const own = m.cross === studio(); g.fillStyle = INK.soft; fit(g, m.cross, 32, w - 160 - (own ? 90 : 0), '"JetBrains Mono"', 500); g.fillText(m.cross, own ? 170 : 80, 1352);
      if (own) { const e = data.cross, k = Math.max(1, Math.floor(34 / (e.gap + e.len + e.thick))); cs1.drawCross(g, e, 114, 1341, k); }
    }
    footer(g, w, h, 'cs1 Mate-Karte');
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  f.nick.value = data.mate.nick; f.cross.value = data.mate.cross;
  form.addEventListener('input', () => { data.mate = { nick: f.nick.value.trim(), role: f.role.value, map: f.map.value, vibe: f.vibe.value, cross: f.cross.value.trim() }; later(); save(); });
  form.addEventListener('submit', (e) => e.preventDefault());
  $('[data-mate-studio]').addEventListener('click', () => { f.cross.value = data.mate.cross = studio(); later(); save(); });
  $('[data-mate-copy]').addEventListener('click', async () => {
    const m = data.mate, won = cs1.BADGES.filter((b) => data.badges.includes(b.id)).map((b) => b.name);
    const text = [`${m.nick || 'Ohne Nick'} (${m.role}, am liebsten ${cs1.MAPS.find((x) => x.id === m.map).name})`, `Heute: ${m.vibe}`, m.cross && `Crosshair: ${m.cross}`, won.length && `Badges: ${won.join(', ')}`, 'cs1 / counterstrike.one'].filter(Boolean).join('\n');
    out.textContent = await copy(text) ? 'Kopiert. Füg den Text auf TeamSpeak oder Discord ein.' : 'Kopieren hat nicht geklappt. Speichere stattdessen das Bild.';
  });
  $('[data-mate-save]').addEventListener('click', () => { draw(); download(canvas, `cs1-mate-${slug(data.mate.nick)}.png`); out.textContent = 'Das Bild liegt in deinen Downloads.'; });
  draw(); fonts().then(draw);
  onRoute((r) => { if (r.panel === 'mate') later(); });
});

/* ---------- GG ---------- */
first('gg', () => {
  const form = $('[data-gg]'), f = form.elements, canvas = $('[data-gg-canvas]'), g = canvas.getContext('2d'), out = $('[data-gg-out]'), wall = $('[data-wall]');
  options($('[data-gg-kinds]'), 'kind', cs1.GG.map((k) => [k.id, k.id]), cs1.GG[0].id);
  let queued = false;
  const now = () => ({ kind: f.kind.value, to: f.to.value.trim(), note: f.note.value.trim() || cs1.GG.find((k) => k.id === f.kind.value).line });
  function draw() {
    queued = false;
    const w = 1200, h = 1200, { kind, to, note } = now();
    ground(g, w, h);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 560px "Chakra Petch"';
    const wide = g.measureText('GG').width, x = (w - wide) / 2 + 24;
    solid(g, 58, (style, dx, dy) => { g.fillStyle = style; g.fillText('GG', x + dx, 512 + dy); });
    g.fillStyle = INK.mint; fit(g, kind, 74, w - 160); g.fillText(kind, 80, 712);
    if (to) { g.fillStyle = INK.text; const s = fit(g, to, 132, w - 160); g.fillText(to, 76, 740 + s * .82); }
    g.font = '400 44px Inter'; g.fillStyle = INK.text;
    lines(g, note, w - 160).slice(0, 3).forEach((row, i) => g.fillText(row, 80, (to ? 940 : 800) + i * 58));
    footer(g, w, h, data.mate.nick ? `von ${data.mate.nick}` : 'cs1');
  }
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  function paintWall() {
    wall.replaceChildren(...(data.kudos.length ? data.kudos.map((k) => {
      const b = el('button', { type: 'button', className: 'textbtn', textContent: 'Löschen', ariaLabel: `GG an ${k.to || 'das Team'} löschen` });
      b.addEventListener('click', () => { data.kudos = data.kudos.filter((x) => x !== k); save(); paintWall(); });
      return el('li', {}, el('strong', { textContent: k.kind }), el('b', { textContent: k.to || 'Ans ganze Team' }), el('p', { textContent: k.note }), el('div', {}, el('time', { textContent: k.day }), b));
    }) : [el('li', { className: 'is-empty', textContent: 'Noch leer. Wem gönnst du heute etwas?' })]));
  }
  const keep = () => {
    const k = now(), last = data.kudos[0];
    if (last && last.kind === k.kind && last.to === k.to && last.note === k.note) return;
    data.kudos = [{ ...k, day: new Date().toLocaleDateString('de-DE') }, ...data.kudos].slice(0, 40); save(); paintWall();
  };
  form.addEventListener('input', later); form.addEventListener('submit', (e) => e.preventDefault());
  $('[data-gg-copy]').addEventListener('click', async () => {
    const { kind, to, note } = now(), ok = await copy(`GG${to ? ` ${to}` : ''}! ${kind}: ${note}${data.mate.nick ? ` (von ${data.mate.nick})` : ''}`);
    keep(); out.textContent = ok ? 'Kopiert. Jetzt nur noch verschicken.' : 'Kopieren hat nicht geklappt. Speichere stattdessen das Bild.';
  });
  $('[data-gg-save]').addEventListener('click', () => { draw(); download(canvas, `cs1-gg-${slug(now().to || now().kind)}.png`); keep(); out.textContent = 'Das Bild liegt in deinen Downloads.'; });
  paintWall(); draw(); fonts().then(draw);
  onRoute((r) => { if (r.panel === 'gg') later(); });
});
})();
