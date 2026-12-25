// Everything a visitor can press or type into. The 3D map itself is in map.js.
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v) => Math.min(1, Math.max(0, v));
const C = { red: '#e0484d', amber: '#e39a1e', green: '#22a06b', violet: '#8b6ce8', idle: '#3a4b7a' };
const BADGE = { [C.red]: '#c7343a', [C.amber]: '#9a5b00', [C.green]: '#0b7a55', [C.violet]: '#6c47c9', [C.idle]: '#4a5573' };
const VILLAGE = ['Bhaluahi', 'Amrai', 'Kesri Tola', 'Pipra Kalan', 'Dhanpur', 'Bel Tola'];

/* ---------- menu and the bar at the bottom of phones ---------- */
const menu = $('.menu-btn'), drawer = $('#mobile-nav');
const toggle = (open) => { menu.setAttribute('aria-expanded', open); drawer.classList.toggle('open', open); };
if (menu) {
  menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'));
  drawer.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('open')) { toggle(false); menu.focus(); } });
}
const bar = $('.mobile-bar'), hideBar = new Set();
const barRule = (why, on) => { on ? hideBar.add(why) : hideBar.delete(why); bar?.classList.toggle('away', hideBar.size > 0); };
const endWatch = new IntersectionObserver((es) => es.forEach((e) => barRule(e.target, e.isIntersecting)), { rootMargin: '0px 0px -25% 0px' });
$$('#contact, .footer').forEach((e) => endWatch.observe(e));

/* ---------- things that move once, when they come into view ---------- */
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -14% 0px' });
$$('.reveal').forEach((e) => seen.observe(e));

/* ---------- maps: a flat drawing first, the 3D version when it is ready ---------- */
const scenes = $$('[data-map]').map((host) => {
  const state = { onSelect: null, ...JSON.parse(host.dataset.map) }, labels = Array(7).fill(null), dots = $$('.map-svg .dot', host), ring = $('.map-svg .sel', host);
  $$('.scene-labels span', host).forEach((l) => { labels[+l.dataset.i] = l; });
  const flat = () => {
    dots.forEach((d, i) => { d.setAttribute('fill', state.colors?.[i] || C.green); d.setAttribute('r', 4 + 5 * (state.heights?.[i] || 0)); });
    if (ring) { const on = state.selected ?? null; ring.style.display = on === null ? 'none' : ''; if (on !== null) { ring.setAttribute('cx', dots[on].dataset.x); ring.setAttribute('cy', dots[on].dataset.y); } }
  };
  return { host, state, labels, view: null, set(o) { Object.assign(state, o); if ('selected' in o) labels.forEach((l, i) => i < 6 && l?.classList.toggle('on', i === state.selected)); this.view ? this.view.set(o) : flat(); } };
});
const scene = (id) => scenes.find((s) => s.host.id === id);
async function start3D() {
  try {
    const { createMaps } = await import(new URL('./map.js' + new URL(import.meta.url).search, import.meta.url).href), maps = createMaps();
    scenes.forEach((s) => { s.view = maps.add(s.host, s.state); s.view.labels = s.labels; if (calm) s.view.still(); });
  } catch { /* no WebGL on this device: the drawing stays */ }
}
if (scenes.length && !navigator.connection?.saveData) {
  const go = () => (window.requestIdleCallback ? requestIdleCallback(start3D, { timeout: 1500 }) : setTimeout(start3D, 250));
  document.readyState === 'complete' ? go() : addEventListener('load', go);
}

/* ---------- the visitor's own constituency on the map ---------- */
const place = $('#f-constituency');
let typed = false;
place?.addEventListener('input', () => { typed = true; });
function nameIt(name) {
  scenes.forEach((s) => { const l = s.labels[6]; if (!l) return; l.dataset.was ??= l.textContent; l.textContent = name || l.dataset.was; l.classList.toggle('named', !!name); });
  $$('[data-named]').forEach((e) => { e.dataset.was ??= e.textContent; e.textContent = name ? (e.dataset.named === 'plain' ? name : `${name}.`) : e.dataset.was; });
  $$('.nm').forEach((i) => { i.value = name; });
  if (place && !typed) place.value = name;
}
$$('.nameform').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault(); const name = $('.nm', f).value.trim(); nameIt(name); document.activeElement.blur();
  const s = scene(f.dataset.scene); if (!s || !name) return;
  s.set({ rings: {} }); s.view?.turn(); clearTimeout(s.t); s.t = setTimeout(() => s.set({ rings: null }), 4200);
}));

