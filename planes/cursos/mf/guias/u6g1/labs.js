/* Laboratorios de la Guía U6·G1 · Forwards. */
window.LABS = window.LABS || {};
window.LABS.u6g1 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  return {
    cip(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Paridad cubierta de tasas</div><div class="pred"><b>Predice antes de mover:</b> si la tasa en dólares supera a la de pesos, ¿el forward queda por encima o por debajo del spot?</div>
        <div class="ctrls">${sl('ci-r', 'Tasa en pesos (EA)', 0, 16, .25, 10)}${sl('ci-u', 'Tasa en dólares (EA)', 0, 8, .25, 4)}${sl('ci-q', 'Forward que cotiza el mercado a 6 meses', 3950, 4250, 5, 4115)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Spot de $4.000. Línea azul: forward teórico según el plazo, de 0 a 12 meses; el punto marca la cotización de mercado a 6 meses. Sin costos de transacción.</p>`;
      bind(el, H, (id, v) => id === 'ci-q' ? '$' + F.num(v, 0) : F.num(v, 2) + '%', () => {
        const rc = +H.$('#ci-r', el).value / 100, ru = +H.$('#ci-u', el).value / 100, q = +H.$('#ci-q', el).value, S = 4000;
        const f6 = S * ((1 + rc) / (1 + ru)) ** .5, dev = (1 + rc) / (1 + ru) - 1, gap = q - f6;
        H.$('.o', el).innerHTML = kp([['Forward teórico a 6 meses', F.fmt(f6, 'cop2'), 1], ['Puntos', F.num(f6 - S, 2)], ['Devaluación implícita', F.fmt(dev, 'pct2')], ['Mercado − teórico', F.num(gap, 2)]]);
        const pts = []; for (let m = 0; m <= 12; m += .5) pts.push([m, S * ((1 + rc) / (1 + ru)) ** (m / 12)]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 0) + ' m', fy: (v) => '$' + F.num(v, 0), yref: S, dots: [[6, q]], label: 'Forward teórico según el plazo frente a la cotización de mercado' });
        H.$('.verdict', el).innerHTML = Math.abs(gap) < 2 ? 'El mercado cotiza cerca del teórico: no hay arbitraje que valga la pena.' : gap > 0 ? `El forward de mercado está ${F.num(gap, 2)} por encima del teórico: vende forward a ${'$' + F.num(q, 0)} y replica la compra (pide pesos, compra dólares, deposítalos). Ganas ${F.num(gap, 2)} por dólar sin riesgo.` : `El forward de mercado está ${F.num(-gap, 2)} por debajo del teórico: cómpralo y replica la venta (pide dólares, véndelos, deposita los pesos). Ganas ${F.num(-gap, 2)} por dólar sin riesgo.` + (ru > rc ? ' Y como la tasa en dólares supera a la de pesos, el forward teórico queda bajo el spot.' : '');
      });
    },
    cobertura(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Cubrirse o no cubrirse</div><div class="pred"><b>Predice antes de mover:</b> ¿con qué porcentaje de cobertura el importador queda indiferente a lo que haga el dólar?</div>
        <div class="ctrls">${sl('cb-h', 'Porcentaje cubierto con forward', 0, 100, 5, 100)}${sl('cb-s', 'Spot al vencimiento', 3600, 4600, 10, 4300)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Importador que paga USD 1.000.000 en 3 meses; forward al offer de $4.120. Línea azul: lo que paga en millones de pesos según el spot final; ámbar punteada: sin cubrirse.</p>`;
      bind(el, H, (id, v) => id === 'cb-h' ? F.num(v, 0) + '%' : '$' + F.num(v, 0), () => {
        const h = +H.$('#cb-h', el).value / 100, s = +H.$('#cb-s', el).value, pay = (x) => (h * 4120 + (1 - h) * x) * 1e6 / 1e6;
        const p = pay(s), nc = s;
        H.$('.o', el).innerHTML = kp([['Paga (millones)', F.num(p, 1), 1], ['Sin cubrirse pagaría', F.num(nc, 1)], ['Diferencia', (nc - p >= 0 ? 'Ahorra ' : 'Paga de más ') + F.num(Math.abs(nc - p), 1)], ['Rango posible (3.600 – 4.600)', F.num(pay(3600), 0) + ' – ' + F.num(pay(4600), 0)]]);
        const a = [], b = []; for (let x = 3600; x <= 4600; x += 20) { a.push([x, pay(x)]); b.push([x, x]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => '$' + F.num(x, 0), fy: (v) => F.num(v, 0), dots: [[s, p]], label: 'Pago del importador en millones según el spot final' });
        H.$('.verdict', el).innerHTML = h === 1 ? '<b>Cobertura total</b>: la línea es plana. Paga 4.120 millones pase lo que pase; renuncia a ahorrar si el dólar baja.' : h === 0 ? 'Sin cobertura: paga lo que diga el spot. Si el dólar sube a $4.600, el costo sube 480 millones frente al forward.' : `Cobertura parcial: el rango de pagos se reduce a ${F.num(pay(3600), 0)} – ${F.num(pay(4600), 0)} millones. Conserva parte de la ganancia si el dólar baja y parte del riesgo si sube.`;
      });
    }
  };
})();
