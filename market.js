/* counterstrike.one – Store: Merch-Entwürfe, Codes einlösen, Abstimmung über den nächsten Druck, Partner.
   Hier wird nichts verkauft. Es gibt keinen Preis, keine Kasse und keine Verbindung zu den Punkten. */
(() => {
'use strict';
const { $, $$, el, toast, data, save, first, onRoute, esc, me } = cs1;

/* ---------- Produkte als SVG ---------- */
const MARK = 'M38 22 52 12v26M52 62v26M12 50h26M66 50h22', COLOR = { Amber: ['#F59E0B', '#7A4E08', '#0F172A'], Teal: ['#10B981', '#0A6B4E', '#0F172A'], Nacht: ['#26345C', '#080D1B', '#F59E0B'], Weiß: ['#EDF1F8', '#8693AF', '#0F172A'] };
const body = (d, c, deep = 16) => Array.from({ length: deep }, (_, i) => `<path d="${d}" transform="translate(${-(deep - i)} ${(deep - i) * .85})" fill="${c[1]}"/>`).join('') + `<path d="${d}" fill="${c[0]}"/>`;
const line = (d, w, color, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const DRAW = {
  patch: (v) => { const c = COLOR[v] || COLOR.Amber; return body('M200 34 296 88v116L200 262 104 204V88z', c, 14) + line('M200 52 280 97v98l-80 48-80-48V97z', 4, c[2], 'stroke-dasharray="12 9"') + `<g transform="translate(140 88) scale(1.2)">${line(MARK, 12, c[2])}</g>`; },
  hoodie: () => { const c = COLOR.Nacht; return body('M150 62c14 22 86 22 100 0l52 26 46 128-44 18-28-66v98H124v-98l-28 66-44-18L98 88z', c, 14) + line('M150 62c6-34 94-34 100 0-14 24-86 24-100 0z', 5, '#3E5088') + `<path d="M150 62c6-36 94-36 100 0-14 24-86 24-100 0z" fill="#1A2547"/>` + line('M184 84v24M216 84v24', 5, '#8DA0CC') + `<g transform="translate(156 116) scale(.88)">${line(MARK, 12, c[2])}</g>` + line('M150 254v-24l16-20h68l16 20v24', 5, '#3E5088') + line('M124 254h152', 5, '#3E5088'); },
  mat: (v) => { const c = COLOR[v] || COLOR.Nacht, ink = v === 'Teal' ? '#0F172A' : '#F59E0B'; return `<g transform="translate(26 16) scale(.92) skewX(-8)">${body('M66 70h316a16 16 0 0 1 16 16v128a16 16 0 0 1-16 16H66a16 16 0 0 1-16-16V86a16 16 0 0 1 16-16z', c, 10)}${line('M78 206h210M78 194v24M288 194v24', 5, ink)}<text x="183" y="188" text-anchor="middle" font-family="Chakra Petch, sans-serif" font-weight="700" font-size="22" fill="${ink}">180°</text><g transform="translate(292 84) scale(.8)">${line(MARK, 12, ink)}</g></g>`; },
  becher: (v) => { const c = COLOR[v] || COLOR.Nacht, rim = v === 'Weiß' ? '#0F172A' : '#EDF1F8'; return line('M268 108h34c44 0 44 84 0 84h-34', 20, c[1]) + line('M272 104h34c40 0 40 80 0 80h-34', 18, c[0]) + body('M112 66h160v164a26 26 0 0 1-26 26H138a26 26 0 0 1-26-26z', c, 14) + `<ellipse cx="192" cy="66" rx="80" ry="17" fill="#0A1122"/><ellipse cx="192" cy="66" rx="80" ry="17" fill="none" stroke="${rim}" stroke-width="8"/>` + `<g transform="translate(142 116) scale(1)">${line(MARK, 12, v === 'Weiß' ? '#C97F05' : c[2])}</g>`; },
  sticker: () => body('M92 26h216a18 18 0 0 1 18 18v212a18 18 0 0 1-18 18H92a18 18 0 0 1-18-18V44a18 18 0 0 1 18-18z', COLOR.Weiß, 10) + cs1.BADGES.map((b, i) => { const x = 94 + (i % 4) * 56, y = 46 + Math.floor(i / 4) * 74, warm = i % 2; return `<rect x="${x}" y="${y}" width="46" height="60" rx="12" fill="${warm ? '#0F172A' : '#F59E0B'}"/><g transform="translate(${x + 7} ${y + 14}) scale(.32)">${line(b.icon, 13, warm ? '#F59E0B' : '#0F172A')}</g>`; }).join(''),
};
const picture = (id, v) => `<svg viewBox="0 0 400 300" role="img" aria-label="Entwurf ${esc(cs1.MERCH.find((m) => m.id === id).name)}, ${esc(v)}">${DRAW[id](v)}</svg>`;

/* ---------- QR-Code (Byte-Modus, Fehlerstufe L, bis Version 5) ---------- */
/** Kleiner Encoder nach ISO 18004. Reicht für 106 Zeichen, mehr braucht ein Einlöse-Link nicht. */
cs1.qr = (text) => {
  const bytes = [...new TextEncoder().encode(text)], CAP = [19, 34, 55, 80, 108], ECC = [7, 10, 15, 20, 26], v = CAP.findIndex((c) => bytes.length + 2 <= c); if (v < 0) return '';
  const total = CAP[v], ec = ECC[v], n = 21 + v * 4, exp = [], log = [];
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x > 255) x ^= 285; }
  const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join(''); bits += '0'.repeat(Math.min(4, total * 8 - bits.length)); while (bits.length % 8) bits += '0';
  const words = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; words.length < total; i++) words.push(i % 2 ? 17 : 236);
  let gen = [1]; for (let i = 0; i < ec; i++) { const next = new Array(gen.length + 1).fill(0); gen.forEach((g, k) => { next[k] ^= g; next[k + 1] ^= mul(g, exp[i]); }); gen = next; }
  const rest = [...words, ...new Array(ec).fill(0)]; for (let i = 0; i < total; i++) { const f = rest[i]; if (f) gen.forEach((g, k) => { rest[i + k] ^= mul(g, f); }); }
  const stream = [...words, ...rest.slice(total)].map((b) => b.toString(2).padStart(8, '0')).join('') + '0'.repeat(v ? 7 : 0);
  const m = Array.from({ length: n }, () => new Array(n).fill(null)), put = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = on ? 1 : 0; };
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); put(r0 + r, c0 + c, d !== 2 && d < 4); }
  for (let i = 8; i < n - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  if (v) { const p = n - 7; for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) put(p + r, p + c, Math.max(Math.abs(r), Math.abs(c)) !== 1); }
  /* Maske 0, Stufe L. Das ergibt immer dieselben 15 Formatbits. */
  const format = '111011111000100', a = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]], b = [...Array.from({ length: 7 }, (_, i) => [n - 1 - i, 8]), ...Array.from({ length: 8 }, (_, i) => [8, n - 8 + i])];
  [...format].forEach((f, i) => { put(...a[i], f === '1'); put(...b[i], f === '1'); }); put(n - 8, 8, 1);
  let at = 0, up = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let k = 0; k < n; k++) { const r = up ? n - 1 - k : k; for (const x of [c, c - 1]) if (m[r][x] === null) m[r][x] = +(stream[at++] || 0) ^ ((r + x) % 2 ? 0 : 1); } up = !up; }
  let d = ''; m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
  return `<svg class="qr" width="${(n + 8) * 4}" height="${(n + 8) * 4}" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR-Code zum Einlösen"><rect width="${n + 8}" height="${n + 8}" fill="#F1F5FB"/><path d="${d}" fill="#0F172A" shape-rendering="crispEdges"/></svg>`;
};