/* ---------- the problem builds up as you scroll ---------- */
const trouble = scene('map-problem');
if (trouble) {
  const box = trouble.host.closest('.wrap'), caption = $('.caption', box), full = [0.55, 0.4, 0.15, 0.48, 0.36, 0.8]; let was = -1, wait = 0;
  const measure = () => {
    wait = 0; const r = box.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (Math.min(r.height, 1100) + innerHeight / 2)), k = Math.round(clamp((p - 0.1) / 0.6) * 50) / 50;
    if (k === was) return; was = k;
    trouble.set({ heights: full.map((h) => h * k), colors: full.map(() => (k > 0.35 ? C.red : C.amber)), dim: k * 0.9, flow: { lost: k > 0.2, color: k > 0.35 ? C.red : '#f2a93b' } });
    caption.textContent = k > 0.6 ? 'The area slips away.' : 'Complaints pile up, village by village.';
  };
  addEventListener('scroll', () => { wait ||= requestAnimationFrame(measure); }, { passive: true }); addEventListener('resize', measure); measure();
}

/* ---------- one complaint walks through the office ---------- */
$$('.office-grid').forEach((g) => {
  const token = $('.iso-token', g), rooms = $$('.iso-room', g), items = $$('.steps-list li', g), spot = [[113, 290], [303, 290], [303, 112], [490, 290], [490, 112], [113, 112]]; let at = 0, timer = 0, held = 0;
  const show = (i) => { at = i; token.style.left = `${spot[i][0]}px`; token.style.top = `${spot[i][1]}px`; rooms.forEach((r) => r.classList.toggle('now', +r.dataset.n === i + 1)); items.forEach((l, k) => l.classList.toggle('now', k === i)); };
  items.forEach((l, i) => $('button', l).addEventListener('click', () => { held = Date.now(); show(i); })); show(0);
  if (!calm) new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = setInterval(() => { if (Date.now() - held > 7000) show((at + 1) % 6); }, 2400); }).observe(g);
});

