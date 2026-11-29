/* Laboratorios de la Guía U6·G3 · Opciones y gestión de riesgo. */
window.LABS = window.LABS || {};
window.LABS.u6g3 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  return {
    payoff(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Perfil de una opción</div><div class="pred"><b>Predice antes de mover:</b> si cambias de comprador de call a vendedor de call, ¿qué pasa con tu pérdida máxima y tu ganancia máxima?</div>
        <div class="ctrls"><div class="ctrl"><label for="po-t">Posición</label><select id="po-t"><option value="lc">Compra de call</option><option value="sc">Venta de call</option><option value="lp">Compra de put</option><option value="sp">Venta de put</option></select></div>${sl('po-k', 'Strike', 3900, 4400, 10, 4150)}${sl('po-p', 'Prima', 20, 300, 5, 160)}${sl('po-s', 'Dólar al vencimiento', 3700, 4700, 10, 4200)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Beneficio por dólar al vencimiento, después de la prima. Línea azul: tu posición; ámbar punteada: comprar o vender el dólar a plazo al strike, para comparar. El punto es tu escenario.</p>`;
      const go = () => {
        const t = H.$('#po-t', el).value, K = +H.$('#po-k', el).value, pr = +H.$('#po-p', el).value, ST = +H.$('#po-s', el).value;
        const call = t[1] === 'c', lng = t[0] === 'l', g = (x) => (lng ? 1 : -1) * (Math.max(call ? x - K : K - x, 0) - pr);
        const be = call ? K + pr : K - pr, b = g(ST);
        const maxG = lng ? (call ? 'Ilimitada' : F.fmt(K - pr, 'cop')) : F.fmt(pr, 'cop'), maxL = lng ? F.fmt(pr, 'cop') : (call ? 'Ilimitada' : F.fmt(K - pr, 'cop'));
        H.$('.o', el).innerHTML = kp([['Beneficio por dólar', F.fmt(b, 'cop'), 1], ['Punto de equilibrio', F.fmt(be, 'cop')], ['Ganancia máxima', maxG], ['Pérdida máxima', maxL]]);
        const a = [], f = []; for (let x = 3700; x <= 4700; x += 10) { a.push([x, g(x)]); f.push([x, (lng === call ? 1 : -1) * (x - K)]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: f, dash: 1, w: 1.5 }], { fx: (x) => '$' + F.num(x, 0), fy: (v) => F.num(v, 0), yref: 0, dots: [[ST, b]], label: 'Beneficio por dólar al vencimiento según el precio del dólar' });
        H.$('.verdict', el).innerHTML = lng ? (b > 0 ? `Ganas ${F.fmt(b, 'cop')} por dólar: el dólar pasó el punto de equilibrio (${F.fmt(be, 'cop')}).` : `Pierdes ${F.fmt(-b, 'cop')} por dólar, como máximo la prima. Para ganar, el dólar tendría que pasar de ${F.fmt(be, 'cop')}.`) : (b >= 0 ? `Como vendedor te quedas con ${F.fmt(b, 'cop')} por dólar: cobraste la prima y el comprador ${b === pr ? 'no ejerció' : 'ejerció poco'}.` : `<b>Como vendedor pierdes ${F.fmt(-b, 'cop')} por dólar.</b> Ganas como máximo la prima, pero tu pérdida ${call ? 'no tiene techo' : 'puede ser grande'}.`);
      };
      H.$('#po-t', el).onchange = go;
      bind(el, H, (id, v) => '$' + F.num(v, 0), go);
    },
    paridad(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Paridad put-call</div><div class="pred"><b>Predice antes de mover:</b> si el strike es igual al forward, ¿qué relación hay entre la call y la put?</div>
        <div class="ctrls">${sl('pp-k', 'Strike', 3900, 4300, 10, 4080)}${sl('pp-c', 'Prima de la call', 30, 300, 1, 125)}${sl('pp-m', 'Prima de la put en el mercado', 10, 300, 1, 85)}</div><div class="o"></div><p class="verdict"></p><p class="small">Spot de $4.000, tasa en pesos de 10% y en dólares de 4%, 6 meses: forward de $4.113,77 y DF de 0,9535. Opciones europeas; sin costos de transacción.</p>`;
      bind(el, H, (id, v) => '$' + F.num(v, 0), () => {
        const K = +H.$('#pp-k', el).value, C = +H.$('#pp-c', el).value, Pm = +H.$('#pp-m', el).value, Fw = 4000 * (1.10 / 1.04) ** .5, DF = 1 / 1.10 ** .5, Pt = C - (Fw - K) * DF, gap = Pm - Pt;
        H.$('.o', el).innerHTML = kp([['Put por paridad', Pt > 0 ? F.fmt(Pt, 'cop2') : 'Negativa', 1], ['(F − K) × DF', F.num((Fw - K) * DF, 2)], ['Mercado − paridad', F.num(gap, 2)], ['Por USD 1 millón', F.num(Math.abs(gap), 2) + ' millones']]);
        H.$('.verdict', el).innerHTML = Pt <= 0 ? 'Con esa call y ese strike, la paridad da una put negativa: la call está demasiado barata frente al forward. Compra la call, vende la put y vende forward.' : Math.abs(gap) < 1 ? 'La put del mercado respeta la paridad: no hay arbitraje.' : gap < 0 ? `La put está barata por ${F.num(-gap, 2)}: compra la put, vende la call (corto sintético a ${'$' + F.num(K, 0)}) y compra forward a ${F.fmt(Fw, 'cop2')}. Ganas la diferencia sin riesgo.` : `La put está cara por ${F.num(gap, 2)}: vende la put, compra la call (largo sintético a ${'$' + F.num(K, 0)}) y vende forward a ${F.fmt(Fw, 'cop2')}. Ganas la diferencia sin riesgo.`;
      });
    }
  };
})();
