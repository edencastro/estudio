/* Laboratorios de la Guía U3·G1 · Matrices y sistemas lineales. Datos: covarianzas anualizadas de MSFT, JPM y CVX (Caso 4, Datos 2026-2) y un mercado de tres estados construido para la guía. */
window.LABS = window.LABS || {};
window.LABS.u3g1 = (() => {
  const MU = [0.138608, 0.299463, 0.097621];
  const S = [[0.075266, 0.016843, 0.007213], [0.016843, 0.055882, 0.018873], [0.007213, 0.018873, 0.057488]];
  const N = ['MSFT', 'JPM', 'CVX'];
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const show = (H, i) => { const x = +i.value, f = i.dataset.f, F = H.FIN; return f === 'pct0' ? F.num(x, 0) + '%' : f === 'r' ? F.num(x, 2) : f === 'n0' ? F.num(x, 0) : i.value };
  const bind = (el, H, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { if (o) o.textContent = show(H, i); go() }; if (o) o.textContent = show(H, i) }); go() };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const mv = (A, x) => A.map((r) => r.reduce((s, a, j) => s + a * x[j], 0));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  const solve3 = (A, b) => { const d = det3(A); return [0, 1, 2].map((k) => det3(A.map((r, i) => r.map((a, j) => (j === k ? b[i] : a)))) / d) };
  const pesos = (el) => { let a = v(el, 'w-1') / 100, b = v(el, 'w-2') / 100; return [a, b, 1 - a - b] };
  return {
    vectores(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El portafolio como vector</div><div class="pred"><b>Predice antes de mover:</b> si pones 80% en JPM y 40% en MSFT, ¿cuánto queda en CVX y qué significa?</div>
        <div class="ctrls">${sl('w-1', 'Peso en MSFT', -20, 120, 5, 50, 'pct0')}${sl('w-2', 'Peso en JPM', -20, 120, 5, 30, 'pct0')}</div><div class="o"></div><p class="small">El peso de CVX es 1 − w<sub>MSFT</sub> − w<sub>JPM</sub>, para que se cumpla 1′w = 1. Retornos esperados anualizados del Caso 4: MSFT 13,86%, JPM 29,95% y CVX 9,76%.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const w = pesos(el), rp = dot(w, MU), nr = Math.sqrt(dot(w, w));
        H.$('.o', el).innerHTML = kp([['w′μ', F.fmt(rp, 'pct2'), 1], ['Peso en CVX', F.fmt(w[2], 'pct0')], ['1′w', F.num(w[0] + w[1] + w[2], 2)], ['Norma ‖w‖', F.num(nr, 3)]]);
        const cortos = w.map((x, i) => (x < -1e-9 ? N[i] : '')).filter(Boolean);
        H.$('.verdict', el).innerHTML = `w′μ = ${w.map((x, i) => F.num(x, 2) + ' × ' + F.fmt(MU[i], 'pct2')).join(' + ')} = ${F.fmt(rp, 'pct2')}. ${cortos.length ? `Hay venta en corto en ${cortos.join(' y ')}: el peso negativo financia los demás y los pesos siguen sumando 1.` : 'Sin ventas en corto, el retorno queda entre el menor y el mayor de los tres.'} La norma (${F.num(nr, 3)}) crece con la concentración: con pesos iguales es 0,577, y con todo en un activo, 1.`;
      });
    },
    rango(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · ¿El tercer activo agrega una dimensión?</div><div class="pred"><b>Predice antes de mover:</b> si el tercer activo es 99% fondo y 1% call, ¿el mercado es completo?</div>
        <div class="ctrls">${sl('rg-k', 'Mezcla del tercer activo: % de call (el resto es fondo)', 0, 100, 1, 0, 'pct0')}</div><div class="o"></div><p class="small">Bono (1, 1, 1), acción (60, 100, 140), fondo (80, 100, 120) y call con strike 100 (0, 0, 40). El tercer activo paga (1 − k) × fondo + k × call.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const k = v(el, 'rg-k') / 100, t = [80 * (1 - k), 100 * (1 - k), 120 * (1 - k) + 40 * k];
        const A = [[1, 60, t[0]], [1, 100, t[1]], [1, 140, t[2]]], d = det3(A), r = Math.abs(d) > 1e-9 ? 3 : 2;
        H.$('.o', el).innerHTML = kp([['Rango', String(r), 1], ['Determinante', F.num(d, 1)], ['Pago del tercer activo', t.map((x) => F.num(x, 1)).join(' · ')]]);
        H.$('.verdict', el).innerHTML = r === 2 ? 'Con k = 0 el tercer activo es el fondo, combinación del bono y la acción: el determinante es 0, el rango 2 y el mercado no es completo. No puedes construir, por ejemplo, un pago que solo se cobre en auge.' : `Basta un poco de call (${F.num(k * 100, 0)}%) para que el pago deje de estar en el plano del bono y la acción: el determinante ya no es cero (${F.num(d, 1)}) y el rango es 3. El mercado es completo, aunque con un determinante chico las réplicas usan posiciones grandes.`;
      });
    },
    cuadratica(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · w′Σw y el aporte de cada activo</div><div class="pred"><b>Predice antes de mover:</b> si subes MSFT a 60% y bajas JPM a 10%, ¿la volatilidad sube o baja?</div>
        <div class="ctrls">${sl('w-1', 'Peso en MSFT', 0, 100, 5, 35, 'pct0')}${sl('w-2', 'Peso en JPM', 0, 100, 5, 35, 'pct0')}</div><div class="o"></div><p class="small">Matriz de covarianzas anualizada del Caso 4. El aporte de cada activo es w<sub>i</sub>(Σw)<sub>i</sub>; los tres aportes suman la varianza.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const w = pesos(el);
        if (w[2] < -1e-9) { H.$('.o', el).innerHTML = kp([['Peso en CVX', F.fmt(w[2], 'pct0'), 1]]); H.$('.verdict', el).innerHTML = 'Los pesos de MSFT y JPM pasan de 100%: baja alguno para que CVX no quede negativo en este laboratorio.'; return }
        const Sw = mv(S, w), vp = dot(w, Sw), ap = w.map((x, i) => x * Sw[i] / vp);
        H.$('.o', el).innerHTML = kp([['Volatilidad', F.fmt(Math.sqrt(vp), 'pct2'), 1], ['w′Σw', F.num(vp, 4)], ['Aportes MSFT · JPM · CVX', ap.map((x) => F.fmt(x, 'pct0')).join(' · ')]]);
        const im = ap.indexOf(Math.max(...ap));
        H.$('.verdict', el).innerHTML = `Con ${w.map((x, i) => N[i] + ' ' + F.fmt(x, 'pct0')).join(', ')}, Σw = (${Sw.map((x) => F.num(x, 4)).join('; ')}) y la volatilidad es ${F.fmt(Math.sqrt(vp), 'pct2')}. ${N[im]} aporta ${F.fmt(ap[im], 'pct0')} del riesgo con ${F.fmt(w[im], 'pct0')} del peso: el aporte depende del peso y de la covarianza del activo con toda la cartera, no solo de su varianza.`;
      });
    },
    inversa(el, H) {
      const F = H.FIN, s1 = Math.sqrt(S[0][0]), s2 = Math.sqrt(S[1][1]);
      el.innerHTML = `<div class="lbl">Laboratorio · Cuando la inversa explota</div><div class="pred"><b>Predice antes de mover:</b> si la correlación entre MSFT y JPM se acerca a 1, ¿qué les pasa a los pesos de mínima varianza?</div>
        <div class="ctrls">${sl('iv-r', 'Correlación entre MSFT y JPM', -0.9, 0.99, 0.01, 0.26, 'r')}</div><div class="o"></div><div class="fig"></div><p class="small">Volatilidades fijas del Caso 4 (MSFT 27,43% y JPM 23,64%). Curva: peso de MSFT en la cartera de mínima varianza, w = Σ⁻¹1/(1′Σ⁻¹1), para cada correlación. El punto es la escogida.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const wm = (r) => { const c = r * s1 * s2, d = S[0][0] * S[1][1] - c * c; return (S[1][1] - c) / d / ((S[1][1] - c) / d + (S[0][0] - c) / d) };
        const r = v(el, 'iv-r'), c = r * s1 * s2, d = S[0][0] * S[1][1] - c * c, w1 = wm(r), sd = Math.sqrt(w1 * w1 * S[0][0] + (1 - w1) ** 2 * S[1][1] + 2 * w1 * (1 - w1) * c);
        const pts = []; for (let q = -0.9; q <= 0.99001; q += 0.01) pts.push([q, wm(q) * 100]);
        H.$('.o', el).innerHTML = kp([['det Σ', F.num(d, 6), 1], ['Σ⁻¹ (diagonal)', F.num(S[1][1] / d, 1) + ' · ' + F.num(S[0][0] / d, 1)], ['Peso en MSFT', F.fmt(w1, 'pct1')], ['Volatilidad mínima', F.fmt(sd, 'pct2')]]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 1), fy: (x) => F.num(x, 0) + '%', dots: [[r, w1 * 100]], yref: 0, label: 'Peso de MSFT en la cartera de mínima varianza según la correlación' });
        H.$('.verdict', el).innerHTML = r > 0.85 ? `Con correlación ${F.num(r, 2)}, el determinante cae a ${F.num(d, 6)} y los elementos de Σ⁻¹ crecen mucho: la cartera de mínima varianza pone ${F.fmt(w1, 'pct1')} en MSFT, con una venta en corto grande. Cerca de la singularidad, errores pequeños en las covarianzas cambian mucho los pesos.` : `Con correlación ${F.num(r, 2)}, Σ es bien invertible (det ${F.num(d, 6)}) y la cartera de mínima varianza pone ${F.fmt(w1, 'pct1')} en MSFT y ${F.fmt(1 - w1, 'pct1')} en JPM, con volatilidad de ${F.fmt(sd, 'pct2')}.`;
      });
    },
    sistema(el, H) {
      const F = H.FIN, A = [[1, 60, 0], [1, 100, 0], [1, 140, 40]], p = [0.95, 95, 8], q = solve3([[1, 1, 1], [60, 100, 140], [0, 0, 40]], p);
      el.innerHTML = `<div class="lbl">Laboratorio · Replicar cualquier pago</div><div class="pred"><b>Predice antes de mover:</b> para un pago que solo se cobra en recesión, ¿la réplica compra o vende acciones?</div>
        <div class="ctrls">${sl('sy-1', 'Pago en recesión', 0, 200, 5, 90, 'n0')}${sl('sy-2', 'Pago en normal', 0, 200, 5, 100, 'n0')}${sl('sy-3', 'Pago en auge', 0, 200, 5, 130, 'n0')}</div><div class="o"></div><p class="small">Bono (1, 1, 1) a 0,95, acción (60, 100, 140) a 95 y call (0, 0, 40) a 8. Precios de estado: 0,20, 0,55 y 0,20.</p><p class="verdict"></p>`;
      bind(el, H, () => {
        const b = [v(el, 'sy-1'), v(el, 'sy-2'), v(el, 'sy-3')], x = solve3(A, b), pr = dot(x, p), pq = dot(q, b);
        H.$('.o', el).innerHTML = kp([['Precio sin arbitraje', F.num(pr, 2), 1], ['Bonos', F.num(x[0], 2)], ['Acciones', F.num(x[1], 3)], ['Calls', F.num(x[2], 3)], ['Con precios de estado', F.num(pq, 2)]]);
        const neg = ['bonos', 'acciones', 'calls'].filter((_, i) => x[i] < -1e-9);
        H.$('.verdict', el).innerHTML = `La réplica de (${b.join(', ')}) es ${F.num(x[0], 2)} bonos, ${F.num(x[1], 3)} acciones y ${F.num(x[2], 3)} calls, y cuesta ${F.num(pr, 2)}: lo mismo que sumar cada pago por su precio de estado (${F.num(pq, 2)}). ${neg.length ? `Hay posiciones cortas en ${neg.join(' y ')}: replicar un pago que cae cuando la acción sube exige vender acciones o calls.` : 'Todas las posiciones son largas.'}`;
      });
    }
  };
})();