/* ---------- follow one case ---------- */
$$('.stepper').forEach((g) => {
  const steps = $$('.step', g), live = g.nextElementSibling, slot = $('.state', live);
  const show = (i, move) => {
    const d = steps[i].dataset; steps.forEach((s, k) => { s.classList.toggle('done', k < i); s.setAttribute('aria-pressed', k === i); $('.num', s).innerHTML = k < i ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>' : k + 1; });
    $('.owner', live).textContent = d.owner; $('.what', live).textContent = d.note; $('.progress i', live).style.width = `${(i + 1) * 20}%`;
    slot.innerHTML = ''; const e = document.createElement('span'); e.className = i > 2 ? 'stamp' : `pill ${d.tone}`; e.textContent = d.state; slot.append(e);
    if (move && g.scrollWidth > g.clientWidth) g.scrollTo({ left: steps[i].offsetLeft - (g.clientWidth - steps[i].offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  };
  steps.forEach((s, i) => s.addEventListener('click', () => show(i, true)));
  requestAnimationFrame(() => { const s = steps[2]; if (g.scrollWidth > g.clientWidth) g.scrollLeft = s.offsetLeft - (g.clientWidth - s.offsetWidth) / 2; });
});

/* ---------- tabs, with arrow keys ---------- */
function tabs(list, pick) {
  const all = $$('[role=tab]', list);
  const go = (t, focus) => { all.forEach((x) => { x.setAttribute('aria-selected', x === t); x.tabIndex = x === t ? 0 : -1; }); if (focus) t.focus(); pick(t); };
  all.forEach((t, i) => { t.addEventListener('click', () => go(t)); t.addEventListener('keydown', (e) => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { e.preventDefault(); go(all[(i + n + all.length) % all.length], true); } }); });
}

/* ---------- the map, four ways ---------- */
const big = scene('map-main');
if (big) {
  const box = big.host.closest('.maps'), $m = (s) => $(s, box), rows = $$('.vrow', box), day = $m('#day'), pair = $$('.segmented button', box);
  let mode = 'complaints', on = true, sel = 0, playing = false;
  const base = [9, 6, 2, 7, 5, 12], count = (d, sys) => { const t = (d - 1) / 29; return base.map((f, i) => (sys ? Math.max(i === 2 ? 0 : 1, Math.round(f * (1 - t * 0.78))) : Math.round(f + t * (6 + (i % 3) * 3)))); }, sum = (a) => a.reduce((x, y) => x + y, 0), days = [11, 9, 4, 6, 8, 19], works = [3, 1, 2, 4, 2, 0];
  const VIEW = {
    complaints(d) { const n = count(d, true), c = n.map((v) => (v > 7 ? C.red : v > 3 ? C.amber : C.green)), sub = ['Handpump not working. Water. Owner: Suresh', 'Pension file stuck, third visit. Owner: Ramesh', 'Three streetlights restored. Electricity', 'Housing scheme: 142 of 180 families enrolled', 'Link road repair approved. PWD', 'Drain overflowing near school. Nagar Nigam']; return { blurb: 'Know what is pending, and where.', title: `${sum(n)} open complaints`, text: `Day ${d} of September. Drag the slider to watch the month.`, rows: n.map((v, i) => [`${v} pending`, c[i], sub[i]]), map: { heights: n.map((v) => v / 14), colors: c, flow: { on: n.map((v) => v > 0) }, rings: null, dim: 0 } }; },
    health() { const c = days.map((v) => (v > 13 ? C.red : v > 7 ? C.amber : C.green)); return { blurb: 'Spot the unhappy village before it becomes a headline.', title: 'Bel Tola needs attention', text: 'Average days to resolve a complaint, by village.', rows: days.map((v, i) => [`${v} days`, c[i], v > 13 ? 'Needs attention this week' : v > 7 ? 'Watch' : 'Healthy']), map: { heights: days.map((v) => v / 20), colors: c, flow: null, rings: { colors: c }, dim: 0 } }; },
    team() { const r = VILLAGE.map(() => ['No visit', C.idle, 'Coordinator on call']), h = r.map(() => 0.05); [[1, '10:00', 'Camp with neta ji and 3 staff'], [4, '11:30', 'Road site check. Suresh'], [0, '11:00', 'Clashes with the block office meeting', 1]].forEach(([v, t, w, x]) => { r[v] = [t, x ? C.red : C.violet, w]; h[v] = x ? 0.5 : 0.35; }); return { blurb: 'The right person in the right village today.', title: '3 visits today, 1 clash flagged', text: "Today's plan for neta ji and the field team.", rows: r, map: { heights: h, colors: r.map((x) => x[1]), flow: { out: true, color: C.violet, on: [1, 1, 0, 0, 1, 0] }, rings: null, dim: 0 } }; },
    work() { const c = works.map((v) => (v ? C.green : C.idle)); return { blurb: 'Your work, visible, with proof.', title: '12 works completed with proof', text: 'Roads, handpumps, lights and schemes, each with photos and sources.', rows: works.map((v, i) => [`${v} done`, c[i], v ? 'Before and after photos on record' : 'Drain repair proposed']), map: { heights: works.map((v) => v / 5), colors: c, flow: null, rings: { on: works }, dim: 0 } }; },
    none(d) { const n = count(d, false); return { blurb: 'The same villages, no system', title: 'Without a system, the area slips away', text: `${sum(n)} complaints pending on day ${d}, and rising.`, rows: n.map((v, i) => [`${v} pending`, C.red, i ? (i === 5 ? '“He never listens.”' : 'No deadline, no follow-up') : 'Complaint sits in WhatsApp, no owner']), map: { heights: n.map((v) => v / 22), colors: n.map(() => C.red), flow: { lost: true, color: C.red }, rings: null, dim: 0.85 } }; },
  };
  const paint = () => {
    const v = VIEW[on ? mode : 'none'](+day.value); $m('.blurb').textContent = v.blurb; $m('.mt').textContent = v.title; $m('.ms').textContent = v.text; day.disabled = on && mode !== 'complaints';
    rows.forEach((r, i) => { const [val, col, sub] = v.rows[i], b = $('.badge', r); b.textContent = val; b.style.background = BADGE[col]; $('small', r).textContent = sub; r.setAttribute('aria-pressed', i === sel); });
    big.set({ ...v.map, good: false, selected: sel });
  };
  const choose = (i) => { if (playing) return; sel = i; paint(); };
  big.state.onSelect = choose; rows.forEach((r, i) => r.addEventListener('click', () => choose(i))); day.addEventListener('input', paint);
  const flip = (v) => { on = v; pair.forEach((b, i) => b.setAttribute('aria-pressed', !!i === v)); if (v) return; $$('.tabs [role=tab]', box).forEach((t) => t.setAttribute('aria-selected', false)); };
  tabs($m('.tabs'), (t) => { mode = t.dataset.v; flip(true); paint(); });
  pair.forEach((b, i) => b.addEventListener('click', () => { flip(!!i); if (i) $$('.tabs [role=tab]', box).forEach((t) => t.setAttribute('aria-selected', t.dataset.v === mode)); paint(); })); paint();

  /* the one-minute game */
  const CASES = [[0, 'The handpump has not worked for three days.', 'Jal Nigam'], [4, 'An auto tipped over at the pothole near the school.', 'PWD'], [2, 'Three streetlights are out on School Road.', 'Electricity'], [1, 'My widow pension has not come for two months.', 'Block office'], [5, 'Muddy water is coming from the tap.', 'Jal Nigam'], [3, 'The transformer burnt out after the storm.', 'Electricity'], [4, 'The culvert on the link road has broken.', 'PWD'], [1, 'My name is missing from the housing list.', 'Block office']];
  const LIFE = 17, panel = $m('.view-panel'), game = $m('.game'), intro = $('.intro', game), cards = $('.cards', game), desks = $('.desks', game), score = $('.score', game); let G = null, tick = 0, cur = null;
  const draw = () => { const h = Array(6).fill(0.03), c = Array(6).fill(C.idle), f = Array(6).fill(0); G.good.forEach((v) => { h[v] = 0.06; c[v] = C.green; }); G.open.forEach((o) => { const w = 1 - o.l / LIFE, v = CASES[o.i][0]; h[v] = 0.18 + 0.75 * clamp(w); c[v] = w > 0.55 ? C.red : C.amber; f[v] = 1; }); big.set({ heights: h, colors: c, flow: { on: f }, rings: { on: G.good.reduce((a, v) => { a[v] = f[v] ? 0 : 1; return a; }, Array(6).fill(0)) }, dim: clamp(G.miss / 6), selected: cur === null ? null : CASES[cur][0] }); };
  const tell = (t) => { score.textContent = t || `${G.ok} solved, ${G.miss} gave up, ${8 - G.ok - G.miss} to go`; };
  const focusOn = (i) => { cur = i; $$('.gcard', cards).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === i)); const b = $(`.gcard[data-i="${i}"]`, cards); if (b) cards.prepend(b); draw(); };
  const arrive = () => { const i = G.order[G.n++], b = document.createElement('button'); G.open.push({ i, l: LIFE }); b.type = 'button'; b.className = 'gcard'; b.dataset.i = i; b.setAttribute('aria-pressed', false); b.innerHTML = `<strong>${VILLAGE[CASES[i][0]]}</strong>${CASES[i][1]}<i></i>`; b.addEventListener('click', () => focusOn(i)); cards.append(b); if (cur === null) focusOn(i); };
  const leave = (i, ok) => { G.open = G.open.filter((o) => o.i !== i); $(`.gcard[data-i="${i}"]`, cards)?.remove(); ok ? (G.ok++, G.good.push(CASES[i][0])) : G.miss++; if (cur === i) { cur = null; if (G.open[0]) focusOn(G.open[0].i); } tell(); draw(); };
  const beat = () => {
    if (document.hidden) return; G.t += 0.2; if (G.n < 8 && (G.t >= G.n * 4.8 || !G.open.length)) arrive();
    [...G.open].forEach((o) => { o.l -= 0.2; const b = $(`.gcard[data-i="${o.i}"] i`, cards); if (b) { b.style.transform = `scaleX(${clamp(o.l / LIFE)})`; b.classList.toggle('hot', o.l < LIFE * 0.45); } if (o.l <= 0) leave(o.i, false); }); draw(); if (G.ok + G.miss === 8) finish();
  };
  const page = (h, p, buttons) => { intro.hidden = false; cards.hidden = desks.hidden = true; $('.gt', intro).textContent = h; $('.gp', intro).textContent = p; $$('[data-g]', intro).forEach((b) => { b.hidden = !buttons.includes(b.dataset.g); }); };
  const play = () => { G = { t: 0, n: 0, open: [], ok: 0, miss: 0, back: 0, good: [], order: [...CASES.keys()].sort(() => Math.random() - 0.5) }; cur = null; cards.innerHTML = ''; intro.hidden = true; cards.hidden = desks.hidden = false; tell(); clearInterval(tick); arrive(); tick = setInterval(beat, 200); $('.gcard', cards).focus({ preventScroll: true }); };
  const finish = () => { clearInterval(tick); score.textContent = ''; const all = G.ok === 8; page(all ? 'Every citizen got an answer' : G.ok > 4 ? `A good morning, with ${G.miss} still waiting` : 'The morning got away from you', `You solved ${G.ok} of 8${G.back ? `, and ${G.back} went to the wrong desk first` : ''}. A real office does this every day, across the door, the phone and dozens of chats. IndianPol keeps the list, the owner and the deadline for you.`, ['again', 'demo', 'close']); big.set({ heights: Array(6).fill(0.05), colors: Array(6).fill(all ? C.green : C.amber), good: all, dim: 0, flow: null, rings: all ? {} : null, selected: null }); $('[data-g=again]', intro).focus({ preventScroll: true }); };
  const open = () => { playing = true; box.classList.add('playing'); panel.hidden = true; game.hidden = false; barRule('game', true); page('Run the office for a minute', 'Eight complaints will come in. Send each one to the right desk before its column turns red. Every case you solve turns that village green.', ['start', 'close']); score.textContent = ''; big.set({ heights: Array(6).fill(0.03), colors: Array(6).fill(C.idle), dim: 0, good: false, flow: null, rings: null, selected: null }); $('[data-g=start]', intro).focus({ preventScroll: true }); $m('.maps-grid').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); };
  const close = () => { clearInterval(tick); playing = false; box.classList.remove('playing'); game.hidden = true; panel.hidden = false; barRule('game', false); paint(); $m('.play-game').focus({ preventScroll: true }); };
  $m('.play-game').addEventListener('click', open); $('[data-g=start]', intro).addEventListener('click', play); $('[data-g=again]', intro).addEventListener('click', play); $('[data-g=close]', intro).addEventListener('click', close); $('[data-g=demo]', intro).addEventListener('click', close);
  desks.addEventListener('click', (e) => { const d = e.target.closest('[data-d]')?.dataset.d; if (!d || cur === null) return; if (CASES[cur][2] === d) return leave(cur, true); G.back++; G.open.find((o) => o.i === cur).l -= 4; tell(`${d} sent it back. Try another desk.`); const b = $(`.gcard[data-i="${cur}"]`, cards); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); });
  addEventListener('keydown', (e) => { if (playing && e.key === 'Escape') close(); });
}

