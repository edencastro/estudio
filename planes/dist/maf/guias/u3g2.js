/* Laboratorios de la Guía U3·G2 · Autovalores, matrices definidas positivas y componentes principales. Datos: Caso 4 y retornos semanales de SPX, UKX, IBOV, COLCAP y NKY (Datos 2026-2). */
window.LABS = window.LABS || {};
window.LABS.u3g2 = (() => {
  const D = {"C": [[1.0, 0.5497, 0.3369, 0.1502, 0.5337], [0.5497, 1.0, 0.3783, 0.2819, 0.4095], [0.3369, 0.3783, 1.0, 0.3665, 0.2293], [0.1502, 0.2819, 0.3665, 1.0, 0.1168], [0.5337, 0.4095, 0.2293, 0.1168, 1.0]], "L": [2.3833, 1.0531, 0.6142, 0.5475, 0.4019], "V": [[0.5127, -0.3366, -0.0596, -0.1355, 0.7758], [0.5142, -0.0611, -0.0003, -0.7019, -0.489], [0.4216, 0.4284, -0.7203, 0.3343, -0.0897], [0.3098, 0.7106, 0.6089, 0.0535, 0.1597], [0.4461, -0.441, 0.3268, 0.6118, -0.3542]], "S": [[0.075266, 0.016843, 0.007213], [0.016843, 0.055882, 0.018873], [0.007213, 0.018873, 0.057488]]};
  const IX = ['S&amp;P 500', 'FTSE 100', 'Ibovespa', 'COLCAP', 'Nikkei'], N = ['MSFT', 'JPM', 'CVX'];
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const show = (H, i) => { const x = +i.value, f = i.dataset.f, F = H.FIN; return f === 'pct0' ? F.num(x, 0) + '%' : f === 'pct1' ? F.num(x, 1) + '%' : f === 'r' ? F.num(x, 2) : f === 'n0' ? F.num(x, 0) : i.value };
  const bind = (el, H, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { if (o) o.textContent = show(H, i); go() }; if (o) o.textContent = show(H, i) }); go() };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  // Jacobi para matrices simétricas: devuelve autovalores ordenados de mayor a menor y autovectores en columnas
  const eig = (A0) => {
    const n = A0.length, A = A0.map((r) => r.slice()), V = A.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
    for (let it = 0; it < 100; it++) {
      let p = 0, q = 1, mx = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(A[i][j]) > mx) { mx = Math.abs(A[i][j]); p = i; q = j }
      if (mx < 1e-12) break;
      const th = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(th), s = Math.sin(th);
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b }
    }
    const o = [...Array(n).keys()].sort((i, j) => A[j][j] - A[i][i]);
    return { l: o.map((i) => A[i][i]), V: o.map((i) => { const c = V.map((r) => r[i]), sg = c.reduce((s, x) => s + x, 0) < 0 ? -1 : 1; return c.map((x) => x * sg) }) };
  };
  return {
    autovalores(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Las direcciones de mayor y menor riesgo</div><div class="pred"><b>Predice antes de mover:</b> si las dos acciones tienen la misma volatilidad, ¿hacia dónde apunta el primer autovector, sea cual sea la correlación?</div>
        <div class="ctrls">${sl('ev-1', 'Volatilidad de MSFT', 10, 50, 0.1, 27.4, 'pct1')}${sl('ev-2', 'Volatilidad de JPM', 10, 50, 0.1, 23.6, 'pct1')}${sl('ev-r', 'Correlación', -0.95, 0.95, 0.01, 0.26, 'r')}</div><div class="o"></div><div class="fig"></div><p class="small">Cada punto del círculo es un vector de pesos de longitud 1; la curva es su volatilidad √(w′Σw) en esa dirección (más lejos del centro, más riesgo). Las flechas son los dos autovectores. Valores iniciales: los del Caso 4, redondeados.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const s1 = v(el, 'ev-1') / 100, s2 = v(el, 'ev-2') / 100, r = v(el, 'ev-r'), S = [[s1 * s1, r * s1 * s2], [r * s1 * s2, s2 * s2]], E = eig(S);
        const W = el.clientWidth > 0 ? Math.min(el.clientWidth - 20, 420) : 360, c = W / 2, k = (W / 2 - 24) / Math.sqrt(E.l[0]);
        let path = '';
        for (let t = 0; t <= 360; t += 3) { const a = t * Math.PI / 180, w = [Math.cos(a), Math.sin(a)], sd = Math.sqrt(w[0] * w[0] * S[0][0] + 2 * w[0] * w[1] * S[0][1] + w[1] * w[1] * S[1][1]); path += (t ? 'L' : 'M') + (c + k * sd * w[0]).toFixed(1) + ' ' + (c - k * sd * w[1]).toFixed(1) }
        const ar = (u, lam, col) => { const x = c + k * Math.sqrt(lam) * u[0], y = c - k * Math.sqrt(lam) * u[1]; return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="4" fill="${col}"/>` };
        H.$('.fig', el).innerHTML = `<svg viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="Volatilidad por dirección de pesos y autovectores"><line x1="0" x2="${W}" y1="${c}" y2="${c}" stroke="${css('--linea')}"/><line y1="0" y2="${W}" x1="${c}" x2="${c}" stroke="${css('--linea')}"/><text x="${W - 4}" y="${c - 6}" text-anchor="end" font-size="12" fill="${css('--gris')}">MSFT</text><text x="${c + 6}" y="14" font-size="12" fill="${css('--gris')}">JPM</text><path d="${path}Z" fill="none" stroke="${css('--azul')}" stroke-width="2"/>${ar(E.V[0], E.l[0], css('--rojo'))}${ar(E.V[1], E.l[1], css('--verde'))}</svg>`;
        H.$('.o', el).innerHTML = kp([['λ₁ (volatilidad)', F.num(E.l[0], 4) + ' (' + F.fmt(Math.sqrt(E.l[0]), 'pct1') + ')', 1], ['λ₂ (volatilidad)', F.num(E.l[1], 4) + ' (' + F.fmt(Math.sqrt(E.l[1]), 'pct1') + ')'], ['Autovector 1', '(' + E.V[0].map((x) => F.num(x, 2)).join('; ') + ')'], ['Autovector 2', '(' + E.V[1].map((x) => F.num(x, 2)).join('; ') + ')']]);
        H.$('.verdict', el).innerHTML = Math.abs(s1 - s2) < 0.0005 ? `Con la misma volatilidad, los autovectores son siempre (0,71; 0,71) y (0,71; −0,71): la correlación solo cambia cuánto riesgo hay en cada dirección (1 + ρ y 1 − ρ veces la varianza). ${r < 0 ? 'Con correlación negativa, la dirección de más riesgo es la larga-corta.' : ''}` : `La flecha roja apunta a la dirección de más riesgo (${F.fmt(Math.sqrt(E.l[0]), 'pct1')}) y la verde a la de menos (${F.fmt(Math.sqrt(E.l[1]), 'pct1')}), perpendiculares entre sí. ${Math.abs(r) < 0.05 ? 'Sin correlación, los autovectores son los ejes: cada acción sola.' : 'La correlación inclina las direcciones lejos de los ejes.'}`;
      });
    },
    markov(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Cuánto tarda en olvidarse el inicio</div><div class="pred"><b>Predice antes de mover:</b> si bajas las dos probabilidades de cambio a 0,05, ¿el largo plazo cambia, o solo la velocidad?</div>
        <div class="ctrls">${sl('mk-p', 'Prob. de pasar de alcista a bajista', 0.05, 0.5, 0.05, 0.1, 'r')}${sl('mk-q', 'Prob. de pasar de bajista a alcista', 0.05, 0.5, 0.05, 0.3, 'r')}</div><div class="o"></div><div class="fig"></div><p class="small">Probabilidad de estar en régimen alcista dentro de <i>n</i> semanas, empezando alcista (línea de arriba) o bajista (línea de abajo). Números ilustrativos.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const p = v(el, 'mk-p'), q = v(el, 'mk-q'), pi = q / (p + q), l2 = 1 - p - q, a = [], b = [];
        for (let n = 0; n <= 30; n++) { a.push([n, 100 * (pi + (1 - pi) * l2 ** n)]); b.push([n, 100 * (pi - pi * l2 ** n)]) }
        const n90 = Math.abs(l2) < 1e-9 ? 1 : Math.ceil(Math.log(0.1) / Math.log(Math.abs(l2)));
        H.$('.o', el).innerHTML = kp([['Largo plazo alcista', F.fmt(pi, 'pct1'), 1], ['Segundo autovalor', F.num(l2, 2)], ['Semanas para olvidar 90% del inicio', F.num(n90, 0)], ['Duración media alcista', F.num(1 / p, 1) + ' sem.']]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b }], { fx: (x) => F.num(x, 0), fy: (x) => F.num(x, 0) + '%', label: 'Probabilidad de régimen alcista según las semanas y el estado inicial' });
        H.$('.verdict', el).innerHTML = `El largo plazo es q/(p + q) = ${F.fmt(pi, 'pct1')} y no depende del inicio. La velocidad la da el segundo autovalor, ${F.num(l2, 2)}: en unas ${F.num(n90, 0)} semanas las dos líneas ya están a menos de 10% de su distancia inicial. ${l2 > 0.85 ? 'Con regímenes tan persistentes, el estado de hoy importa durante meses.' : l2 < 0 ? 'Con un autovalor negativo, las probabilidades oscilan alrededor del largo plazo antes de estabilizarse.' : ''}`;
      });
    },
    definida(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · ¿Puede existir esta matriz de correlaciones?</div><div class="pred"><b>Predice antes de mover:</b> con ρ₁₂ = ρ₁₃ = 0,9, ¿desde qué valor de ρ₂₃ la matriz se vuelve válida?</div>
        <div class="ctrls">${sl('pd-12', 'ρ₁₂ (A con B)', -0.95, 0.95, 0.05, 0.9, 'r')}${sl('pd-13', 'ρ₁₃ (A con C)', -0.95, 0.95, 0.05, 0.9, 'r')}${sl('pd-23', 'ρ₂₃ (B con C)', -0.95, 0.95, 0.05, 0, 'r')}</div><div class="o"></div><p class="small">Una matriz de correlaciones es válida si es semidefinida positiva: ningún autovalor negativo. El portafolio del autovector menor tiene como varianza ese autovalor (con varianzas unitarias).</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const a = v(el, 'pd-12'), b = v(el, 'pd-13'), c = v(el, 'pd-23'), E = eig([[1, a, b], [a, 1, c], [b, c, 1]]), dt = 1 + 2 * a * b * c - a * a - b * b - c * c, lo = a * b - Math.sqrt((1 - a * a) * (1 - b * b)), hi = a * b + Math.sqrt((1 - a * a) * (1 - b * b));
        H.$('.o', el).innerHTML = kp([['Autovalor mínimo', F.num(E.l[2], 3), 1], ['Determinante', F.num(dt, 3)], ['ρ₂₃ posible entre', F.num(lo, 2) + ' y ' + F.num(hi, 2)]]);
        H.$('.verdict', el).innerHTML = E.l[2] < -1e-9 ? `No es válida: sus autovalores son ${E.l.map((x) => F.num(x, 2)).join(', ')} y el mínimo es negativo. El portafolio (${E.V[2].map((x) => F.num(x, 2)).join('; ')}) tendría varianza negativa. Con estas ρ₁₂ y ρ₁₃, ρ₂₃ tiene que estar entre ${F.num(lo, 2)} y ${F.num(hi, 2)}.` : `Es válida: sus autovalores, ${E.l.map((x) => F.num(x, 2)).join(', ')}, son todos positivos. ${E.l[2] < 0.05 ? 'Pero está cerca del borde: su inversa amplifica mucho los errores.' : ''}`;
      });
    },
    espectral(el, H) {
      const F = H.FIN, E = eig(D.S), tr = E.l.reduce((s, x) => s + x, 0);
      el.innerHTML = `<div class="lbl">Laboratorio · Reconstruir Σ por capas</div><div class="pred"><b>Predice antes de mover:</b> si solo conservas la primera capa (λ₁q₁q₁′), ¿la volatilidad de un portafolio de pesos iguales queda cerca de la real?</div>
        <div class="ctrls">${sl('sp-k', 'Capas que conservas', 1, 3, 1, 1, 'n0')}</div><div class="o"></div><p class="small">Σ del Caso 4 (MSFT, JPM y CVX) escrita como suma de λ<sub>k</sub>q<sub>k</sub>q<sub>k</sub>′. Se comparan las volatilidades con la matriz completa y con las capas conservadas.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const k = v(el, 'sp-k'), Sk = D.S.map((r, i) => r.map((_, j) => E.l.slice(0, k).reduce((s, lam, m) => s + lam * E.V[m][i] * E.V[m][j], 0)));
        const qf = (A, w) => w.reduce((s, x, i) => s + x * w.reduce((t, y, j) => t + A[i][j] * y, 0), 0), w = [1 / 3, 1 / 3, 1 / 3], e1 = [1, 0, 0];
        H.$('.o', el).innerHTML = kp([['Varianza conservada', F.fmt(E.l.slice(0, k).reduce((s, x) => s + x, 0) / tr, 'pct1'), 1], ['Vol. pesos iguales (real · aprox.)', F.fmt(Math.sqrt(qf(D.S, w)), 'pct2') + ' · ' + F.fmt(Math.sqrt(Math.max(0, qf(Sk, w))), 'pct2')], ['Vol. de MSFT (real · aprox.)', F.fmt(Math.sqrt(D.S[0][0]), 'pct2') + ' · ' + F.fmt(Math.sqrt(Math.max(0, Sk[0][0])), 'pct2')]]);
        H.$('.verdict', el).innerHTML = k === 3 ? 'Con las tres capas, la reconstrucción es exacta: Σ = QΛQ′.' : `Con ${k} capa${k > 1 ? 's' : ''} conservas ${F.fmt(E.l.slice(0, k).reduce((s, x) => s + x, 0) / tr, 'pct1')} de la varianza total. El portafolio de pesos iguales se parece mucho a q₁, así que su riesgo queda bien capturado; MSFT sola tiene mucho riesgo propio en las otras direcciones y se subestima. Así trabajan los modelos de factores: pocas capas comunes más un riesgo propio por activo.`;
      });
    },
    pca(el, H) {
      const F = H.FIN, cum = D.L.map((_, i) => D.L.slice(0, i + 1).reduce((s, x) => s + x, 0) / 5);
      const txt = ['Factor global: todas las cargas tienen el mismo signo. Cuando sube, suben todas las bolsas.', 'Factor latinoamericano: COLCAP e Ibovespa de un lado; Nikkei y S&amp;P 500 del otro.', 'Sin una lectura económica clara: enfrenta al Ibovespa con el COLCAP y el Nikkei.', 'Poca varianza: separa al FTSE 100 del Nikkei y el Ibovespa. Puede ser ruido de la muestra.', 'La de menor varianza: enfrenta al S&amp;P 500 con el FTSE 100 y el Nikkei. Probablemente ruido.'];
      el.innerHTML = `<div class="lbl">Laboratorio · Las cargas de cada componente</div><div class="pred"><b>Predice antes de mover:</b> ¿en qué componente crees que el COLCAP tiene su carga más alta?</div>
        <div class="ctrls">${sl('pc-k', 'Componente', 1, 5, 1, 1, 'n0')}</div><div class="o"></div><div class="fig"></div><p class="small">Retornos semanales logarítmicos de enero de 2021 a febrero de 2026, en moneda local, estandarizados. Barras: cargas (componentes del autovector) de cada índice. El signo de cada componente es arbitrario.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const k = v(el, 'pc-k') - 1, ld = D.V.map((r) => r[k]);
        H.$('.o', el).innerHTML = kp([['Autovalor', F.num(D.L[k], 2), 1], ['% explicado', F.fmt(D.L[k] / 5, 'pct1')], ['Acumulado', F.fmt(cum[k], 'pct1')]]);
        H.$('.fig', el).innerHTML = '<div style="display:grid;grid-template-columns:7em 1fr 1fr 3.5em;gap:6px 0;align-items:center;font-size:.92em">' + ld.map((x, i) => `<div>${IX[i]}</div><div style="display:flex;justify-content:flex-end">${x < 0 ? `<span style="display:block;height:14px;width:${Math.abs(x) * 100}%;background:var(--rojo)"></span>` : ''}</div><div>${x > 0 ? `<span style="display:block;height:14px;width:${x * 100}%;background:var(--azul)"></span>` : ''}</div><div style="text-align:right">${F.num(x, 2)}</div>`).join('') + '</div>';
        H.$('.verdict', el).innerHTML = txt[k] + (k === 0 ? ` Explica ${F.fmt(D.L[0] / 5, 'pct1')}.` : k === 1 ? ` Con la primera, ${F.fmt(cum[1], 'pct1')}.` : '');
      });
    }
  };
})();
