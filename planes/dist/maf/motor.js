/* motor.js · Motor de planes de estudio (v1)
   Lee window.CURSO (lo escribe build.py en index.html), carga cada guía y sus datos bajo demanda
   (guias/<id>.html, guias/<id>.js, data/<id>.json) y guarda el avance en el navegador y, si la página
   tiene la capacidad db, en la cuenta del estudiante para verlo en cualquier dispositivo. */
{
const C = window.CURSO, FIN = window.FIN;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = (h) => String(h).replace(/<[^>]+>/g, '');
const GMETA = {}; C.unidades.forEach((u) => u.guias.forEach((g) => { GMETA[g.id] = { ...g, u } }));
const READY = Object.values(GMETA).filter((g) => g.lista);
const LET = 'ABCDEFG';
const why = (t) => String(t || '').replace(/^\s*Correcto[.:]?\s*/, '').replace(/^./, (c) => c.toUpperCase());
window.LABS = window.LABS || {};

/* ---------- estado ---------- */
const KEY = 'plan:' + C.id;
const blank = () => ({ v: 1, t: 0, g: {}, q: {}, c: {}, e: [], ej: {}, sim: [] });
let ST = blank();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) ST = { ...blank(), ...s } } catch (e) { }
let DB = null, DOC = null, syncTimer = null, syncState = 'local';
const setSync = (s) => { syncState = s; const el = $('#sync'); if (el) el.textContent = { local: 'Guardado en este navegador', ok: 'Sincronizado con tu cuenta', wait: 'Sincronizando…', err: 'Sin conexión: guardado aquí' }[s] };
function save() {
  ST.t = Date.now();
  if (ST.e.length > 300) ST.e = ST.e.slice(-300);
  try { localStorage.setItem(KEY, JSON.stringify(ST)) } catch (e) { }
  if (DOC) { clearTimeout(syncTimer); setSync('wait'); syncTimer = setTimeout(push, 1500) }
}
let pushing = false;
async function push() {
  if (!DOC || pushing) return; pushing = true;
  try { await DOC.set(JSON.parse(JSON.stringify(ST))); setSync('ok') } catch (e) { setSync('err') }
  pushing = false;
}
(async () => {
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    DB = db; DOC = db.doc('data/users/' + uid + '/plan-' + C.id);
    const snap = await DOC.get();
    const remote = snap.exists ? snap.data() : null;
    if (remote && remote.v === 1 && (remote.t || 0) > (ST.t || 0)) { ST = { ...blank(), ...JSON.parse(JSON.stringify(remote)) }; try { localStorage.setItem(KEY, JSON.stringify(ST)) } catch (e) { } route() }
    else if (ST.t) await push();
    setSync('ok');
  } catch (e) { setSync('err') }
})();

/* ---------- datos de guías ---------- */
const DATA = {};
async function data(gid) {
  if (DATA[gid]) return DATA[gid];
  const r = await fetch('data/' + gid + '.json'); DATA[gid] = await r.json(); return DATA[gid];
}
async function allData() { await Promise.all(READY.map((g) => data(g.id))); return READY.map((g) => DATA[g.id]) }
const loadedJS = {};
function loadJS(gid) {
  if (loadedJS[gid]) return loadedJS[gid];
  return loadedJS[gid] = new Promise((ok) => { const s = document.createElement('script'); s.src = 'guias/' + gid + '.js'; s.onload = ok; s.onerror = ok; document.body.appendChild(s) });
}

/* ---------- utilidades de aprendizaje ---------- */
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
const order = (n, seed) => { const a = [...Array(n).keys()]; let s = hash(seed); for (let i = n - 1; i > 0; i--) { s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0; const j = s % (i + 1);[a[i], a[j]] = [a[j], a[i]] } return a };
function record(qid, gid, ok, q) {
  const r = ST.q[qid] || { n: 0, f: 0 }; r.n++; r.ok = ok; if (!ok) r.f++; ST.q[qid] = r;
  if (!ok) { ST.e = ST.e.filter((x) => x.id !== qid); ST.e.push({ id: qid, g: gid, t: Date.now() }) }
  else if (ST.e.some((x) => x.id === qid)) ST.e = ST.e.filter((x) => x.id !== qid);
  ST.g[gid] = ST.g[gid] || {}; save();
}
function guideState(gid) {
  const g = ST.g[gid]; if (!g) return 'no';
  return g.best >= 8 ? 'ok' : 'go';
}
function qById(qid) {
  const [gid, sec, i] = qid.split(':'); const d = DATA[gid]; if (!d) return null;
  const list = sec.startsWith('comp-') ? d.banco.comp[sec.slice(5)] : d.banco[sec];
  return list && list[+i] ? { ...list[+i], gid, sec, i: +i } : null;
}

/* ---------- pregunta de opción múltiple ---------- */
// mode: 'guia' (retroalimentación inmediata), 'repaso' (con «Solución explicada»), 'sim' (sin retroalimentación)
function qHTML(q, qid, n, mode) {
  const ord = order(q.o.length, qid);
  return `<div class="qz" data-qid="${qid}" data-g="${q.gid || ''}"><div class="qn">${n}</div><div class="qq">${q.q}</div>` +
    ord.map((k, j) => `<button class="opt" data-k="${k}" type="button"><span class="l">${LET[j]}</span><span>${q.o[k][0]}</span></button>`).join('') +
    (qid.includes(':pre:') ? `<button class="opt nls" data-k="-1" type="button"><span class="l">?</span><span>No lo sé</span></button>` : '') +
    `<div class="fb" hidden></div></div>`;
}
function answer(box, q, k, mode, gid) {
  const qid = box.dataset.qid, nls = k < 0, ok = !nls && !!q.o[k][1], ci = q.o.findIndex((o) => o[1]);
  $$('.opt', box).forEach((b) => { b.disabled = true; const kk = +b.dataset.k; if (kk === ci) b.classList.add('ok'); else if (kk === k) b.classList.add(nls ? 'sel' : 'no'); else b.classList.add('dim') });
  const fb = $('.fb', box); fb.hidden = false;
  const letra = LET[[...$$('.opt', box)].findIndex((b) => +b.dataset.k === ci)];
  fb.innerHTML = (mode === 'repaso' ? '<span class="se">Solución explicada</span>' : '') +
    (nls ? `<span class="v">Bien: sin adivinar.</span> Queda pendiente para tu repaso.` : `<span class="v ${ok ? 'ok' : 'no'}">${ok ? (q.okv || 'Correcto.') : (q.nov || 'No es esa.')}</span> ${ok ? why(q.o[k][2]) : q.o[k][2] || ''}`) +
    (ok ? '' : `<br><b>La correcta es la ${letra}.</b> ${nls && q.w ? '' : why(q.o[ci][2])}`) + (q.w ? `<br>${q.w}` : '');
  record(qid, gid, ok, q); if (ST.q[qid]) { ST.q[qid].nls = nls; save() }
  return ok;
}
function quiz(el, list, sec, gid, mode = 'guia', onDone) {
  el.innerHTML = list.map((q, i) => qHTML(q, `${gid}:${sec}:${i}`, list.length > 1 ? `Pregunta ${i + 1} de ${list.length}` : '', mode)).join('') + '<div class="qsum"></div>';
  let done = 0, good = 0; const wrong = [];
  $$('.qz', el).forEach((box, i) => $$('.opt', box).forEach((b) => b.addEventListener('click', () => {
    const ok = answer(box, list[i], +b.dataset.k, mode, gid); done++; if (ok) good++; else wrong.push(list[i]);
    if (done === list.length && onDone) onDone(good, list.length, wrong, $('.qsum', el));
  })));
}

