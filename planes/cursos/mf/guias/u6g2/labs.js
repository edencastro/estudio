/* Laboratorios de la Guía U6·G2 · Futuros y swaps. */
window.LABS = window.LABS || {};
window.LABS.u6g2 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  return {
    margen(el, H) {
      const F = H.FIN; let seed = 5;
      el.innerHTML = `<div class="lbl">Laboratorio · Cuenta de margen</div><div class="pred"><b>Predice antes de mover:</b> si el dólar cae 3% en el mes, ¿cuántos llamados al margen recibe el importador con 5% de margen inicial?</div>
        <div class="ctrls">${sl('mg-m', 'Margen inicial', 2, 15, .5, 5)}${sl('mg-d', 'Tendencia del dólar en el mes', -6, 6, .5, -3)}</div><p><button type="button" class="btn mg-new">Otra simulación</button></p><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">20 contratos largos a $4.200 (USD 1 millón). 22 días con volatilidad de 0,7% diario. Mantenimiento: 75% del margen inicial; cada llamado repone hasta el margen inicial. Línea azul: saldo de la cuenta; ámbar punteada: mantenimiento.</p>`;
      const go = () => {
        const m = +H.$('#mg-m', el).value / 100, tr = +H.$('#mg-d', el).value / 100, R = rng(seed), M0 = 20 * 50000 * 4200 * m, mant = .75 * M0;
        let p = 4200, s = M0, calls = 0, aport = 0, acum = 0; const a = [[0, s / 1e6]], b = [[0, mant / 1e6]];
        for (let d = 1; d <= 22; d++) { const u1 = Math.max(R(), 1e-12), u2 = R(), z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); const np = p * (1 + tr / 22 + .007 * z); const mtm = (np - p) * 1e6; s += mtm; acum += mtm; p = np; if (s < mant) { calls++; aport += M0 - s; s = M0 } a.push([d, s / 1e6]); b.push([d, mant / 1e6]) }
        H.$('.o', el).innerHTML = kp([['Llamados al margen', F.num(calls, 0), 1], ['Dinero aportado', F.num(aport / 1e6, 1) + ' millones'], ['MTM acumulado', F.num(acum / 1e6, 1) + ' millones'], ['Futuro al final', '$' + F.num(p, 0)]]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => 'Día ' + F.num(x, 0), fy: (v) => F.num(v, 0), label: 'Saldo de la cuenta de margen en millones de pesos' });
        H.$('.verdict', el).innerHTML = calls === 0 ? (acum >= 0 ? 'Sin llamados: el dólar se movió a favor del importador y su cuenta creció.' : 'El dólar bajó, pero el margen alcanzó a absorber la pérdida sin llamados.') : `<b>${calls} ${calls === 1 ? 'llamado' : 'llamados'} al margen</b> y ${F.num(aport / 1e6, 1)} millones aportados. La cobertura funciona (lo que gana o pierde el futuro se compensa con lo que pagará por sus dólares), pero la tesorería debe tener esa liquidez durante el mes. ` + (m < .05 ? 'Con un margen bajo, los llamados llegan más seguido.' : '');
      };
      H.$('.mg-new', el).onclick = () => { seed = (seed * 48271) % 2147483647 || 3; go() };
      bind(el, H, (id, v) => F.num(v, 1) + '%', go);
    },
    swap(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Swap de tasas: fijo contra IBR</div><div class="pred"><b>Predice antes de mover:</b> si el IBR baja durante los 3 años, ¿la empresa que paga fijo en el swap queda peor que sin swap?</div>
        <div class="ctrls">${sl('sw-a', 'IBR año 1', 4, 14, .25, 10)}${sl('sw-b', 'IBR año 2', 4, 14, .25, 8.5)}${sl('sw-c', 'IBR año 3', 4, 14, .25, 9)}${sl('sw-f', 'Tasa fija del swap', 6, 12, .05, 9.40)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Crédito de $10.000 millones a IBR + 2%; pagos anuales. Línea azul: costo anual con swap; ámbar punteada: sin swap. La tasa par de la curva de la Unidad 5 es 9,42%.</p>`;
      bind(el, H, (id, v) => F.num(v, 2) + '%', () => {
        const ib = ['a', 'b', 'c'].map((k) => +H.$('#sw-' + k, el).value / 100), c = +H.$('#sw-f', el).value / 100, N = 1e4;
        const sin = ib.map((r) => (r + .02) * N), con = ib.map(() => (c + .02) * N), neto = ib.map((r) => (r - c) * N);
        const tS = sin.reduce((x, y) => x + y, 0), tC = con.reduce((x, y) => x + y, 0);
        H.$('.o', el).innerHTML = kp([['Costo con swap (3 años)', F.num(tC, 0) + ' millones', 1], ['Sin swap', F.num(tS, 0) + ' millones'], ['Netos del swap', neto.map((x) => F.num(x, 0)).join(' · ')], ['Tasa total con swap', F.fmt(c + .02, 'pct2')]]);
        H.lineChart(H.$('.fig', el), [{ pts: con.map((v, i) => [i + 1, v]) }, { pts: sin.map((v, i) => [i + 1, v]), dash: 1, w: 1.5 }], { fx: (x) => Number.isInteger(x) ? 'Año ' + x : '', fy: (v) => F.num(v, 0), label: 'Costo anual de la deuda en millones, con y sin swap' });
        H.$('.verdict', el).innerHTML = Math.abs(tC - tS) < 5 ? 'Con y sin swap cuesta casi lo mismo: el IBR promedió cerca de la tasa fija.' : tC > tS ? `El IBR quedó por debajo de la tasa fija: sin swap habría pagado ${F.num(tC - tS, 0)} millones menos. Pero eso solo se sabe al final; el swap le dio un costo fijo y conocido de ${F.fmt(c + .02, 'pct2')}.` : `El IBR subió por encima de la tasa fija: el swap le ahorró ${F.num(tS - tC, 0)} millones y le dejó un costo fijo de ${F.fmt(c + .02, 'pct2')}.`;
      });
    }
  };
})();
