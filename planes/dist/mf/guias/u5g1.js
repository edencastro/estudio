/* Laboratorios de la Guía U5·G1 · Valoración de bonos. Cada laboratorio recibe su contenedor y H (utilidades del motor). */
window.LABS = window.LABS || {};
window.LABS.u5g1 = (() => {
  const sl = (id, l, min, max, st, v, f) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-f="${f}"></div>`;
  const bind = (el, H, go) => { H.$$('input[type=range],select', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); const up = () => { if (o) o.textContent = i.dataset.f === 'pct' ? H.FIN.num(+i.value, 2) + '%' : i.dataset.f === 'd' ? i.value + ' días' : i.dataset.f === 'a' ? i.value + (i.value === '1' ? ' año' : ' años') : i.value; go() }; i.oninput = up; if (o) o.textContent = ''; }); H.$$('input[type=range]', el).forEach((i) => i.dispatchEvent(new Event('input'))) };
  const v = (el, id) => +el.querySelector('#' + id).value;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  return {
    precioTasa(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Precio frente a TIR</div><div class="pred"><b>Predice antes de mover:</b> si alargas el plazo de 3 a 15 años sin cambiar el cupón ni la TIR, ¿la curva se vuelve más empinada o más plana? ¿Y qué pasa con el punto si igualas cupón y TIR?</div>
        <div class="ctrls">${sl('pt-c', 'Cupón anual', 0, 14, .25, 8, 'pct')}${sl('pt-y', 'TIR de mercado', 1, 16, .25, 9, 'pct')}${sl('pt-n', 'Años al vencimiento', 1, 30, 1, 3, 'a')}</div><div class="o"></div><div class="fig"></div><p class="verdict small"></p>`;
      bind(el, H, () => {
        const c = v(el, 'pt-c') / 100, y = v(el, 'pt-y') / 100, n = v(el, 'pt-n');
        const P = F.precio(100, c, n, y), up = F.precio(100, c, n, y + .01) / P - 1, dn = F.precio(100, c, n, y - .01) / P - 1;
        const tipo = Math.abs(c - y) < 1e-9 ? 'A la par' : c > y ? 'Con prima' : 'Con descuento';
        H.$('.o', el).innerHTML = kp([['Precio por cada 100', F.num(P, 2), 1], ['Se negocia', tipo], ['Si la TIR sube 1 punto', F.fmt(up, 'pct2')], ['Si la TIR baja 1 punto', '+' + F.fmt(dn, 'pct2')]]);
        const pts = []; for (let r = .01; r <= .16 + 1e-9; r += .0025) pts.push([r * 100, F.precio(100, c, n, r)]);
        H.lineChart(H.$('.fig', el), [{ pts }], { fx: (x) => F.num(x, 0) + '%', fy: (x) => F.num(x, 0), dots: [[y * 100, P]], yref: 100, label: 'Precio del bono por cada 100 de nominal según la TIR de mercado' });
        H.$('.verdict', el).textContent = `${tipo}: el cupón (${F.num(c * 100, 2)}%) ${c > y ? 'supera' : c < y ? 'está por debajo de' : 'es igual a'} la TIR (${F.num(y * 100, 2)}%). Una baja de 1 punto sube el precio ${F.fmt(dn, 'pct2')} y una subida lo baja ${F.fmt(-up, 'pct2')}: la diferencia es la convexidad, y crece con el plazo.`;
      });
    },
    diente(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · El diente de sierra</div><div class="pred"><b>Predice antes de mover:</b> el día anterior a un pago de cupón, ¿qué tan lejos están el precio sucio y el limpio? ¿Y el día después?</div>
        <div class="ctrls">${sl('dt-c', 'Cupón anual', 2, 14, .5, 8, 'pct')}${sl('dt-y', 'TIR (constante)', 2, 14, .25, 9, 'pct')}${sl('dt-d', 'Día de la vida del bono', 0, 1094, 1, 90, 'd')}</div><div class="o"></div><div class="fig"></div><p class="small">Bono a 3 años con nominal de 100. Línea azul: precio sucio. Línea ámbar: precio limpio. La TIR no se mueve: todo lo que ves es el paso del tiempo.</p>`;
      bind(el, H, () => {
        const c = v(el, 'dt-c') / 100, y = v(el, 'dt-y') / 100, day = v(el, 'dt-d');
        const at = (t) => { const k = Math.floor(t / 365), d = t - k * 365, left = 3 - k; const p0 = F.precio(100, c, left, y); const s = F.sucio(p0, y, d); return [s, s - F.iacum(100 * c, d)] };
        const sp = [], lp = []; for (let t = 0; t <= 1094; t += 4) { const [s, l] = at(t); sp.push([t, s]); lp.push([t, l]) }
        const [s, l] = at(day);
        H.$('.o', el).innerHTML = kp([['Precio sucio', F.num(s, 4), 1], ['Interés acumulado', F.num(s - l, 4)], ['Precio limpio', F.num(l, 4)]]);
        H.lineChart(H.$('.fig', el), [{ pts: sp }, { pts: lp }], { fx: (x) => 'Día ' + F.num(x, 0), fy: (x) => F.num(x, 1), dots: [[day, s]], label: 'Precio sucio y limpio de un bono a lo largo de su vida' });
      });
    },
    tenencia(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · ¿Cuánto rendiste al vender?</div><div class="pred"><b>Predice antes de mover:</b> si vendes a los 30 días y la TIR bajó medio punto, ¿tu rentabilidad anualizada se aleja mucho o poco de 9%? ¿Y si vendes a los 2 años con el mismo cambio?</div>
        <div class="ctrls">${sl('tn-y', 'TIR al vender', 5, 13, .25, 8, 'pct')}${sl('tn-d', 'Días que lo tuviste', 30, 1080, 1, 365, 'd')}</div><div class="o"></div><p class="verdict"></p><p class="small">Bono de clase: nominal de 100, cupón de 8%, 3 años, comprado a una TIR de 9%. Los cupones cobrados se suman sin reinvertir.</p>`;
      bind(el, H, () => {
        const y1 = v(el, 'tn-y') / 100, d = v(el, 'tn-d'), t = d / 365, P0 = F.precio(100, .08, 3, .09);
        let sale = 0, cup = 0; for (let k = 1; k <= 3; k++) { const f = 8 + (k === 3 ? 100 : 0); if (k <= t + 1e-9) cup += f; else sale += f / (1 + y1) ** (k - t) }
        const hpr = (sale + cup) / P0 - 1, ann = (1 + hpr) ** (1 / t) - 1;
        H.$('.o', el).innerHTML = kp([['Rentabilidad anualizada', F.fmt(ann, 'pct2'), 1], ['En el período', F.fmt(hpr, 'pct2')], ['Precio de venta (sucio)', F.num(sale, 2)], ['Cupones cobrados', F.num(cup, 0)]]);
        const gap = ann - .09;
        H.$('.verdict', el).innerHTML = Math.abs(gap) < .0005 ? 'Rindes lo mismo que la TIR de compra: la tasa no se movió y solo actuó el paso del tiempo.' : `Rindes <b>${F.fmt(Math.abs(gap), 'pct2')} ${gap > 0 ? 'más' : 'menos'}</b> que el 9% de compra porque la TIR ${y1 < .09 ? 'bajó' : 'subió'} a ${F.num(y1 * 100, 2)}%. ${d < 120 ? 'En pocos días, un cambio pequeño de tasa se nota mucho al anualizar.' : 'Con más tiempo en tu poder, el efecto del cambio de tasa se diluye.'}`;
      });
    },
    reinv(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · Las tres fuentes de retorno</div><div class="pred"><b>Predice antes de mover:</b> si pasas el plazo de 3 a 30 años, ¿qué fuente crece más: los cupones o el interés sobre el interés?</div>
        <div class="ctrls">${sl('rv-r', 'Tasa de reinversión', 2, 16, .25, 9, 'pct')}<div class="ctrl"><label for="rv-n">Plazo del bono</label><select id="rv-n"><option value="3">3 años</option><option value="10">10 años</option><option value="30">30 años</option></select></div></div><div class="o"></div><div class="bars"></div><p class="small">Bono de 100 con cupón de 8% comprado a una TIR de 9%, mantenido al vencimiento.</p>`;
      const go = () => {
        const r = v(el, 'rv-r') / 100, n = +H.$('#rv-n', el).value, P0 = F.precio(100, .08, n, .09);
        let vf = 0; for (let t = 1; t <= n; t++) vf += 8 * (1 + r) ** (n - t);
        const cup = 8 * n, ioi = vf - cup, gk = 100 - P0, R = ((vf + 100) / P0) ** (1 / n) - 1, tot = cup + ioi + gk;
        H.$('.o', el).innerHTML = kp([['Rendimiento realizado', F.fmt(R, 'pct2'), 1], ['TIR de compra', '9,00%'], ['Diferencia', (R >= .09 ? '+' : '') + F.fmt(R - .09, 'pct2')]]);
        H.$('.bars', el).innerHTML = [['Cupones', cup, '--azul'], ['Interés sobre el interés', ioi, '--ambar'], ['Ganancia de capital', gk, '--verde']].map(([k, x, c]) => `<div style="display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr) 70px;gap:10px;align-items:center;font-size:14px;margin:6px 0"><span>${k}</span><span style="height:12px;background:var(--panel)"><i style="display:block;height:100%;width:${Math.max(0, x / tot * 100).toFixed(1)}%;background:var(${c})"></i></span><span style="text-align:right;font-variant-numeric:tabular-nums">${F.num(x / tot * 100, 1)}%</span></div>`).join('');
      };
      bind(el, H, go); H.$('#rv-n', el).onchange = go;
    }
  };
})();