/* ---------- ejercicio con números nuevos ---------- */
function ejercicio(el, t, gid, first = true) {
  let V = FIN.ejGen(t, first && !!t.base), shown = 0;
  const draw = () => {
    el.innerHTML = `<div class="lbl">${esc(t.titulo || 'Ahora tú')}</div><div class="en">${FIN.ejFill(t.enun, V, t.fmts)}</div>
      <div class="row"><input type="text" inputmode="decimal" aria-label="Tu respuesta" placeholder="Tu respuesta"><button class="b" data-a="rev" type="button">Revisar</button><span class="res" aria-live="polite"></span></div>
      <div class="btns"><button class="b" data-a="paso" type="button">Ver el primer paso</button><button class="b" data-a="todo" type="button">Ver la solución completa</button><button class="b" data-a="otro" type="button">Otro con números nuevos</button></div>
      <ol class="st" hidden></ol>`;
    const inp = $('input', el), res = $('.res', el), st = $('ol.st', el);
    const rev = () => {
      const r = FIN.ejCheck(t, V, inp.value);
      if (r === null) { res.className = 'res'; res.textContent = 'Escribe un número.'; return }
      res.className = 'res ' + (r ? 'ok' : 'no'); res.textContent = r ? '✓ Correcto' : '✗ Revisa tu cuenta';
      const s = ST.ej[t.id] || { n: 0, ok: 0 }; s.n++; if (r) s.ok++; ST.ej[t.id] = s; ST.g[gid] = ST.g[gid] || {}; save();
    };
    $('[data-a=rev]', el).onclick = rev; inp.onkeydown = (e) => { if (e.key === 'Enter') rev() };
    const paso = (all) => { st.hidden = false; shown = all ? t.pasos.length : Math.min(shown + 1, t.pasos.length); st.innerHTML = t.pasos.slice(0, shown).map((p) => `<li>${FIN.ejFill(p, V, t.fmts)}</li>`).join(''); const b = $('[data-a=paso]', el); b.textContent = shown >= t.pasos.length ? 'Ya están todos los pasos' : 'Siguiente paso'; b.disabled = shown >= t.pasos.length };
    $('[data-a=paso]', el).onclick = () => paso(false); $('[data-a=todo]', el).onclick = () => paso(true);
    $('[data-a=otro]', el).onclick = () => { V = FIN.ejGen(t, false); shown = 0; draw(); $('input', el).focus() };
  };
  draw();
}

/* ---------- pregunta abierta con retroalimentación de Claude ---------- */
let SAMPLE;
async function sampleFn() { if (SAMPLE === undefined) { try { SAMPLE = window.claude && window.claude.use ? await window.claude.use('sample') : null } catch (e) { SAMPLE = null } } return SAMPLE }
function abierta(el, a, gid, idx) {
  const k = 'ab:' + C.id + ':' + gid + ':' + idx; let draft = ''; try { draft = localStorage.getItem(k) || '' } catch (e) { }
  el.innerHTML = `<div class="aq">${a.q}</div><textarea aria-label="Tu respuesta" placeholder="Escribe tu respuesta con tus palabras, con un ejemplo."></textarea>
    <div class="btns"><button class="b pri" data-a="ia" type="button" hidden>Pedir retroalimentación a Claude</button><button class="b" data-a="mod" type="button">Ver la respuesta modelo</button></div><div class="ai" hidden aria-live="polite"></div><div class="ai mod" hidden></div>`;
  const ta = $('textarea', el); ta.value = draft; ta.oninput = () => { try { localStorage.setItem(k, ta.value) } catch (e) { } };
  $('[data-a=mod]', el).onclick = () => { const m = $('.mod', el); m.hidden = !m.hidden; m.innerHTML = '<b>Respuesta modelo.</b> ' + a.a };
  sampleFn().then((s) => { if (s) $('[data-a=ia]', el).hidden = false });
  $('[data-a=ia]', el).onclick = async () => {
    const out = $('.ai:not(.mod)', el), txt = ta.value.trim();
    if (txt.length < 30) { out.hidden = false; out.textContent = 'Escribe al menos dos o tres frases para que la retroalimentación sirva.'; return }
    const s = await sampleFn(); if (!s) return;
    const btn = $('[data-a=ia]', el); btn.disabled = true; out.hidden = false; out.textContent = 'Claude está leyendo tu respuesta…';
    const partes = (DATA[gid]?.partes || []).map((p) => p.id + ': ' + strip(p.t)).join('; ');
    const prompt = `Eres tutor de un curso de maestría (${C.titulo}). Califica la respuesta de un estudiante a una pregunta abierta, comparándola con la respuesta modelo. Escribe en español, de «tú», breve y concreto. No inventes datos que no estén en la respuesta modelo.
Pregunta: ${strip(a.q)}
Respuesta modelo: ${strip(a.a)}
Partes de la guía: ${partes}
Respuesta del estudiante: """${txt}"""
Devuelve solo JSON: {"puntaje":0-3 (3 = completa y correcta, 2 = correcta con un vacío, 1 = idea parcial o un error importante, 0 = no responde la pregunta), "bien":["lo que está bien, máximo 3"], "falta":["lo que falta, máximo 3"], "errores":["errores conceptuales, máximo 2"], "volver":"id de la parte a repasar o vacío", "consejo":"una frase"}`;
    try {
      const r = await s.json(prompt, { modelTier: 'default' });
      const li = (xs) => (xs || []).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('');
      const p = Math.max(0, Math.min(3, +r.puntaje || 0));
      const parte = (DATA[gid]?.partes || []).find((x) => x.id === r.volver);
      out.innerHTML = `<div class="pts">${p} de 3</div>` + (li(r.bien) ? `<b>Bien</b><ul>${li(r.bien)}</ul>` : '') + (li(r.falta) ? `<b>Te faltó</b><ul>${li(r.falta)}</ul>` : '') + (li(r.errores) ? `<b>Revisa</b><ul>${li(r.errores)}</ul>` : '') + (r.consejo ? `<p>${esc(r.consejo)}</p>` : '') + (parte ? `<p><a href="#${gid}-${parte.id}">Volver a la parte: ${esc(strip(parte.t))}</a></p>` : '');
      ST.ab = ST.ab || {}; ST.ab[gid + ':' + idx] = p; save();
    } catch (e) {
      out.textContent = e && e.code === 'rate_limited' ? 'Claude está ocupado. Intenta de nuevo en un minuto.' : e && e.code === 'not_granted' ? 'Esta vista no permite consultar a Claude. Usa la respuesta modelo.' : 'No se pudo obtener la retroalimentación. Usa la respuesta modelo.';
      if (e && e.code === 'not_granted') btn.hidden = true;
    }
    btn.disabled = false;
  };
}

/* ---------- gráfico de líneas simple (SVG a tamaño real) ---------- */
function lineChart(fig, series, o = {}) {
  let s = $('svg', fig); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ch'); s.setAttribute('role', 'img'); fig.appendChild(s) }
  if (o.label) s.setAttribute('aria-label', o.label);
  const draw = () => {
    const W = fig.clientWidth || 600, H = fig.clientHeight || 260, L = W < 520 ? 52 : 70, R = 14, T = 14, B = 34;
    const xs = series.flatMap((se) => se.pts.map((p) => p[0])), ys = series.flatMap((se) => se.pts.map((p) => p[1])).concat(o.yref != null ? [o.yref] : []);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); if (y1 === y0) { y1 += 1; y0 -= 1 } const pad = (y1 - y0) * .08; y0 -= pad; y1 += pad;
    const X = (x) => L + (x - x0) / (x1 - x0 || 1) * (W - L - R), Y = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
    const nice = (a, b, n) => { const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p, st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out = []; for (let v = Math.ceil(a / st) * st; v <= b + st * 1e-9; v += st) out.push(+v.toFixed(10)); return out };
    const css = getComputedStyle(document.documentElement), col = (v) => css.getPropertyValue(v).trim();
    let h = nice(y0, y1, 4).map((y) => `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="${col('--linea')}"/><text x="${L - 6}" y="${Y(y) + 4}" text-anchor="end" font-size="12" fill="${col('--gris')}">${esc(o.fy ? o.fy(y) : FIN.num(y, 1))}</text>`).join('');
    const xt = nice(x0, x1, W < 520 ? 3 : 5);
    h += xt.map((x, i) => `<text x="${X(x)}" y="${H - 12}" text-anchor="${X(x) > W - R - 30 ? 'end' : X(x) < L + 30 ? 'start' : 'middle'}" font-size="12" fill="${col('--gris')}">${esc(o.fx ? o.fx(x) : FIN.num(x, 1))}</text>`).join('');
    if (o.yref != null) h += `<line x1="${L}" x2="${W - R}" y1="${Y(o.yref)}" y2="${Y(o.yref)}" stroke="${col('--gris')}" stroke-dasharray="4 4"/>`;
    const cs = ['--azul', '--ambar', '--verde', '--rojo'];
    series.forEach((se, i) => { h += `<polyline fill="none" stroke="${col(cs[i % 4])}" stroke-width="${se.w || 2.5}" ${se.dash ? 'stroke-dasharray="6 5"' : ''} points="${se.pts.map((p) => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}"/>` });
    (o.dots || []).forEach((d) => { h += `<circle cx="${X(d[0])}" cy="${Y(d[1])}" r="5" fill="${col('--ambar')}" stroke="${col('--surface')}" stroke-width="2"/>` });
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.innerHTML = h;
  };
  draw(); if (!fig._ro) { fig._ro = new ResizeObserver(draw); fig._ro.observe(fig) } else { fig._ro.disconnect(); fig._ro = new ResizeObserver(draw); fig._ro.observe(fig) }
}
const H = { $, $$, esc, lineChart, FIN };