/* ---------- Merch ---------- */
first('merch', () => {
  const list = $('[data-merch]'), cart = $('[data-cart]'), picked = Object.fromEntries(cs1.MERCH.map((m) => [m.id, m.opts[0]]));
  const gift = (m) => `${cs1.KINDS[m.gives[0]]} „${cs1.ITEMS[m.gives].name}“`;
  function paint() {
    list.innerHTML = cs1.MERCH.map((m, i) => { const want = data.wish.includes(m.id); return `<li class="${i === 1 ? 'is-big' : ''}"><div class="merch__pic">${picture(m.id, picked[m.id])}</div><h3>${esc(m.name)}</h3><p>${esc(m.text)}</p>${m.opts.length > 1 ? `<fieldset class="chips"><legend>${m.label}</legend><div>${m.opts.map((o) => `<label><input type="radio" name="opt-${m.id}" value="${o}" ${picked[m.id] === o ? 'checked' : ''}><span>${o}</span></label>`).join('')}</div></fieldset>` : ''}<p class="merch__twin">Mit Code: ${esc(gift(m))} für deine Player Card</p><div class="merch__do"><button type="button" class="btn btn--main" data-add="${m.id}">In den Demo-Korb</button><button type="button" class="textbtn" data-wish-item="${m.id}" aria-pressed="${want}">${want ? 'Gemerkt' : 'Merken'}</button></div></li>`; }).join('');
    paintCart();
  }
  function paintCart() {
    const names = (id) => cs1.MERCH.find((m) => m.id === id).name;
    cart.innerHTML = `<h2>Dein Demo-Korb</h2>${data.cart.length ? `<ul>${data.cart.map((c, i) => `<li><span><b>${esc(names(c.id))}</b>${esc(c.opt)}</span><div><button type="button" data-less="${i}" aria-label="Einen weniger">−</button><output>${c.n}</output><button type="button" data-more="${i}" aria-label="Einen mehr">+</button></div></li>`).join('')}</ul>` : '<p>Noch leer.</p>'}${data.wish.length ? `<p>Gemerkt: ${data.wish.map((w) => esc(names(w))).join(', ')}</p>` : ''}<p class="cart__note">Preise stehen noch nicht fest, und kaufen kannst du hier nichts. Der Korb zeigt nur, wie es sich anfühlen würde.</p>`;
  }
  list.addEventListener('change', (e) => { const id = e.target.name?.slice(4); if (!picked[id]) return; picked[id] = e.target.value; $('.merch__pic', e.target.closest('li')).innerHTML = picture(id, picked[id]); });
  list.addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]'), w = e.target.closest('[data-wish-item]');
    if (a) { const id = a.dataset.add, opt = picked[id], old = data.cart.find((c) => c.id === id && c.opt === opt); if (old) old.n = Math.min(9, old.n + 1); else data.cart.push({ id, opt, n: 1 }); save(); paintCart(); toast('Liegt im Demo-Korb.'); }
    if (w) { const id = w.dataset.wishItem; data.wish = data.wish.includes(id) ? data.wish.filter((x) => x !== id) : [...data.wish, id]; save(); w.setAttribute('aria-pressed', data.wish.includes(id)); w.textContent = data.wish.includes(id) ? 'Gemerkt' : 'Merken'; paintCart(); }
  });
  cart.addEventListener('click', (e) => { const l = e.target.closest('[data-less]'), m = e.target.closest('[data-more]'); if (m) data.cart[m.dataset.more].n = Math.min(9, data.cart[m.dataset.more].n + 1); if (l && --data.cart[l.dataset.less].n < 1) data.cart.splice(l.dataset.less, 1); if (l || m) { save(); paintCart(); } });
  paint();
});

