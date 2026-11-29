/* Laboratorios de la Guía U5·G2 · Riesgo de tasa. */
window.LABS = window.LABS || {};
window.LABS.u5g2 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => { H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go() };
  return {
    aprox(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Duración frente a convexidad</div><div class="pred"><b>Predice antes de mover:</b> ¿con qué bono falla más la aproximación por duración, con uno a 3 años o con uno a 30? ¿Y con un cambio de 50 pb o de 300?</div>
        <div class="ctrls">${sl('ap-n', 'Plazo (años)', 1, 30, 1, 15)}${sl('ap-c', 'Cupón anual', 0, 12, .5, 7)}${sl('ap-d', 'Cambio en la TIR (pb)', -300, 300, 25, 200)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">TIR inicial de 7%, nominal 100. Línea azul: precio exacto; ámbar punteada: solo duración; verde: duración más convexidad. El punto es el precio exacto con tu cambio.</p>`;
      bind(el, H, (id, v) => id === 'ap-d' ? (v > 0 ? '+' : '') + F.num(v, 0) : id === 'ap-c' ? F.num(v, 1) + '%' : F.num(v, 0), () => {
        const n = +H.$('#ap-n', el).value, c = +H.$('#ap-c', el).value / 100, dy = +H.$('#ap-d', el).value / 1e4, y = .07;
        const P = F.precio(100, c, n, y), Dm = F.dmod(100, c, n, y), Cv = F.conv(100, c, n, y), ex = F.precio(100, c, n, y + dy) / P - 1, lin = -Dm * dy, cv = lin + .5 * Cv * dy * dy;
        H.$('.o', el).innerHTML = kp([['Cambio exacto', F.fmt(ex, 'pct2'), 1], ['Solo duración', F.fmt(lin, 'pct2')], ['Con convexidad', F.fmt(cv, 'pct2')], ['Dmod · convexidad', F.num(Dm, 2) + ' · ' + F.num(Cv, 1)]]);
        const a = [], b = [], d = []; for (let k = -400; k <= 400; k += 20) { const u = k / 1e4; a.push([(y + u) * 100, F.precio(100, c, n, y + u)]); b.push([(y + u) * 100, P * (1 - Dm * u)]); d.push([(y + u) * 100, P * (1 - Dm * u + .5 * Cv * u * u)]) }
        H.lineChart(H.$('.fig', el), [{ pts: a }, { pts: b, dash: 1, w: 1.5 }, { pts: d, w: 1.5 }], { fx: (x) => F.num(x, 0) + '%', fy: (v) => F.num(v, 0), dots: [[(y + dy) * 100, P * (1 + ex)]], label: 'Precio del bono según la TIR: exacto, por duración y con convexidad' });
        const e1 = Math.abs(lin - ex), e2 = Math.abs(cv - ex);
        H.$('.verdict', el).innerHTML = dy === 0 ? 'Sin cambio de tasa, las tres coinciden: las aproximaciones son exactas en el punto de partida.' : e1 < .002 ? `Error de la duración sola: ${F.fmt(e1, 'pct2')}. Con este bono y este cambio, la duración basta.` : `La duración sola se equivoca en ${F.fmt(e1, 'pct2')}; con convexidad, en ${F.fmt(e2, 'pct3')}. ${dy > 0 ? 'Exagera la caída.' : 'Se queda corta en la subida.'}`;
      });
    },
    inmun(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Inmunización</div><div class="pred"><b>Predice antes de mover:</b> si pones todo en el cero a 2 años, ¿pierdes cuando las tasas suben o cuando bajan?</div>
        <div class="ctrls">${sl('im-w', 'Peso en el cero a 2 años', 0, 100, 2.5, 62.5)}${sl('im-y', 'Nueva tasa (cambio inmediato)', 4, 12, .25, 9)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Pasivo de 1.000 millones en 5 años; tasa inicial de 8%; el resto va al cero a 10 años. El cero a 2 años se reinvierte a la nueva tasa y el de 10 se vende en el año 5. Línea azul: valor al año 5 según la nueva tasa; ámbar punteada: el pasivo.</p>`;
      bind(el, H, (id, v) => F.num(v, id === 'im-w' ? 1 : 2) + '%', () => {
        const w = +H.$('#im-w', el).value / 100, y1 = +H.$('#im-y', el).value / 100, V0 = 1000 / 1.08 ** 5;
        const vh = (r) => w * V0 * 1.08 ** 2 * (1 + r) ** 3 + (1 - w) * V0 * 1.08 ** 10 / (1 + r) ** 5;
        const v = vh(y1), D = w * 2 + (1 - w) * 10;
        H.$('.o', el).innerHTML = kp([['Valor al año 5', F.num(v, 1) + ' millones', 1], ['Frente al pasivo', (v >= 1000 ? '+' : '') + F.num(v - 1000, 1)], ['Duración del portafolio', F.num(D, 2) + ' años'], ['Inversión inicial', F.num(V0, 1) + ' millones']]);
        const pts = [], lp = []; for (let r = .04; r <= .1201; r += .0025) { pts.push([r * 100, vh(r)]); lp.push([r * 100, 1000]) }
        H.lineChart(H.$('.fig', el), [{ pts }, { pts: lp, dash: 1, w: 1.5 }], { fx: (x) => F.num(x, 0) + '%', fy: (x) => F.num(x, 0), dots: [[y1 * 100, v]], label: 'Valor del portafolio en el año 5 según la nueva tasa' });
        H.$('.verdict', el).innerHTML = Math.abs(D - 5) < .05 ? '<b>Inmunizado</b>: la línea toca el pasivo en 8% y queda por encima a los dos lados, gracias a la convexidad. Cualquier cambio paralelo te deja cubierto.' : D < 5 ? `Duración de ${F.num(D, 2)}, menor que 5: dependes de la reinversión. Si las tasas bajan, no alcanzas el pasivo.` : `Duración de ${F.num(D, 2)}, mayor que 5: dependes del precio de venta del bono largo. Si las tasas suben, no alcanzas el pasivo.`;
      });
    },
    curva(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Bullet, barbell y ladder</div><div class="pred"><b>Predice antes de mover:</b> con un movimiento paralelo de +200 pb, ¿a cuál le va mejor? ¿Y si además la curva se empina?</div>
        <div class="ctrls">${sl('cu-n', 'Movimiento paralelo (pb)', -300, 300, 25, 0)}${sl('cu-p', 'Cambio de pendiente (pb por año, desde el año 5)', -40, 40, 5, 20)}</div><div class="o"></div><div class="fig"></div><p class="verdict"></p><p class="small">Ceros cupón con TIR de 8% y duración 5 en los tres portafolios: bullet a 5 años; barbell con 62,5% a 2 años y 37,5% a 10; ladder con partes iguales de 1 a 9 años. Línea: cambio de tasa por plazo.</p>`;
      bind(el, H, (id, v) => (v > 0 ? '+' : '') + F.num(v, 0), () => {
        const lv = +H.$('#cu-n', el).value / 1e4, sp = +H.$('#cu-p', el).value / 1e4, dy = (t) => lv + sp * (t - 5);
        const r = (t) => (1.08 / (1.08 + dy(t))) ** t - 1;
        const bul = r(5), bar = .625 * r(2) + .375 * r(10); let lad = 0; for (let t = 1; t <= 9; t++) lad += r(t) / 9;
        const best = Math.max(bul, bar, lad), nm = best === bul ? 'el bullet' : best === bar ? 'el barbell' : 'el ladder';
        H.$('.o', el).innerHTML = kp([['Bullet', F.fmt(bul, 'pct2'), 1], ['Barbell', F.fmt(bar, 'pct2')], ['Ladder', F.fmt(lad, 'pct2')], ['Mejor', nm.replace('el ', '')]]);
        const pts = []; for (let t = 1; t <= 10; t++) pts.push([t, dy(t) * 1e4]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 0) + ' a', fy: (v) => F.num(v, 0) + ' pb', yref: 0, label: 'Cambio de la tasa por plazo' });
        H.$('.verdict', el).innerHTML = sp === 0 && lv === 0 ? 'Sin cambios, ninguno gana ni pierde.' : sp === 0 ? `Movimiento paralelo: gana ${nm} por su mayor convexidad, pero la diferencia es pequeña.` : sp > 0 ? `La curva se empina: el barbell sufre en su bono a 10 años. Le va mejor ${nm.replace('el ', 'al ')}.` : `La curva se aplana: el barbell gana con su bono a 10 años. Le va mejor ${nm.replace('el ', 'al ')}.`;
      });
    }
  };
})();