/* ---------- vistas ---------- */
const VIEWS = ['plan', 'guias', 'formulas', 'repaso', 'herramientas', 'mapa'];
const NAMES = { plan: 'Plan', guias: 'Guías', formulas: 'Fórmulas', repaso: 'Repaso', herramientas: 'Herramientas', mapa: 'Mapa' };
$('#tabs').innerHTML = VIEWS.map((v) => `<button type="button" data-v="${v}">${NAMES[v]}</button>`).join('');
$$('#tabs button').forEach((b) => b.onclick = () => { location.hash = b.dataset.v === 'guias' ? (ST.last || READY[0]?.id || 'guias') : b.dataset.v });
function show(v) { VIEWS.forEach((x) => { $('#v-' + x).hidden = x !== v }); $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)) }
let CUR = null;
async function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const m = h.match(/^(u\d+g\d+)(?:-(.+))?$/);
  if (m && GMETA[m[1]]) { show('guias'); await openGuide(m[1], m[2]); return }
  const v = VIEWS.includes(h) ? h : 'plan'; show(v);
  ({ plan: renderPlan, guias: () => openGuide(ST.last || READY[0]?.id), formulas: renderFormulas, repaso: renderRepaso, herramientas: renderTools, mapa: renderMapa })[v]();
  if (v !== 'guias') window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------- Plan ---------- */
let selU = null;
function nextStep() {
  const pend = READY.find((g) => guideState(g.id) !== 'ok');
  return pend;
}
function renderPlan() {
  const tot = Object.keys(GMETA).length, dom = READY.filter((g) => guideState(g.id) === 'ok').length;
  const qs = Object.values(ST.q), resp = qs.reduce((s, r) => s + r.n, 0), ok = qs.filter((r) => r.ok).length;
  $('#pvchips').innerHTML = [`${C.unidades.length} unidades`, `${tot} guías`, `${READY.length} ${READY.length === 1 ? 'disponible' : 'disponibles'}`, ...(C.chips || [])].map((x) => `<span>${esc(x)}</span>`).join('');
  const nx = nextStep(), nerr = ST.e.length;
  $('#pvnext').innerHTML = nx ? `<div class="k">${ST.g[nx.id] ? 'Sigue donde ibas' : 'Tu siguiente paso'}</div><div class="t">${esc(nx.t)}</div><div class="why">Unidad ${nx.u.n} · ${esc(nx.u.t)}. ${esc(nx.q || '')}</div><div class="bt"><button type="button" data-go="${nx.id}">${ST.g[nx.id] ? 'Continuar la guía' : 'Empezar la guía'}</button><button type="button" class="o" data-go="repaso">${nerr ? `Repasar ${nerr} ${nerr === 1 ? 'error' : 'errores'}` : 'Ir al repaso'}</button></div>`
    : `<div class="k">Todo dominado</div><div class="t">Mantén lo aprendido</div><div class="why">Haz un simulacro o repasa lo que la cola te proponga.</div><div class="bt"><button type="button" data-go="repaso">Ir al repaso</button></div>`;
  $$('#pvnext [data-go]').forEach((b) => b.onclick = () => location.hash = b.dataset.go);
  $('#pvband').innerHTML = [[dom, `de ${tot}`, 'Guías dominadas', '8 de 10 o más en la prueba de dominio'], [resp, '', 'Respuestas', 'En guías, repaso y simulacros'], [qs.length ? Math.round(ok / qs.length * 100) + '%' : '—', '', 'Acierto actual', 'Última respuesta de cada pregunta'], [nerr, '', 'En el cuaderno de errores', nerr ? 'Salen cuando las aciertas' : 'Nada pendiente']]
    .map(([b, s, k, d]) => `<div><b>${b}<small> ${s}</small></b><div class="k">${k}</div><div class="d">${d}</div></div>`).join('');
  if (!selU) selU = (nx ? nx.u : C.unidades[0]).id;
  $('#pvroute').innerHTML = C.unidades.map((u) => {
    const segs = u.guias.map((g) => `<i class="${g.lista ? (guideState(g.id) === 'ok' ? 'ok' : guideState(g.id) === 'go' ? 'go' : '') : ''}"></i>`).join('');
    const nl = u.guias.filter((g) => g.lista).length;
    return `<button type="button" data-u="${u.id}" class="${u.id === selU ? 'sel' : ''}" aria-pressed="${u.id === selU}"><span class="n">Unidad ${u.n}</span><span class="t">${esc(u.t)}</span><span class="segs">${segs}</span><span class="m">${u.guias.length} guías · ${nl ? nl + (nl > 1 ? ' disponibles' : ' disponible') : 'próximamente'}</span></button>`;
  }).join('');
  $$('#pvroute button').forEach((b) => b.onclick = () => { selU = b.dataset.u; renderPlan() });
  const u = C.unidades.find((x) => x.id === selU);
  $('#pvpanel').innerHTML = `<h3>Unidad ${u.n} · ${esc(u.t)}</h3><p class="small">${esc(u.fuente || '')}${u.ref ? ' · ' + esc(u.ref) : ''}</p><ul class="gcards">` + u.guias.map((g) => {
    const st = g.lista ? guideState(g.id) : 'off', s = ST.g[g.id] || {};
    const pill = !g.lista ? '<span class="pill no">Próximamente</span>' : st === 'ok' ? '<span class="pill ok">Dominada</span>' : st === 'go' ? '<span class="pill go">En curso</span>' : '<span class="pill no">Sin empezar</span>';
    return `<li class="gcard ${g.lista ? (st === 'ok' ? 'ok' : '') : 'off'}"><div style="display:flex;justify-content:space-between;gap:8px"><span class="gn">Guía ${g.n}</span>${pill}</div><h4>${esc(g.t)}</h4><p class="q">${esc(g.q || '')}</p><span class="gbar"><i style="width:${s.best ? s.best * 10 : 0}%"></i></span><span class="small">${s.best != null ? `Mejor prueba de dominio: ${s.best} de 10` : g.lista ? 'Prueba de dominio sin hacer' : esc((g.temas || []).join(' · '))}</span>${g.lista ? `<button class="b ${st === 'no' ? 'pri' : ''}" type="button" data-go="${g.id}">${st === 'no' ? 'Empezar' : 'Abrir'}</button>` : ''}</li>`;
  }).join('') + '</ul>';
  $$('#pvpanel [data-go]').forEach((b) => b.onclick = () => location.hash = b.dataset.go);
}

