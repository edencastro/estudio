/* Laboratorios de la Guía U2·G2 · Rendimiento y riesgo. */
window.LABS = window.LABS || {};
window.LABS.u2g2 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  const Phi = (z) => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p };
  const pdf = (x, m, s) => Math.exp(-(((x - m) / s) ** 2) / 2) / (s * Math.sqrt(2 * Math.PI));
  return {
    dist(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Escenarios y distribución</div><div class="pred"><b>Predice antes de mover:</b> si la recesión se vuelve más dura (de −16% a −40%), ¿qué cambia más, el rendimiento esperado o la desviación?</div>
        <div class="ctrls">${sl('ds-pa', 'Probabilidad de auge', 0, 50, 5, 25)}${sl('ds-pr', 'Probabilidad de recesión', 0, 50, 5, 25)}${sl('ds-ra', 'Rendimiento en auge', 0, 60, 1, 30)}${sl('ds-rn', 'Rendimiento normal', -5, 20, 1, 10)}${sl('ds-rr', 'Rendimiento en recesión', -50, 0, 1, -16)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">La probabilidad del año normal es lo que falta para 100%. Línea azul: la normal con tu media y tu desviación; línea ámbar punteada: la del ejemplo de la guía (8,5% y 16,3%).</p>`;
      bind(el, H, (id, v) => F.num(v, 0) + '%', () => {
        const pa = +H.$('#ds-pa', el).value / 100, pr = +H.$('#ds-pr', el).value / 100, pn = 1 - pa - pr;
        const Ra = +H.$('#ds-ra', el).value / 100, Rn = +H.$('#ds-rn', el).value / 100, Rr = +H.$('#ds-rr', el).value / 100;
        const E = pa * Ra + pn * Rn + pr * Rr, V = pa * (Ra - E) ** 2 + pn * (Rn - E) ** 2 + pr * (Rr - E) ** 2, S = Math.sqrt(V), pl = S > 1e-9 ? Phi(-E / S) : (E < 0 ? 1 : 0);
        H.$('.o', el).innerHTML = kp([['Rendimiento esperado', F.fmt(E, 'pct1'), 1], ['Desviación estándar', F.fmt(S, 'pct1')], ['Probabilidad normal', F.fmt(pn, 'pct0')], ['Probabilidad de perder (normal)', S > 1e-9 ? F.fmt(pl, 'pct0') : '—']]);
        const sd = Math.max(S, .02), a = [], b = []; for (let x = -.8; x <= 1.0001; x += .01) { a.push([x * 100, pdf(x, E, sd)]); b.push([x * 100, pdf(x, .085, .1633)]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0) + '%', fy: () => '', label: 'Distribución normal de los rendimientos con la media y la desviación elegidas' });
        H.$('.verdict', el).innerHTML = S < .005 ? 'Sin dispersión: todos los escenarios dan lo mismo y no hay riesgo.' : S > .25 ? `Campana muy ancha: con una desviación de ${F.fmt(S, 'pct1')}, el rendimiento de un año puede alejarse mucho de ${F.fmt(E, 'pct1')}.` : E < 0 ? 'El rendimiento esperado es negativo: en promedio pierdes, y la mayor parte de la campana está bajo cero.' : `Rendimiento esperado de ${F.fmt(E, 'pct1')} con una desviación de ${F.fmt(S, 'pct1')}: cerca de dos de cada tres años caerían entre ${F.fmt(E - S, 'pct0')} y ${F.fmt(E + S, 'pct0')}.`;
      });
    },
    divers(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Diversificación</div><div class="pred"><b>Predice antes de mover:</b> ¿cuántas acciones necesitas para quitar la mitad del riesgo que se puede quitar?</div>
        <div class="ctrls">${sl('dv-n', 'Número de acciones', 1, 60, 1, 8)}${sl('dv-m', 'Riesgo de mercado σM', 5, 35, 1, 20)}${sl('dv-i', 'Riesgo propio σI', 5, 60, 1, 30)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Acciones con beta 1, riesgo propio igual e independiente, en partes iguales. Línea azul: desviación del portafolio; línea ámbar punteada: el piso del riesgo de mercado.</p>`;
      bind(el, H, (id, v) => id === 'dv-n' ? F.num(v, 0) : F.num(v, 0) + '%', () => {
        const n = +H.$('#dv-n', el).value, sM = +H.$('#dv-m', el).value / 100, sI = +H.$('#dv-i', el).value / 100;
        const sp = (k) => Math.sqrt(sM ** 2 + sI ** 2 / k), s1 = sp(1), sn = sp(n), quit = s1 > sM ? (s1 - sn) / (s1 - sM) : 1, sist = sM ** 2 / sn ** 2;
        H.$('.o', el).innerHTML = kp([['Desviación del portafolio', F.fmt(sn, 'pct1'), 1], ['Una sola acción', F.fmt(s1, 'pct1')], ['Riesgo diversificable eliminado', F.fmt(quit, 'pct0')], ['Parte sistemática de la varianza', F.fmt(sist, 'pct0')]]);
        const pts = [], fl = []; for (let k = 1; k <= 60; k++) { pts.push([k, sp(k) * 100]); fl.push([k, sM * 100]) }
        H.lineChart(H.$('.fig', el), [{ pts }, { pts: fl, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0), fy: (y) => F.num(y, 0) + '%', dots: [[n, sn * 100]], label: 'Desviación del portafolio según el número de acciones' });
        H.$('.verdict', el).innerHTML = n === 1 ? `Una sola acción carga todo su riesgo propio: el de mercado es apenas ${F.fmt(sist, 'pct0')} de su varianza.` : quit < .5 ? `Con ${n} acciones has quitado ${F.fmt(quit, 'pct0')} del riesgo que se puede quitar: las primeras acciones que agregas son las que más reducen.` : `Con ${n} acciones ya quitaste ${F.fmt(quit, 'pct0')} del riesgo diversificable; lo que queda, cerca de ${F.fmt(sM, 'pct0')}, es riesgo de mercado y no baja agregando más acciones.`;
      });
    },
    vol(el, H) {
      const F = H.FIN; let seed = 7;
      el.innerHTML = `<div class="lbl">Laboratorio · Clústeres de volatilidad</div><div class="pred"><b>Predice antes de mover:</b> si la volatilidad de hoy no dependiera de la de ayer (persistencia cero), ¿cómo se vería la línea?</div>
        <div class="ctrls">${sl('vl-b', 'Persistencia (β)', 0, 94, 1, 90)}${sl('vl-a', 'Reacción a los choques (α)', 0, 20, 1, 8)}</div><p><button type="button" class="btn vl-new">Otra simulación</button></p><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Simulación de 500 días con un modelo GARCH(1,1): σ²<sub>t</sub> = ω + α r²<sub>t−1</sub> + β σ²<sub>t−1</sub>, con una volatilidad de largo plazo de 1% diario (15,9% anual). Línea azul: volatilidad de 20 días, anualizada; línea ámbar punteada: el largo plazo.</p>`;
      const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
      const go = () => {
        let b = +H.$('#vl-b', el).value / 100, a = +H.$('#vl-a', el).value / 100; if (a + b > .99) a = .99 - b;
        const lr = 1e-4, w = lr * (1 - a - b), R = rng(seed), N = 500, r = []; let v = lr;
        for (let t = 0; t < N; t++) { const u1 = Math.max(R(), 1e-12), u2 = R(), z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); const x = Math.sqrt(v) * z; r.push(x); v = w + a * x * x + b * v }
        const pts = [], ref = []; for (let t = 20; t <= N; t++) { const s = r.slice(t - 20, t), m = s.reduce((p, q) => p + q, 0) / 20, sd = Math.sqrt(s.reduce((p, q) => p + (q - m) ** 2, 0) / 19) * Math.sqrt(252); pts.push([t, sd * 100]); ref.push([t, Math.sqrt(lr * 252) * 100]) }
        const ys = pts.map((p) => p[1]), mx = Math.max(...ys), mn = Math.min(...ys);
        H.$('.o', el).innerHTML = kp([['Persistencia total (α + β)', F.num(a + b, 2), 1], ['Volatilidad máxima de 20 días', F.num(mx, 1) + '%'], ['Volatilidad mínima de 20 días', F.num(mn, 1) + '%'], ['Máxima sobre mínima', F.num(mx / mn, 1) + ' veces']]);
        H.lineChart(H.$('.fig', el), [{ pts }, { pts: ref, dash: 1, w: 1.5 }], { fx: (x) => 'Día ' + F.num(x, 0), fy: (y) => F.num(y, 0) + '%', label: 'Volatilidad de 20 días anualizada a lo largo de la simulación' });
        H.$('.verdict', el).innerHTML = a + b < .3 ? 'Casi sin persistencia: la volatilidad de 20 días se mueve poco alrededor del largo plazo y no hay rachas. Así sería si cada día fuera independiente del anterior.' : a + b > .9 && a >= .05 ? '<b>Clústeres claros</b>: hay rachas largas de volatilidad alta y de calma. Así se ve el COLCAP en la clase: una sola cifra de volatilidad no describe ningún momento en particular.' : 'Algo de persistencia: aparecen rachas, pero se disipan rápido y la volatilidad vuelve pronto a su nivel de largo plazo.';
      };
      H.$('.vl-new', el).onclick = () => { seed = (seed * 48271) % 2147483647 || 3; go() };
      bind(el, H, (id, v) => F.num(v / 100, 2), go);
    }
  };
})();
