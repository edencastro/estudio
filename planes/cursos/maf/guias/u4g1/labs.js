/* Laboratorios de la Guía U4·G1 · Derivadas y óptimos. Datos: MSFT, JPM y CVX (Caso 4, Datos 2026-2), con μ = exp(media × 252) − 1, Σ = covarianza × 252 y r_f = 4%. */
window.LABS = window.LABS || {};
window.LABS.u4g1 = (() => {
  const D = {"mu": [0.148674, 0.349134, 0.102545], "S": [[0.075266, 0.016843, 0.007213], [0.016843, 0.055882, 0.018873], [0.007213, 0.018873, 0.057488]], "etamax": 2.1563}, MU = D.mu, S = D.S, RF = 0.04, N = ['MSFT', 'JPM', 'CVX'];
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const show = (H, i) => { const x = +i.value, f = i.dataset.f, F = H.FIN; return f === 'pct0' ? F.num(x, 0) + '%' : f === 'r' ? F.num(x, 2) : f === 'n0' ? F.num(x, 0) : f === 'pp' ? (x > 0 ? '+' : '') + F.num(x, 0) + ' pp' : i.value };
  const bind = (el, H, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { if (o) o.textContent = show(H, i); go() }; if (o) o.textContent = show(H, i) }); go() };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const mv = (A, x) => A.map((r) => r.reduce((s, a, j) => s + a * x[j], 0));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const solve3 = (A, b) => { const M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;[M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k] } } return M.map((r, i) => r[3] / r[i]) };
  const bars = (vals, labels, fmt) => '<div style="display:grid;grid-template-columns:5em 1fr 4em;gap:6px 8px;align-items:center;font-size:.92em">' + vals.map((x, i) => `<div>${labels[i]}</div><div><span style="display:block;height:14px;width:${Math.max(0, Math.min(100, x * 100))}%;background:var(--azul)"></span></div><div style="text-align:right">${fmt(x)}</div>`).join('') + '</div>';
  return {
    marginal(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Quién aporta el riesgo</div><div class="pred"><b>Predice antes de mover:</b> si pones 60% en CVX, ¿su contribución al riesgo será mayor o menor que 60%?</div>
        <div class="ctrls">${sl('mg-1', 'Peso en MSFT', 0, 100, 1, 33, 'pct0')}${sl('mg-2', 'Peso en JPM', 0, 100, 1, 33, 'pct0')}</div><div class="o"></div><div class="fig"></div><p class="small">CVX completa el presupuesto. Barras: contribución de cada acción al riesgo, w<sub>i</sub>(Σw)<sub>i</sub>/σ<sub>p</sub>², que suman 100%.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const w = [v(el, 'mg-1') / 100, v(el, 'mg-2') / 100]; w.push(1 - w[0] - w[1]);
        if (w[2] < -1e-9) { H.$('.o', el).innerHTML = ''; H.$('.fig', el).innerHTML = ''; H.$('.verdict', el).innerHTML = 'Los pesos de MSFT y JPM pasan de 100%: baja alguno para que CVX no quede negativo.'; return }
        const Sw = mv(S, w), vp = dot(w, Sw), sp = Math.sqrt(vp), rc = w.map((x, i) => x * Sw[i] / vp), mc = Sw.map((x) => x / sp);
        H.$('.o', el).innerHTML = kp([['Volatilidad', F.fmt(sp, 'pct2'), 1], ...N.map((n, i) => ['Riesgo marginal ' + n, F.fmt(mc[i], 'pct1')])]);
        H.$('.fig', el).innerHTML = bars(rc, N, (x) => F.fmt(x, 'pct1'));
        const im = rc.map((x, i) => x - w[i]).reduce((b, x, i, a) => (x > a[b] ? i : b), 0);
        H.$('.verdict', el).innerHTML = `${N[im]} aporta ${F.fmt(rc[im], 'pct1')} del riesgo con ${F.fmt(w[im], 'pct0')} del peso: es la que más pesa en riesgo frente a su peso, porque su riesgo marginal (${F.fmt(mc[im], 'pct1')}) supera la volatilidad de la cartera (${F.fmt(sp, 'pct1')}). Mover peso del activo con mayor riesgo marginal al de menor baja la volatilidad.`;
      });
    },
    taylor(el, H) {
      const F = H.FIN, w0 = [1 / 3, 1 / 3, 1 / 3], g = mv(S, w0).map((x) => 2 * x), v0 = dot(w0, mv(S, w0)), cq = S[0][0] + S[2][2] - 2 * S[0][2];
      el.innerHTML = `<div class="lbl">Laboratorio · Lineal frente a cuadrático</div><div class="pred"><b>Predice antes de mover:</b> si pasas 20 puntos de MSFT a CVX, ¿la aproximación lineal sobrestima o subestima la baja de la varianza?</div>
        <div class="ctrls">${sl('ty-d', 'Puntos pasados de MSFT a CVX', -30, 30, 1, 2, 'pp')}</div><div class="o"></div><div class="fig"></div><p class="small">Desde pesos iguales. Línea recta: aproximación lineal con el gradiente 2Σw. Curva: varianza real (que coincide con Taylor de segundo orden). Varianza en unidades de 10⁻⁴.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const d = v(el, 'ty-d') / 100, li = (x) => x * (g[2] - g[0]), re = (x) => x * (g[2] - g[0]) + x * x * cq, pa = [], pb = [];
        for (let x = -0.3; x <= 0.3001; x += 0.01) { pa.push([x * 100, (v0 + li(x)) * 1e4]); pb.push([x * 100, (v0 + re(x)) * 1e4]) }
        H.$('.o', el).innerHTML = kp([['Cambio real (×10⁻⁴)', F.num(re(d) * 1e4, 2), 1], ['Término lineal', F.num(li(d) * 1e4, 2)], ['Término de la Hessiana', F.num(d * d * cq * 1e4, 2)], ['Volatilidad nueva', F.fmt(Math.sqrt(v0 + re(d)), 'pct2')]]);
        H.lineChart(H.$('.fig', el), [{ pts: pa }, { pts: pb, w: 2.5 }], { fx: (x) => F.num(x, 0) + ' pp', fy: (x) => F.num(x, 0), dots: [[d * 100, (v0 + re(d)) * 1e4]], label: 'Varianza real y aproximación lineal según los puntos pasados de MSFT a CVX' });
        H.$('.verdict', el).innerHTML = Math.abs(d) < 0.005 ? 'Sin cambio no hay nada que aproximar.' : `El término lineal predice ${F.num(li(d) * 1e4, 2)} y la Hessiana agrega ${F.num(d * d * cq * 1e4, 2)} (siempre positivo, porque la varianza es convexa). ${Math.abs(d) >= 0.1 ? 'Con un cambio tan grande, el término lineal solo se equivoca mucho.' : 'Con cambios chicos, el término lineal ya da casi todo.'} La varianza mínima en esta dirección está cerca de ${F.num(-(g[2] - g[0]) / (2 * cq) * 100, 0)} puntos.`;
      });
    },
    convexidad(el, H) {
      const F = H.FIN, a = [1, 0, 0], b = [0, 0, 1];
      el.innerHTML = `<div class="lbl">Laboratorio · La cuerda queda por encima</div><div class="pred"><b>Predice antes de mover:</b> un portafolio mitad MSFT y mitad CVX, ¿tiene más o menos varianza que el promedio de sus varianzas?</div>
        <div class="ctrls">${sl('cx-t', 'Peso en CVX (el resto en MSFT)', 0, 100, 1, 50, 'pct0')}</div><div class="o"></div><div class="fig"></div><p class="small">Curva: varianza del portafolio con (1 − t) en MSFT y t en CVX. Recta: la cuerda entre los extremos. Que la curva quede bajo la cuerda es la definición de convexidad. Varianza en unidades de 10⁻⁴.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const t = v(el, 'cx-t') / 100, f = (s) => { const w = [1 - s, 0, s]; return dot(w, mv(S, w)) }, ch = (s) => (1 - s) * f(0) + s * f(1), pa = [], pb = [];
        for (let s = 0; s <= 1.0001; s += 0.02) { pa.push([s * 100, f(s) * 1e4]); pb.push([s * 100, ch(s) * 1e4]) }
        H.$('.o', el).innerHTML = kp([['Varianza del portafolio', F.num(f(t) * 1e4, 1), 1], ['Cuerda', F.num(ch(t) * 1e4, 1)], ['Diferencia', F.num((ch(t) - f(t)) * 1e4, 1)]]);
        H.lineChart(H.$('.fig', el), [{ pts: pb }, { pts: pa, w: 2.5 }], { fx: (x) => F.num(x, 0) + '%', fy: (x) => F.num(x, 0), dots: [[t * 100, f(t) * 1e4]], label: 'Varianza de la mezcla de MSFT y CVX frente a la cuerda' });
        H.$('.verdict', el).innerHTML = `Con ${F.fmt(t, 'pct0')} en CVX, la varianza (${F.num(f(t) * 1e4, 1)} × 10⁻⁴) queda ${F.num((ch(t) - f(t)) * 1e4, 1)} por debajo de la cuerda. La diferencia es t(1 − t)(σ₁² + σ₂² − 2σ₁₂), que nunca es negativa: la varianza es convexa, y por eso no tiene mínimos locales falsos.`;
      });
    },
    optimo(el, H) {
      const F = H.FIN, ex = MU.map((m) => m - RF), base = solve3(S, ex);
      el.innerHTML = `<div class="lbl">Laboratorio · El portafolio óptimo según tu aversión al riesgo</div><div class="pred"><b>Predice antes de mover:</b> si duplicas A, ¿cambia la proporción entre MSFT, JPM y CVX dentro de la parte en acciones?</div>
        <div class="ctrls">${sl('op-a', 'Aversión al riesgo A', 2, 30, 1, 10, 'n0')}</div><div class="o"></div><p class="small">w* = (1/A)Σ⁻¹(μ − r<sub>f</sub>1); el resto va al activo libre al 4%. Un peso negativo es una venta en corto; un peso negativo en el activo libre es deuda.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const A = v(el, 'op-a'), w = base.map((x) => x / A), s = w.reduce((a, b) => a + b, 0), m = RF + dot(w, ex), sd = Math.sqrt(dot(w, mv(S, w)));
        H.$('.o', el).innerHTML = kp([['Activo libre', F.fmt(1 - s, 'pct1'), 1], ...N.map((n, i) => [n, F.fmt(w[i], 'pct1')]), ['Retorno esperado', F.fmt(m, 'pct2')], ['Volatilidad', F.fmt(sd, 'pct2')]]);
        H.$('.verdict', el).innerHTML = `Con A = ${A}, ${s > 1 ? `te endeudas ${F.fmt(s - 1, 'pct1')} al 4% para invertir más de 100% en acciones` : `pones ${F.fmt(1 - s, 'pct1')} en el activo libre`}. Dentro de las acciones, la proporción no cambia con A (JPM siempre es ${F.fmt(w[1] / s, 'pct1')} de la parte riesgosa): A solo decide cuánto riesgo tomas, no cuál. Es el teorema de separación que verás con la frontera eficiente.`;
      });
    },
    descenso(el, H) {
      const F = H.FIN, A = 10, ex = MU.map((m) => m - RF), ws = solve3(S, ex).map((x) => x / A), U = (w) => RF + dot(w, ex) - A / 2 * dot(w, mv(S, w)), Us = U(ws);
      el.innerHTML = `<div class="lbl">Laboratorio · Caminar hacia el óptimo</div><div class="pred"><b>Predice antes de mover:</b> si duplicas el tamaño de paso, ¿llegas en la mitad de los pasos?</div>
        <div class="ctrls">${sl('gd-e', 'Tamaño de paso η', 0.2, 2.4, 0.1, 1, 'r')}</div><div class="o"></div><div class="fig"></div><p class="small">Ascenso de gradiente sobre la utilidad media-varianza (A = 10), desde pesos iguales de 1/3. Curva: distancia de la utilidad a su máximo en cada paso (escala logarítmica, en puntos básicos). Paso máximo estable: 2/λ<sub>máx</sub>(AΣ) = ${F.num(D.etamax, 2)}.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const eta = v(el, 'gd-e'); let w = [1 / 3, 1 / 3, 1 / 3]; const pts = []; let k = 0, llego = -1;
        for (k = 0; k <= 60; k++) { const gap = Math.max(Us - U(w), 1e-12); pts.push([k, Math.log10(gap * 1e4)]); if (llego < 0 && Math.max(...w.map((x, i) => Math.abs(x - ws[i]))) < 1e-4) llego = k; if (gap > 1e3 || gap * 1e4 < 1e-6) break; const g = ex.map((e, i) => e - A * mv(S, w)[i]); w = w.map((x, i) => x + eta * g[i]) }
        H.$('.o', el).innerHTML = kp([['Pasos hasta el óptimo', llego >= 0 ? String(llego) : 'No llega', 1], ['Utilidad máxima', F.num(Us, 4)], ['Utilidad al final', Number.isFinite(U(w)) && Math.abs(U(w)) < 100 ? F.num(U(w), 4) : 'diverge']]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 0), fy: (x) => '10^' + F.num(x, 0), label: 'Distancia a la utilidad máxima por iteración, en escala logarítmica' });
        H.$('.verdict', el).innerHTML = eta > D.etamax ? `Con η = ${F.num(eta, 1)}, mayor que ${F.num(D.etamax, 2)}, cada paso se pasa del óptimo y queda más lejos: el método diverge.` : llego >= 0 ? `Con η = ${F.num(eta, 1)} llega en ${llego} pasos. ${eta > 0.75 * D.etamax ? 'Cerca del límite, avanza zigzagueando en la dirección más curva.' : eta < 0.5 ? 'Con pasos chicos es seguro pero lento.' : ''} Newton llegaría en un solo paso.` : `Con η = ${F.num(eta, 1)} avanza, pero no llega en 60 pasos: es demasiado lento.`;
      });
    }
  };
})();