/* ---------- Guías ---------- */
function guideIndex(gid) {
  const idx = $('#gindex'), parts = $$('#gbody h2[id]');
  let h = '';
  C.unidades.forEach((u) => {
    h += `<div class="grp">Unidad ${u.n} · ${esc(u.t)}</div>`;
    u.guias.forEach((g) => {
      h += `<button type="button" data-g="${g.id}" ${g.lista ? '' : 'disabled'} class="${g.id === gid ? 'on' : ''}">${g.n}. ${esc(g.t)}</button>`;
      if (g.id === gid) h += '<div class="sub">' + parts.map((p) => `<button type="button" data-s="${p.id}">${esc(p.dataset.nav || p.textContent)}</button>`).join('') + '</div>';
    });
  });
  idx.innerHTML = h;
  $$('[data-g]', idx).forEach((b) => b.onclick = () => location.hash = b.dataset.g);
  $$('[data-s]', idx).forEach((b) => b.onclick = () => { location.hash = b.dataset.s });
  const sel = $('#gsel'); sel.innerHTML = READY.map((g) => `<option value="${g.id}" ${g.id === gid ? 'selected' : ''}>U${g.u.n}·G${g.n} ${esc(g.t)}</option>`).join('');
  sel.onchange = () => location.hash = sel.value;
  const sec = $('#gsec'); sec.innerHTML = parts.map((p) => `<option value="${p.id}">${esc(p.dataset.nav || p.textContent)}</option>`).join('');
  sec.onchange = () => location.hash = sec.value;
  if (window._spy) window._spy.disconnect();
  window._spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { $$('.sub button', idx).forEach((b) => b.classList.toggle('on', b.dataset.s === e.target.id)); sec.value = e.target.id } }), { rootMargin: '-20% 0px -70% 0px' });
  parts.forEach((p) => window._spy.observe(p));
}
async function openGuide(gid, sec) {
  if (!gid || !GMETA[gid] || !GMETA[gid].lista) { $('#gbody').innerHTML = '<div class="empty">Esta guía todavía no está disponible.</div>'; return }
  if (CUR !== gid) {
    $('#gbody').innerHTML = '<p class="small">Cargando la guía…</p>';
    const [html, d] = await Promise.all([fetch('guias/' + gid + '.html').then((r) => r.text()), data(gid)]);
    await loadJS(gid);
    $('#gbody').innerHTML = html; CUR = gid; ST.last = gid; ST.g[gid] = ST.g[gid] || {}; save();
    wire(gid, d); guideIndex(gid);
  }
  const target = sec ? document.getElementById(gid + '-' + sec) || document.getElementById(sec) : null;
  if (target) target.scrollIntoView(); else if (!sec) window.scrollTo(0, 0);
}
function wire(gid, d) {
  const B = d.banco, body = $('#gbody');
  $$('[data-q]', body).forEach((el) => {
    const k = el.dataset.q;
    if (k === 'cal') quiz(el, B.cal, 'cal', gid);
    else if (k === 'pre') quiz(el, B.pre, 'pre', gid, 'guia', () => renderPrerev(gid));
    else if (k.startsWith('comp:')) { const p = k.slice(5); quiz(el, B.comp[p], 'comp-' + p, gid, 'guia', (g, n, w, sum) => { sum.innerHTML = g === n ? `<div class="box verde"><p><b>${g} de ${n}.</b> Pasa a la siguiente parte.</p></div>` : `<div class="box ambar"><p><b>${g} de ${n}.</b> Vuelve al desarrollo de esta parte y rehaz el ejemplo antes de seguir.</p></div>` }) }
    else if (k === 'pc') quiz(el, B.pc, 'pc', gid, 'guia', (g, n, w, sum) => { const ps = [...new Set(w.map((q) => q.p).filter(Boolean))]; sum.innerHTML = `<div class="score">${g} de ${n}</div>` + (g >= 3 ? '<p>Vas bien: sigue con la segunda mitad.</p>' : `<p>Antes de seguir, repasa ${ps.map((p) => `<a href="#${gid}-${p}">la parte ${p.slice(1)}</a>`).join(' y ')}.</p>`) });
    else if (k === 'dom') quiz(el, B.dom, 'dom', gid, 'guia', (g, n, w, sum) => {
      const s = ST.g[gid]; s.best = Math.max(s.best || 0, g); s.last = g; s.tries = (s.tries || 0) + 1; save();
      const ps = [...new Set(w.map((q) => q.p).filter(Boolean))].sort();
      sum.innerHTML = `<div class="score">${g} de ${n}</div>` + (g >= 8 ? `<div class="box verde"><div class="lbl">Guía dominada</div><p>Pasa a la siguiente guía. Lo que fallaste quedó en el cuaderno de errores y la cola de repaso te lo traerá de vuelta. Antes de irte, haz «Explícamelo».</p></div>` : g >= 6 ? `<div class="box ambar"><div class="lbl">Casi</div><p>Repasa solo ${ps.map((p) => `<a href="#${gid}-${p}">la parte ${p.slice(1)}</a>`).join(', ')}, rehaz sus «Ahora tú» con números nuevos y repite la prueba otro día, no hoy.</p></div>` : `<div class="box rojo"><div class="lbl">Todavía no</div><p>Vuelve a hacer completas ${ps.map((p) => `<a href="#${gid}-${p}">la parte ${p.slice(1)}</a>`).join(', ')}, empezando por el intento, y haz otra vez el punto de control antes de repetir la prueba otro día.</p></div>`);
    });
  });
  $$('[data-e]', body).forEach((el) => { const t = d.ejercicios.find((x) => x.id === el.dataset.e); if (t) ejercicio(el, t, gid) });
  $$('[data-a]', body).forEach((el) => { const i = el.dataset.a; if (i === 'x') { if (d.banco.explica) abierta(el, d.banco.explica, gid, 'x') } else if (d.banco.abiertas[+i]) abierta(el, d.banco.abiertas[+i], gid, +i) });
  $$('[data-lab]', body).forEach((el) => { const f = (window.LABS[gid] || {})[el.dataset.lab]; if (f) { try { f(el, H) } catch (e) { el.insertAdjacentHTML('beforeend', '<p class="small">Este laboratorio no pudo cargar.</p>'); console.error(e) } } });
  renderPrerev(gid);
}
function renderPrerev(gid) {
  const d = DATA[gid];
  $$('#gbody [data-pre]').forEach((el) => {
    const i = +el.dataset.pre, q = d.banco.pre[i], r = ST.q[`${gid}:pre:${i}`];
    el.innerHTML = `<div class="lbl">Vuelve a tu pre-pregunta</div><p><b>${q.q}</b></p>` + (r ? `<p>Antes de empezar ${r.nls ? 'marcaste «No lo sé»' : r.ok ? 'acertaste' : 'no acertaste'}. ${q.w || ''}</p>` : `<p class="small">No la respondiste al empezar. ${q.w || ''}</p>`);
  });
}

/* ---------- Fórmulas ---------- */
async function renderFormulas() {
  const all = await allData(), q = $('#fq'), sel = $('#fg');
  if (!sel.options.length) sel.innerHTML = '<option value="">Todas las guías</option>' + all.map((d) => `<option value="${d.id}">${esc(d.corto)}</option>`).join('');
  const draw = () => {
    const t = q.value.trim().toLowerCase(), g = sel.value;
    const rows = all.filter((d) => !g || d.id === g).flatMap((d) => d.formulas.map((f) => ({ ...f, d }))).filter((f) => !t || strip(f.fx + f.que + f.ej).toLowerCase().includes(t));
    $('#flist').innerHTML = rows.length ? `<table class="form"><tr><th>Fórmula</th><th>Qué calcula</th><th>Ejemplo</th><th>Dónde</th></tr>${rows.map((f) => `<tr><td class="fx">${f.fx}</td><td>${f.que}</td><td>${f.ej}</td><td><a href="#${f.d.id}-${f.p}">${esc(f.d.corto)} · ${esc(f.ref)}</a></td></tr>`).join('')}</table>` : '<div class="empty">Ninguna fórmula coincide con la búsqueda.</div>';
  };
  q.oninput = draw; sel.onchange = draw; draw();
}

