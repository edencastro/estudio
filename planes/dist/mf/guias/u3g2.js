/* Laboratorios de la Guía U3·G2 · Estrategias direccionales. */
window.LABS = window.LABS || {};
window.LABS.u3g2 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  return {
    captura(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Captura de dividendos</div><div class="pred"><b>Predice antes de mover:</b> con una retención de 20%, ¿qué fracción del dividendo puede descontar el precio para que todavía ganes?</div>
        <div class="ctrls">${sl('ca-f', 'Caída del precio, como fracción del dividendo', 50, 110, 1, 80)}${sl('ca-t', 'Retención sobre el dividendo', 0, 30, 1, 10)}${sl('ca-c', 'Comisión por cada lado', 0, .6, .05, .3)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Acción de $2.800 con dividendo de $300. Compras el último día con derecho y vendes al abrir el día ex. Línea azul: resultado por acción según la caída; el punto es tu escenario.</p>`;
      bind(el, H, (id, v) => F.num(v, id === 'ca-c' ? 2 : 0) + '%', () => {
        const f = +H.$('#ca-f', el).value / 100, t = +H.$('#ca-t', el).value / 100, c = +H.$('#ca-c', el).value / 100;
        const Dn = 300 * (1 - t), ca = 300 * f, co = 2 * c * 2800, r = Dn - ca - co, fe = (Dn - co) / 300;
        H.$('.o', el).innerHTML = kp([['Resultado por acción', F.fmt(r, 'cop2'), 1], ['Dividendo neto', F.fmt(Dn, 'cop2')], ['Caída del precio', F.fmt(ca, 'cop2')], ['Caída máxima sin perder (del dividendo)', F.fmt(Math.max(fe, 0), 'pct0')]]);
        const pts = []; for (let k = 50; k <= 110; k++) pts.push([k, Dn - 3 * k - co]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 0) + '%', fy: (y) => (y < 0 ? '−$' : '$') + F.num(Math.abs(y), 0), yref: 0, dots: [[f * 100, r]], label: 'Resultado por acción según la caída del precio como porcentaje del dividendo' });
        H.$('.verdict', el).innerHTML = r > 0 ? `Ganas ${F.fmt(r, 'cop2')} por acción (${F.fmt(r / 2800, 'pct2')}). Funciona solo mientras la caída no pase de ${F.fmt(fe, 'pct0')} del dividendo.` : f <= 1 - t + 1e-9 && r <= 0 ? '<b>El mercado sub-reaccionó, pero las comisiones se comieron la ganancia.</b> Una ineficiencia que no paga los costos no es una oportunidad.' : 'El precio descontó al menos todo el dividendo neto: el mercado fue eficiente y pierdes los costos.';
      });
    },
    angel(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · La aritmética de las caídas</div><div class="pred"><b>Predice antes de mover:</b> si una acción cae 90%, ¿la subida que necesita para recuperarse es cercana a 100%, a 500% o a 900%?</div>
        <div class="ctrls">${sl('an-x', 'Caída desde el máximo', 0, 95, 1, 77)}${sl('an-y', 'Rebote después de comprar', 0, 400, 5, 50)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Línea azul: subida necesaria para recuperar cada caída; línea ámbar punteada: la caída misma, para comparar. El punto marca tu caída.</p>`;
      bind(el, H, (id, v) => F.num(v, 0) + '%', () => {
        const x = +H.$('#an-x', el).value / 100, y = +H.$('#an-y', el).value / 100, need = x < 1 ? x / (1 - x) : Infinity, rest = (1 - x) * (1 + y);
        H.$('.o', el).innerHTML = kp([['Subida necesaria', F.fmt(need, 'pct0'), 1], ['Precio frente al máximo', F.fmt(1 - x, 'pct0')], ['Tu ganancia si rebota', F.fmt(y, 'pct0')], ['Después del rebote, frente al máximo', F.fmt(rest, 'pct0')]]);
        const a = [], b = []; for (let k = 0; k <= 90; k++) { a.push([k, k / (100 - k) * 100]); b.push([k, k]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (v) => F.num(v, 0) + '%', fy: (v) => F.num(v, 0) + '%', dots: [[Math.min(x * 100, 90), Math.min(need, 9) * 100]], label: 'Subida necesaria según la caída' });
        H.$('.verdict', el).innerHTML = x === 0 ? 'Sin caída no hay nada que recuperar.' : rest >= 1 ? `Con un rebote de ${F.fmt(y, 'pct0')} la acción vuelve a su máximo: quien compró abajo ganó mucho más que lo que perdió quien compró arriba.` : y >= .5 ? `Ganaste ${F.fmt(y, 'pct0')} con el rebote, pero la acción sigue ${F.fmt(1 - rest, 'pct0')} por debajo de su máximo: un rebote grande puede ser apenas una parte de la caída.` : `La asimetría corta en los dos sentidos: un rebote de ${F.fmt(y, 'pct0')} se ve bien, pero si en vez de rebotar la acción cae otro ${F.fmt(x, 'pct0')}, pierdes eso de lo que pagaste.`;
      });
    },
    timing(el, H) {
      const F = H.FIN; let seed = 21;
      el.innerHTML = `<div class="lbl">Laboratorio · Market timing frente a comprar y mantener</div><div class="pred"><b>Predice antes de mover:</b> ¿qué tan seguido tienes que acertar si el mes será bueno o malo para ganarle a comprar y mantener? ¿60%? ¿80%?</div>
        <div class="ctrls">${sl('tm-a', 'Acierto del timing (meses bien anticipados)', 40, 100, 5, 60)}${sl('tm-d', 'Rendimiento anual de la acción', -10, 30, 1, 15)}${sl('tm-c', 'Costo por cada entrada o salida', 0, 1, .1, .3)}</div><p><button type="button" class="btn tm-new">Otra simulación</button></p><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">60 meses simulados con una volatilidad de 25% anual. Cada mes el especulador decide si estar dentro o fuera; acierta con la probabilidad elegida. Fuera gana 0%. Línea azul: el especulador; línea ámbar: comprar y mantener.</p>`;
      const go = () => {
        const acc = +H.$('#tm-a', el).value / 100, mu = +H.$('#tm-d', el).value / 100 / 12, cost = +H.$('#tm-c', el).value / 100, R = rng(seed);
        let bh = 1, tm = 1, inside = 1, trades = 0; const pb = [[0, 100]], pt = [[0, 100]];
        for (let m = 1; m <= 60; m++) {
          const u1 = Math.max(R(), 1e-12), u2 = R(), r = mu + .25 / Math.sqrt(12) * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
          const right = R() < acc, want = right ? (r > 0 ? 1 : 0) : (r > 0 ? 0 : 1);
          if (want !== inside) { trades++; tm *= 1 - cost; inside = want }
          bh *= 1 + r; if (inside) tm *= 1 + r; pb.push([m, bh * 100]); pt.push([m, tm * 100]);
        }
        H.$('.o', el).innerHTML = kp([['Especulador', F.fmt(tm - 1, 'pct0'), 1], ['Comprar y mantener', F.fmt(bh - 1, 'pct0')], ['Entradas y salidas', F.num(trades, 0)], ['Costos pagados (aprox.)', F.fmt(1 - (1 - cost) ** trades, 'pct1')]]);
        H.lineChart(H.$('.fig', el), [{ pts: pt }, { pts: pb }], { fx: (v) => 'Mes ' + F.num(v, 0), fy: (v) => F.num(v, 0), label: 'Valor de 100 invertidos con timing y comprando y manteniendo' });
        H.$('.verdict', el).innerHTML = acc >= .95 ? `Con un timing casi perfecto ganas muchísimo (${F.fmt(tm - 1, 'pct0')}): así se ve la cifra de 401% de Bancolombia. Pero nadie acierta así en tiempo real.` : tm > bh ? `Le ganaste a comprar y mantener con ${F.fmt(acc, 'pct0')} de acierto en esta simulación. Prueba otras: con aciertos moderados, el resultado depende mucho de la suerte.` : `Con ${F.fmt(acc, 'pct0')} de acierto perdiste contra comprar y mantener: los meses fuera te sacaron de subidas y las ${F.num(trades, 0)} operaciones costaron. Por eso el timing tiene que ser muy bueno.`;
      };
      H.$('.tm-new', el).onclick = () => { seed = (seed * 48271) % 2147483647 || 9; go() };
      bind(el, H, (id, v) => F.num(v, id === 'tm-c' ? 1 : 0) + '%', go);
    }
  };
})();
