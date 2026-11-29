/* Laboratorios de la Guía U2·G1 · Eventos corporativos y operaciones apalancadas. */
window.LABS = window.LABS || {};
window.LABS.u2g1 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  return {
    apal(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Compra apalancada con repo</div><div class="pred"><b>Predice antes de mover:</b> si el castigo baja de 20% a 10%, ¿el llamado al margen llega con una caída mayor o menor?</div>
        <div class="ctrls">${sl('ap-c', 'Castigo del repo (margen inicial)', 10, 100, 5, 20)}${sl('ap-m', 'Margen de mantenimiento', 0, 15, .01, 9.09)}${sl('ap-p', 'Precio final de la acción', 35, 65, .5, 54)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Práctica de la clase: $100 millones propios en acciones a $50, apalancados al máximo. Sin intereses del repo. Línea azul: rendimiento apalancado; línea ámbar: sin apalancar. El punto marca el precio elegido.</p>`;
      bind(el, H, (id, v) => id === 'ap-p' ? '$' + F.num(v, 1) : F.num(v, id === 'ap-c' ? 0 : 2) + '%', () => {
        const c = +H.$('#ap-c', el).value / 100, mm = +H.$('#ap-m', el).value / 100, P1 = +H.$('#ap-p', el).value;
        const V0 = 100 / c, D = V0 - 100, Q = V0 / 50, V1 = Q * P1, E1 = V1 - D, ret = E1 / 100 - 1, mg = E1 / V1, pmc = mm < c ? D / (1 - mm) / Q : null;
        H.$('.o', el).innerHTML = kp([['Rendimiento sobre tu patrimonio', F.fmt(ret, 'pct1'), 1], ['Apalancamiento', F.num(1 / c, 1) + ' veces'], ['Margen actual', E1 > 0 ? F.fmt(mg, 'pct1') : 'Negativo'], ['Precio del llamado', pmc != null ? F.fmt(pmc, 'cop2') : 'Sin llamado']]);
        const pts = [], ptu = []; for (let p = 35; p <= 65; p += .5) { pts.push([p, ((Q * p - D) / 100 - 1) * 100]); ptu.push([p, (p / 50 - 1) * 100]) }
        H.lineChart(H.$('.fig', el), [{ pts }, { pts: ptu }], { fx: (x) => '$' + F.num(x, 0), fy: (y) => F.num(y, 0) + '%', yref: 0, dots: [[P1, ret * 100]], label: 'Rendimiento sobre el patrimonio según el precio final de la acción' });
        H.$('.verdict', el).innerHTML = E1 <= 0 ? '<b>Perdiste todo tu patrimonio</b> y aún debes dinero: el valor de las acciones ya no cubre la deuda.' : pmc != null && P1 <= pmc ? `<b>Llamado al margen.</b> Para volver al margen inicial debes aportar ${F.fmt((c * V1 - E1), 'n1')} millones, o te venden la posición.` : `Sin llamado: el precio tendría que caer a ${pmc != null ? F.fmt(pmc, 'cop2') : '—'} (${pmc != null ? F.fmt(pmc / 50 - 1, 'pct1') : ''}) para que te lo hagan. Con más apalancamiento, ese colchón se achica.`;
      });
    },
    corto(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Venta en corto con TTV</div><div class="pred"><b>Predice antes de mover:</b> ¿a qué precio pierdes todo tu dinero propio? ¿Puedes perder más que eso?</div>
        <div class="ctrls">${sl('ct-g', 'Garantía exigida', 110, 200, 5, 120)}${sl('ct-p', 'Precio final de la acción', 20, 80, .5, 45)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Práctica de la clase: vendes 10 millones de acciones a $50; el dinero de la venta cuenta como garantía. Sin costo financiero.</p>`;
      bind(el, H, (id, v) => id === 'ct-p' ? '$' + F.num(v, 1) : F.num(v, 0) + '%', () => {
        const g = +H.$('#ct-g', el).value / 100, P1 = +H.$('#ct-p', el).value, G = 500 * g, pr = G - 500, E1 = G - 10 * P1, ret = E1 / pr - 1;
        H.$('.o', el).innerHTML = kp([['Rendimiento sobre tu dinero', F.fmt(ret, 'pct1'), 1], ['Dinero propio', F.num(pr, 0) + ' millones'], ['Patrimonio final', F.num(E1, 0) + ' millones'], ['Precio en que lo pierdes todo', F.fmt(G / 10, 'cop2')]]);
        const pts = []; for (let p = 20; p <= 80; p += .5) pts.push([p, ((G - 10 * p) / pr - 1) * 100]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => '$' + F.num(x, 0), fy: (y) => F.num(y, 0) + '%', yref: 0, dots: [[P1, ret * 100]], label: 'Rendimiento del corto según el precio final de la acción' });
        H.$('.verdict', el).innerHTML = E1 < 0 ? `<b>Perdiste más que tu dinero propio</b>: debes recomprar acciones que valen más que todas tus garantías. Por eso la pérdida de un corto no tiene techo.` : P1 < 50 ? `La acción cayó: ganas ${F.fmt(ret, 'pct1')} con un apalancamiento de ${F.num(500 / pr, 1)} veces.` : P1 > 50 ? `La acción subió: pierdes ${F.fmt(-ret, 'pct1')}. Si sigue subiendo hasta ${F.fmt(G / 10, 'cop2')}, pierdes todo.` : 'El precio no cambió: ni ganas ni pierdes, antes del costo de la TTV.';
      });
    }
  };
})();
