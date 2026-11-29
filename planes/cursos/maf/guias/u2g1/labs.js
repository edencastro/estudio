/* Laboratorios de la Guía U2·G1 · Describir un activo. Datos: Apple (feb-2022 a ago-2026) y Caso 1, de Datos 2026-2. */
window.LABS = window.LABS || {};
window.LABS.u2g1 = (() => {
  const D = {"ks": [1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25, 3.5, 3.75, 4.0], "cov": [0.7571, 0.8445, 0.8878, 0.9214, 0.9435, 0.9691, 0.9779, 0.9814, 0.9876, 0.9903, 0.9929, 0.9938, 0.9947], "hist": [1, 0, 0, 0, 2, 0, 0, 2, 2, 4, 4, 5, 18, 15, 24, 31, 56, 75, 126, 163, 181, 150, 93, 70, 43, 21, 18, 13, 5, 4, 0, 2, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0], "e0": -10, "w": 0.5, "A": [24.42, 22.53, 23.04, 24.71, 21.98, 25.76, 19.78, 23.33, 25.48, 21.73, 24.1, 22.51, 22.61, 24.38, 22.29, 22.7, 20.44, 26.28, 24.73, 23.05, 21.43, 21.85, 21.43, 21.89, 19.67, 24.73, 26.02, 22.15, 18.56, 25.08, 25.87, 24.86, 23.99, 18.63, 23.27, 24.55, 22.96, 23.95, 23.61, 20.05], "B": [34.58, 24.52, 32.49, 33.23, 25.89, 28.25, 27.89, 14.18, 25.22, 17.23, 24.56, 12.61, 22.67, 25.44, 21.6, 17.19, 25.76, 44.53, 29.11, 18.48, 19.81, 37.37, 22.16, 17.44, 31.57, 9.91, 19.29, 11.89, 26.68, 23.66, 16.05, 9.72, 23.73, 22.37, 7.31, 19.89, 23.28, 34.27, 15.61, 22.96], "m": 0.04959, "s": 1.78145, "n": 1132};
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const show = (H, i) => { const x = +i.value, f = i.dataset.f, F = H.FIN; return f === 'pct' ? F.num(x, 2) + '%' : f === 'k' ? F.num(x, 2) + ' desviaciones' : f === 'a' ? x + ' años' : i.value };
  const bind = (el, H, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { if (o) o.textContent = show(H, i); go() }; if (o) o.textContent = show(H, i) }); H.$$('select', el).forEach((s) => { s.onchange = go }); go() };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const ncdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p };
  return {
    centro(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Lo que la volatilidad le cobra al crecimiento</div><div class="pred"><b>Predice antes de mover:</b> con media aritmética de 10% anual, ¿qué volatilidad hace que no acumules nada en el largo plazo?</div>
        <div class="ctrls">${sl('ce-m', 'Media aritmética anual', 0, 25, .5, 10, 'pct')}${sl('ce-s', 'Volatilidad anual', 0, 70, 1, 28, 'pct')}${sl('ce-n', 'Horizonte', 1, 30, 1, 10, 'a')}</div><div class="o"></div><div class="fig"></div><p class="small">Línea oscura: $100 creciendo a la media aritmética. Línea más clara: a la geométrica aproximada, media − σ²/2.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const m = v(el, 'ce-m') / 100, s = v(el, 'ce-s') / 100, n = v(el, 'ce-n'), g = m - s * s / 2;
        const A = [], G = []; for (let t = 0; t <= n; t++) { A.push([t, 100 * (1 + m) ** t]); G.push([t, 100 * Math.max(1e-9, 1 + g) ** t]) }
        H.$('.o', el).innerHTML = kp([['Geométrica aproximada', F.fmt(g, 'pct2'), 1], ['Lo que resta la volatilidad', F.fmt(s * s / 2, 'pct2')], [`Con $100 en ${n} años`, '$' + F.num(100 * Math.max(0, 1 + g) ** n, 0)]]);
        H.lineChart(H.$('.fig', el), [{ pts: A }, { pts: G, dash: 1 }], { fx: (x) => F.num(x, 0) + ' a', fy: (x) => '$' + F.num(x, 0), label: 'Valor de $100 a la media aritmética y a la geométrica' });
        const s0 = Math.sqrt(2 * m);
        H.$('.verdict', el).innerHTML = g <= 0 ? `Con ${F.num(s * 100, 0)}% de volatilidad, la geométrica es ${F.fmt(g, 'pct2')}: <b>no acumulas nada o pierdes</b>, aunque el promedio aritmético sea ${F.fmt(m, 'pct1')}.` : `La volatilidad te quita ${F.fmt(s * s / 2, 'pct2')} al año. Con esta media, a partir de ${F.num(s0 * 100, 0)}% de volatilidad la geométrica llega a cero.`;
      });
    },
    dispersion(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Las inversiones A y B del Caso 1</div><div class="pred"><b>Predice antes de mover:</b> con una banda de ±1 desviación, ¿cuántos de los 40 registros de B quedan por fuera? ¿Y de A?</div>
        <div class="ctrls"><div class="ctrl"><label for="di-x">Inversión</label><select id="di-x"><option value="A">A</option><option value="B">B</option><option value="AB">Las dos</option></select></div>${sl('di-k', 'Ancho de la banda', 0.5, 3, .25, 1, 'k')}</div><div class="o"></div><div class="fig"></div><p class="small">Rendimientos de los 40 registros del Caso 1 (Datos 2026-2). Líneas punteadas: media ± k desviaciones de la inversión escogida (de B si escoges las dos).</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const x = H.$('#di-x', el).value, k = v(el, 'di-k'), S = x === 'A' ? D.A : D.B;
        const mean = S.reduce((a, b) => a + b, 0) / S.length, sd = Math.sqrt(S.reduce((a, b) => a + (b - mean) ** 2, 0) / (S.length - 1));
        const out = S.filter((y) => Math.abs(y - mean) > k * sd).length;
        H.$('.o', el).innerHTML = kp([['Media', F.num(mean, 2) + '%', 1], ['Desviación', F.num(sd, 2)], ['Fuera de la banda', out + ' de 40']]);
        const ser = (arr) => arr.map((y, i) => [i + 1, y]);
        const series = x === 'AB' ? [{ pts: ser(D.A) }, { pts: ser(D.B) }] : [{ pts: ser(S) }];
        series.push({ pts: [[1, mean + k * sd], [40, mean + k * sd]], dash: 1, w: 1.2 }, { pts: [[1, mean - k * sd], [40, mean - k * sd]], dash: 1, w: 1.2 });
        H.lineChart(H.$('.fig', el), series, { fx: (t) => 'Reg. ' + F.num(t, 0), fy: (t) => F.num(t, 0), yref: mean, label: 'Rendimientos del Caso 1 y banda de media ± k desviaciones' });
        H.$('.verdict', el).innerHTML = `Con la banda de ±${F.num(k, 2)} desviaciones de ${x === 'A' ? 'A' : 'B'} (${F.num(mean - k * sd, 1)}% a ${F.num(mean + k * sd, 1)}%), quedan por fuera ${out} registros. ${x !== 'A' ? 'La banda de B es casi 4 veces más ancha que la de A con la misma media: ese ancho es el riesgo.' : 'A se mueve en una franja estrecha alrededor de 23%.'}`;
      });
    },
    cv(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El CV y el horizonte</div><div class="pred"><b>Predice antes de mover:</b> si pasas de datos diarios a anuales, ¿el CV de un índice baja a la mitad, a una décima o a menos?</div>
        <div class="ctrls">${sl('cv-m', 'Media anual', 1, 20, .5, 12, 'pct')}${sl('cv-s', 'Volatilidad anual', 5, 50, 1, 17, 'pct')}<div class="ctrl"><label for="cv-h">Frecuencia</label><select id="cv-h"><option value="252">Diaria</option><option value="52">Semanal</option><option value="12">Mensual</option><option value="1" selected>Anual</option></select></div></div><div class="o"></div><p class="verdict"></p>`;
      bind(el, H, () => {
        const m = v(el, 'cv-m') / 100, s = v(el, 'cv-s') / 100, f = +H.$('#cv-h', el).value, mh = m / f, sh = s / Math.sqrt(f), cv = sh / mh;
        H.$('.o', el).innerHTML = kp([['CV en esa frecuencia', F.num(cv, 2), 1], ['Media del período', F.fmt(mh, 'pct3')], ['Volatilidad del período', F.fmt(sh, 'pct2')]]);
        H.$('.verdict', el).innerHTML = `El CV anual es ${F.num(s / m, 2)}; con datos ${{ 252: 'diarios', 52: 'semanales', 12: 'mensuales', 1: 'anuales' }[f]} es ${F.num(cv, 2)}, ${f === 1 ? 'el mismo' : `${F.num(Math.sqrt(f), 1)} veces más alto (√${f})`}. Por eso dos CV solo se comparan en la misma frecuencia.`;
      });
    },
    cobertura(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Chebyshev, la normal y Apple</div><div class="pred"><b>Predice antes de mover:</b> ¿a partir de cuántas desviaciones la normal empieza a quedarse corta frente a Apple?</div>
        <div class="ctrls">${sl('co-k', 'Desviaciones desde la media', 1, 4, .25, 2, 'k')}</div><div class="o"></div><div class="fig"></div><p class="small">Fracción de días a menos de k desviaciones. Línea oscura: Apple ({{N}} días). Línea más clara: normal. Punteada: el mínimo de Chebyshev.</p><p class="verdict"></p>`.replace('{{N}}', D.n);
      bind(el, H, () => {
        const k = v(el, 'co-k'), i = D.ks.indexOf(k), emp = D.cov[i], nor = 1 - 2 * ncdf(-k), ch = Math.max(0, 1 - 1 / (k * k));
        H.$('.o', el).innerHTML = kp([['Apple', F.fmt(emp, 'pct2'), 1], ['Normal', F.fmt(nor, 'pct2')], ['Chebyshev (mínimo)', F.fmt(ch, 'pct2')], ['Días fuera en Apple', F.num((1 - emp) * D.n, 0)]]);
        H.lineChart(H.$('.fig', el), [{ pts: D.ks.map((x, j) => [x, D.cov[j] * 100]) }, { pts: D.ks.map((x) => [x, (1 - 2 * ncdf(-x)) * 100]) }, { pts: D.ks.map((x) => [x, Math.max(0, 1 - 1 / (x * x)) * 100]), dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 1) + 'σ', fy: (x) => F.num(x, 0) + '%', dots: [[k, emp * 100]], label: 'Fracción de días a menos de k desviaciones' });
        H.$('.verdict', el).innerHTML = emp > nor ? `A ${F.num(k, 2)} desviaciones, Apple tiene <b>más</b> días dentro que la normal: el centro está más poblado.` : `A ${F.num(k, 2)} desviaciones, Apple tiene <b>menos</b> días dentro que la normal: ${F.num((1 - emp) * D.n, 0)} días fuera, frente a ${F.num((1 - nor) * D.n, 1)} que esperaría la normal. Las colas son más gruesas.`;
      });
    },
    forma(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El histograma de Apple frente a la normal</div><div class="pred"><b>Predice antes de mover:</b> si te acercas a las colas (más allá de 4%), ¿dónde ves más días: en Apple o en la normal?</div>
        <div class="ctrls">${sl('fo-z', 'Ventana desde el centro', 2, 12, 1, 6, 'pct')}</div><div class="o"></div><div class="fig"></div><p class="small">Frecuencia de los retornos diarios en intervalos de 0,5 puntos. Línea oscura: Apple. Línea más clara: normal con su misma media y desviación.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const z = v(el, 'fo-z'), e0 = D.e0, w = D.w, n = D.n, A = [], N = [];
        D.hist.forEach((c, i) => { const x = e0 + w * i + w / 2; if (Math.abs(x) <= z) { A.push([x, c]); N.push([x, n * (ncdf((x + w / 2 - D.m) / D.s) - ncdf((x - w / 2 - D.m) / D.s))]) } });
        const tailA = D.hist.reduce((s, c, i) => s + (Math.abs(e0 + w * i + w / 2) > 4 ? c : 0), 0), tailN = n * 2 * ncdf(-4 / D.s);
        H.$('.o', el).innerHTML = kp([['Días con |r| &gt; 4%', F.num(tailA, 0), 1], ['Normal esperaría', F.num(tailN, 1)], ['Curtosis', F.num(8.93, 2)]]);
        H.lineChart(H.$('.fig', el), [{ pts: A }, { pts: N }], { fx: (x) => F.num(x, 1) + '%', fy: (x) => F.num(x, 0), label: 'Número de días por intervalo de retorno' });
        H.$('.verdict', el).innerHTML = z <= 3 ? 'En el centro, Apple tiene un pico más alto que la normal: muchos días tranquilos.' : `Mirando hasta ±${z}%: en las colas, la línea de Apple sigue por encima de cero donde la normal ya es casi nula. Hubo ${F.num(tailA, 0)} días con movimientos de más de 4%; la normal esperaría ${F.num(tailN, 1)}.`;
      });
    }
  };
})();