/* ---------- Repaso ---------- */
let RV = 'cola';
async function renderRepaso() {
  await allData();
  $$('#rvtabs button').forEach((b) => { b.classList.toggle('on', b.dataset.rv === RV); b.onclick = () => { RV = b.dataset.rv; renderRepaso() } });
  const el = $('#rvbody');
  ({ cola: repCola, errores: repErrores, tarjetas: repCards, ejercicios: repEj, simulacro: repSim })[RV](el);
}
function pool(secs = ['cal', 'comp', 'pc', 'dom']) {
  const out = [];
  READY.forEach((g) => {
    const d = DATA[g.id]; if (!d) return; const B = d.banco;
    secs.forEach((s) => {
      if (s === 'comp') Object.entries(B.comp).forEach(([p, l]) => l.forEach((q, i) => out.push({ ...q, p: q.p || p, gid: g.id, sec: 'comp-' + p, i, qid: `${g.id}:comp-${p}:${i}` })));
      else (B[s] || []).forEach((q, i) => out.push({ ...q, gid: g.id, sec: s, i, qid: `${g.id}:${s}:${i}` }));
    });
  });
  return out;
}
const cardsAll = () => READY.flatMap((g) => (DATA[g.id]?.banco.tarjetas || []).map((c, i) => ({ f: c[0], b: c[1], gid: g.id, cid: g.id + ':' + i })));
function interleave(items, n) {
  const by = {}; items.forEach((x) => (by[x.gid] = by[x.gid] || []).push(x));
  const keys = Object.keys(by), out = []; let k = 0;
  while (out.length < n && keys.some((g) => by[g].length)) { const g = keys[k++ % keys.length]; if (by[g].length) out.push(by[g].shift()) }
  return out;
}
function repCola(el) {
  const started = (gid) => !!ST.g[gid];
  const pending = new Set(ST.e.map((x) => x.id));
  const qs = pool().map((q) => { const r = ST.q[q.qid]; let s = 0; if (pending.has(q.qid)) s = 5; else if (r && r.ok === false) s = 4; else if (!r && started(q.gid)) s = 2; else if (r && r.ok && r.n === 1 && r.f) s = 3; else if (r && r.ok && r.n < 3) s = 1; return { ...q, kind: 'q', s: s + Math.random() * .5 } }).filter((q) => q.s >= 1);
  const cs = cardsAll().map((c) => { const b = ST.c[c.cid]; let s = b == null ? (started(c.gid) ? 2 : 0) : b <= 1 ? 4 : b === 2 ? 2.5 : b === 3 ? 1 : 0; return { ...c, kind: 'c', s: s + Math.random() * .5 } }).filter((c) => c.s >= 1);
  const items = interleave([...qs, ...cs].sort((a, b) => b.s - a.s), 12);
  if (!items.length) { el.innerHTML = '<div class="empty">Todavía no hay nada que repasar. Empieza una guía: lo que respondas y las tarjetas de las guías que abras alimentan esta cola.</div>'; return }
  el.innerHTML = `<p class="small">Doce piezas mezcladas de tus guías, primero lo que fallaste, después lo que no has visto y lo que te cuesta. No hay fechas: vuelve cuando quieras y la cola se reordena.</p>` +
    items.map((x, j) => x.kind === 'q' ? `<div class="it" data-j="${j}"></div>` : `<div class="card" data-j="${j}" tabindex="0" role="button" aria-label="Tarjeta: toca para voltear"><div class="small">${esc(GMETA[x.gid].t)}</div><div class="cf">${x.f}</div><div class="cb">${x.b}<div class="btns"><button class="b" data-r="1" type="button">La sabía</button><button class="b" data-r="0" type="button">Repasar</button></div></div></div>`).join('') + '<div class="btns"><button class="b pri" id="colaotra" type="button">Otra tanda</button></div>';
  items.forEach((x, j) => {
    const it = $(`[data-j="${j}"]`, el);
    if (x.kind === 'q') { it.innerHTML = qHTML(x, x.qid, `${esc(GMETA[x.gid].t)} · <a href="#${x.gid}-${x.p || 'p1'}">ir a la parte</a>`, 'repaso'); const box = $('.qz', it); $$('.opt', box).forEach((b) => b.onclick = () => answer(box, x, +b.dataset.k, 'repaso', x.gid)) }
    else cardWire(it, x);
  });
  $('#colaotra').onclick = () => repCola(el);
}
function cardWire(it, x, after) {
  it.onclick = (e) => { if (!e.target.closest('button')) it.classList.toggle('flip') };
  it.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); it.classList.toggle('flip') } };
  $$('[data-r]', it).forEach((b) => b.onclick = () => { const cur = ST.c[x.cid] || 1; ST.c[x.cid] = b.dataset.r === '1' ? Math.min(cur + 1, 5) : 1; ST.g[x.gid] = ST.g[x.gid] || {}; save(); $$('[data-r]', it).forEach((y) => y.disabled = true); b.classList.add('on'); after && after() });
}
function repErrores(el) {
  const list = [...ST.e].reverse().map((e) => ({ ...e, q: qById(e.id) })).filter((e) => e.q);
  if (!list.length) { el.innerHTML = '<div class="empty">Tu cuaderno está vacío. Cada pregunta que falles en una guía, el repaso o un simulacro aparece aquí, y sale cuando la aciertes.</div>'; return }
  el.innerHTML = `<p class="small">${list.length} ${list.length === 1 ? 'pregunta' : 'preguntas'} por resolver. Respóndela otra vez: si aciertas, sale del cuaderno.</p>` + list.map((e, j) => `<div class="err" data-j="${j}"><div class="meta">${esc(GMETA[e.g].t)} · <a href="#${e.g}-${e.q.p || 'p1'}">volver a la parte</a> · <button class="b" data-x="${j}" type="button" style="min-height:30px;padding:2px 10px">Quitar</button></div><div class="slot"></div></div>`).join('');
  list.forEach((e, j) => {
    const slot = $(`[data-j="${j}"] .slot`, el); slot.innerHTML = qHTML(e.q, e.id, '', 'repaso');
    const box = $('.qz', slot); $$('.opt', box).forEach((b) => b.onclick = () => answer(box, e.q, +b.dataset.k, 'repaso', e.g));
    $(`[data-x="${j}"]`, el).onclick = () => { ST.e = ST.e.filter((x) => x.id !== e.id); save(); repErrores(el) };
  });
}
let CF = { g: '', only: false, i: 0, list: [] };
function repCards(el) {
  const all = cardsAll();
  el.innerHTML = `<div class="fbar"><select id="cg" aria-label="Filtrar tarjetas por guía"><option value="">Todas las guías</option>${READY.map((g) => `<option value="${g.id}" ${CF.g === g.id ? 'selected' : ''}>${esc(g.t)}</option>`).join('')}</select><button class="b ${CF.only ? 'on' : ''}" id="conly" type="button">Solo las de repasar</button><button class="b" id="cshuf" type="button">Barajar</button></div><div id="cslot"></div><div class="btns"><button class="b" id="cprev" type="button">← Anterior</button><button class="b" id="cnext" type="button">Siguiente →</button></div><p class="small" id="cstat"></p><details><summary>Exportar a Anki</summary><p class="small">Copia el bloque e impórtalo en Anki (separado por tabulaciones).</p><textarea readonly aria-label="Tarjetas para Anki" style="min-height:180px">${esc(all.map((c) => strip(c.f) + '\t' + strip(c.b)).join('\n'))}</textarea></details>`;
  const build = () => { CF.list = all.filter((c) => (!CF.g || c.gid === CF.g) && (!CF.only || (ST.c[c.cid] || 1) <= 2)); CF.i = Math.min(CF.i, Math.max(CF.list.length - 1, 0)) };
  const draw = () => {
    const c = CF.list[CF.i], slot = $('#cslot', el);
    if (!c) { slot.innerHTML = '<div class="empty">No hay tarjetas con ese filtro.</div>'; $('#cstat', el).textContent = ''; return }
    slot.innerHTML = `<div class="card" tabindex="0" role="button" aria-label="Tarjeta: toca para voltear"><div class="small">${esc(GMETA[c.gid].t)}</div><div class="cf">${c.f}</div><div class="cb">${c.b}<div class="btns"><button class="b" data-r="1" type="button">La sabía</button><button class="b" data-r="0" type="button">Repasar</button></div></div></div>`;
    cardWire($('.card', slot), c, () => setTimeout(() => { CF.i = (CF.i + 1) % CF.list.length; draw() }, 350));
    const rep = all.filter((x) => (ST.c[x.cid] || 1) <= 2 && ST.c[x.cid] != null).length;
    $('#cstat', el).textContent = `Tarjeta ${CF.i + 1} de ${CF.list.length} · ${rep} marcadas para repasar`;
  };
  $('#cg', el).onchange = (e) => { CF.g = e.target.value; CF.i = 0; build(); draw() };
  $('#conly', el).onclick = () => { CF.only = !CF.only; repCards(el) };
  $('#cshuf', el).onclick = () => { CF.list.sort(() => Math.random() - .5); CF.i = 0; draw() };
  $('#cprev', el).onclick = () => { if (CF.list.length) { CF.i = (CF.i - 1 + CF.list.length) % CF.list.length; draw() } };
  $('#cnext', el).onclick = () => { if (CF.list.length) { CF.i = (CF.i + 1) % CF.list.length; draw() } };
  build(); draw();
}
function repEj(el) {
  const ts = READY.flatMap((g) => (DATA[g.id]?.ejercicios || []).map((t) => ({ t, gid: g.id })));
  if (!ts.length) { el.innerHTML = '<div class="empty">Las guías disponibles todavía no tienen ejercicios.</div>'; return }
  el.innerHTML = `<p class="small">Ejercicios de cálculo con números nuevos cada vez. Escribe tu respuesta antes de mirar los pasos.</p><div class="ej" id="ejslot"></div><div class="btns"><button class="b pri" id="ejnext" type="button">Otro ejercicio, de otro tema</button></div>`;
  let last = -1;
  const go = () => { let k; do { k = Math.floor(Math.random() * ts.length) } while (ts.length > 1 && k === last); last = k; ejercicio($('#ejslot', el), ts[k].t, ts[k].gid, false); $('#ejslot .lbl', el).insertAdjacentHTML('beforeend', ` · ${esc(GMETA[ts[k].gid].t)}`) };
  $('#ejnext', el).onclick = go; go();
}
let SIM = null;
function repSim(el) {
  if (SIM && SIM.live) return simRun(el);
  const hist = ST.sim.slice(-8).reverse();
  el.innerHTML = `<div class="cfg"><div class="row"><span class="l">Número de preguntas</span>${[10, 20, 30].map((n) => `<button class="b ${n === 20 ? 'on' : ''}" data-n="${n}" type="button">${n}</button>`).join('')}</div>
    <div class="row"><span class="l">Alcance</span><button class="b on" data-u="" type="button">Todo lo disponible</button>${C.unidades.filter((u) => u.guias.some((g) => g.lista)).map((u) => `<button class="b" data-u="${u.id}" type="button">Unidad ${u.n}</button>`).join('')}</div>
    <div class="row"><span class="l">Tiempo</span>${[0, 20, 40].map((m) => `<button class="b ${m === 0 ? 'on' : ''}" data-m="${m}" type="button">${m ? m + ' minutos' : 'Sin límite'}</button>`).join('')}</div>
    <p class="small">Mezcla preguntas de concepto y ejercicios con números nuevos. No verás la solución hasta terminar: así practicas recordar sin pistas.</p><button class="b pri" id="simgo" type="button">Empezar el simulacro</button></div>` +
    (hist.length ? `<h3>Historial</h3><table><tr><th>Fecha</th><th>Alcance</th><th class="r">Resultado</th></tr>${hist.map((h) => `<tr><td>${new Date(h.t).toLocaleDateString('es-CO')}</td><td>${esc(h.a)}</td><td class="r">${h.ok} de ${h.n}</td></tr>`).join('')}</table>` : '');
  const cfg = { n: 20, u: '', m: 0 };
  ['n', 'u', 'm'].forEach((k) => $$(`[data-${k}]`, el).forEach((b) => b.onclick = () => { cfg[k] = k === 'u' ? b.dataset[k] : +b.dataset[k]; $$(`[data-${k}]`, el).forEach((x) => x.classList.toggle('on', x === b)) }));
  $('#simgo', el).onclick = () => {
    const inU = (gid) => !cfg.u || GMETA[gid].u.id === cfg.u;
    const qs = pool(['comp', 'pc', 'dom']).filter((q) => inU(q.gid)).sort(() => Math.random() - .5);
    const ejs = READY.filter((g) => inU(g.id)).flatMap((g) => (DATA[g.id]?.ejercicios || []).map((t) => ({ t, gid: g.id })));
    const nEj = Math.min(Math.round(cfg.n * .3), ejs.length * 2), items = [];
    for (let k = 0; k < nEj; k++) { const e = ejs[k % ejs.length]; items.push({ kind: 'e', ...e, V: FIN.ejGen(e.t, false) }) }
    qs.slice(0, cfg.n - nEj).forEach((q) => items.push({ kind: 'q', ...q }));
    items.sort(() => Math.random() - .5);
    SIM = { live: true, items, ans: {}, t0: Date.now(), m: cfg.m, a: cfg.u ? 'Unidad ' + C.unidades.find((u) => u.id === cfg.u).n : 'Todo lo disponible' };
    simRun(el);
  };
}
function simRun(el) {
  const S = SIM;
  el.innerHTML = `<div class="sim-top"><span class="clock" id="clock"></span><button class="b pri" id="simend" type="button">Terminar y calificar</button></div>` + S.items.map((x, j) => x.kind === 'q'
    ? `<div class="qz" data-j="${j}"><div class="qn">Pregunta ${j + 1} de ${S.items.length}</div><div class="qq">${x.q}</div>${order(x.o.length, x.qid).map((k, i) => `<button class="opt" data-k="${k}" type="button" aria-pressed="false"><span class="l">${LET[i]}</span><span>${x.o[k][0]}</span></button>`).join('')}<div class="fb" hidden></div></div>`
    : `<div class="qz" data-j="${j}"><div class="qn">Pregunta ${j + 1} de ${S.items.length} · cálculo</div><div class="qq">${FIN.ejFill(x.t.enun, x.V, x.t.fmts)}</div><input type="text" inputmode="decimal" aria-label="Tu respuesta" placeholder="Tu respuesta" style="width:220px"><div class="fb" hidden></div></div>`).join('');
  S.items.forEach((x, j) => {
    const box = $(`[data-j="${j}"]`, el);
    if (x.kind === 'q') $$('.opt', box).forEach((b) => { if (S.ans[j] === +b.dataset.k) { b.classList.add('on'); b.style.borderColor = 'var(--azul)' } b.onclick = () => { S.ans[j] = +b.dataset.k; $$('.opt', box).forEach((y) => { y.style.borderColor = ''; y.setAttribute('aria-pressed', 'false') }); b.style.borderColor = 'var(--azul)'; b.setAttribute('aria-pressed', 'true') } });
    else { const i = $('input', box); i.value = S.ans[j] || ''; i.oninput = () => S.ans[j] = i.value }
  });
  const tick = () => { const c = $('#clock'); if (!c || !SIM || !SIM.live) return clearInterval(S.timer); const s = Math.floor((Date.now() - S.t0) / 1000); if (S.m) { const left = S.m * 60 - s; if (left <= 0) { finish(); return } c.textContent = `Te quedan ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` } else c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
  clearInterval(S.timer); S.timer = setInterval(tick, 1000); tick();
  const finish = () => {
    clearInterval(S.timer); S.live = false; let ok = 0; const byU = {};
    S.items.forEach((x, j) => {
      const box = $(`[data-j="${j}"]`, el), fb = $('.fb', box), u = GMETA[x.gid].u; byU[u.id] = byU[u.id] || { n: 0, ok: 0, t: u.t, nn: u.n }; byU[u.id].n++;
      let good;
      if (x.kind === 'q') {
        const k = S.ans[j], ci = x.o.findIndex((o) => o[1]); good = k === ci;
        $$('.opt', box).forEach((b) => { b.disabled = true; b.style.borderColor = ''; const kk = +b.dataset.k; b.classList.add(kk === ci ? 'ok' : kk === k ? 'no' : 'dim') });
        fb.innerHTML = `<span class="se">Solución explicada</span><span class="v ${good ? 'ok' : 'no'}">${good ? 'Correcto.' : k == null ? 'Sin responder.' : 'No es esa.'}</span> ${why(x.o[ci][2])} <a href="#${x.gid}-${x.p || 'p1'}">Ir a la parte</a>`;
        record(x.qid, x.gid, good, x);
      } else {
        good = !!FIN.ejCheck(x.t, x.V, S.ans[j] || '');
        fb.innerHTML = `<span class="se">Solución explicada</span><span class="v ${good ? 'ok' : 'no'}">${good ? 'Correcto.' : 'No es esa.'}</span> La respuesta es <b>${FIN.fmt(x.V[x.t.resp], x.t.fmt)}</b>.<ol>${x.t.pasos.map((p) => `<li>${FIN.ejFill(p, x.V, x.t.fmts)}</li>`).join('')}</ol>`;
        const s = ST.ej[x.t.id] || { n: 0, ok: 0 }; s.n++; if (good) s.ok++; ST.ej[x.t.id] = s;
      }
      fb.hidden = false; if (good) { ok++; byU[u.id].ok++ }
    });
    ST.sim.push({ t: Date.now(), n: S.items.length, ok, a: S.a }); save();
    $('.sim-top', el).outerHTML = `<div class="box ${ok / S.items.length >= .8 ? 'verde' : ok / S.items.length >= .6 ? 'ambar' : 'rojo'}"><div class="score">${ok} de ${S.items.length}</div><div class="res-u">${Object.values(byU).map((b) => `<div><span>Unidad ${b.nn}</span><span class="m"><i style="width:${b.ok / b.n * 100}%"></i></span><span>${b.ok}/${b.n}</span></div>`).join('')}</div><p>Lo que fallaste quedó en el cuaderno de errores. Revisa cada solución abajo.</p><button class="b" id="simnew" type="button">Nuevo simulacro</button></div>`;
    $('#simnew', el).onclick = () => { SIM = null; repSim(el) };
    window.scrollTo(0, el.offsetTop - 60);
  };
  $('#simend', el).onclick = finish;
}

/* ---------- Herramientas ---------- */
const TOOLS = {
  bono: { t: 'Valorador de bonos', d: 'Precio, duración, convexidad y DV01 de un bono de cupón fijo.', u: 'u5',
    f: [['vn', 'Valor nominal', 10000000, 'num'], ['c', 'Cupón anual (%)', 8, 'num'], ['n', 'Años al vencimiento', 3, 'num'], ['m', 'Pagos al año', 1, 'sel', [1, 2, 4, 12]], ['y', 'TIR de mercado (% E.A.)', 9, 'num']],
    run(v, out, fig) {
      const c = v.c / 100, y = v.y / 100, P = FIN.precio(v.vn, c, v.n, y, v.m), D = FIN.dmac(v.vn, c, v.n, y, v.m), Dm = D / (1 + y), K = FIN.conv(v.vn, c, v.n, y, v.m);
      out.innerHTML = kp([['Precio', FIN.fmt(P, 'cop2'), 1], ['Se negocia', P > v.vn * 1.0000001 ? 'Con prima' : P < v.vn * .9999999 ? 'Con descuento' : 'A la par'], ['Duración de Macaulay', FIN.num(D, 2) + ' años'], ['Duración modificada', FIN.num(Dm, 2)], ['Convexidad', FIN.num(K, 2)], ['DV01', FIN.fmt(P * Dm * 1e-4, 'cop')]]);
      const pts = []; for (let r = Math.max(.005, y - .05); r <= y + .05 + 1e-9; r += .0025) pts.push([r * 100, FIN.precio(v.vn, c, v.n, r, v.m) / v.vn * 100]);
      lineChart(fig, [{ pts }, { pts: pts.map(([r]) => [r, (P - P * Dm * (r / 100 - y)) / v.vn * 100]), dash: 1, w: 1.5 }], { fx: (x) => FIN.num(x, 1) + '%', fy: (x) => FIN.num(x, 0), dots: [[v.y, P / v.vn * 100]], yref: 100, label: 'Precio por cada 100 de nominal frente a la TIR; la línea punteada es la aproximación por duración' });
    } },
  forward: { t: 'Forward de divisas (CIP)', d: 'Forward teórico, puntos y devaluación implícita por paridad cubierta de tasas.', u: 'u6',
    f: [['S', 'Spot (COP por USD)', 4000, 'num'], ['rl', 'Tasa en COP (% E.A.)', 12, 'num'], ['re', 'Tasa en USD (% E.A.)', 5, 'num'], ['d', 'Plazo (días)', 90, 'num']],
    run(v, out) { const F = FIN.fwd(v.S, v.rl / 100, v.re / 100, v.d); out.innerHTML = kp([['Forward teórico', FIN.num(F, 2), 1], ['Puntos forward', FIN.num(F - v.S, 2)], ['Devaluación implícita anual', FIN.fmt(FIN.devImpl(v.S, F, v.d), 'pct2')], ['Diferencial de tasas', FIN.fmt((1 + v.rl / 100) / (1 + v.re / 100) - 1, 'pct2')]]) } },
  opcion: { t: 'Perfil de pago de una opción', d: 'Pago neto al vencimiento, punto de equilibrio y pérdida máxima.', u: 'u6',
    f: [['tipo', 'Tipo', 'call', 'sel', ['call', 'put']], ['lado', 'Posición', 'larga', 'sel', ['larga', 'corta']], ['K', 'Strike', 4100, 'num'], ['pr', 'Prima', 180, 'num']],
    run(v, out, fig) {
      const be = FIN.breakeven(v.tipo, v.K, v.pr), lo = v.K * .85, hi = v.K * 1.15, pts = []; for (let s = lo; s <= hi; s += (hi - lo) / 80) pts.push([s, FIN.payoff(v.tipo, v.lado, v.K, v.pr, s)]);
      const larga = v.lado === 'larga', ilim = (v.tipo === 'call') !== false;
      out.innerHTML = kp([['Punto de equilibrio', FIN.num(be, 2), 1], ['Pérdida máxima', larga ? FIN.num(v.pr, 2) : v.tipo === 'call' ? 'Ilimitada' : FIN.num(v.K - v.pr, 2)], ['Ganancia máxima', larga ? (v.tipo === 'call' ? 'Ilimitada' : FIN.num(v.K - v.pr, 2)) : FIN.num(v.pr, 2)]]);
      lineChart(fig, [{ pts }], { fx: (x) => FIN.num(x, 0), fy: (x) => FIN.num(x, 0), yref: 0, dots: [[be, 0]], label: 'Pago neto de la opción al vencimiento según el precio del subyacente' });
    } },
  apal: { t: 'Apalancamiento y llamado al margen', d: 'Rendimiento de una compra apalancada y precio al que llega el llamado al margen.', u: 'u2',
    f: [['P0', 'Precio de compra', 50, 'num'], ['P1', 'Precio final', 54, 'num'], ['mi', 'Margen inicial (%)', 20, 'num'], ['mm', 'Margen de mantenimiento (%)', 9.09, 'num']],
    run(v, out) { const mi = v.mi / 100, mm = v.mm / 100, pc = FIN.margenCall(v.P0, mi, mm); out.innerHTML = kp([['Rendimiento sobre tu capital', FIN.fmt(FIN.retApal(v.P0, v.P1, mi), 'pct2'), 1], ['Apalancamiento', FIN.num(1 / mi, 2) + ' veces'], ['Precio de llamado al margen', FIN.num(pc, 2)], ['Caída que lo activa', FIN.fmt(pc / v.P0 - 1, 'pct2')]]) } },
};
// herramientas de Matemáticas Financieras (Unidad 1)
TOOLS.tasas = { t: 'Conversor de tasas', d: 'Convierte una tasa nominal, periódica, anticipada o continua a sus equivalentes.', u: 'u1',
  f: [['r', 'Tasa (%)', 12, 'num'], ['tipo', 'Cómo está expresada', 'E.A.', 'sel', ['E.A.', 'NAMV', 'NATV', 'NASV', 'NAMA', 'NATA', 'MV', 'TV', 'Continua']]],
  run(v, out) {
    const r = v.r / 100, per = { NAMV: 12, NATV: 4, NASV: 2, NAMA: 12, NATA: 4, MV: 12, TV: 4 }[v.tipo];
    let ea;
    if (v.tipo === 'E.A.') ea = r;
    else if (v.tipo === 'Continua') ea = Math.exp(r) - 1;
    else { const ip = /^NA/.test(v.tipo) ? r / per : r, ant = ['NAMA', 'NATA'].includes(v.tipo); ea = ant && ip >= 1 ? NaN : (1 + (ant ? ip / (1 - ip) : ip)) ** per - 1 }
    if (!(ea > -1) || !isFinite(ea)) { out.innerHTML = '<p class="small">Esa tasa no tiene equivalente: una tasa anticipada debe ser menor que 100% por período.</p>'; return }
    const mv = (1 + ea) ** (1 / 12) - 1, tv = (1 + ea) ** (1 / 4) - 1, ta = tv / (1 + tv);
    out.innerHTML = kp([['Efectiva anual', FIN.fmt(ea, 'pct3'), 1], ['Mes vencido (MV)', FIN.fmt(mv, 'pct3')], ['NAMV', FIN.fmt(mv * 12, 'pct3')], ['NATV', FIN.fmt(tv * 4, 'pct3')], ['NATA', FIN.fmt(ta * 4, 'pct3')], ['Continua anual', FIN.fmt(Math.log(1 + ea), 'pct3')]]);
  } };
TOOLS.anualidad = { t: 'Cuota de una anualidad', d: 'Cuota fija, intereses totales y valor futuro de una serie de pagos iguales.', u: 'u1',
  f: [['va', 'Valor presente', 500000000, 'num'], ['r', 'Tasa (% E.A.)', 12, 'num'], ['n', 'Plazo (años)', 5, 'num'], ['m', 'Pagos al año', 1, 'sel', [1, 2, 4, 12]]],
  run(v, out) {
    const i = (1 + v.r / 100) ** (1 / v.m) - 1, n = Math.round(v.n * v.m);
    if (n < 1) { out.innerHTML = '<p class="small">El plazo debe tener al menos un pago.</p>'; return }
    const c = Math.abs(i) < 1e-12 ? v.va / n : v.va * i / (1 - (1 + i) ** -n);
    out.innerHTML = kp([['Cuota', FIN.fmt(c, 'cop'), 1], ['Tasa por período', FIN.fmt(i, 'pct3')], ['Número de pagos', FIN.num(n, 0)], ['Intereses totales', FIN.fmt(c * n - v.va, 'cop')], ['Valor futuro de las cuotas', FIN.fmt(v.va * (1 + i) ** n, 'cop')]]);
  } };
const TOOLS_ON = C.herramientas || ['bono', 'forward', 'opcion', 'apal'];
const kp = (xs) => '<div class="out">' + xs.map(([k, v, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('') + '</div>';
function renderTools() {
  const el = $('#tools'); if (el.dataset.ok) return; el.dataset.ok = 1;
  const T = Object.entries(TOOLS).filter(([k]) => TOOLS_ON.includes(k));
  el.innerHTML = T.map(([k, t]) => `<div class="tool" data-t="${k}"><h3>${t.t}</h3><p class="small">${t.d} ${t.u ? `Se usa en la unidad ${t.u.slice(1)}.` : ''}</p><div class="ctrls">${t.f.map(([id, l, v, ty, opts]) => `<div class="ctrl"><label for="t-${k}-${id}">${l}</label>${ty === 'sel' ? `<select id="t-${k}-${id}">${opts.map((o) => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input id="t-${k}-${id}" type="number" step="any" value="${v}">`}</div>`).join('')}</div><div class="o"></div>${['bono', 'opcion'].includes(k) ? '<div class="fig"></div>' : ''}</div>`).join('');
  T.forEach(([k, t]) => {
    const box = $(`[data-t="${k}"]`, el);
    const go = () => { const v = {}; t.f.forEach(([id, , , ty]) => { const x = $(`#t-${k}-${id}`, box).value; v[id] = ty === 'sel' && isNaN(+x) ? x : +x }); if (Object.values(v).some((x) => typeof x === 'number' && !isFinite(x))) return; t.run(v, $('.o', box), $('.fig', box)) };
    $$('input,select', box).forEach((i) => i.oninput = go); go();
  });
}

/* ---------- Mapa ---------- */
function renderMapa() {
  const el = $('#mapa'); if (el.dataset.ok) return; el.dataset.ok = 1;
  const U = C.unidades, W = 960, Hh = 430, pos = {}; U.forEach((u, i) => { pos[u.id] = [130 + (i % 3) * 350, 100 + Math.floor(i / 3) * 230] });
  const css = getComputedStyle(document.documentElement), col = (v) => css.getPropertyValue(v).trim();
  let s = '';
  (C.mapa || []).forEach((m, i) => { const a = pos[GMETA[m.de]?.u.id || m.de], b = pos[GMETA[m.a]?.u.id || m.a]; if (!a || !b || a === b) return; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 40 - (i % 3) * 18; s += `<path d="M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}" fill="none" stroke="${col('--ambar')}" stroke-width="2" opacity=".75"/>` });
  U.forEach((u) => { const [x, y] = pos[u.id], ok = u.guias.filter((g) => g.lista && guideState(g.id) === 'ok').length; s += `<g><rect x="${x - 115}" y="${y - 46}" width="230" height="92" rx="4" fill="${col('--surface')}" stroke="${col('--azul')}" stroke-width="2"/><text x="${x}" y="${y - 16}" text-anchor="middle" font-size="13" font-weight="bold" fill="${col('--ambar')}">Unidad ${u.n}</text><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="15" fill="${col('--azul')}">${esc(u.corto || u.t)}</text><text x="${x}" y="${y + 28}" text-anchor="middle" font-size="12" fill="${col('--gris')}">${ok} de ${u.guias.length} guías dominadas</text></g>` });
  el.innerHTML = `<svg class="mapsvg" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Mapa de las unidades del curso y sus conexiones">${s}</svg><h2>Las conexiones</h2><p class="small">Ideas que se repiten entre unidades. Reconocerlas es lo que te deja resolver preguntas que mezclan temas.</p><ul class="conn">${(C.mapa || []).map((m) => `<li><b>${esc(m.t)}</b><br>${esc(m.por)}<br><span class="small">${[m.de, m.a].map((g) => GMETA[g] ? (GMETA[g].lista ? `<a href="#${g}">${esc(GMETA[g].t)}</a>` : esc(GMETA[g].t)) : '').join(' → ')}</span></li>`).join('')}</ul>`;
}

/* ---------- tema y arranque ---------- */
const TH = 'plan:tema';
const setTheme = (t) => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; $('#theme').textContent = (t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark' ? 'Modo claro' : 'Modo oscuro' };
try { setTheme(localStorage.getItem(TH)) } catch (e) { setTheme(null) }
$('#theme').onclick = () => { const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark'); const t = dark ? 'light' : 'dark'; try { localStorage.setItem(TH, t) } catch (e) { } setTheme(t); ['#tools', '#mapa'].forEach((s) => { delete $(s).dataset.ok }); route() };
setSync('local');
route();
}