/* ---------- choose a role ---------- */
const roleBox = $('#roles .tabs'), roleField = $('#f-role');
if (roleBox) tabs(roleBox, (t) => { $$('.role-tab').forEach((p) => { p.hidden = p.id !== t.getAttribute('aria-controls'); }); });
$$('[data-role]').forEach((a) => a.addEventListener('click', () => { if (roleField) roleField.value = a.dataset.role; }));

/* ---------- build a setup, and carry it into the form ---------- */
const picks = $$('.pick'), plate = $('.plate'), setup = $('#f-setup'), note = $('.picked');
function rebuild() {
  const on = picks.filter((p) => p.getAttribute('aria-pressed') === 'true'), parts = [...new Set(on.flatMap((p) => p.dataset.parts.split('|')))], had = $$('.block', plate).map((b) => b.textContent);
  $$('.block', plate).forEach((b) => { if (!parts.includes(b.textContent)) b.remove(); });
  parts.filter((p) => !had.includes(p)).forEach((p, i) => { const b = document.createElement('span'); b.className = 'block'; b.textContent = p; b.style.animationDelay = `${i * 70}ms`; plate.append(b); });
  $('.empty', plate).hidden = parts.length > 0; $('.count').textContent = parts.length ? `${parts.length} parts, built for your constituency.` : 'Each problem adds the parts that solve it.';
  const text = on.map((p) => p.dataset.label).join('; '); if (setup) { setup.value = text; setup.disabled = !text; note.hidden = !text; $('span', note).textContent = text; }
}
picks.forEach((p) => p.addEventListener('click', () => { p.setAttribute('aria-pressed', p.getAttribute('aria-pressed') !== 'true'); rebuild(); }));
$('.picked button')?.addEventListener('click', () => { picks.forEach((p) => p.setAttribute('aria-pressed', false)); rebuild(); });

