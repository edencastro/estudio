/* Laboratorios de la Guía U1·G2 · Índices y microestructura. */
window.LABS = window.LABS || {};
window.LABS.u1g2 = (() => {
  const sl = (id, l, min, max, st, v) => `<div class="ctrl"><label for="${id}">${l}: <output id="${id}-o"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${st}" value="${v}"></div>`;
  const kp = (xs) => '<div class="out">' + xs.map(([k, val, m]) => `<div class="kpi ${m ? 'main' : ''}"><div class="k">${k}</div><div class="v">${val}</div></div>`).join('') + '</div>';
  const bind = (el, H, fmts, go) => {
    H.$$('input[type=range]', el).forEach((i) => { const o = H.$('#' + i.id + '-o', el); i.oninput = () => { o.textContent = fmts(i.id, +i.value); go() }; o.textContent = fmts(i.id, +i.value) }); go();
  };
  const row = (k, w, txt, col) => `<div style="display:grid;grid-template-columns:minmax(0,130px) minmax(0,1fr) 64px;gap:8px;align-items:center;font-size:14px;margin:4px 0"><span>${k}</span><span style="height:12px;background:var(--panel)"><i style="display:block;height:100%;width:${Math.max(0, Math.min(100, w)).toFixed(1)}%;background:var(${col})"></i></span><span style="text-align:right;font-variant-numeric:tabular-nums">${txt}</span></div>`;
  return {
    indice(el, H) {
      const F = H.FIN, Q = { a: 35, b: 50, c: 15 }, P0 = { a: 800, b: 1200, c: 2200 };
      el.innerHTML = `<div class="lbl">Laboratorio · Tres índices, las mismas acciones</div><div class="pred"><b>Predice antes de mover:</b> si C (la acción cara pero pequeña) sube 30%, ¿qué índice se mueve más: el de precio o el de capitalización?</div>
        <div class="ctrls">${sl('ix-a', 'Precio hoy de A', 500, 1200, 4, 896)}${sl('ix-b', 'Precio hoy de B', 800, 1800, 10, 1500)}${sl('ix-c', 'Precio hoy de C', 1500, 3000, 4, 2024)}</div><div class="o"></div><div class="w"></div><p class="verdict"></p><p class="small">Ejercicio de la clase 2: A, B y C con 35, 50 y 15 millones de acciones y precios iniciales de $800, $1.200 y $2.200. Base: 1.500 puntos.</p>`;
      bind(el, H, (id, v) => '$' + F.num(v, 0), () => {
        const P = { a: +H.$('#ix-a', el).value, b: +H.$('#ix-b', el).value, c: +H.$('#ix-c', el).value };
        const ip = (P.a + P.b + P.c) / 2.8, k0 = 121000, k1 = Q.a * P.a + Q.b * P.b + Q.c * P.c, iv = 1500 * k1 / k0;
        const eq = 1500 * (1 + ['a', 'b', 'c'].reduce((s, k) => s + P[k] / P0[k] - 1, 0) / 3);
        H.$('.o', el).innerHTML = kp([['Por precio', F.num(ip, 2) + ' (' + F.fmt(ip / 1500 - 1, 'pct1') + ')', 1], ['Por capitalización', F.num(iv, 2) + ' (' + F.fmt(iv / 1500 - 1, 'pct1') + ')'], ['Igual ponderación', F.num(eq, 2) + ' (' + F.fmt(eq / 1500 - 1, 'pct1') + ')']]);
        const s = P.a + P.b + P.c;
        H.$('.w', el).innerHTML = '<p class="small"><b>Pesos hoy</b> (barra azul: por precio; barra ámbar: por capitalización)</p>' + ['a', 'b', 'c'].map((k) => row(k.toUpperCase() + ' por precio', P[k] / s * 100, F.fmt(P[k] / s, 'pct1'), '--azul') + row(k.toUpperCase() + ' por capitalización', Q[k] * P[k] / k1 * 100, F.fmt(Q[k] * P[k] / k1, 'pct1'), '--ambar')).join('');
        const d = iv - ip;
        H.$('.verdict', el).textContent = Math.abs(d) < 5 ? 'Los dos índices casi coinciden: los movimientos se compensan entre las acciones caras y las grandes.' : `El índice por capitalización está ${F.num(Math.abs(d), 1)} puntos ${d > 0 ? 'por encima' : 'por debajo'} del de precio: ${d > 0 ? 'a las empresas grandes (B) les fue mejor que a la acción cara (C)' : 'a la acción cara (C) le fue mejor que a las empresas grandes'}.`;
      });
    },
    libro(el, H) {
      const F = H.FIN, ASK = [[2700, 50000], [2705, 80000], [2710, 120000], [2720, 200000]], BID = [[2695, 60000], [2690, 90000], [2685, 150000], [2680, 250000]];
      el.innerHTML = `<div class="lbl">Laboratorio · Barrer el libro</div><div class="pred"><b>Predice antes de mover:</b> si duplicas el tamaño de la orden, ¿el precio promedio sube el doble, más del doble o menos?</div>
        <div class="ctrls">${sl('lb-q', 'Acciones a comprar', 10000, 450000, 10000, 150000)}</div><div class="o"></div><div class="bk"></div><p class="verdict"></p><p class="small">Libro ilustrativo. Orden de compra de mercado: toma las ventas (ask) de menor a mayor precio hasta completar la cantidad.</p>`;
      bind(el, H, (id, v) => F.num(v, 0), () => {
        const q = +H.$('#lb-q', el).value; let rest = q, cost = 0; const used = [];
        for (const [p, n] of ASK) { const t = Math.min(rest, n); if (t > 0) { cost += t * p; used.push([p, n, t]) } rest -= t; if (rest <= 0) break }
        const done = q - Math.max(rest, 0), avg = cost / done, mid = 2697.5;
        H.$('.o', el).innerHTML = kp([['Precio promedio', F.fmt(avg, 'cop2'), 1], ['Sobre el mejor ask', F.fmt(avg / 2700 - 1, 'pct2')], ['Costo frente al punto medio', F.fmt((avg - mid) * done, 'cop')], ['Niveles que tomaste', String(used.length)]]);
        H.$('.bk', el).innerHTML = ASK.map(([p, n]) => { const u = used.find((x) => x[0] === p); return row('Ask ' + F.fmt(p, 'cop'), (u ? u[2] : 0) / n * 100, F.num(u ? u[2] : 0, 0), '--ambar') }).join('') + `<p class="small">Del lado de la compra esperan ${BID.slice(0, 2).map(([p, n]) => F.num(n, 0) + ' a ' + F.fmt(p, 'cop')).join(' y ')}: una orden de compra no los toca.</p>`;
        H.$('.verdict', el).textContent = rest > 0 ? `El libro solo tiene ${F.num(done, 0)} acciones a la venta: el resto de tu orden de mercado se cancela.` : used.length === 1 ? 'Tu orden cabe en el mejor ask: pagas el precio de pantalla.' : `Tu orden barrió ${used.length} niveles. Cada nivel adicional encarece las acciones que faltan: el impacto crece más rápido que el tamaño.`;
      });
    },
    subasta(el, H) {
      const F = H.FIN, D = [['a', 200000, 25000], ['b', 80000, 21000], ['c', 400000, 22000], ['d', 300000, 23000], ['e', 400000, 24000]];
      el.innerHTML = `<div class="lbl">Laboratorio · Subasta holandesa</div><div class="pred"><b>Predice antes de mover:</b> si el oferente vende 1.300.000 acciones en lugar de 1.000.000, ¿qué pasa con el precio de corte y con lo que recauda?</div>
        <div class="ctrls">${sl('sb-o', 'Acciones ofrecidas', 200000, 1500000, 50000, 1000000)}${sl('sb-m', 'Precio mínimo', 20000, 25000, 500, 20000)}</div><div class="o"></div><div class="as"></div><p class="verdict"></p><p class="small">Las cinco demandas de la clase 2, ordenadas de mayor a menor precio.</p>`;
      bind(el, H, (id, v) => id === 'sb-m' ? '$' + F.num(v, 0) : F.num(v, 0), () => {
        const O = +H.$('#sb-o', el).value, m = +H.$('#sb-m', el).value; let rest = O, corte = null; const A = {};
        for (const [k, q, p] of [...D].sort((x, y) => y[2] - x[2])) { const t = p >= m ? Math.min(rest, q) : 0; A[k] = t; if (t > 0) corte = p; rest -= t; if (rest <= 0) break }
        const vend = O - Math.max(rest, 0);
        H.$('.o', el).innerHTML = kp([['Precio de corte', corte ? F.fmt(corte, 'cop') : '—', 1], ['Acciones vendidas', F.num(vend, 0)], ['Recaudo', corte ? F.fmt(vend * corte, 'cop') : '$0']]);
        H.$('.as', el).innerHTML = [...D].sort((x, y) => y[2] - x[2]).map(([k, q, p]) => row(`${k}) ${F.fmt(p, 'cop')}`, (A[k] || 0) / q * 100, F.num(A[k] || 0, 0), p >= m ? '--verde' : '--rojo')).join('');
        H.$('.verdict', el).textContent = !corte ? 'Nadie ofrece por encima del precio mínimo: la subasta queda desierta.' : rest > 0 ? `La demanda que supera el mínimo no alcanza: se venden ${F.num(vend, 0)} de ${F.num(O, 0)} acciones y el corte cae a ${F.fmt(corte, 'cop')}.` : `Se coloca todo a ${F.fmt(corte, 'cop')}. Quien ofreció $25.000 paga lo mismo que la última orden que entró.`;
      });
    }
  };
})();
