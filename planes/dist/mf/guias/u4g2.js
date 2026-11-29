/* Laboratorios de la Guía U4·G2 · Análisis fundamental y asignación. */
window.LABS = window.LABS || {};
window.LABS.u4g2 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  return {
    atrib(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Asignación frente a selección</div><div class="pred"><b>Predice antes de mover:</b> si sobreponderas acciones en un año en que las acciones rinden menos que los bonos, ¿qué signo tiene la asignación, aunque tus acciones sean buenas?</div>
        <div class="ctrls">${sl('at-w', 'Tu peso en acciones', 30, 90, 5, 70)}${sl('at-a', 'Rendimiento de las acciones del índice', -20, 25, 1, 10)}${sl('at-s', 'Tus acciones frente a las del índice', -5, 5, .5, 2)}</div><div class="o"></div><p class="verdict"></p><p class="small">Índice 60/40; los bonos del índice y los tuyos rinden 4%. La asignación mide la apuesta de pesos; la selección, la de títulos.</p>`;
      bind(el, H, (id, v) => (id === 'at-s' && v > 0 ? '+' : '') + F.num(v, id === 'at-s' ? 1 : 0) + (id === 'at-s' ? ' puntos' : '%'), () => {
        const w = +H.$('#at-w', el).value / 100, ra = +H.$('#at-a', el).value / 100, s = +H.$('#at-s', el).value / 100, rb = .04;
        const Rb = .6 * ra + .4 * rb, Rp = w * (ra + s) + (1 - w) * rb, asig = (w - .6) * (ra - Rb) + (.4 - (1 - w)) * -(rb - Rb), sel = w * s;
        H.$('.o', el).innerHTML = kp([['Exceso sobre el índice', F.fmt(Rp - Rb, 'pct2'), 1], ['Asignación', F.fmt(asig, 'pct2')], ['Selección', F.fmt(sel, 'pct2')], ['Tu portafolio / índice', F.fmt(Rp, 'pct1') + ' / ' + F.fmt(Rb, 'pct1')]]);
        H.$('.verdict', el).innerHTML = Math.abs(w - .6) < .001 ? 'Mismos pesos que el índice: la asignación es cero y todo el exceso es selección.' : asig < 0 && sel > 0 ? `<b>Buenas acciones, mala apuesta de pesos</b>: la selección suma ${F.fmt(sel, 'pct2')}, pero la asignación resta ${F.fmt(-asig, 'pct2')}.` : asig > 0 && sel < 0 ? `La apuesta de pesos acertó (${F.fmt(asig, 'pct2')}), pero tus acciones rindieron menos que las del índice (${F.fmt(sel, 'pct2')}).` : asig >= 0 ? `Las dos decisiones suman: asignación ${F.fmt(asig, 'pct2')} y selección ${F.fmt(sel, 'pct2')}.` : `Las dos decisiones restan: asignación ${F.fmt(asig, 'pct2')} y selección ${F.fmt(sel, 'pct2')}.`;
      });
    },
    gordon(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Crecer, ¿suma o resta?</div><div class="pred"><b>Predice antes de mover:</b> con un ROE de 10% y k de 12%, si la empresa retiene más para crecer más rápido, ¿su acción vale más o menos? ¿Y con un ROE de 15%?</div>
        <div class="ctrls">${sl('gd-g', 'Crecimiento g', 0, 8, .25, 4)}${sl('gd-b', 'Beta', .5, 1.8, .05, 1.2)}${sl('gd-r', 'ROE de la reinversión', 4, 20, 1, 10)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Utilidad de $550 el próximo año; rf de 6% y prima de mercado de 5%. La retención es la que da el crecimiento elegido con ese ROE (b = g/ROE) y el dividendo es lo que se reparte. Línea azul: valor según g; el punto es tu escenario.</p>`;
      bind(el, H, (id, v) => id === 'gd-b' ? F.num(v, 2) : F.num(v, 2) + '%', () => {
        const g = +H.$('#gd-g', el).value / 100, b = +H.$('#gd-b', el).value, roe = +H.$('#gd-r', el).value / 100, k = .06 + b * .05;
        const ret = Math.min(g / roe, 1), D1 = 550 * (1 - ret), ok = k - g > .005, P = ok ? D1 / (k - g) : Infinity, Pn = 550 / k;
        H.$('.o', el).innerHTML = kp([['Valor de la acción', ok ? F.fmt(P, 'cop') : 'Sin límite', 1], ['k (CAPM)', F.fmt(k, 'pct1')], ['Dividendo y retención', F.fmt(D1, 'cop') + ' · ' + F.fmt(ret, 'pct0')], ['PVGO', ok ? F.fmt(P - Pn, 'cop') : '—']]);
        const pts = []; for (let x = 0; x <= Math.min(.08, k - .01) + 1e-9; x += .0025) { const r2 = Math.min(x / roe, 1); pts.push([x * 100, 550 * (1 - r2) / (k - x)]) }
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 1) + '%', fy: (y) => '$' + F.num(y, 0), dots: ok && g <= Math.min(.08, k - .01) ? [[g * 100, P]] : [], label: 'Valor de la acción según el crecimiento supuesto' });
        H.$('.verdict', el).innerHTML = !ok ? '<b>g casi igual a k</b>: el modelo explota. Un crecimiento perpetuo no puede igualar ni superar a la tasa exigida.' : ret >= 1 ? 'Para crecer a ese ritmo con ese ROE tendría que reinvertir todo: no quedaría dividendo.' : roe > k ? `El ROE (${F.fmt(roe, 'pct0')}) supera a k (${F.fmt(k, 'pct1')}): más crecimiento sube el valor, y el PVGO es positivo.` : roe < k ? `El ROE (${F.fmt(roe, 'pct0')}) es menor que k (${F.fmt(k, 'pct1')}): crecer le resta valor; la línea baja a medida que sube g.` : 'ROE igual a k: crecer no suma ni resta; el valor no depende de g.';
      });
    }
  };
})();
