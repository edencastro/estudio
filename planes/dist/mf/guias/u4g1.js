/* Laboratorios de la Guía U4·G1 · Análisis técnico. */
window.LABS = window.LABS || {};
window.LABS.u4g1 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const nrm = (R) => { const u1 = Math.max(R(), 1e-12), u2 = R(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) };
  const sma = (x, n, t) => { let s = 0; for (let k = t - n + 1; k <= t; k++) s += x[k]; return s / n };
  return {
    cruce(el, H) {
      const F = H.FIN; let seed = 3;
      el.innerHTML = `<div class="lbl">Laboratorio · Cruce de medias móviles</div><div class="pred"><b>Predice antes de mover:</b> ¿en cuál mitad de la serie gana más la estrategia, en la de tendencia o en la lateral? ¿Qué pasa si acortas las medias?</div>
        <div class="ctrls">${sl('cr-f', 'Media corta (días)', 3, 30, 1, 10)}${sl('cr-l', 'Media larga (días)', 10, 80, 1, 30)}${sl('cr-c', 'Costo por operación', 0, 1, .05, .2)}</div><p><button type="button" class="btn cr-new">Otra simulación</button></p><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">300 días simulados: los primeros 150 con tendencia alcista y los últimos 150 laterales. Largo cuando la media corta está sobre la larga, fuera cuando está debajo. Líneas: precio (azul), media corta (ámbar) y media larga (verde).</p>`;
      const go = () => {
        let nf = +H.$('#cr-f', el).value, nl = +H.$('#cr-l', el).value; if (nf >= nl) nf = nl - 1;
        const cost = +H.$('#cr-c', el).value / 100, R = rng(seed), N = 300, p = [100];
        for (let t = 1; t < N; t++) p.push(p[t - 1] * (1 + (t < 150 ? .003 : 0) + .012 * nrm(R)));
        let pos = 0, eq = 1, ent = 0, tr = [0, 0], los = [0, 0], g = [1, 1]; const a = [], b = [], c = [];
        for (let t = 0; t < N; t++) {
          a.push([t, p[t]]); if (t < nl - 1) continue;
          const f = sma(p, nf, t), l = sma(p, nl, t); b.push([t, f]); c.push([t, l]);
          const h = t < 150 ? 0 : 1, want = f > l ? 1 : 0;
          if (pos && t > 0) { const r = p[t] / p[t - 1]; eq *= r; g[h] *= r }
          if (want !== pos) { eq *= 1 - cost; g[h] *= 1 - cost; tr[h]++; if (!want && p[t] < ent) los[h]++; if (want) ent = p[t]; pos = want }
        }
        const bh = p[N - 1] / p[nl - 1];
        H.$('.o', el).innerHTML = kp([['Estrategia', F.fmt(eq - 1, 'pct1'), 1], ['Comprar y mantener', F.fmt(bh - 1, 'pct1')], ['Mitad con tendencia', F.fmt(g[0] - 1, 'pct1') + ' · ' + tr[0] + ' op.'], ['Mitad lateral', F.fmt(g[1] - 1, 'pct1') + ' · ' + tr[1] + ' op.']]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, w: 1.5 }, { pts: c, w: 1.5 }], { fx: (v) => 'Día ' + F.num(v, 0), fy: (v) => F.num(v, 0), label: 'Precio simulado con sus dos medias móviles' });
        H.$('.verdict', el).innerHTML = g[1] < g[0] ? `En la mitad lateral la estrategia rinde ${F.fmt(g[1] - 1, 'pct1')} con ${tr[1]} operaciones (${los[1]} ${los[1] === 1 ? 'salida' : 'salidas'} con pérdida): esos son los whipsaws. En la tendencia rinde ${F.fmt(g[0] - 1, 'pct1')}.` : 'En esta simulación la mitad lateral salió mejor que la de tendencia: pasa a veces por azar. Prueba otras simulaciones y fíjate en cuántas operaciones hace en cada mitad.';
      };
      H.$('.cr-new', el).onclick = () => { seed = (seed * 48271) % 2147483647 || 7; go() };
      bind(el, H, (id, v) => id === 'cr-c' ? F.num(v, 2) + '%' : F.num(v, 0), go);
    },
    bandas(el, H) {
      const F = H.FIN; let seed = 17;
      el.innerHTML = `<div class="lbl">Laboratorio · Bandas de Bollinger y RSI</div><div class="pred"><b>Predice antes de mover:</b> con bandas de ±2 desviaciones, ¿qué porcentaje de los días crees que el precio queda fuera? ¿Y si la volatilidad sube a la mitad de la serie?</div>
        <div class="ctrls">${sl('bb-k', 'Ancho de las bandas (desviaciones)', 1, 3, .25, 2)}${sl('bb-v', 'Volatilidad diaria en la segunda mitad', .5, 4, .25, 1)}</div><p><button type="button" class="btn bb-new">Otra simulación</button></p><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">200 días simulados con 1% de volatilidad diaria en la primera mitad. Bandas: media de 20 días ± k desviaciones de 20 días. Línea azul: precio; ámbar y verde: bandas superior e inferior. RSI de 14 días al final de la serie.</p>`;
      const go = () => {
        const k = +H.$('#bb-k', el).value, v2 = +H.$('#bb-v', el).value / 100, R = rng(seed), N = 200, p = [100];
        for (let t = 1; t < N; t++) p.push(p[t - 1] * (1 + (t < 100 ? .01 : v2) * nrm(R)));
        const a = [], up = [], lo = []; let out = 0, cnt = 0, sigC = 0, sigV = 0;
        for (let t = 0; t < N; t++) { a.push([t, p[t]]); if (t < 19) continue; const m = sma(p, 20, t), s = Math.sqrt(p.slice(t - 19, t + 1).reduce((q, x) => q + (x - m) ** 2, 0) / 19); up.push([t, m + k * s]); lo.push([t, m - k * s]); cnt++; if (p[t] > m + k * s) { out++; sigV++ } else if (p[t] < m - k * s) { out++; sigC++ } }
        let gs = 0, ls = 0; for (let t = N - 14; t < N; t++) { const d = p[t] - p[t - 1]; if (d > 0) gs += d; else ls -= d }
        const rsi = ls === 0 ? 100 : 100 - 100 / (1 + gs / ls);
        H.$('.o', el).innerHTML = kp([['Días fuera de las bandas', F.fmt(out / cnt, 'pct0'), 1], ['Señales de compra', F.num(sigC, 0)], ['Señales de venta', F.num(sigV, 0)], ['RSI al final', F.num(rsi, 0)]]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: up, w: 1.5 }, { pts: lo, w: 1.5 }], { fx: (v) => 'Día ' + F.num(v, 0), fy: (v) => F.num(v, 0), label: 'Precio simulado con sus bandas de Bollinger' });
        H.$('.verdict', el).innerHTML = (v2 >= .02 ? 'Cuando la volatilidad sube, las bandas se ensanchan: se adaptan, como en Ecopetrol durante la pandemia. ' : '') + (k <= 1.25 ? `Con bandas angostas el precio sale ${F.fmt(out / cnt, 'pct0')} de los días: demasiadas señales para que signifiquen algo.` : k >= 2.75 ? 'Con bandas muy anchas casi no hay señales: solo los movimientos extremos.' : `Con ±${F.num(k, 2)} desviaciones el precio sale ${F.fmt(out / cnt, 'pct0')} de los días. ` + (rsi > 70 ? 'El RSI final está en sobrecompra.' : rsi < 30 ? 'El RSI final está en sobreventa.' : 'El RSI final está en zona neutral.'));
      };
      H.$('.bb-new', el).onclick = () => { seed = (seed * 48271) % 2147483647 || 13; go() };
      bind(el, H, (id, v) => id === 'bb-v' ? F.num(v, 2) + '%' : F.num(v, 2), go);
    },
    azar(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · La mejor de muchas estrategias al azar</div><div class="pred"><b>Predice antes de mover:</b> si pruebas 100 reglas que no sirven para nada, ¿cuántas crees que salen «significativas» (t ≥ 2) en el backtest?</div>
        <div class="ctrls">${sl('az-n', 'Reglas probadas', 1, 200, 1, 100)}${sl('az-o', 'Operaciones por regla', 20, 500, 10, 100)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Cada regla es puro azar: rendimiento esperado cero por operación y desviación de 3%. Línea azul: el estadístico t de cada regla, ordenado de menor a mayor; línea ámbar punteada: el umbral t = 2.</p>`;
      bind(el, H, (id, v) => F.num(v, 0), () => {
        const n = +H.$('#az-n', el).value, o = +H.$('#az-o', el).value, R = rng(97), ts = [];
        for (let i = 0; i < n; i++) { let s = 0, q = 0; for (let j = 0; j < o; j++) { const x = .03 * nrm(R); s += x; q += x * x } const m = s / o, sd = Math.sqrt((q - o * m * m) / (o - 1)); ts.push(m / (sd / Math.sqrt(o))) }
        ts.sort((a, b) => a - b); const best = ts[n - 1], sig = ts.filter((t) => t >= 2).length;
        H.$('.o', el).innerHTML = kp([['Mejor t', F.num(best, 2), 1], ['Reglas con t ≥ 2', F.num(sig, 0) + ' de ' + F.num(n, 0)], ['Rendimiento real de todas', '0%'], ['Operaciones por regla', F.num(o, 0)]]);
        H.lineChart(H.$('.fig', el), [{ pts: ts.map((t, i) => [i + 1, t]) }, { pts: [[1, 2], [Math.max(n, 2), 2]], dash: 1, w: 1.5 }], { fx: (v) => F.num(v, 0), fy: (v) => F.num(v, 1), yref: 0, dots: [[n, best]], label: 'Estadístico t de cada regla al azar, ordenado' });
        H.$('.verdict', el).innerHTML = n === 1 ? 'Con una sola regla, t ≥ 2 solo pasa por azar cerca de 2,5% de las veces: ahí el umbral funciona.' : sig > 0 ? `<b>${F.num(sig, 0)} reglas sin ningún valor parecen significativas</b>. Si solo reportas la mejor (t = ${F.num(best, 2)}), engañas y te engañas. Más operaciones no lo arreglan: el problema es probar muchas.` : 'Esta vez ninguna pasó el umbral. Prueba con más reglas: tarde o temprano alguna lo pasará por pura suerte.';
      });
    }
  };
})();