/* ---------- Code einlösen: Eingabe, QR oder NFC-Tag (beide öffnen nur einen Link) ---------- */
first('code', () => {
  const form = $('[data-code-form]'), out = $('[data-code-out]'), show = $('[data-code-show]'), pick = $('[data-code-pick]');
  let now = cs1.MERCH[0];
  const tidy = (s) => s.toUpperCase().replace(/[\s_–—]+/g, '-').replace(/[^A-Z0-9-]/g, '');
  function redeem(raw) {
    const code = tidy(raw), m = cs1.MERCH.find((x) => x.code === code), mine = me().own.includes(m?.gives);
    if (!code) { out.textContent = 'Tipp den Code von deinem Produkt ein.'; return; }
    if (!m) { out.textContent = `„${code.slice(0, 24)}“ kennen wir nicht. Schau noch mal auf das Etikett.`; form.classList.remove('is-won'); return; }
    if (!mine) { cs1.unlock(m.gives, 'Verifiziert'); me()[{ r: 'frame', b: 'banner', t: 'title', e: 'emblem' }[m.gives[0]]] = m.gives; data.codes = [...new Set([...data.codes, code])]; cs1.touch(); }
    form.classList.add('is-won'); now = m; paint(); out.textContent = mine ? `Den Code hast du schon eingelöst. ${cs1.KINDS[m.gives[0]]} „${cs1.ITEMS[m.gives].name}“ gehört dir.` : `Verifiziert. ${cs1.KINDS[m.gives[0]]} „${cs1.ITEMS[m.gives].name}“ ist angelegt.`;
  }
  function paint() {
    pick.innerHTML = cs1.MERCH.map((m) => `<button type="button" data-tag="${m.id}" aria-pressed="${m === now}">${esc(m.name)}</button>`).join('');
    show.innerHTML = `<div class="tag__pic">${picture(now.id, now.opts[0])}</div><div class="tag__label"><p>${esc(now.name)}</p><b>${now.code}</b>${cs1.qr(`${location.origin === 'null' ? 'https://counterstrike.one' : location.origin}${location.pathname}#store/code/${now.code}`)}</div>`;
    $('[data-code-card]').innerHTML = cs1.playerCard(data.me);
  }
  pick.addEventListener('click', (e) => { const b = e.target.closest('[data-tag]'); if (!b) return; now = cs1.MERCH.find((m) => m.id === b.dataset.tag); paint(); });
  $('[data-tap]').addEventListener('click', () => { form.elements.code.value = now.code; redeem(now.code); });
  form.addEventListener('submit', (e) => { e.preventDefault(); redeem(form.elements.code.value); });
  onRoute((r) => { if (r.panel !== 'code') return; paint(); if (r.rest) { form.elements.code.value = tidy(r.rest); redeem(r.rest); history.replaceState(history.state, '', '#store/code'); } });
});

