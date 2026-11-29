/* Laboratorios de la Guía U1·G1 · Valor del dinero y tasas. Cada laboratorio recibe su contenedor y H (utilidades del motor). */
window.LABS = window.LABS || {};
window.LABS.u1g1 = (() => {
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const show = (H, i) => {
    const x = +i.value, f = i.dataset.f, F = H.FIN;
    return f === 'pct' ? F.num(x, 2) + '%' : f === 'a' ? x + (x === 1 ? ' año' : ' años') : f === 'm' ? x + (x === 1 ? ' mes' : ' meses') : f === 'mm' ? F.num(x, 0) + ' millones' : f === 'trm' ? '$' + F.num(x, 0) : f === 'log' ? F.num(10 ** x, 0) + ' veces' : i.value;
  };
  const bind = (el, H, go) => {
    H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { if (o) o.textContent = show(H, i); go() }; if (o) o.textContent = show(H, i) });
    H.$$('select', el).forEach((s) => { s.onchange = go });
    go();
  };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const mill = (F, x) => '$' + F.num(x / 1e6, 1) + ' M';
  return {
    // Parte 1: compuesto frente a simple
    equivalencia(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Interés compuesto frente a simple</div><div class="pred"><b>Predice antes de mover:</b> si duplicas el plazo de 10 a 20 años, ¿el valor futuro se duplica, más que se duplica o menos?</div>
        <div class="ctrls">${sl('eq-va', 'Valor de hoy', 50, 1000, 10, 350, 'mm')}${sl('eq-i', 'Tasa efectiva anual', 0.5, 20, .25, 7, 'pct')}${sl('eq-n', 'Plazo', 1, 40, 1, 10, 'a')}</div><div class="o"></div><div class="fig"></div><p class="small">Línea oscura: interés compuesto, VA × (1 + i)<sup>n</sup>. Línea más clara: interés simple, VA × (1 + i × n).</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const va = v(el, 'eq-va') * 1e6, i = v(el, 'eq-i') / 100, n = v(el, 'eq-n');
        const vf = va * (1 + i) ** n, vs = va * (1 + i * n), dob = Math.log(2) / Math.log(1 + i);
        H.$('.o', el).innerHTML = kp([['Valor futuro', mill(F, vf), 1], ['Con interés simple', mill(F, vs)], ['Se duplica en', F.num(dob, 1) + ' años']]);
        const c = [], s = []; for (let t = 0; t <= n; t += Math.max(1, Math.round(n / 40))) { c.push([t, va * (1 + i) ** t / 1e6]); s.push([t, va * (1 + i * t) / 1e6]) }
        if (c[c.length - 1][0] !== n) { c.push([n, vf / 1e6]); s.push([n, vs / 1e6]) }
        H.lineChart(H.$('.fig', el), [{ pts: c }, { pts: s, dash: 1, w: 1.8 }], { fx: (x) => F.num(x, 0) + ' a', fy: (x) => F.num(x, 0), dots: [[n, vf / 1e6]], label: 'Valor en millones de pesos según el plazo, con interés compuesto y simple' });
        const ratio = vf / vs;
        H.$('.verdict', el).innerHTML = `Con ${F.num(i * 100, 2)}% por ${n} ${n === 1 ? 'año' : 'años'}, el compuesto da <b>${F.num((ratio - 1) * 100, 1)}% más</b> que el simple${n === 1 ? ': en un solo período son iguales' : ''}. ${n > 1 ? `Doblar el plazo a ${2 * n} años multiplica el valor futuro por ${F.num((1 + i) ** n, 2)}, no por 2: el crecimiento es exponencial.` : ''}`;
      });
    },
    // Parte 2: anualidad y gradiente geométrico
    anualidad(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Cuota, intereses y plazo</div><div class="pred"><b>Predice antes de mover:</b> si alargas el crédito de 5 a 10 años, ¿la cuota baja a la mitad? ¿Y qué pasa con los intereses totales?</div>
        <div class="ctrls">${sl('an-vp', 'Monto del crédito', 50, 1000, 10, 500, 'mm')}${sl('an-i', 'Tasa efectiva anual', 1, 30, .25, 12, 'pct')}${sl('an-n', 'Plazo', 1, 30, 1, 5, 'a')}</div><div class="o"></div><div class="fig"></div><p class="small">Línea oscura: la parte de cada cuota que es interés. Línea más clara: la parte que abona a capital. Las dos suman la cuota.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const vp = v(el, 'an-vp') * 1e6, i = v(el, 'an-i') / 100, n = v(el, 'an-n');
        const c = vp * i / (1 - (1 + i) ** -n), tot = c * n;
        let s = vp; const ip = [], kp2 = [];
        for (let t = 1; t <= n; t++) { const it = s * i, k = c - it; ip.push([t, it / 1e6]); kp2.push([t, k / 1e6]); s -= k }
        H.$('.o', el).innerHTML = kp([['Cuota anual', mill(F, c), 1], ['Total pagado', mill(F, tot)], ['Intereses', mill(F, tot - vp)]]);
        if (n === 1) { ip.unshift([0, ip[0][1]]); kp2.unshift([0, kp2[0][1]]) }
        H.lineChart(H.$('.fig', el), [{ pts: ip }, { pts: kp2 }], { fx: (x) => 'Año ' + F.num(x, 0), fy: (x) => F.num(x, 0), label: 'Interés y abono a capital de cada cuota, en millones' });
        const c2 = vp * i / (1 - (1 + i) ** -(2 * n));
        H.$('.verdict', el).innerHTML = `Si el plazo fuera de ${2 * n} años, la cuota bajaría a ${mill(F, c2)}: ${F.num(c2 / c * 100, 0)}% de la actual, no 50%, y los intereses totales subirían de ${mill(F, tot - vp)} a ${mill(F, c2 * 2 * n - vp)}. ${n > 1 ? `En el año 1 la cuota es ${F.num(ip[0][1] / (c / 1e6) * 100, 0)}% interés; en el año ${n}, ${F.num(ip[n - 1][1] / (c / 1e6) * 100, 0)}%.` : ''}`;
      });
    },
    // Parte 3: nominal y efectiva
    nominal(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Una nominal, distintas capitalizaciones</div><div class="pred"><b>Predice antes de mover:</b> con la misma nominal de 24%, ¿cuánto más cobra una capitalización mensual que una anual? ¿Y una diaria que una mensual?</div>
        <div class="ctrls">${sl('no-j', 'Tasa nominal anual', 1, 60, .5, 24, 'pct')}<div class="ctrl"><label for="no-m">Capitalización</label><select id="no-m"><option value="1">Anual (m = 1)</option><option value="2">Semestral (m = 2)</option><option value="4">Trimestral (m = 4)</option><option value="12" selected>Mensual (m = 12)</option><option value="365">Diaria (m = 365)</option></select></div></div><div class="o"></div><div class="fig"></div><p class="small">La curva muestra la efectiva anual de la misma nominal según cuántas veces se capitaliza al año. La línea punteada es el techo: la capitalización continua.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const j = v(el, 'no-j') / 100, m = +H.$('#no-m', el).value, ip = j / m, ea = (1 + ip) ** m - 1, top = Math.exp(j) - 1;
        H.$('.o', el).innerHTML = kp([['Efectiva anual', F.fmt(ea, 'pct2'), 1], ['Tasa del período', F.fmt(ip, 'pct3')], ['Techo continuo', F.fmt(top, 'pct2')]]);
        const pts = [1, 2, 3, 4, 6, 12, 24, 52, 365].map((k) => [Math.log10(k), ((1 + j / k) ** k - 1) * 100]);
        H.lineChart(H.$('.fig', el), [{ pts }, { pts: [[0, top * 100], [Math.log10(365), top * 100]], dash: 1, w: 1.5 }], { fx: (x) => 'm = ' + F.num(10 ** x, 0), fy: (x) => F.num(x, 1) + '%', dots: [[Math.log10(m), ea * 100]], label: 'Efectiva anual según la capitalización, para una nominal fija' });
        const e1 = j, e12 = (1 + j / 12) ** 12 - 1, e365 = (1 + j / 365) ** 365 - 1;
        H.$('.verdict', el).innerHTML = `Con ${F.num(j * 100, 1)}% nominal, pasar de capitalización anual a mensual sube la efectiva <b>${F.num((e12 - e1) * 1e4, 0)} pb</b>; de mensual a diaria, solo ${F.num((e365 - e12) * 1e4, 0)} pb. ${j >= .3 ? 'Con tasas altas la capitalización pesa mucho: por eso los créditos de consumo caros se anuncian en nominal.' : 'Cada aumento de la frecuencia aporta menos que el anterior: hay un techo.'}`;
      });
    },
    // Parte 4: hacia la continua
    continuo(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El camino hacia e</div><div class="pred"><b>Predice antes de mover:</b> con 100% nominal capitalizado un millón de veces al año, ¿un peso se vuelve más de 3 pesos?</div>
        <div class="ctrls">${sl('ct-j', 'Tasa nominal anual', 1, 100, 1, 10, 'pct')}${sl('ct-k', 'Capitalizaciones al año (escala log)', 0, 7, .25, 1, 'log')}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p>`;
      bind(el, H, () => {
        const j = v(el, 'ct-j') / 100, m = Math.round(10 ** v(el, 'ct-k')), ea = (1 + j / m) ** m - 1, top = Math.exp(j) - 1;
        H.$('.o', el).innerHTML = kp([['Efectiva anual', F.fmt(ea, 'pct3'), 1], ['Techo continuo', F.fmt(top, 'pct3')], ['Le falta', F.num((top - ea) * 1e4, 1) + ' pb']]);
        const pts = []; for (let x = 0; x <= 7.001; x += .25) { const k = Math.round(10 ** x); pts.push([x, (1 + j / k) ** k]) }
        H.lineChart(H.$('.fig', el), [{ pts }, { pts: [[0, Math.exp(j)], [7, Math.exp(j)]], dash: 1, w: 1.5 }], { fx: (x) => F.num(10 ** x, 0), fy: (x) => F.num(x, 3), dots: [[Math.log10(m), 1 + ea]], label: 'Valor de un peso al cabo de un año según cuántas veces se capitaliza al año (eje en escala logarítmica)' });
        H.$('.verdict', el).innerHTML = `Capitalizando ${F.num(m, 0)} ${m === 1 ? 'vez' : 'veces'} al año, un peso se vuelve ${F.num(1 + ea, 4)}; el techo es e<sup>${F.num(j, 2)}</sup> = ${F.num(Math.exp(j), 4)}. ${j === 1 ? 'Con 100% nominal el techo es el número e: nunca llegas a 3.' : top - ea < 1e-5 ? 'Ya estás prácticamente en el techo: capitalizar más no cambia nada.' : 'Todavía hay distancia al techo, pero cada aumento de la frecuencia la acorta menos.'}`;
      });
    },
    // Parte 5: DTF + spread NATA
    dtf(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El costo real de DTF + spread</div><div class="pred"><b>Predice antes de mover:</b> si el spread sube de 5 a 10 puntos NATA, ¿el error de sumar directo a la DTF se duplica, crece más o crece menos?</div>
        <div class="ctrls">${sl('dt-d', 'DTF (E.A.)', 2, 20, .25, 11, 'pct')}${sl('dt-s', 'Spread (puntos NATA)', 0, 15, .25, 5, 'pct')}</div><div class="o"></div><div class="steps scroll"></div><p class="verdict"></p>`;
      bind(el, H, () => {
        const d = v(el, 'dt-d') / 100, s = v(el, 'dt-s') / 100;
        const tv = (1 + d) ** .25 - 1, ta = tv / (1 + tv), na = ta * 4, na2 = na + s, ta2 = na2 / 4, tv2 = ta2 / (1 - ta2), ea = (1 + tv2) ** 4 - 1, mala = d + s;
        H.$('.o', el).innerHTML = kp([['Costo efectivo anual', F.fmt(ea, 'pct2'), 1], ['Sumando directo', F.fmt(mala, 'pct2')], ['Error', F.num((ea - mala) * 1e4, 0) + ' pb']]);
        H.$('.steps', el).innerHTML = `<table><tr><th>Paso</th><th class="r">Tasa</th></tr>${[['1. DTF trimestral vencida', tv], ['2. Trimestral anticipada', ta], ['3. NATA', na], ['4. NATA + spread', na2], ['5. Trimestral anticipada', ta2], ['6. Trimestral vencida', tv2]].map(([k, x]) => `<tr><td>${k}</td><td class="r">${F.fmt(x, 'pct3')}</td></tr>`).join('')}<tr><td><b>Efectiva anual</b></td><td class="r"><b>${F.fmt(ea, 'pct3')}</b></td></tr></table>`;
        const s2 = Math.min(.3, 2 * s), na3 = na + s2, ta3 = na3 / 4, ea2 = (1 + ta3 / (1 - ta3)) ** 4 - 1, err2 = ea2 - (d + s2), err = ea - mala;
        H.$('.verdict', el).innerHTML = s === 0 ? 'Sin spread, el costo vuelve a ser la DTF: ir y volver por NATA no cambia nada.' : `Sumar directo subestima el costo en <b>${F.num(err * 1e4, 0)} pb</b>. Con el doble de spread (${F.num(s2 * 100, 2)} puntos) el error sería de ${F.num(err2 * 1e4, 0)} pb: ${err2 > 2.05 * err ? 'crece más que el doble' : 'crece más o menos el doble'}, porque lo anticipado y la capitalización actúan sobre una tasa más alta.`;
      });
    },
    // Parte 6: pesos, dólares e inflación
    dolares(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Invertir en dólares desde pesos</div><div class="pred"><b>Predice antes de mover:</b> ¿a qué TRM final tendrías que vender para no ganar ni perder en pesos, si el dólar te rinde 5%?</div>
        <div class="ctrls">${sl('us-i', 'Rentabilidad en dólares (E.A.)', 0, 15, .25, 5, 'pct')}${sl('us-s1', 'TRM al vender', 2400, 4200, 50, 3500, 'trm')}${sl('us-m', 'Plazo', 1, 36, 1, 10, 'm')}</div><div class="o"></div><p class="verdict"></p><p class="small">Inviertes $300 millones con la TRM inicial en $3.000.</p>`;
      bind(el, H, () => {
        const iu = v(el, 'us-i') / 100, s1 = v(el, 'us-s1'), m = v(el, 'us-m');
        const fi = (1 + iu) ** (m / 12), dev = s1 / 3000 - 1, tot = fi * (1 + dev) - 1, mala = fi - 1 + dev, ea = (1 + tot) ** (12 / m) - 1, eq = 3000 / fi;
        H.$('.o', el).innerHTML = kp([['Rentabilidad en pesos', F.fmt(tot, 'pct2'), 1], ['En efectiva anual', F.fmt(ea, 'pct2')], ['Sumando las dos', F.fmt(mala, 'pct2')], ['TRM de equilibrio', '$' + F.num(eq, 0)]]);
        H.$('.verdict', el).innerHTML = `${tot >= 0 ? 'Ganas' : 'Pierdes'} <b>${F.fmt(Math.abs(tot), 'pct2')}</b> en pesos en ${m} ${m === 1 ? 'mes' : 'meses'}. La suma ${Math.abs(tot - mala) < 5e-5 ? 'casi coincide' : `se equivoca en ${F.num(Math.abs(tot - mala) * 1e4, 0)} pb`}: el término cruzado (${F.fmt(fi - 1, 'pct2')} × ${F.fmt(dev, 'pct2')}) es ${dev >= 0 ? 'positivo cuando el dólar sube' : 'negativo cuando el dólar baja'}. Por debajo de una TRM de $${F.num(eq, 0)} pierdes en pesos aunque ganes en dólares.`;
      });
    }
  };
})();
