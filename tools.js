/* counterstrike.one – Academy: Buy-Rechner, Crosshair-Studio, Sensitivity, Maps, fünf Übungen, Badges.
   Jeder Teil startet erst, wenn man ihn öffnet. */
(() => {
'use strict';
const { $, $$, el, clamp, loop, usd, num, toast, copy, data, save, badge, watchers, first, onRoute } = cs1;

/* ---------- Kaufen oder sparen? ---------- */
/** Reine Rechnung, ohne Oberfläche. avg = Team im Schnitt, streak = Niederlagen vor dieser Runde (0–4). */
cs1.buyPlan = ({ side, money, avg, streak, last }) => {
  const E = cs1.ECONOMY, bonus = E.lossBonus[streak], full = E.full[side], rifle = E.rifle[side], price = (ids) => ids.reduce((s, id) => s + E.items[id][1], 0);
  const cap = (n) => Math.min(n, E.max);
  /* So viel darf man ausgeben und kommt nach einer Niederlage trotzdem auf einen Full Buy. */
  const spare = money + bonus - full, teamSpare = avg + bonus - full;
  let kind, budget = money, table = 'full';
  if (avg >= rifle) kind = money >= rifle ? 'full' : 'drop';
  else if (last || teamSpare >= 1900) kind = 'force';
  else if (teamSpare >= 700) kind = 'half';
  else kind = 'eco';
  if (kind === 'drop' || kind === 'force') table = 'force';
  if (kind === 'half' || kind === 'eco') { table = 'force'; budget = clamp(spare, 0, kind === 'half' ? 2000 : 500); }
  budget = Math.min(budget, money);
  /* Beim Drop zahlt jemand anders das Gewehr, also nur Rüstung und Granaten. */
  const kits = kind === 'drop' ? [['helmet'], ['armor'], []] : table === 'full' || money >= rifle && kind === 'force' ? E.kits[side].full : E.kits[side].force;
  const items = [...(kits.find((k) => price(k) <= budget) || [])];
  if (kind !== 'eco') for (const id of E.kits[side].extras) if (!items.includes(id) && price(items) + E.items[id][1] <= budget) items.push(id);
  const cost = price(items), rest = money - cost;
  return { kind, items, cost, rest, bonus, full, rifle, spare, lose: cap(rest + bonus), win: cap(rest + E.win), rich: money >= rifle && avg < rifle };
};
first('kaufen', () => {
  const form = $('[data-buy]'), out = Object.fromEntries($$('[data-o]', $('#p-kaufen')).map((n) => [n.dataset.o, n])), { items } = cs1.ECONOMY;
  const NAME = { full: 'Full Buy', drop: 'Full Buy mit Drop', force: 'Force', half: 'Half-Buy', eco: 'Eco' };
  let plan;
  const paint = () => {
    const f = form.elements, side = f.side.value, money = +f.money.value, avg = +f.team.value, streak = +f.streak.value, last = f.last.checked;
    plan = cs1.buyPlan({ side, money, avg, streak, last });
    const { kind, bonus, full, rifle, lose, win } = plan, gun = side === 'T' ? 'AK' : 'M4';
    out.money.textContent = usd(money); out.team.textContent = usd(avg);
    out.verdict.textContent = NAME[kind];
    out.why.textContent = {
      full: 'Ihr habt beide genug. Kauft gemeinsam und nehmt Granaten mit.',
      drop: `Dein Team kann kaufen, dir fehlen ${usd(rifle - money)}. Frag nach einem Gewehr und kauf selbst nur Rüstung und Granaten.`,
      force: last ? 'Danach zählt gespartes Geld nichts mehr. Gebt gemeinsam aus, was da ist.' : `Eure Serie zahlt ${usd(bonus)}. Ihr könnt jetzt etwas kaufen und kommt danach trotzdem auf ein Gewehr.`,
      half: `Gib höchstens ${usd(Math.max(plan.spare, 0))} aus. Dann reicht es nächste Runde auch nach einer Niederlage für einen Full Buy.`,
      eco: lose >= full ? 'Sparen. Nächste Runde kauft ihr dafür richtig.' : lose >= rifle ? 'Sparen. Nächste Runde reicht es dann für Gewehr und Rüstung.' : 'Sparen. Das Gewehr kommt erst in zwei Runden, also haltet zusammen durch.',
    }[kind] + (plan.rich ? ' Du hast mehr als dein Team: Ein Drop für jemanden hilft jetzt am meisten.' : '');
    out.bill.replaceChildren(...(plan.items.length || kind === 'drop' ? [...(kind === 'drop' ? [el('li', { className: 'is-gift' }, el('span', { textContent: `${side === 'T' ? items.ak[0] : items.m4[0]} vom Team` }), el('b', { textContent: 'Drop' }))] : []), ...plan.items.map((id) => el('li', {}, el('span', { textContent: items[id][0] }), el('b', { textContent: usd(items[id][1]) })))] : [el('li', {}, el('span', { textContent: 'Nichts kaufen, Pistole behalten' }), el('b', { textContent: usd(0) }))]));
    out.cost.textContent = usd(plan.cost); out.rest.textContent = usd(plan.rest);
    out.lose.textContent = usd(lose); out.win.textContent = usd(win);
    out.losebar.style.transform = `scaleX(${clamp(lose / full, 0, 1)})`; out.winbar.style.transform = `scaleX(${clamp(win / full, 0, 1)})`;
    const note = (n) => (n >= full ? 'reicht für einen Full Buy' : n >= rifle ? 'reicht für Gewehr und Rüstung' : `${usd(rifle - n)} fehlen zum Gewehr`);
    out.losenote.textContent = note(lose); out.winnote.textContent = note(win);
    out.say.textContent = {
      full: `Ich kauf voll. Wer braucht eine ${gun}?`,
      drop: `Ich hab ${usd(money)}. Kann mir jemand eine ${gun} droppen? Nades hab ich.`,
      force: last ? 'Letzte Chance, alles raus. Bleibt zusammen, wir traden.' : 'Wir forcen zusammen. Nicht einzeln, bitte.',
      half: `Half-Buy, höchstens ${usd(Math.floor(Math.max(plan.spare, 0) / 100) * 100)}. Nächste Runde kaufen alle voll.`,
      eco: lose >= rifle ? 'Eco. Zusammen auf einen Spot, nächste Runde kaufen alle voll.' : 'Eco, und nächste Runde noch mal knapp. Danach kaufen wir zusammen.',
    }[kind];
  };
  form.addEventListener('input', paint);
  form.addEventListener('submit', (e) => e.preventDefault());
  $('[data-buy-copy]').addEventListener('click', async () => toast(await copy(out.say.textContent) ? 'Satz kopiert. Noch besser: einfach sagen.' : 'Kopieren hat nicht geklappt.'));
  paint();
});

/* ---------- Crosshair ---------- */
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Rechtecke in Pixeln, Mitte bei 0/0. Dieselbe Geometrie für Studio, Aim-Arena, Mauszeiger und Mate-Karte. */
cs1.crossRects = (x) => {
  const t = x.thick, h = Math.floor(t / 2), rects = [];
  if (x.shape !== 'dot') {
    rects.push([h + (t % 2) + x.gap, -h, x.len, t], [-h - x.gap - x.len, -h, x.len, t], [-h, h + (t % 2) + x.gap, t, x.len]);
    if (x.shape !== 't') rects.push([-h, -h - x.gap - x.len, t, x.len]);
  }
  if (x.dot || x.shape === 'dot') rects.push([-h, -h, t, t]);
  return rects;
};
cs1.drawCross = (g, x, cx, cy, s = 1) => {
  const rects = cs1.crossRects(x), a = x.alpha / 255;
  g.fillStyle = `rgba(0,0,0,${a})`;
  if (x.line) for (const [l, t, w, h] of rects) g.fillRect(cx + (l - 1) * s, cy + (t - 1) * s, (w + (x.line === 1 ? 2 : 1)) * s, (h + (x.line === 1 ? 2 : 1)) * s);
  g.fillStyle = `rgba(${hex(x.color).join()},${a})`;
  for (const [l, t, w, h] of rects) g.fillRect(cx + l * s, cy + t * s, w * s, h * s);
};
/** Namen und Grenzen aus den Spieldateien vom 16.12.2026: Längen in Pixeln, Stil 4 = statisches Kreuz, 6 = nur Punkt. */
cs1.crossCode = (x) => {
  const [r, g, b] = hex(x.color);
  return [
    `cl_crosshairstyle ${x.shape === 'dot' ? 6 : 4}`, `cl_crosshair_length ${x.len}`, `cl_crosshair_thickness ${x.thick}`, `cl_crosshair_gap ${x.gap}`,
    `cl_crosshairdot ${x.dot || x.shape === 'dot'}`, `cl_crosshair_t ${x.shape === 't'}`, `cl_crosshair_drawoutline ${x.line}`,
    `cl_crosshaircolor_r ${r}`, `cl_crosshaircolor_g ${g}`, `cl_crosshaircolor_b ${b}`, `cl_crosshaircolor_a ${x.alpha}`,
  ];
};
first('crosshair', () => {
  const PRESETS = {
    klar: { shape: 'cross', len: 6, thick: 2, gap: 3, alpha: 255, line: 1, color: '#00FFFF', dot: false },
    punkt: { shape: 'dot', len: 6, thick: 4, gap: 3, alpha: 255, line: 1, color: '#FFFFFF', dot: true },
    offen: { shape: 'cross', len: 10, thick: 2, gap: 9, alpha: 255, line: 2, color: '#00FF00', dot: true },
    eins: { shape: 'cross', len: 9, thick: 3, gap: 5, alpha: 255, line: 1, color: '#F59E0B', dot: false },
  };
  const form = $('[data-x]'), view = $('[data-x-view]'), real = $('[data-x-real]'), code = $('[data-x-code]'), outs = Object.fromEntries($$('[data-xo]').map((n) => [n.dataset.xo, n]));
  const g = view.getContext('2d', { alpha: false }), r = real.getContext('2d', { alpha: false });
  let bg = 'dark', queued = false;
  /* Neutrale Raumkanten statt Spielbild. Das helle Feld zeigt, ob das Kreuz auch dort lesbar bleibt. */
  const room = (c, w, h, light) => {
    const wall = light ? ['#D9DEE8', '#C3CAD8', '#AEB7C9', '#EDF0F5'] : ['#26324F', '#1D2741', '#141C31', '#2F3D60'];
    c.fillStyle = wall[0]; c.fillRect(0, 0, w, h);
    c.fillStyle = wall[1]; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .24, h * .16); c.lineTo(w * .24, h * .74); c.lineTo(0, h); c.fill();
    c.fillStyle = wall[2]; c.beginPath(); c.moveTo(0, h); c.lineTo(w * .24, h * .74); c.lineTo(w * .78, h * .74); c.lineTo(w, h * .96); c.lineTo(w, h); c.fill();
    c.fillStyle = wall[3]; c.beginPath(); c.moveTo(w, 0); c.lineTo(w * .78, h * .16); c.lineTo(w * .78, h * .74); c.lineTo(w, h * .96); c.fill();
  };
  const scene = (c, w, h) => {
    room(c, w, h, bg === 'light');
    if (bg === 'mix') { c.save(); c.beginPath(); c.rect(w / 2, 0, w / 2, h); c.clip(); room(c, w, h, true); c.restore(); }
  };
  const draw = () => {
    queued = false;
    const x = data.cross, dpr = clamp(devicePixelRatio || 1, 1, 3);
    scene(g, 1200, 800); cs1.drawCross(g, x, 600, 400, 12);
    const px = Math.round(real.clientWidth * dpr) || 120;
    if (real.width !== px) real.width = real.height = px;
    scene(r, px, px); cs1.drawCross(r, x, Math.round(px / 2), Math.round(px / 2), 1);
    code.textContent = cs1.crossCode(x).join('; ');
    outs.len.textContent = `${x.len} px`; outs.thick.textContent = `${x.thick} px`; outs.gap.textContent = `${x.gap} px`; outs.alpha.textContent = `${Math.round(x.alpha / 2.55)} %`;
  };
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const fill = () => {
    const x = data.cross, f = form.elements;
    f.shape.value = x.shape; f.line.value = x.line; f.dot.checked = x.dot;
    for (const k of ['len', 'thick', 'gap', 'alpha']) f[k].value = x[k];
    f.color.value = x.color;
    if (![...f.color].some((o) => o.checked)) f.own.value = x.color;
    form.classList.toggle('is-dot', x.shape === 'dot');
    draw();
  };
  form.addEventListener('input', (e) => {
    const f = form.elements, x = data.cross;
    if (e.target.name === 'own') { [...f.color].forEach((o) => { o.checked = false; }); x.color = f.own.value.toUpperCase(); } else if (e.target.name === 'color') x.color = f.color.value;
    x.shape = f.shape.value; x.line = +f.line.value; x.dot = f.dot.checked;
    for (const k of ['len', 'thick', 'gap', 'alpha']) x[k] = +f[k].value;
    form.classList.toggle('is-dot', x.shape === 'dot');
    later(); save();
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  $$('[data-preset]').forEach((b) => b.addEventListener('click', () => { data.cross = { ...PRESETS[b.dataset.preset] }; fill(); save(); }));
  $$('[name="xbg"]').forEach((i) => i.addEventListener('change', () => { bg = i.value; later(); }));
  $('[data-x-copy]').addEventListener('click', async () => {
    const ok = await copy(code.textContent);
    if (!ok) { getSelection().selectAllChildren(code); toast('Bitte mit Strg+C kopieren, der Text ist markiert.'); return; }
    if (data.badges.includes('setup')) toast('Befehle kopiert. Ab damit in die Konsole.'); else badge('setup');
  });
  onRoute((x) => { if (x.panel === 'crosshair') fill(); });
  addEventListener('resize', later);

  /* Sensitivity: 360° = 360 / (0,022 × eDPI) Zoll */
  const sens = $('[data-sens]'), so = Object.fromEntries($$('[data-so]').map((n) => [n.dataset.so, n])), pads = $$('[data-pad]');
  const paint = () => {
    const f = sens.elements, dpi = +f.dpi.value, s = +f.sens.value, pad = +f.pad.value;
    if (!(dpi >= 100 && s > 0 && pad >= 15)) { so.note.textContent = 'Trag bitte DPI, Sensitivity und Padbreite ein.'; return; }
    const edpi = dpi * s, cm = 360 / (.022 * edpi) * 2.54;
    data.sens = { dpi, sens: s, pad };
    so.edpi.textContent = num(edpi, edpi % 1 ? 1 : 0); so.cm.textContent = num(cm, 1); so.half.textContent = num(cm / 2, 1);
    pads.forEach((n) => { const w = cm * n.dataset.pad / 360 / pad; n.style.transform = `translateX(${clamp(w, 0, 1.2) * 100}%)`; n.classList.toggle('is-off', w > 1); });
    const turn = pad / cm * 360;
    so.note.textContent = turn >= 360 ? `Dein Pad reicht für ${num(turn)}°. Eine ganze Drehung klappt, ohne umzusetzen.` : turn >= 180 ? `Dein Pad reicht für ${num(turn)}°. Für den Blick nach hinten genügt das.` : `Dein Pad reicht nur für ${num(turn)}°. Um dich umzudrehen, musst du die Maus umsetzen.`;
    so.convert.replaceChildren(...[400, 800, 1600, 3200].map((d) => el('li', { className: d === dpi ? 'is-now' : '' }, el('span', { textContent: `${num(d)} DPI` }), el('b', { textContent: num(edpi / d, 3) }))));
    save();
  };
  for (const k of ['dpi', 'sens', 'pad']) sens.elements[k].value = data.sens[k];
  sens.addEventListener('input', paint);
  sens.addEventListener('submit', (e) => e.preventDefault());
  paint();
});

/* ---------- Maps ---------- */
/** Kartenschema als SVG-Text. Knoten und Wege stehen in data.js. */
cs1.mapShape = (m) => {
  const at = (id) => { const [x, y] = m.zones[id]; return [x * 10, y * 10]; };
  const line = (pair) => { const [a, b] = pair.split('-').map(at); return `M${a}L${b}`; };
  return { at, roads: m.links.map(line).join(''), shafts: (m.dash || []).map(line).join(''), isSite: (id) => id === 'a' || id === 'b' };
};
first('maps', () => {
  const nav = $('[data-map-nav]'), svg = $('[data-map-svg]'), info = $('[data-map-info]'), plan = $('[data-map-plan]'), modes = $$('[data-map-mode]');
  let map = cs1.MAPS[0], mode = 't', quiz = null;
  nav.append(...cs1.MAPS.map((m) => el('a', { href: `#academy/maps/${m.id}`, textContent: m.name })));

  const box = (id) => { const [x, y] = map.zones[id], w = id === 'a' || id === 'b' ? 132 : map.zones[id][2].length * 18.5 + 40; return { x: x * 10, y: y * 10, w, h: id === 'a' || id === 'b' ? 132 : 62 }; };
  cs1.mapBoxes = (m) => { const keep = map; map = m; const all = Object.keys(m.zones).map((id) => ({ id, ...box(id) })); map = keep; return all; };
  function draw() {
    const { roads, shafts, isSite } = cs1.mapShape(map), ids = Object.keys(map.zones), [from, to] = map.smoke;
    let s = `<path class="road road--edge" d="${roads}"/><path class="road" d="${roads}"/>${shafts ? `<path class="shaft" d="${shafts}"/>` : ''}`;
    if (mode === 't') {
      const a = box(from), b = box(to), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, k = .28, cx = mx - (b.y - a.y) * k, cy = my + (b.x - a.x) * k;
      s += `<path class="throw" d="M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}"/>`;
    }
    for (const id of ids) {
      const { x, y, w, h } = box(id), site = isSite(id), spawn = id === 't' || id === 'ct', smoke = mode === 't' && id === to, name = map.zones[id][2];
      const rx = site ? 30 : 31, cls = `zone${site ? ' zone--site' : ''}${spawn ? ' zone--spawn' : ''}${smoke ? ' zone--smoke' : ''}`;
      s += `<g class="${cls}" data-zone="${id}" tabindex="0" role="button" aria-label="${mode === 'quiz' ? 'Ort' : name}"><rect class="zone__side" x="${x - w / 2 - 5}" y="${y - h / 2 + 9}" width="${w}" height="${h}" rx="${rx}"/>`;
      if (smoke) s += [[-.42, -.2, 44], [-.18, -.62, 50], [.16, -.6, 54], [.42, -.15, 46], [.2, .5, 44], [-.24, .52, 42]].map(([px, py, r]) => `<circle class="puff" cx="${x + px * w}" cy="${y + py * h}" r="${r}"/>`).join('');
      s += `<rect class="zone__top" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${rx}"/>`;
      if (mode !== 'quiz' || site || spawn) s += `<text x="${x}" y="${y + (site ? 31 : 11.5)}">${name}</text>`;
      s += '</g>';
    }
    if (mode === 'ct') {
      const seen = {};
      for (const id of map.posts) { const b = box(id), n = seen[id] = (seen[id] || 0) + 1, many = map.posts.filter((p) => p === id).length; s += `<circle class="post" cx="${b.x + (n - (many + 1) / 2) * 58}" cy="${b.y - b.h / 2 - 8}" r="21"/>`; }
    }
    svg.innerHTML = s;
    svg.setAttribute('aria-label', `Kartenschema ${map.name}`);
  }
  const HINT = 'Tippe auf einen Ort, dann siehst du, was er bedeutet.';
  function describe(id) {
    $$('.zone', svg).forEach((z) => z.classList.toggle('is-on', z.dataset.zone === id));
    info.replaceChildren(...(id ? [el('b', { textContent: map.zones[id][2] }), ` ${map.zones[id][3]}`] : [HINT]));
  }
  function side() {
    $('[data-map-title]').textContent = map.name; $('[data-map-idea]').textContent = map.idea; $('[data-map-error]').textContent = map.error;
    /* Ein Stimmungsfoto gibt es nur, wo es zur Map passt. */
    const mood = $('[data-map-mood]'), shot = { inferno: 'altstadt-gasse', mirage: 'wuestenhof', dust2: 'wuestenhof' }[map.id]; mood.hidden = !shot;
    if (shot) { const [w, h, alt] = cs1.PHOTOS[shot]; Object.assign($('img', mood), { width: w, height: h, alt, src: `img/${shot}.webp` }); $('figcaption', mood).textContent = `So fühlt sich ${map.name} an. Foto aus dem Piloten, kein Bild aus dem Spiel.`; }
    if (mode === 'quiz') { quizPlan(); return; }
    const [title, text] = map[mode];
    plan.replaceChildren(el('h3', { textContent: mode === 't' ? `Pflicht-Smoke: ${title}` : title }), el('p', { textContent: text }), el('p', { className: `legend legend--${mode}`, textContent: mode === 't' ? 'Die gestrichelte Linie zeigt den Wurf, die Wolke das Ziel.' : 'Die Ringe zeigen, wo die fünf CTs starten.' }));
  }
  /* Quiz: fünf Orte finden. Fehlerfrei heißt, die Map ist sicher. */
  function newQuiz() {
    const pool = Object.keys(map.zones).filter((id) => !['a', 'b', 't', 'ct'].includes(id));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    quiz = { ask: pool.slice(0, 5), at: 0, wrong: 0 };
  }
  function quizPlan(text) {
    const { ask, at, wrong } = quiz, over = at >= ask.length;
    const kids = over
      ? [el('h3', { textContent: wrong ? `Geschafft, mit ${wrong} ${wrong === 1 ? 'Fehler' : 'Fehlern'}` : `${map.name} sitzt` }), el('p', { textContent: wrong ? 'Noch eine Runde ohne Fehler, dann gilt die Map als sicher.' : `Du hast ${data.quiz.length} von 7 Maps sicher.` })]
      : [el('h3', { textContent: `Wo ist ${map.zones[ask[at]][2]}?` }), el('p', { textContent: text || 'Tippe im Schema auf den Ort.' })];
    const pips = el('p', { className: 'pips', ariaLabel: `${Math.min(at, 5)} von 5` }); pips.append(...ask.map((_, i) => el('i', { className: i < at ? 'is-done' : '' })));
    plan.replaceChildren(...kids, pips);
    if (over) { const b = el('button', { type: 'button', className: 'btn btn--main', textContent: 'Noch mal' }); b.addEventListener('click', () => { newQuiz(); draw(); side(); info.textContent = 'Fünf Orte, ohne Beschriftung.'; }); plan.append(b); }
  }
  function answer(id) {
    if (quiz.at >= 5) return;
    const want = quiz.ask[quiz.at], zone = $(`[data-zone="${id}"]`, svg);
    if (id !== want) { quiz.wrong++; info.textContent = `Das ist ${map.zones[id][2]}.`; zone.classList.add('is-wrong'); setTimeout(() => zone.classList.remove('is-wrong'), 500); return; }
    zone.classList.add('is-found'); info.replaceChildren(el('b', { textContent: map.zones[id][2] }), ` ${map.zones[id][3]}`);
    const [x, y] = map.zones[id];
    if (!$('text', zone)) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('x', x * 10); t.setAttribute('y', y * 10 + 11.5); t.textContent = map.zones[id][2]; zone.append(t); }
    quiz.at++;
    if (quiz.at === 5 && !quiz.wrong && !data.quiz.includes(map.id)) { data.quiz.push(map.id); save(); if (data.quiz.length >= 3) badge('maps'); }
    quizPlan();
  }
  const pick = (e) => { const z = e.target.closest('[data-zone]'); if (!z) return; if (mode === 'quiz') answer(z.dataset.zone); else describe(z.dataset.zone); };
  svg.addEventListener('click', pick);
  svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
  svg.addEventListener('pointerover', (e) => { const z = mode !== 'quiz' && e.pointerType === 'mouse' && e.target.closest('[data-zone]'); if (z) describe(z.dataset.zone); });

  function show(id, next = mode) {
    map = cs1.MAPS.find((m) => m.id === id) || cs1.MAPS[0]; mode = next;
    if (mode === 'quiz') newQuiz();
    $$('a', nav).forEach((a) => (a.hash.endsWith(`/${map.id}`) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    modes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mapMode === mode));
    draw(); side(); if (mode === 'quiz') info.textContent = 'Fünf Orte, ohne Beschriftung.'; else describe();
  }
  modes.forEach((b) => b.addEventListener('click', () => show(map.id, b.dataset.mapMode)));
  onRoute((r) => { if (r.panel === 'maps') show(r.rest || map.id); });
  $('[data-practice]').addEventListener('click', async () => toast(await copy(cs1.PRACTICE.join('; ')) ? 'Befehle kopiert. Starte erst ein Übungsspiel, dann in die Konsole einfügen.' : 'Kopieren hat nicht geklappt.'));
});

/* ---------- Laufmodell ----------
   Vereinfacht nach der Source-Engine: Reibung, Beschleunigung, Höchsttempo in Einheiten pro Sekunde.
   Feine Teilschritte halten das Ergebnis bei jeder Bildrate gleich. Unter LIMIT schießt ein Gewehr genau. */
cs1.WALK = { MAX: 225, FRICTION: 5.2, ACCEL: 5.5, STOP: 80, LIMIT: .34 };
cs1.walk = (v, x, dir, dt, seen) => {
  const { MAX, FRICTION, ACCEL, STOP } = cs1.WALK, n = Math.max(1, Math.ceil(dt / .001)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const speed = Math.abs(v);
    if (speed) v *= Math.max(speed - Math.max(speed, STOP) * FRICTION * h, 0) / speed;
    if (dir) v += dir * clamp(MAX - v * dir, 0, ACCEL * MAX * h);
    x += v * h;
    seen?.(v, (i + 1) * h);
  }
  return [v, x];
};

/* ---------- Training: Rahmen und Fortschritt ---------- */
/* Links auf eine bestimmte Übung können vor dem ersten Öffnen kommen. */
let wanted = 0;
cs1.openDrill = (n) => { wanted = n; };
first('uebungen', () => {
const tabs = $$('[role="tab"]'), drills = $$('.drill'), doneButton = $('[data-done-toggle]');
let current = 1;
const onShow = {};

function paintProgress() {
  const { done } = data, bar = $('.progress');
  tabs.forEach((t, i) => t.classList.toggle('is-done', done.includes(i + 1)));
  bar.setAttribute('aria-valuenow', done.length);
  bar.firstElementChild.style.transform = `translateX(${done.length * 20 - 100}%)`;
  $('[data-done]').textContent = done.length;
  const isDone = done.includes(current);
  doneButton.setAttribute('aria-pressed', isDone);
  doneButton.lastElementChild.textContent = isDone ? 'Geschafft' : 'Als geschafft abhaken';
}
function setDone(n, value = true) {
  const set = new Set(data.done);
  if (value) set.add(n); else set.delete(n);
  data.done = [...set].sort();
  if (value) badge(`d${n}`); else data.badges = data.badges.filter((b) => b !== `d${n}`);
  save();
  paintProgress();
}
function openDrill(n, focus) {
  current = n;
  tabs.forEach((t, i) => { const on = i + 1 === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
  drills.forEach((d, i) => d.classList.toggle('is-active', i + 1 === n));
  paintProgress();
  onShow[n]?.();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => openDrill(i + 1));
  t.addEventListener('keydown', (e) => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: 4 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    openDrill((to + 5) % 5 + 1, true);
  });
});
doneButton.addEventListener('click', () => setDone(current, !data.done.includes(current)));

/* ---------- Übung 1: Crosshair-Höhe ---------- */
const aim = (() => {
  /* Maße in Spieleinheiten: Augen- und Kopfhöhe liegen bei etwa 64. */
  const EYE = 64, FOCAL = 520, HALF = 130, CEIL = 176;
  const DOORS = [
    { far: 420, floor: 0, horizon: 235, note: 'Der Boden ist eben, also liegt der Kopf auf deiner Augenhöhe.' },
    { far: 1150, floor: 0, horizon: 180, note: 'Die Tür ist weiter weg, die Kopfhöhe bleibt trotzdem auf Augenhöhe.' },
    { far: 620, floor: 44, horizon: 265, note: 'Die Tür steht höher, also muss auch das Crosshair höher.' },
    { far: 640, floor: -44, horizon: 170, note: 'Es geht nach unten, also muss das Crosshair tiefer.' },
  ];
  const scene = $('.aim__scene'), stage = $('[data-aim]'), rail = $('.aim__rail'), range = $('[data-aim-range]'), check = $('[data-aim-check]'), out = $('[data-aim-out]');
  let index = 0, hits = 0, checked = false;

  const at = (x, y, z, h) => `${(400 + FOCAL * x / z).toFixed(1)},${(h - FOCAL * (y - EYE) / z).toFixed(1)}`;
  const face = (fill, h, ...pts) => `<polygon fill="${fill}" points="${pts.map((p) => at(...p, h)).join(' ')}"/>`;
  const target = () => { const d = DOORS[index]; return d.horizon - FOCAL * d.floor / d.far; };

  function build() {
    const { far, floor, horizon: h } = DOORS[index], near = 60, step = far * .7;
    let s = face('#2F3D60', h, [-HALF, CEIL, far], [HALF, CEIL, far], [HALF, Math.min(floor, 0), far], [-HALF, Math.min(floor, 0), far]);
    s += face('#F59E0B', h, [-40, floor, far], [40, floor, far], [40, floor + 114, far], [-40, floor + 114, far]);
    s += face('#0B1120', h, [-34, floor, far], [34, floor, far], [34, floor + 108, far], [-34, floor + 108, far]);
    s += face('#22304F', h, [-HALF, CEIL, near], [-HALF, CEIL, far], [-HALF, Math.min(floor, 0), far], [-HALF, -60, near]);
    s += face('#17223B', h, [HALF, CEIL, near], [HALF, CEIL, far], [HALF, Math.min(floor, 0), far], [HALF, -60, near]);
    s += face('#0B1120', h, [-HALF, CEIL, near], [HALF, CEIL, near], [HALF, CEIL, far], [-HALF, CEIL, far]);
    const end = floor ? step : far;
    if (floor > 0) {
      s += face('#4A5A80', h, [-HALF, floor, step], [HALF, floor, step], [HALF, floor, far], [-HALF, floor, far]);
      s += face('#2C3957', h, [-HALF, 0, step], [HALF, 0, step], [HALF, floor, step], [-HALF, floor, step]);
    }
    s += face('#3A4768', h, [-HALF, 0, near], [HALF, 0, near], [HALF, 0, end], [-HALF, 0, end]);
    for (let z = 120; z < end; z += 110) s += face('#33405F', h, [-HALF, 0, z], [HALF, 0, z], [HALF, 0, Math.min(z + 55, end)], [-HALF, 0, Math.min(z + 55, end)]);
    scene.innerHTML = s;
  }
  /* Regler nach rechts = höher. y zählt im Bild von oben. */
  const height = () => 420 - range.value;
  const move = () => { rail.style.transform = `translateY(${height() / 4.2}%)`; };
  function start(i) {
    index = i; checked = false;
    range.value = 420 - [330, 330, 330, 90][i];
    range.disabled = false;
    rail.classList.remove('is-hit');
    check.textContent = 'Prüfen';
    build(); move();
  }
  function reset() { hits = 0; start(0); out.textContent = 'Tür 1 von 4'; }
  range.addEventListener('input', move);
  const drag = (e) => {
    if (checked || (e.type === 'pointermove' && !stage.hasPointerCapture(e.pointerId))) return;
    const box = stage.getBoundingClientRect();
    range.value = 420 - (e.clientY - box.top) / box.height * 420;
    move();
  };
  stage.addEventListener('pointerdown', (e) => { stage.setPointerCapture(e.pointerId); drag(e); });
  stage.addEventListener('pointermove', drag);
  check.addEventListener('click', () => {
    if (checked) {
      if (index === 3) { reset(); return; }
      start(index + 1);
      out.textContent = `Tür ${index + 1} von 4`;
      return;
    }
    checked = true;
    range.disabled = true;
    const { far, note } = DOORS[index], y = target(), off = height() - y, room = Math.max(FOCAL * 9 / far, 8);
    const hit = Math.abs(off) <= room;
    if (hit) hits++;
    rail.classList.toggle('is-hit', hit);
    scene.insertAdjacentHTML('beforeend', `<path d="M0 ${y}H800" stroke="#E7ECF5" stroke-width="3" stroke-dasharray="1 12" stroke-linecap="round"/>`);
    const verdict = hit ? 'Sitzt.' : off > 0 ? 'Etwas zu tief.' : 'Etwas zu hoch.';
    const last = index === 3;
    if (last && hits >= 3) setDone(1);
    out.textContent = `${verdict} ${note}${last ? ` Du hast ${hits} von 4 getroffen.` : ''}`;
    check.textContent = last ? 'Noch mal' : 'Nächste Tür';
  });
  return { reset };
})();

/* ---------- Übung 2: Counter-Strafe ---------- */
const strafe = (() => {
  const { MAX, LIMIT } = cs1.WALK;
  const stage = $('[data-strafe]'), out = $('[data-strafe-out]'), bar = $('[data-strafe-bar]'), floor = $('[data-strafe-floor]');
  const cross = $('.strafe__cross'), pins = $$('i', cross), keys = Object.fromEntries($$('[data-key]').map((b) => [b.dataset.key, b]));
  const down = { a: false, d: false };
  let v = 0, x = 0, fullAt = -1e9, streak = 0;

  const paint = () => {
    const share = Math.abs(v) / MAX, gap = 34 + share * 62;
    pins[0].style.transform = `translateY(${-gap}px)`;
    pins[1].style.transform = `translateY(${gap}px)`;
    pins[2].style.transform = `translateX(${-gap}px) rotate(90deg)`;
    pins[3].style.transform = `translateX(${gap}px) rotate(90deg)`;
    bar.style.transform = `scaleX(${share})`;
    floor.style.transform = `translateX(${-(x % 80)}px)`;
    cross.classList.toggle('is-still', share <= LIMIT);
  };
  const run = loop((dt, now) => {
    const dir = down.d - down.a;
    [v, x] = cs1.walk(v, x, dir, dt);
    if (Math.abs(v) > MAX * .9) fullAt = now;
    paint();
    return Boolean(dir) || Math.abs(v) > .01;
  });
  const press = (k, on) => {
    if (down[k] === on) return;
    down[k] = on;
    keys[k].classList.toggle('is-down', on);
    run.wake();
  };
  const release = () => { press('a', false); press('d', false); };
  const fire = () => {
    const share = Math.abs(v) / MAX, ms = Math.round(performance.now() - fullAt);
    if (ms > 1200) { streak = 0; out.textContent = 'Lauf erst voll an, dann stoppen und schießen.'; return; }
    if (share > LIMIT) { streak = 0; out.textContent = `Noch ${Math.round(share * 100)} % Tempo. Tippe erst die Gegentaste, dann schießt du genau.`; return; }
    fullAt = -1e9;
    if (ms > 260) { streak = 0; out.textContent = `Du stehst, aber erst nach ${ms} ms. Mit der Gegentaste geht es schneller.`; return; }
    streak++;
    out.textContent = streak >= 3 ? `Drei saubere Stopps, der letzte in ${ms} ms. Das sitzt.` : `Sauber, in ${ms} ms gestanden. Noch ${3 - streak}.`;
    if (streak === 3) setDone(2);
  };

  const keyOf = (e) => ({ a: 'a', arrowleft: 'a', d: 'd', arrowright: 'd', ' ': 'fire' })[e.key.toLowerCase()];
  const active = () => document.documentElement.dataset.panel === 'uebungen' && current === 2 && stage.matches('.is-seen') && !$('dialog[open]');
  addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if (!k || !active() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input:not([type="range"]), textarea')) return;
    if (k === 'fire' && e.target.closest('button, a, summary')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (k === 'fire') fire(); else press(k, true);
  });
  addEventListener('keyup', (e) => { const k = keyOf(e); if (k === 'a' || k === 'd') press(k, false); });
  addEventListener('blur', release);
  for (const k of ['a', 'd']) {
    keys[k].addEventListener('pointerdown', (e) => { keys[k].setPointerCapture(e.pointerId); press(k, true); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) keys[k].addEventListener(end, () => press(k, false));
    keys[k].addEventListener('contextmenu', (e) => e.preventDefault());
  }
  keys.fire.addEventListener('pointerdown', fire);
  keys.fire.addEventListener('click', (e) => { if (e.detail === 0) fire(); });
  new IntersectionObserver(([e]) => { stage.classList.toggle('is-seen', e.isIntersecting); if (!e.isIntersecting) release(); }, { threshold: .4 }).observe(stage);
  paint();
  return { reset() { streak = 0; out.textContent = 'Schaffst du drei saubere Stopps?'; } };
})();

/* ---------- Übung 3: eine Utility pro Map ---------- */
const util = (() => {
  const MAPS = cs1.MAPS.map((m) => m.name);
  const form = $('[data-util]'), list = $('[data-util-list]'), out = $('[data-util-out]');
  $('[data-util-maps]').innerHTML = MAPS.map((m, i) => `<label><input type="radio" name="map" value="${m}"${i ? '' : ' checked'}><span>${m}</span></label>`).join('');
  function paint() {
    const { notes } = data, saved = MAPS.filter((m) => notes[m]);
    list.replaceChildren(...saved.map((m) => {
      const li = document.createElement('li'), name = document.createElement('b'), text = document.createElement('span'), del = document.createElement('button');
      name.textContent = m;
      text.textContent = `${notes[m].type}: ${notes[m].note}`;
      Object.assign(del, { type: 'button', className: 'textbtn', textContent: 'Löschen' });
      del.setAttribute('aria-label', `Wurf für ${m} löschen`);
      del.addEventListener('click', () => { delete notes[m]; save(); paint(); form.elements.note.focus(); });
      li.append(name, text, del);
      return li;
    }));
    out.textContent = saved.length ? `${saved.length} von 7 Maps vorbereitet.` : 'Noch kein Wurf notiert.';
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { map, type, note } = form.elements;
    if (!note.value.trim()) { note.value = ''; note.reportValidity(); return; }
    data.notes[map.value] = { type: type.value, note: note.value.trim() };
    note.value = '';
    setDone(3);
    paint();
  });
  paint();
  return { reset: paint };
})();

/* ---------- Übung 4: ruhige Callouts ---------- */
const calls = (() => {
  const SCENES = [
    { text: 'Du siehst zwei Gegner auf B und einen in Banane.', right: 'Zwei B, einer Banane.', wrong: ['Da sind voll viele, kommt mal alle her!', 'Warum guckt da eigentlich keiner hin?'], why: 'Zahl und Ort reichen. Alle wissen sofort, was los ist.' },
    { text: 'Du bist raus. Dein Teammitglied spielt allein gegen einen angeschossenen Gegner auf A.', right: 'Einer A, angeschossen. Du machst das.', wrong: ['Links! Nein, rechts! Dreh dich um!', 'Den hätte ich längst gehabt.'], why: 'Einmal ansagen, dann still sein. Jetzt zählen Schritte und Geräusche.' },
    { text: 'Ihr verliert die dritte Runde in Folge.', right: 'Alles gut. Wir sparen zusammen und kaufen danach.', wrong: ['Einer von denen cheatet doch.', 'Dann spiel ich jetzt eben allein.'], why: 'Ein Plan hilft dem Team mehr als ein Schuldiger.' },
  ];
  const sceneBox = $('[data-call-scene]'), box = $('[data-call]'), out = $('[data-call-out]');
  let index = 0, first = 0;
  function show(i, focus) {
    index = i;
    let clean = true;
    const { text, right, wrong, why } = SCENES[i];
    sceneBox.textContent = text;
    out.textContent = `Situation ${i + 1} von 3`;
    const options = [...wrong]; options.splice([1, 0, 2][i], 0, right);
    box.replaceChildren(...options.map((option) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = option;
      b.addEventListener('click', () => {
        if (option !== right) { clean = false; b.classList.add('is-wrong'); b.disabled = true; out.textContent = 'Das hilft deinem Team gerade nicht. Versuch es ruhiger.'; return; }
        if (clean) first++;
        b.classList.add('is-right');
        $$('button', box).forEach((o) => { o.disabled = true; });
        out.textContent = why;
        const last = i === 2, next = document.createElement('button');
        if (last) { setDone(4); out.textContent += ` ${first} von 3 direkt getroffen.`; }
        Object.assign(next, { type: 'button', className: 'call__next', textContent: last ? 'Noch mal' : 'Nächste Situation' });
        next.addEventListener('click', () => { if (last) first = 0; show(last ? 0 : i + 1, true); });
        box.append(next);
        next.focus({ preventScroll: true });
      });
      return b;
    }));
    if (focus) box.firstElementChild.focus({ preventScroll: true });
  }
  show(0);
  return { reset() { first = 0; show(0); } };
})();

/* ---------- Übung 5: Eco-Absprache ---------- */
const eco = (() => {
  const BONUS = [1400, 1900, 2400, 2900, 3400], FULL = 4600, TOP = 9400;
  const money = $('[data-eco-range]'), losses = $('[data-eco-loss]'), say = $('[data-eco-say]'), out = $('[data-eco-out]');
  const usd = (n) => `${n.toLocaleString('de-DE')} $`;
  function paint() {
    const now = +money.value, next = now + BONUS[+losses.value];
    $('[data-eco-money]').textContent = usd(now);
    $('[data-eco-losses]').textContent = losses.value;
    $('[data-eco-total]').textContent = `Nach einer gesparten und verlorenen Runde: ${usd(next)}`;
    $('[data-eco-now]').style.transform = `scaleX(${now / TOP})`;
    $('[data-eco-next]').style.transform = `scaleX(${next / TOP})`;
    say.textContent = now >= FULL ? `„Ich hab ${usd(now)} und kann voll kaufen. Wer braucht was?“`
      : next >= FULL ? `„Ich hab ${usd(now)}. Lasst uns zusammen sparen, nächste Runde hab ich mindestens ${usd(next)}.“`
      : `„Ich hab ${usd(now)}, nächste Runde ${usd(next)}. Wir sparen zusammen. Kann mir danach jemand droppen?“`;
  }
  const change = () => { paint(); out.textContent = 'Gerechnet ohne Ausgaben und Kill-Prämien.'; };
  money.addEventListener('input', change);
  losses.addEventListener('input', change);
  $('[data-eco-copy]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(say.textContent.slice(1, -1)); out.textContent = 'Kopiert. Noch besser: einfach im Voice sagen.'; }
    catch { getSelection().selectAllChildren(say); out.textContent = 'Der Satz ist markiert, du kannst ihn jetzt kopieren.'; }
    setDone(5);
  });
  paint();
  return { reset() { money.value = 2100; losses.value = 1; change(); } };
})();

$('[data-training-reset]').addEventListener('click', () => {
  data.done = []; data.notes = {};
  save();
  [aim, strafe, util, calls, eco].forEach((drill) => drill.reset());
  openDrill(1);
});
aim.reset();
cs1.openDrill = openDrill;
openDrill(wanted || [1, 2, 3, 4, 5].find((n) => !data.done.includes(n)) || 1);
});
/* ---------- Badges ---------- */
first('badges', () => {
  const shelf = $('[data-shelf]'), count = $('[data-badge-count]');
  const paint = () => {
    count.textContent = data.badges.length;
    shelf.replaceChildren(...cs1.BADGES.map((b) => {
      const has = data.badges.includes(b.id), a = el('a', { href: b.to, className: has ? 'is-won' : '' });
      if (b.drill) a.dataset.drill = b.drill;
      a.innerHTML = `<svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true"><path d="${b.icon}"/></svg>`;
      a.append(el('strong', { textContent: b.name }), el('span', { textContent: has ? 'Geschafft' : b.how }));
      return el('li', {}, a);
    }));
  };
  watchers.push(paint); paint();
  const button = $('[data-wipe]');
  let sure = 0;
  button.addEventListener('click', () => {
    if (sure) { cs1.wipe(); return; }
    button.textContent = 'Wirklich alles löschen?';
    sure = setTimeout(() => { sure = 0; button.textContent = 'Alles löschen'; }, 4000);
  });
});
})();