/* ---------- Abstimmung ---------- */
first('voting', () => {
  const list = $('[data-drops]');
  function paint() {
    const votes = cs1.DROPS.map((d) => d.votes.length + (data.votes.pick === d.id ? 1 : 0)), all = votes.reduce((a, b) => a + b, 0);
    list.innerHTML = cs1.DROPS.map((d, i) => { const on = data.votes.pick === d.id, kept = data.votes.keep.includes(d.id); return `<li class="${on ? 'is-on' : ''}"><svg viewBox="-24 -8 148 124" aria-hidden="true">${cs1.solid(d.d, 13, cs1.HEX.amber, 18)}</svg><h3>${esc(d.name)}</h3><div class="drop__bar" aria-hidden="true"><i style="transform:scaleX(${votes[i] / all})"></i></div><p>${votes[i]} von ${all} Stimmen</p><button type="button" class="btn ${on ? 'btn--main' : 'btn--line'}" data-choose="${d.id}" aria-pressed="${on}">${on ? 'Deine Stimme' : 'Dafür stimmen'}</button><button type="button" class="textbtn" data-keep="${d.id}" aria-pressed="${kept}">${kept ? 'Reserviert, zurücknehmen' : 'Unverbindlich reservieren'}</button></li>`; }).join('');
  }
  list.addEventListener('click', (e) => { const c = e.target.closest('[data-choose]'), k = e.target.closest('[data-keep]'); if (!c && !k) return; if (c) data.votes.pick = data.votes.pick === c.dataset.choose ? '' : c.dataset.choose; if (k) { const id = k.dataset.keep; data.votes.keep = data.votes.keep.includes(id) ? data.votes.keep.filter((x) => x !== id) : [...data.votes.keep, id]; } save(); paint(); $(c ? `[data-choose="${c.dataset.choose}"]` : `[data-keep="${k.dataset.keep}"]`, list).focus({ preventScroll: true }); });
  paint();
});
})();
