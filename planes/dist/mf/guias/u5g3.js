/* Laboratorios de la Guía U5·G3 · Curvas y el mercado colombiano. */
window.LABS = window.LABS || {};
window.LABS.u5g3 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  const ns = (t, b0, b1, b2, l) => { const x = t / l, f1 = (1 - Math.exp(-x)) / x; return b0 + b1 * f1 + b2 * (f1 - Math.exp(-x)) };
  return {
    ns(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Nelson-Siegel</div><div class="pred"><b>Predice antes de mover:</b> ¿qué parámetro tienes que cambiar para invertir la curva? ¿Y para mover la joroba de los 2 a los 6 años?</div>
        <div class="ctrls">${sl('ns-0', 'β₀ nivel', 4, 14, .25, 9.5)}${sl('ns-1', 'β₁ pendiente', -6, 6, .25, -3)}${sl('ns-2', 'β₂ curvatura', -5, 5, .25, 2)}${sl('ns-l', 'λ', .5, 5, .1, 1.5)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Línea azul: tasa cero según el plazo, de 0 a 20 años; ámbar punteada: la curva de la clase (9,5%, −3%, 2%, 1,5).</p>`;
      bind(el, H, (id, v) => id === 'ns-l' ? F.num(v, 1) : F.num(v, 2) + '%', () => {
        const b0 = +H.$('#ns-0', el).value / 100, b1 = +H.$('#ns-1', el).value / 100, b2 = +H.$('#ns-2', el).value / 100, l = +H.$('#ns-l', el).value;
        const a = [], b = []; for (let t = .25; t <= 20.001; t += .25) { a.push([t, ns(t, b0, b1, b2, l) * 100]); b.push([t, ns(t, .095, -.03, .02, 1.5) * 100]) }
        const y1 = ns(1, b0, b1, b2, l), y10 = ns(10, b0, b1, b2, l);
        H.$('.o', el).innerHTML = kp([['Pendiente 1 a 10 años', F.num((y10 - y1) * 1e4, 0) + ' pb', 1], ['Tasa corta (β₀ + β₁)', F.fmt(b0 + b1, 'pct2')], ['Tasa a 5 años', F.fmt(ns(5, b0, b1, b2, l), 'pct2')], ['Tasa a 20 años', F.fmt(ns(20, b0, b1, b2, l), 'pct2')]]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0) + ' a', fy: (v) => F.num(v, 1) + '%', label: 'Curva cero cupón de Nelson-Siegel' });
        H.$('.verdict', el).innerHTML = b0 + b1 < 0 ? '<b>Tasa corta negativa</b>: posible en teoría, raro en Colombia. Revisa β₀ y β₁.' : y10 < y1 ? 'Curva <b>invertida</b>: β₁ es positivo, así que la tasa corta supera a la larga.' : Math.abs(y10 - y1) < .001 ? 'Curva casi plana entre 1 y 10 años.' : `Curva ascendente: ${F.num((y10 - y1) * 1e4, 0)} pb entre 1 y 10 años. ` + (Math.abs(b2) >= .02 ? `La joroba de β₂ está cerca de ${F.num(l * 1.8, 1)} años: muévela con λ.` : 'Con β₂ pequeño casi no hay joroba.');
      });
    },
    mov(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Movimientos de la curva</div><div class="pred"><b>Predice antes de mover:</b> si el banco central sube 300 pb y la tasa a 10 años sube solo 50, ¿qué movimiento es?</div>
        <div class="ctrls">${sl('mv-c', 'Cambio de la tasa a 2 años (pb)', -300, 300, 25, 300)}${sl('mv-l', 'Cambio de la tasa a 10 años (pb)', -300, 300, 25, 50)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Curva inicial ascendente, de 4,5% a 2 años a 5,0% a 10 años. Línea ámbar punteada: antes; azul: después.</p>`;
      bind(el, H, (id, v) => (v > 0 ? '+' : '') + F.num(v, 0), () => {
        const dc = +H.$('#mv-c', el).value / 1e4, dl = +H.$('#mv-l', el).value / 1e4, y0 = (t) => .045 + .005 * (Math.log(1 + t) - Math.log(3)) / (Math.log(11) - Math.log(3));
        const s0 = (y0(10) - y0(2)) * 1e4, dy = (t) => t <= 2 ? dc : t >= 10 ? dl : dc + (dl - dc) * (t - 2) / 8, s1 = s0 + (dl - dc) * 1e4;
        const a = [], b = []; for (let t = .5; t <= 15; t += .5) { b.push([t, y0(t) * 100]); a.push([t, (y0(t) + dy(t)) * 100]) }
        const st = dl - dc, lv = dl + dc, nm = Math.abs(st) < .0002 ? (Math.abs(lv) < .0002 ? 'Sin cambio' : lv > 0 ? 'Paralelo al alza' : 'Paralelo a la baja') : st > 0 ? (lv > 0 ? 'Bear steepening' : 'Bull steepening') : (lv > 0 ? 'Bear flattening' : 'Bull flattening');
        H.$('.o', el).innerHTML = kp([['Movimiento', nm, 1], ['Pendiente 2s10s antes', F.num(s0, 0) + ' pb'], ['Pendiente después', F.num(s1, 0) + ' pb'], ['¿Invertida?', s1 < 0 ? 'Sí' : 'No']]);
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0) + ' a', fy: (v) => F.num(v, 1) + '%', label: 'Curva antes y después del movimiento' });
        const why = { 'Bear flattening': 'típico de un ciclo de alzas agresivo, como el de la Fed en 2022-2023.', 'Bear steepening': 'suele venir de más inflación esperada o más riesgo fiscal.', 'Bull steepening': 'suele darse cuando el banco central empieza a recortar.', 'Bull flattening': 'suele reflejar temor a una recesión.' }[nm];
        H.$('.verdict', el).innerHTML = why ? `<b>${nm}</b>: ${why}` + (s1 < 0 ? ' La curva quedó invertida.' : '') : nm === 'Sin cambio' ? 'Mueve las tasas para ver el movimiento.' : `<b>${nm}</b>: toda la curva se mueve parecido; la pendiente casi no cambia.`;
      });
    },
    breakeven(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Tasa fija frente a UVR</div><div class="pred"><b>Predice antes de mover:</b> si la inflación termina igual a la implícita, ¿cuál de los dos TES rinde más?</div>
        <div class="ctrls">${sl('be-i', 'TES tasa fija (nominal)', 5, 14, .25, 10)}${sl('be-r', 'TES UVR (real)', 1, 7, .25, 5)}${sl('be-p', 'Inflación que de verdad ocurre', 0, 12, .25, 6)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Rendimiento nominal anual al vencimiento de cada TES. El UVR rinde (1 + r)(1 + inflación) − 1. Línea azul: UVR según la inflación; ámbar punteada: tasa fija.</p>`;
      bind(el, H, (id, v) => F.num(v, 2) + '%', () => {
        const i = +H.$('#be-i', el).value / 100, r = +H.$('#be-r', el).value / 100, p = +H.$('#be-p', el).value / 100, be = (1 + i) / (1 + r) - 1, uv = (1 + r) * (1 + p) - 1;
        H.$('.o', el).innerHTML = kp([['Inflación implícita', F.fmt(be, 'pct2'), 1], ['Rinde el tasa fija', F.fmt(i, 'pct2')], ['Rinde el UVR', F.fmt(uv, 'pct2')], ['Gana', Math.abs(uv - i) < 5e-5 ? 'Empate' : uv > i ? 'UVR' : 'Tasa fija']]);
        const a = [], b = []; for (let x = 0; x <= .12001; x += .0025) { a.push([x * 100, ((1 + r) * (1 + x) - 1) * 100]); b.push([x * 100, i * 100]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0) + '%', fy: (v) => F.num(v, 0) + '%', dots: [[p * 100, uv * 100]], label: 'Rendimiento nominal del TES UVR según la inflación, frente al tasa fija' });
        H.$('.verdict', el).innerHTML = Math.abs(p - be) < .0013 ? 'La inflación es casi igual a la implícita: los dos rinden lo mismo. Por eso se llama breakeven, el punto de equilibrio.' : p > be ? `La inflación (${F.fmt(p, 'pct2')}) superó a la implícita (${F.fmt(be, 'pct2')}): gana el UVR, que protege de la inflación.` : `La inflación (${F.fmt(p, 'pct2')}) quedó bajo la implícita (${F.fmt(be, 'pct2')}): gana el tasa fija.`;
      });
    }
  };
})();
