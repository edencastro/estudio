/* Laboratorios de la Guía U1·G2 · Créditos y decisiones de inversión. */
window.LABS = window.LABS || {};
window.LABS.u1g2 = (() => {
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const show = (H, i) => { const x = +i.value, f = i.dataset.f, F = H.FIN; return f === 'pct' ? F.num(x, 2) + '%' : f === 'm' ? x + (x === 1 ? ' mes' : ' meses') : f === 'a' ? x + (x === 1 ? ' año' : ' años') : f === 'mm' ? F.num(x, 0) + ' millones' : i.value };
  const bind = (el, H, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { if (o) o.textContent = show(H, i); go() }; if (o) o.textContent = show(H, i) }); H.$$('select', el).forEach((s) => { s.onchange = go }); go() };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const mill = (F, x) => (x < 0 ? '−$' : '$') + F.num(Math.abs(x) / 1e6, 2) + ' M';
  const pmt = (i, n, p) => Math.abs(i) < 1e-12 ? p / n : p * i / (1 - (1 + i) ** -n);
  const npv = (r, fl) => fl.reduce((s, f, t) => s + f / (1 + r) ** t, 0);
  const irr = (fl) => { let lo = -0.99, hi = 2; if (npv(lo, fl) * npv(hi, fl) > 0) return NaN; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; npv(lo, fl) * npv(m, fl) <= 0 ? hi = m : lo = m } return (lo + hi) / 2 };
  return {
    amort(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Cuota fija frente a abono constante</div><div class="pred"><b>Predice antes de mover:</b> si subes la tasa al 30% E.A., ¿la diferencia de intereses entre los dos sistemas crece o se achica?</div>
        <div class="ctrls">${sl('am-p', 'Préstamo', 50, 1000, 10, 350, 'mm')}${sl('am-r', 'Tasa efectiva anual', 2, 40, .5, 15, 'pct')}${sl('am-n', 'Plazo', 2, 60, 1, 10, 'm')}</div><div class="o"></div><div class="fig"></div><p class="small">Saldo de la deuda mes a mes. Línea oscura: cuota fija. Línea más clara: abono constante a capital.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const P = v(el, 'am-p') * 1e6, i = (1 + v(el, 'am-r') / 100) ** (1 / 12) - 1, n = v(el, 'am-n'), c = pmt(i, n, P);
        let s1 = P, s2 = P, i1 = 0, i2 = 0; const a = [[0, P / 1e6]], b = [[0, P / 1e6]];
        for (let t = 1; t <= n; t++) { const x1 = s1 * i; i1 += x1; s1 -= c - x1; const x2 = s2 * i; i2 += x2; s2 -= P / n; a.push([t, Math.max(0, s1) / 1e6]); b.push([t, Math.max(0, s2) / 1e6]) }
        H.$('.o', el).innerHTML = kp([['Cuota fija', mill(F, c), 1], ['Intereses, cuota fija', mill(F, i1)], ['Intereses, abono constante', mill(F, i2)]]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1 }], { fx: (x) => 'Mes ' + F.num(x, 0), fy: (x) => F.num(x, 0), label: 'Saldo en millones con cuota fija y con abono constante' });
        H.$('.verdict', el).innerHTML = `El abono constante paga <b>${mill(F, i1 - i2)}</b> menos de intereses (${F.num((i1 - i2) / i1 * 100, 1)}% menos), porque su saldo va siempre por debajo. Su primera cuota es ${mill(F, P / n + P * i)}, ${F.num((P / n + P * i) / c * 100 - 100, 1)}% más alta que la cuota fija: menos intereses a cambio de más caja al principio.`;
      });
    },
    abono(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · ¿Bajar la cuota o bajar el plazo?</div><div class="pred"><b>Predice antes de mover:</b> si abonas en el mes 1 en vez del mes 4, ¿el ahorro de bajar el plazo crece o se achica?</div>
        <div class="ctrls">${sl('ab-a', 'Abono extraordinario', 0, 400, 10, 100, 'mm')}${sl('ab-m', 'Mes del abono', 1, 9, 1, 4, 'm')}</div><div class="o"></div><p class="verdict"></p><p class="small">Crédito de $700 millones a 10 meses al 12% E.A. El abono se hace junto con la cuota del mes escogido.</p>`;
      bind(el, H, () => {
        const P = 7e8, i = 1.12 ** (1 / 12) - 1, c = pmt(i, 10, P), A = v(el, 'ab-a') * 1e6, m = v(el, 'ab-m');
        let s = P; for (let t = 1; t <= m; t++) s -= c - s * i;
        const base = c * 10 - P;
        if (A >= s) { H.$('.o', el).innerHTML = kp([['Saldo antes del abono', mill(F, s), 1]]); H.$('.verdict', el).textContent = 'El abono alcanza para cancelar todo el saldo: no queda nada que recalcular.'; return }
        const sb = s - A, cn = pmt(i, 10 - m, sb), intBC = c * m + cn * (10 - m) + A - P;
        let x = sb, k = 0, last = 0; while (x > 1e-6 && k < 100) { k++; const it = x * i; if (x + it <= c) { last = x + it; x = 0 } else x -= c - it }
        const intBP = c * m + c * (k - 1) + last + A - P;
        H.$('.o', el).innerHTML = kp([['Cuota nueva (baja cuota)', mill(F, cn), 1], ['Ahorro bajando la cuota', mill(F, base - intBC)], ['Ahorro bajando el plazo', mill(F, base - intBP)], ['Termina en el mes', F.num(m + k, 0)]]);
        H.$('.verdict', el).innerHTML = A === 0 ? 'Sin abono no hay nada que ahorrar.' : `Bajar el plazo ahorra <b>${mill(F, intBC - intBP)}</b> más que bajar la cuota: terminas en el mes ${m + k} en vez del 10. ${m <= 2 ? 'Un abono temprano rinde más: el saldo que eliminas habría pagado intereses casi todo el plazo.' : m >= 8 ? 'Abonar tan tarde ahorra poco: quedan pocos meses de intereses.' : 'Cuanto antes abones, más intereses evitas.'}`;
      });
    },
    gracia(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El costo de la gracia</div><div class="pred"><b>Predice antes de mover:</b> con 6 meses de gracia total en un crédito a 10 meses, ¿la cuota se duplica?</div>
        <div class="ctrls">${sl('gr-g', 'Meses de gracia', 0, 8, 1, 3, 'm')}<div class="ctrl"><label for="gr-t">Tipo de gracia</label><select id="gr-t"><option value="t">A capital e intereses (total)</option><option value="k">Solo a capital</option></select></div></div><div class="o"></div><p class="verdict"></p><p class="small">Crédito de $300 millones a 10 meses al 11% E.A., como en la clase.</p>`;
      bind(el, H, () => {
        const P = 3e8, i = 1.11 ** (1 / 12) - 1, g = v(el, 'gr-g'), tot = H.$('#gr-t', el).value === 't';
        const c0 = pmt(i, 10, P), Sg = tot ? P * (1 + i) ** g : P, c = pmt(i, 10 - g, Sg), pagosG = tot ? 0 : P * i * g, total = pagosG + c * (10 - g);
        H.$('.o', el).innerHTML = kp([['Cuota después de la gracia', mill(F, c), 1], ['Saldo al final de la gracia', mill(F, Sg)], ['Total pagado', mill(F, total)], ['Sin gracia', mill(F, c0 * 10)]]);
        H.$('.verdict', el).innerHTML = g === 0 ? 'Sin gracia: 10 cuotas iguales.' : `Con ${g} ${g === 1 ? 'mes' : 'meses'} de gracia ${tot ? 'total' : 'a capital'}, la cuota sube ${F.num((c / c0 - 1) * 100, 0)}% y pagas en total ${mill(F, total - c0 * 10)} más. ${tot ? 'Los intereses de la gracia se sumaron al saldo y también pagaron intereses.' : 'Pagaste los intereses durante la gracia, así que el saldo no creció; aun así pagas más porque el capital se devuelve más tarde.'}`;
      });
    },
    vpn(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El perfil del VPN</div><div class="pred"><b>Predice antes de mover:</b> si el valor terminal se calcula con una perpetuidad que crece 3%, ¿la TIR sube mucho o poco?</div>
        <div class="ctrls">${sl('vp-k', 'Costo de capital', 2, 30, .5, 10, 'pct')}${sl('vp-g', 'Crecimiento del valor terminal', 0, 5, .5, 0, 'pct')}</div><div class="o"></div><div class="fig"></div><p class="small">Flujo de la clase: −1.000; 150; 100; 0; 25; 500; 100; 100; y 200 en el año 8 más un valor terminal de 200 × (1 + g)/(k − g). Con g = 0 es 200/k, como en la clase. La curva muestra el VPN a cada tasa con el valor terminal fijo del costo escogido.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const k = v(el, 'vp-k') / 100, g = v(el, 'vp-g') / 100;
        if (k - g < 0.01) { H.$('.o', el).innerHTML = kp([['Costo menos crecimiento', F.fmt(k - g, 'pct2'), 1]]); H.$('.fig', el).innerHTML = ''; H.$('.verdict', el).textContent = 'El crecimiento está demasiado cerca del costo de capital: el valor terminal se vuelve enorme o negativo. Gordon exige g bastante menor que k.'; return }
        const vt = 200 * (1 + g) / (k - g), fl = [-1000, 150, 100, 0, 25, 500, 100, 100, 200 + vt], V = npv(k, fl), T = irr(fl);
        H.$('.o', el).innerHTML = kp([['VPN', F.num(V, 2), 1], ['TIR', isFinite(T) ? F.fmt(T, 'pct2') : 'Sin TIR'], ['Valor terminal', F.num(vt, 0)]]);
        const pts = []; for (let r = .01; r <= .4001; r += .01) pts.push([r * 100, npv(r, fl)]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 0) + '%', fy: (x) => F.num(x, 0), yref: 0, dots: [[k * 100, V]], label: 'VPN del proyecto según la tasa de descuento' });
        H.$('.verdict', el).innerHTML = `${V > 0 ? 'Acepta' : 'Rechaza'}: al ${F.num(k * 100, 1)}% el VPN es ${F.num(V, 2)}${isFinite(T) ? ` y la TIR (${F.fmt(T, 'pct2')}) ${T > k ? 'supera' : 'no alcanza'} el costo de capital` : ''}. El valor terminal pesa ${F.num(vt / (1 + k) ** 8 / (V + 1000) * 100, 0)}% del valor de los flujos: la decisión depende mucho de él.`;
      });
    },
    tirm(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · TIR y TIRM del apartamento</div><div class="pred"><b>Predice antes de mover:</b> ¿con qué tasa de reinversión mensual la TIRM iguala a la TIR?</div>
        <div class="ctrls">${sl('tm-r', 'Arriendo mensual (% del precio)', 0.2, 2, .05, 1.2, 'pct')}${sl('tm-v', 'Valorización en el año', -10, 15, .5, 6, 'pct')}${sl('tm-re', 'Reinversión mensual', 0, 2, .05, .5, 'pct')}</div><div class="o"></div><p class="verdict"></p><p class="small">Apartamento de $700 millones, 12 meses de arriendo y venta al final del mes 12. Tasas mensuales llevadas a E.A.</p>`;
      bind(el, H, () => {
        const P = 7e8, r = v(el, 'tm-r') / 100, val = v(el, 'tm-v') / 100, re = v(el, 'tm-re') / 100;
        const fl = [-P, ...Array(11).fill(P * r), P * r + P * (1 + val)], T = irr(fl), ea = (1 + T) ** 12 - 1;
        const vf = fl.slice(1).reduce((s, f, t) => s + f * (1 + re) ** (11 - t), 0), tm = (vf / P) ** (1 / 12) - 1, tme = (1 + tm) ** 12 - 1;
        H.$('.o', el).innerHTML = kp([['TIR (E.A.)', F.fmt(ea, 'pct2'), 1], ['TIRM (E.A.)', F.fmt(tme, 'pct2')], ['TIR mensual', F.fmt(T, 'pct3')]]);
        H.$('.verdict', el).innerHTML = Math.abs(re - T) < 0.0003 ? 'La reinversión es igual a la TIR mensual: TIR y TIRM coinciden. Ese es el supuesto escondido de la TIR.' : `Reinviertes al ${F.num(re * 100, 2)}% mensual, ${re < T ? 'por debajo' : 'por encima'} de la TIR mensual (${F.fmt(T, 'pct3')}), así que la TIRM queda ${re < T ? 'por debajo' : 'por encima'} de la TIR. ${val < 0 ? 'Con valorización negativa, el arriendo tiene que compensar la pérdida en el precio.' : ''}`;
      });
    },
    gordon(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Qué tan sensible es Gordon</div><div class="pred"><b>Predice antes de mover:</b> con la tasa en 8%, ¿cuánto sube el valor si el crecimiento pasa de 3% a 5%: 20%, 70% o más?</div>
        <div class="ctrls">${sl('go-i', 'Tasa de descuento', 4, 20, .25, 8, 'pct')}${sl('go-g', 'Crecimiento perpetuo', -2, 10, .25, 3, 'pct')}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Local que paga $12 millones el primer año.</p>`;
      bind(el, H, () => {
        const i = v(el, 'go-i') / 100, g = v(el, 'go-g') / 100, I = 12e6;
        if (g >= i - 0.0025) { H.$('.o', el).innerHTML = kp([['i − g', F.fmt(i - g, 'pct2'), 1]]); H.$('.fig', el).innerHTML = ''; H.$('.verdict', el).textContent = 'El crecimiento iguala o supera la tasa: la fórmula de Gordon no aplica. Ningún flujo puede crecer para siempre más rápido de lo que se descuenta.'; return }
        const V = I / (i - g), V0 = I / i;
        H.$('.o', el).innerHTML = kp([['Valor con crecimiento', mill(F, V), 1], ['Sin crecimiento', mill(F, V0)], ['Múltiplo del flujo', F.num(V / I, 1) + ' veces']]);
        const pts = []; for (let x = -0.02; x <= i - 0.005 + 1e-9; x += 0.0025) pts.push([x * 100, I / (i - x) / 1e6]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 1) + '%', fy: (x) => F.num(x, 0), dots: [[g * 100, V / 1e6]], label: 'Valor del local en millones según el crecimiento perpetuo' });
        const up = I / (i - g - 0.01);
        H.$('.verdict', el).innerHTML = `Vale ${mill(F, V)}, ${F.num(V / I, 1)} veces el flujo del primer año. ${g + 0.01 < i ? `Un punto más de crecimiento lo subiría a ${mill(F, up)} (+${F.num((up / V - 1) * 100, 0)}%): ` : ''}${i - g < 0.03 ? 'con i − g tan pequeño, el valor es muy frágil.' : 'la sensibilidad crece a medida que g se acerca a i.'}`;
      });
    }
  };
})();