/* ---------- the diary clash, fixed with one tap ---------- */
$$('.clash').forEach((c) => { const b = $('button', c); let ok = false; b.dataset.was = b.textContent; b.addEventListener('click', () => { ok = !ok; $$('[data-c]', c).forEach((e) => { e.textContent = ok ? e.dataset.ok : e.dataset.c; if (e.classList.contains('pill')) e.className = `pill ${ok ? 'green' : 'red'}`; }); b.textContent = ok ? 'Put it back' : b.dataset.was; }); });

/* ---------- time calculator ---------- */
const calc = $('.calc form');
if (calc) { const run = () => { const n = +calc.n.value, m = +calc.m.value, h = Math.round((n * m * 25) / 60); $('#c-n').textContent = n; $('#c-m').textContent = m; $('#c-h').textContent = h; $('#c-d').textContent = Math.max(1, Math.round(h / 8)); }; calc.addEventListener('input', run); calc.addEventListener('submit', (e) => e.preventDefault()); run(); }

/* ---------- story video ---------- */
$$('.reel').forEach((r) => { const v = $('video', r), b = $('.play', r); v.controls = false; b.hidden = false; b.addEventListener('click', () => { b.hidden = true; v.controls = true; v.play(); v.focus(); }); });

/* ---------- demo request: sent to Formspree, then WhatsApp opens with the same details ---------- */
const form = $('#demo-form');
if (form) {
  form.noValidate = true; const say = form.dataset, btn = $('[type=submit]', form), fail = $('.fail', form), label = btn.textContent;
  const phone = (v) => /^(\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s()-]/g, '')), RULES = { name: say.eName, mobile: say.eMobile, role: say.eRole, state: say.eState };
  const check = (k) => { const i = form.elements[k], v = i.value.trim(), ok = k === 'mobile' ? phone(v) : v !== ''; i.setAttribute('aria-invalid', !ok); $(`#e-${k}`).textContent = ok ? '' : RULES[k]; return ok; };
  Object.keys(RULES).forEach((k) => form.elements[k].addEventListener(form.elements[k].tagName === 'SELECT' ? 'change' : 'input', () => { if (form.elements[k].getAttribute('aria-invalid') === 'true') check(k); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); fail.textContent = ''; const wrong = Object.keys(RULES).filter((k) => !check(k)); if (wrong.length) { form.elements[wrong[0]].focus(); return; }
    const data = new FormData(form), v = (k) => String(data.get(k) || '').trim(); btn.disabled = true; btn.textContent = say.sending;
    try {
      const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } }); if (!res.ok) throw new Error(res.status);
      const text = `Hi IndianPol,\n\nI just submitted a demo request.\n\nName: ${v('name')}\nRole: ${v('role')}\nState: ${v('state')}\nConstituency: ${v('constituency') || 'Not specified'}\nChallenge: ${v('challenge') || 'Not specified'}${v('setup') ? `\nSetup needed: ${v('setup')}` : ''}\nMobile: ${v('mobile')}\n\nPlease reach out to schedule my consultation.`, url = `https://wa.me/918052902267?text=${encodeURIComponent(text)}`, done = $('#demo-done');
      $('.btn-wa', done).href = url; form.hidden = true; done.hidden = false; done.focus(); setTimeout(() => window.open(url, '_blank'), 1400);
    } catch { fail.textContent = say.fail; btn.disabled = false; btn.textContent = label; }
  });
}
