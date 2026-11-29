/* Laboratorios de la Guía U1·G1 · Sistema financiero y tipos de mercado. */
window.LABS = window.LABS || {};
window.LABS.u1g1 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => {
    H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts[i.id](+i.value); go() } });
    H.$$('input[type=range]', el).forEach((i) => { H.$('#' + i.id + '-o', el).textContent = fmts[i.id](+i.value) }); go();
  };
  return {
    adr(el, H) {
      const F = H.FIN;
      el.innerHTML = `<div class="lbl">Laboratorio · ¿Dónde está más barata?</div><div class="pred"><b>Predice antes de mover:</b> si el peso se devalúa (la TRM sube) y el ADR no cambia de precio en dólares, ¿el ADR queda más caro o más barato que la acción local?</div>
        <div class="ctrls">${sl('ad-a', 'Precio del ADR (US$)', 80, 120, .25, 99.5)}${sl('ad-t', 'TRM', 2800, 4400, 1, 3053)}${sl('ad-p', 'Precio local de PFCIBEST', 65000, 90000, 100, 75600)}</div><div class="o"></div><p class="verdict"></p><p class="small">El ADR de PFCIBEST (CIB) representa 4 acciones. Precios ilustrativos; la TRM inicial es el promedio de agosto de 2026.</p>`;
      bind(el, H, { 'ad-a': (v) => 'US$' + F.num(v, 2), 'ad-t': (v) => '$' + F.num(v, 0), 'ad-p': (v) => '$' + F.num(v, 0) }, () => {
        const a = +H.$('#ad-a', el).value, t = +H.$('#ad-t', el).value, p = +H.$('#ad-p', el).value, eq = a * t / 4, d = eq / p - 1;
        H.$('.o', el).innerHTML = kp([['Equivalente del ADR por acción', F.fmt(eq, 'cop'), 1], ['Precio local', F.fmt(p, 'cop')], ['Diferencia', (d >= 0 ? '+' : '') + F.fmt(d, 'pct2')]]);
        H.$('.verdict', el).innerHTML = Math.abs(d) < .005 ? 'Están prácticamente iguales: la diferencia no alcanza a cubrir comisiones ni el costo de cambiar divisas.' : `El ADR está <b>${d > 0 ? 'más caro' : 'más barato'}</b> que la acción local en ${F.fmt(Math.abs(d), 'pct2')}. Si la brecha fuera grande y se pudiera operar en los dos mercados, se compraría el barato y se vendería el caro: eso es el arbitraje de la Unidad 3.`;
      });
    },
    crecimiento(el, H) {
      const F = H.FIN, G = [['Acciones pequeñas', .11967774579483881], ['Acciones grandes', .10387945068668047], ['Bonos de gobierno largos', .05170848499227576], ['Letras del Tesoro', .03285280024225834], ['Inflación', .029639133461810463]];
      el.innerHTML = `<div class="lbl">Laboratorio · Lo que hace el interés compuesto</div><div class="pred"><b>Predice antes de mover:</b> con 30 años en vez de 97, ¿las acciones grandes multiplican el dólar por 1.000, por 100 o por menos de 30?</div>
        <div class="ctrls">${sl('cr-t', 'Años invertido', 1, 97, 1, 97)}</div><div class="o"></div><div class="fig"></div><p class="small" style="display:flex;flex-wrap:wrap;gap:4px 16px">${G.slice(0, 4).map(([k], i) => `<span><i style="display:inline-block;width:18px;height:3px;vertical-align:middle;margin-right:6px;background:var(${['--azul', '--ambar', '--verde', '--rojo'][i]})"></i>${k}</span>`).join('')}</p><p class="small">Cada clase crece a su tasa anual promedio de 1926 a 2023 (Ibbotson SBBI). El eje vertical es logarítmico: cada marca es diez veces la anterior. En la realidad el camino no es una línea recta: hay años de caídas fuertes.</p>`;
      bind(el, H, { 'cr-t': (v) => v + (v === 1 ? ' año' : ' años') }, () => {
        const T = +H.$('#cr-t', el).value;
        H.$('.o', el).innerHTML = kp(G.map(([k, g], i) => [k, 'US$' + F.num((1 + g) ** T, (1 + g) ** T < 10 ? 2 : 0), i === 1]));
        const ser = G.slice(0, 4).map(([k, g]) => ({ pts: Array.from({ length: T + 1 }, (_, t) => [t, Math.log10((1 + g) ** t)]) }));
        H.lineChart(H.$('.fig', el), ser, { fx: (x) => F.num(x, 0), fy: (y) => 'US$' + F.num(10 ** y, 10 ** y < 10 ? 1 : 0), label: 'Valor de un dólar invertido en cuatro clases de activos según los años' });
      });
    },
    emisiones(el, H) {
      const F = H.FIN, E = [["NUTRESA", 2011, 20900, 313880], ["ISA", 2007, 7076, 29200], ["PFCIBEST", 2014, 24200, 75600], ["PFCEMARGOS", 2013, 7700, 12620], ["PFGRUPSURA", 2011, 32500, 48200], ["GEB", 2018, 2018, 2860], ["PFDAVVNDA", 2011, 20000, 25060], ["CELSIA", 2018, 4480, 4960], ["PFCORFICOL", 2018, 20000, 17820], ["CORFICOLCF", 2018, 24000, 20000], ["PFGRUPOARG", 2012, 19000, 15800], ["ECOPETROL", 2011, 3700, 2695], ["PFAVAL", 2011, 1300, 828], ["BOGOTA", 2014, 62990, 38320], ["ELCONDOR", 2012, 1415, 579], ["CONCONCRET", 2011, 1315, 436], ["EXITO", 2011, 21900, 4650], ["ETB", 2003, 700, 75], ["PFAVH", 2011, 5000, 0]];
      el.innerHTML = `<div class="lbl">Laboratorio · Emisiones de acciones en la BVC</div><div class="pred"><b>Predice antes de cambiar la vista:</b> al anualizar, ¿cuántas emisiones le ganan a un CDT de 8%?</div>
        <div class="btns"><button class="b on" type="button" data-v="tot">Variación total</button><button class="b" type="button" data-v="anu">Rendimiento anual</button></div><div class="bars"></div><p class="verdict"></p><p class="small">Precio de emisión frente al precio del 14 de agosto de 2026, solo precio (sin dividendos). Años aproximados: 2026 menos el año de emisión. PFAVAL y BOGOTA sin ajustar por escisión.</p>`;
      let modo = 'tot';
      const draw = () => {
        const rows = E.map(([n, a, p0, p1]) => { const T = 2026 - a, v = p1 / p0 - 1, g = p1 > 0 ? (p1 / p0) ** (1 / T) - 1 : -1; return { n, a, v, g, x: modo === 'tot' ? v : g } }).sort((x, y) => y.x - x.x);
        const mx = Math.max(...rows.map((r) => Math.abs(r.x)));
        H.$('.bars', el).innerHTML = rows.map((r) => { const w = Math.abs(r.x) / mx * 50; return `<div style="display:grid;grid-template-columns:minmax(0,108px) minmax(0,1fr) 72px;gap:8px;align-items:center;font-size:13px;margin:3px 0"><span>${H.esc(r.n)} <span style="color:var(--gris)">${r.a}</span></span><span style="position:relative;height:12px;background:var(--panel)"><i style="position:absolute;top:0;bottom:0;${r.x >= 0 ? 'left:50%' : 'right:50%'};width:${w.toFixed(1)}%;background:var(${r.x >= 0 ? '--verde' : '--rojo'})"></i><i style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--gris)"></i></span><span style="text-align:right;font-variant-numeric:tabular-nums">${r.x >= 0 ? '+' : ''}${F.fmt(r.x, modo === 'tot' ? 'pct0' : 'pct1')}</span></div>` }).join('');
        const sup = rows.filter((r) => r.g > .08).length;
        H.$('.verdict', el).innerHTML = modo === 'tot' ? `${rows.filter((r) => r.v > 0).length} de ${rows.length} suben desde su emisión. Cambia a la vista anual: la variación total esconde cuántos años tomó.` : `Solo <b>${sup} de ${rows.length}</b> rinden por precio más de 8% al año, lo que pagaba un CDT. Los dividendos mejorarían el cuadro, pero no lo cambiarían por completo.`;
      };
      H.$$('[data-v]', el).forEach((b) => b.onclick = () => { modo = b.dataset.v; H.$$('[data-v]', el).forEach((x) => x.classList.toggle('on', x === b)); draw() });
      draw();
    }
  };
})();
