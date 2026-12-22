/* counterstrike.one – viertes Warmup: Callouts und Eco. Zehn Fragen, acht Sekunden je Frage. */
(() => {
'use strict';
const { $, $$, loop, clamp, data, save, first, onRoute, esc, usd } = cs1;
first('quiz', () => {
  const box = $('[data-calls]'), LIMIT = 8;
  let round = null, timer = 0;
  const any = (list) => list[Math.floor(Math.random() * list.length)], mix = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function callout() {
    const map = any(cs1.MAPS), ids = Object.keys(map.zones).filter((id) => !['a', 'b', 't', 'ct'].includes(id)), id = any(ids), { at, roads, isSite } = cs1.mapShape(map), [x, y] = at(id);
    const name = (z) => map.zones[z][2], pool = mix(ids.filter((z) => name(z) !== name(id))).slice(0, 3);
    const svg = `<svg viewBox="40 20 920 940" aria-hidden="true"><path class="road road--edge" d="${roads}"/><path class="road" d="${roads}"/>${['a', 'b'].map((s) => { const [sx, sy] = at(s); return `<g class="zone zone--site"><rect class="zone__side" x="${sx - 71}" y="${sy - 57}" width="132" height="132" rx="30"/><rect class="zone__top" x="${sx - 66}" y="${sy - 66}" width="132" height="132" rx="30"/><text x="${sx}" y="${sy + 31}">${isSite(s) ? s.toUpperCase() : ''}</text></g>`; }).join('')}<circle cx="${x}" cy="${y}" r="52" fill="#F1F5FB"/><circle cx="${x}" cy="${y}" r="24" fill="#0F172A"/></svg>`;
    return { svg, ask: `${map.name}: Wie heißt dieser Ort?`, options: mix([name(id), ...pool.map(name)]), right: name(id), why: map.zones[id][3] };
  }
  /* Regeln aus den Spieldateien, siehe data.js. */
  function money() {
    const loss = [1400, 1900, 2400, 2900, 3400], n = Math.floor(Math.random() * 4), have = 200 + Math.floor(Math.random() * 14) * 100, sum = have + loss[n];
    const wrong = mix([sum + 500, sum - 500, sum + 1000, have + 3250].filter((v) => v !== sum && v > 0)).slice(0, 3);
    return { svg: `<div class="calls__money"><b>${usd(have)}</b><span>Rest nach dem Kaufen</span></div>`, ask: `Ihr verliert die Runde. Davor gab es ${n === 0 ? 'keine Niederlage' : n === 1 ? 'eine Niederlage' : `${n} Niederlagen`} in Folge. Wie viel hast du nächste Runde?`, options: mix([sum, ...wrong]).map(usd), right: usd(sum), why: `Der Bonus liegt dann bei ${usd(loss[n])}.` };
  }
  const SENSE = [
    ['Dein Team hat im Schnitt 1.800 $, du hast 4.900 $. Was tust du?', 'Mit dem Team sparen', ['Allein voll kaufen', 'Nichts sagen und kaufen', 'Zwei AWPs holen'], 'Fünf gleiche Käufe sind stärker als einer allein.'],
    ['Letzte Runde der Halbzeit. Was machst du mit deinem Geld?', 'Alles ausgeben', ['Für später sparen', 'Nur eine Pistole kaufen', 'Halb ausgeben'], 'Nach der Halbzeit wird das Geld zurückgesetzt.'],
    ['Mitspieler down, einer im Connector. Was sagst du?', '„Einer Connector, angeschossen“', ['„Man, wie kann der da stehen“', '„Hilfe, da!“', 'Gar nichts'], 'Wo, wie viele, wie viel Leben. Mehr braucht es nicht.'],
  ];
  const sense = () => { const [ask, right, wrong, why] = any(SENSE); return { svg: '', ask, options: mix([right, ...wrong]), right, why }; };
  function start() {
    const why = cs1.blocked('spiel'); if (why) { cover(why); return; }
    round = { list: mix([callout(), callout(), callout(), callout(), callout(), callout(), money(), money(), money(), sense()]), n: 0, good: 0, time: 0, left: LIMIT, state: 'ask' };
    question();
  }
  function cover(text) {
    const best = data.best.quiz;
    box.innerHTML = `<div class="calls__cover"><svg class="calls__shape" viewBox="-10 0 120 110" aria-hidden="true">${cs1.solid('M14 18h72v46H48L30 82V64H14zM34 41h32', 13, cs1.HEX.amber, 14)}</svg><div><h2>Callouts und Eco</h2><p>${text || 'Zehn Fragen, acht Sekunden je Frage. Wo ist das, und was kostet uns das?'}</p>${best === undefined ? '' : `<p>Dein Bestwert: ${best} von 10</p>`}<button type="button" class="btn btn--main" data-calls-go${cs1.blocked('spiel') ? ' hidden' : ''}>Start</button></div></div>`;
  }
  function question() {
    const q = round.list[round.n]; round.left = LIMIT; round.state = 'ask';
    box.innerHTML = `<div class="calls__play"><div class="calls__scene${q.svg ? '' : ' is-empty'}">${q.svg}</div><div class="calls__side"><p class="calls__count">Frage ${round.n + 1} von 10</p><div class="calls__time" aria-hidden="true"><i></i></div><h2>${esc(q.ask)}</h2><div class="call">${q.options.map((o, i) => `<button type="button" data-answer="${i}">${esc(o)}</button>`).join('')}</div><p class="feedback" role="status"></p></div></div>`;
    clock.wake();
  }
  const clock = loop((dt) => {
    if (!round || round.state !== 'ask') return false;
    round.left -= dt; $('.calls__time i', box).style.transform = `scaleX(${clamp(round.left / LIMIT, 0, 1)})`;
    if (round.left <= 0) { answer(-1); return false; }
  });
  function answer(i) {
    if (!round || round.state !== 'ask') return;
    const q = round.list[round.n], ok = q.options[i] === q.right; round.state = 'done'; round.good += ok; round.time += LIMIT - Math.max(0, round.left);
    $$('[data-answer]', box).forEach((b, n) => { b.disabled = true; if (q.options[n] === q.right) b.classList.add('is-right'); else if (n === i) b.classList.add('is-wrong'); });
    $('.feedback', box).textContent = `${ok ? 'Richtig.' : i < 0 ? 'Zeit um.' : 'Knapp daneben.'} ${q.why}`;
    timer = setTimeout(() => { if (!round) return; if (++round.n < 10) question(); else end(); }, ok ? 1100 : 2400);
  }
  function end() {
    const { good, time } = round, old = data.best.quiz; round = null;
    if (old === undefined || good > old) data.best.quiz = good;
    data.runs.quiz = [...(data.runs.quiz || []), good].slice(-12); save(); cs1.emit('spiel', 'quiz'); cs1.earn('quiz');
    if (old !== undefined && good === old - 1) cs1.cheer('close');
    cover(`${good} von 10 richtig, im Schnitt ${(time / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Sekunden. ${good >= 8 ? 'Dein Team hört dir gern zu.' : 'Schau dir eine Map im Spickzettel an, dann läuft es schon besser.'}`);
    $('[data-calls-go]', box).textContent = 'Noch mal'; $('[data-calls-go]', box).focus({ preventScroll: true });
  }
  box.addEventListener('click', (e) => { if (e.target.closest('[data-calls-go]')) start(); const b = e.target.closest('[data-answer]'); if (b) answer(+b.dataset.answer); });
  addEventListener('keydown', (e) => { if (round && document.documentElement.dataset.panel === 'quiz' && /^[1-4]$/.test(e.key)) answer(+e.key - 1); });
  onRoute((r) => { clearTimeout(timer); round = null; if (r.panel === 'quiz') cover(cs1.blocked('spiel')); });
});
})();
