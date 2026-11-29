/* Laboratorios de la Guía U3·G1 · Estrategias de pares. */
window.LABS = window.LABS || {};
window.LABS.u3g1 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const mill = (F, x) => (x < 0 ? '−' : '') + F.num(Math.abs(x) / 1e6, 2) + ' millones';
  return {
    conv(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Arbitraje con ADR</div><div class="pred"><b>Predice antes de mover:</b> ¿qué mueve más tu ganancia, el precio en que convergen las acciones o la TRM al cerrar?</div>
        <div class="ctrls">${sl('cv-p', 'Precio de convergencia (pesos por acción)', 30000, 46000, 250, 36000)}${sl('cv-t', 'TRM al cerrar', 3700, 4300, 10, 4000)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Compras 4.000 preferenciales a $38.000 y vendes en corto 1.000 ADR a US$38,50 con TRM de $4.000; la venta del ADR queda en dólares hasta cerrar. Línea azul: ganancia total según la TRM al cerrar; el punto es tu escenario.</p>`;
      bind(el, H, (id, v) => '$' + F.num(v, 0), () => {
        const P = +H.$('#cv-p', el).value, T = +H.$('#cv-t', el).value, adr1 = P * 4 / T;
        const loc = 4000 * (P - 38000), cor = 1000 * (38.5 - adr1) * T, tot = loc + cor;
        H.$('.o', el).innerHTML = kp([['Ganancia total', mill(F, tot), 1], ['Pata larga (local)', mill(F, loc)], ['Pata corta (ADR)', mill(F, cor)], ['ADR al cerrar', 'US$' + F.num(adr1, 2)]]);
        const pts = []; for (let t = 3700; t <= 4300; t += 10) pts.push([t, (38500 * t - 152e6) / 1e6]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => '$' + F.num(x, 0), fy: (y) => F.num(y, 0), yref: 0, dots: [[T, tot / 1e6]], label: 'Ganancia del arbitraje en millones según la TRM al cerrar' });
        H.$('.verdict', el).innerHTML = Math.abs(T - 4000) < 5 ? 'Con la TRM quieta, el precio de convergencia no importa: siempre ganas los 2 millones de la brecha. Mueve el precio y compruébalo.' : tot < 0 ? `<b>La TRM se comió el arbitraje</b>: la venta en dólares vale menos pesos y pierdes ${mill(F, -tot)}, aunque los precios convergieron. Sin cubrir la TRM no es arbitraje puro.` : `La TRM subió a ${'$' + F.num(T, 0)} y ganas ${mill(F, tot)}: más de lo previsto, pero por una apuesta cambiaria que no buscabas.`;
      });
    },
    pares(el, H) {
      const F = H.FIN; let seed = 11;
      el.innerHTML = `<div class="lbl">Laboratorio · Cuasiarbitraje con puntuación z</div><div class="pred"><b>Predice antes de mover:</b> si subes el umbral de entrada de 1 a 2,5, ¿harás más o menos operaciones? ¿Y qué pasa con la ruptura?</div>
        <div class="ctrls">${sl('pr-e', 'Umbral de entrada |z|', 1, 3, .25, 2)}${sl('pr-r', 'Ruptura de la relación el día 150', 0, 10, 1, 0)}</div><p><button type="button" class="btn pr-new">Otra simulación</button></p><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Razón simulada de 250 días que vuelve a su promedio (0,97). La z se calcula con el promedio y la desviación de los primeros 60 días. Entras cuando |z| supera el umbral y sales cuando z cruza el cero. La ruptura mueve la razón de forma permanente, en desviaciones, como un anuncio de OPA. Línea azul: z; líneas punteadas: los umbrales de entrada.</p>`;
      const go = () => {
        const zin = +H.$('#pr-e', el).value, brk = +H.$('#pr-r', el).value, R = rng(seed), N = 250, s = .02, mu = .97, phi = .85;
        const x = []; let d = 0; for (let t = 0; t < N; t++) { const u1 = Math.max(R(), 1e-12), u2 = R(); d = phi * d + s * Math.sqrt(1 - phi * phi) * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); x.push(mu + d - (t >= 150 ? brk * s : 0)) }
        const h = x.slice(0, 60), m = h.reduce((a, b) => a + b, 0) / 60, sd = Math.sqrt(h.reduce((a, b) => a + (b - m) ** 2, 0) / 59);
        let pos = 0, ent = 0, pl = 0, n = 0, gan = 0; const z = [];
        for (let t = 0; t < N; t++) { const zt = (x[t] - m) / sd; z.push([t, zt]); if (t < 60) continue;
          if (pos === 0 && Math.abs(zt) >= zin) { pos = zt < 0 ? 1 : -1; ent = x[t] }
          else if (pos !== 0 && (pos === 1 ? zt >= 0 : zt <= 0)) { const r = pos * (x[t] - ent) / ent; pl += r; n++; if (r > 0) gan++; pos = 0 } }
        const abierta = pos !== 0 ? pos * (x[N - 1] - ent) / ent : 0;
        H.$('.o', el).innerHTML = kp([['Resultado acumulado', F.fmt(pl + abierta, 'pct1'), 1], ['Operaciones cerradas', F.num(n, 0)], ['Ganadoras', n ? F.num(gan, 0) + ' de ' + F.num(n, 0) : '—'], ['Posición abierta al final', pos ? F.fmt(abierta, 'pct1') : 'Ninguna']]);
        H.lineChart(H.$('.fig', el), [{ pts: z }, { pts: [[0, zin], [N - 1, zin]], dash: 1, w: 1.5 }, { pts: [[0, -zin], [N - 1, -zin]], dash: 1, w: 1.5 }], { fx: (v) => 'Día ' + F.num(v, 0), fy: (v) => F.num(v, 1), yref: 0, label: 'Puntuación z de la razón del par a lo largo de la simulación' });
        H.$('.verdict', el).innerHTML = brk >= 4 && pos !== 0 ? `<b>La ruptura te atrapó</b>: la relación cambió y z no vuelve a cero. Llevas ${F.fmt(abierta, 'pct1')} en una posición que la regla no sabe cerrar. Es el riesgo de modelo de la clase.` : brk >= 4 ? 'Hubo ruptura, pero esta vez no te tomó con una posición abierta. Prueba otra simulación: no siempre tendrás esa suerte.' : n === 0 ? 'Con ese umbral no hubo ninguna entrada: la brecha nunca fue tan anormal. Un umbral alto opera poco.' : `Sin ruptura la reversión a la media funciona: ${F.num(gan, 0)} de ${F.num(n, 0)} operaciones ganaron. Con un umbral más bajo operas más, pero ganas menos por operación.`;
      };
      H.$('.pr-new', el).onclick = () => { seed = (seed * 48271) % 2147483647 || 5; go() };
      bind(el, H, (id, v) => id === 'pr-e' ? F.num(v, 2) : F.num(v, 0) + ' desv.', go);
    },
    beta(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Beta neutral</div><div class="pred"><b>Predice antes de mover:</b> si vendes 10 millones del banco de beta 1,20, ¿qué pasa con tu portafolio si el mercado cae 10% y compraste solo 10 millones del otro?</div>
        <div class="ctrls">${sl('bt-l', 'Millones comprados del banco X (β 0,80)', 5, 20, .5, 15)}${sl('bt-b', 'Beta real del banco X', .5, 1.1, .05, .8)}${sl('bt-m', 'Rendimiento del mercado', -20, 20, 1, -10)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Vendes en corto 10 millones del banco Y (β 1,20). Solo se muestra el efecto del mercado; la parte propia de cada banco es aparte. Línea azul: cambio del portafolio según el mercado con tu posición; línea ámbar punteada: la posición de 10 y 10 millones.</p>`;
      bind(el, H, (id, v) => id === 'bt-m' ? F.num(v, 0) + '%' : id === 'bt-b' ? F.num(v, 2) : F.num(v, 1), () => {
        const L = +H.$('#bt-l', el).value, bX = +H.$('#bt-b', el).value, Rm = +H.$('#bt-m', el).value / 100;
        const expo = L * bX - 12, dv = expo * Rm, need = 12 / bX;
        H.$('.o', el).innerHTML = kp([['Cambio por el mercado', F.num(dv, 2) + ' millones', 1], ['Exposición neta (V × β)', F.num(expo, 2) + ' millones'], ['Compra que lo neutraliza', F.num(need, 2) + ' millones'], ['Valor neto inicial', F.num(L - 10, 1) + ' millones']]);
        const a = [], b = []; for (let r = -20; r <= 20; r++) { a.push([r, expo * r / 100]); b.push([r, (10 * bX - 12) * r / 100]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0) + '%', fy: (y) => F.num(y, 1), yref: 0, dots: [[Rm * 100, dv]], label: 'Cambio del portafolio en millones según el rendimiento del mercado' });
        H.$('.verdict', el).innerHTML = Math.abs(expo) < .3 ? '<b>Beta neutral</b>: la línea es casi plana, el mercado no te mueve. Solo queda la apuesta a la brecha entre los dos bancos.' : bX !== .8 && Math.abs(L - 15) < .01 ? `Compraste los 15 millones del cálculo, pero la beta real de X es ${F.num(bX, 2)}, no 0,80: te quedan ${F.num(expo, 2)} millones de exposición. Una beta mal estimada deja la cobertura corta o larga.` : expo < 0 ? `Quedaste corto en mercado (${F.num(expo, 2)} millones de exposición): ganas si cae y pierdes si sube. Necesitas comprar ${F.num(need, 2)} millones para neutralizarlo.` : `Quedaste largo en mercado (+${F.num(expo, 2)} millones de exposición): ganas si sube y pierdes si cae. Con ${F.num(need, 2)} millones quedarías neutral.`;
      });
    }
  };
})();
