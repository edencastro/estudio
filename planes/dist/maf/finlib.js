/* finlib.js · Biblioteca de cálculo del motor de planes.
   La usan los ejercicios aleatorios, los laboratorios y las herramientas.
   Se carga en el navegador (window.FIN) y en Node (module.exports) para que el validador ejecute lo mismo. */
(function (root) {
  const FIN = {};
  // ---- formato (coma decimal, punto de miles) ----
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  FIN.num = (x, d = 2) => {
    if (!isFinite(x)) return '—';
    const r = FIN.RND(Math.abs(x), d).toFixed(d);
    const [e, f] = r.split('.');
    return (x < 0 && +r !== 0 ? '−' : '') + grp(e) + (f ? ',' + f : '');
  };
  FIN.RND = (x, d) => { const p = 10 ** d; return Math.round((x + Math.sign(x) * 1e-9) * p) / p; };
  FIN.fmt = (x, f) => {
    if (typeof x === 'string') return x;
    switch (f) {
      case 'cop': return (x < 0 ? '−$' : '$') + FIN.num(Math.abs(x), 0);
      case 'cop2': return (x < 0 ? '−$' : '$') + FIN.num(Math.abs(x), 2);
      case 'pct0': return FIN.num(x * 100, 0) + '%';
      case 'pct1': return FIN.num(x * 100, 1) + '%';
      case 'pct': case 'pct2': return FIN.num(x * 100, 2) + '%';
      case 'pct3': return FIN.num(x * 100, 3) + '%';
      case 'pb': return FIN.num(x * 10000, 0) + ' pb';
      case 'n0': case 'int': return FIN.num(x, 0);
      case 'n1': return FIN.num(x, 1);
      case 'n3': return FIN.num(x, 3);
      case 'n4': return FIN.num(x, 4);
      default: return FIN.num(x, 2);
    }
  };
  // lee un número escrito por el estudiante: «9.746.870,53», «8,82%», «8.82», «$ 1.200»
  FIN.parse = (s) => {
    if (s == null) return NaN;
    let t = String(s).trim().replace(/\s|\$/g, '').replace(/−/g, '-');
    const pct = t.endsWith('%'); if (pct) t = t.slice(0, -1);
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if ((t.match(/\./g) || []).length > 1 || /^\-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const v = parseFloat(t);
    return pct ? v / 100 : v;
  };
  // ---- valor del dinero ----
  FIN.vp = (vf, i, dias, base = 365) => vf / (1 + i) ** (dias / base);
  FIN.vf = (vp, i, dias, base = 365) => vp * (1 + i) ** (dias / base);
  FIN.tirTen = (compra, venta, dias, base = 365) => (venta / compra) ** (base / dias) - 1;
  // ---- bonos (cupón fijo, m pagos al año, TIR efectiva anual) ----
  FIN.flujos = (vn, c, n, m = 1) => { const k = Math.round(n * m), cup = vn * c / m; return Array.from({ length: k }, (_, j) => cup + (j === k - 1 ? vn : 0)); };
  FIN.precio = (vn, c, n, y, m = 1) => FIN.flujos(vn, c, n, m).reduce((s, f, j) => s + f / (1 + y) ** ((j + 1) / m), 0);
  FIN.dmac = (vn, c, n, y, m = 1) => { const p = FIN.precio(vn, c, n, y, m); return FIN.flujos(vn, c, n, m).reduce((s, f, j) => s + ((j + 1) / m) * f / (1 + y) ** ((j + 1) / m), 0) / p; };
  FIN.dmod = (vn, c, n, y, m = 1) => FIN.dmac(vn, c, n, y, m) / (1 + y);
  FIN.conv = (vn, c, n, y, m = 1) => { const p = FIN.precio(vn, c, n, y, m); return FIN.flujos(vn, c, n, m).reduce((s, f, j) => { const t = (j + 1) / m; return s + t * (t + 1) * f / (1 + y) ** (t + 2); }, 0) / p; };
  FIN.dv01 = (vn, c, n, y, m = 1) => FIN.precio(vn, c, n, y, m) * FIN.dmod(vn, c, n, y, m) * 1e-4;
  // precio sucio a d días del último cupón (año de 365), interés acumulado y limpio
  FIN.sucio = (p0, y, d, base = 365) => p0 * (1 + y) ** (d / base);
  FIN.iacum = (cup, d, base = 365) => cup * d / base;
  // TIR de un bono por bisección (precio dado)
  FIN.tir = (p, vn, c, n, m = 1) => { let lo = -0.99, hi = 5; for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; FIN.precio(vn, c, n, mid, m) > p ? lo = mid : hi = mid; } return (lo + hi) / 2; };
  FIN.irr = (cf) => { let lo = -0.99, hi = 5; for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2, v = cf.reduce((s, c, t) => s + c / (1 + mid) ** t, 0); v > 0 ? lo = mid : hi = mid; } return (lo + hi) / 2; };
  // rendimiento de tenencia con cupones
  FIN.hpy = (p0, p1, cupones) => (p1 + cupones - p0) / p0;
  // rendimiento total a vencimiento con reinversión a r (cupones anuales)
  FIN.rendReinv = (p0, vn, c, n, r) => { let vf = 0; for (let t = 1; t <= n; t++) vf += vn * c * (1 + r) ** (n - t); return ((vf + vn) / p0) ** (1 / n) - 1; };
  // ---- curvas ----
  FIN.fra = (rm, m, rn, n) => ((1 + rn) ** n / (1 + rm) ** m) ** (1 / (n - m)) - 1;
  FIN.nelson = (t, b0, b1, b2, l) => { const x = t / l, a = (1 - Math.exp(-x)) / x; return b0 + b1 * a + b2 * (a - Math.exp(-x)); };
  // ---- derivados ----
  FIN.fwd = (S, rl, re, dias, base = 365) => S * ((1 + rl) / (1 + re)) ** (dias / base);
  FIN.devImpl = (S, F, dias, base = 365) => (F / S) ** (base / dias) - 1;
  FIN.payoff = (tipo, lado, K, prima, ST) => { const v = tipo === 'call' ? Math.max(ST - K, 0) : Math.max(K - ST, 0); return lado === 'larga' ? v - prima : prima - v; };
  FIN.breakeven = (tipo, K, prima) => tipo === 'call' ? K + prima : K - prima;
  // ---- apalancamiento ----
  // compra apalancada: capital propio E, margen inicial mi (patrimonio/activo), mantenimiento mm
  FIN.margenCall = (P0, mi, mm) => P0 * (1 - mi) / (1 - mm);   // precio al que el margen cae a mm
  FIN.retApal = (P0, P1, mi) => (P1 / P0 - 1) / mi;          // sin costo de financiación
  FIN.ventaCortoCall = (P0, gar, mm) => P0 * (1 + gar) / (1 + mm); // corto con garantía gar sobre el valor vendido
  // ---- estadística ----
  // acumulada de la normal estándar (Abramowitz y Stegun 26.2.17, error < 7,5e-8)
  FIN.ncdf = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989422804014327 * Math.exp(-x * x / 2), p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p };
  // cuantil de la normal estándar por bisección
  FIN.nppf = (q) => { let lo = -10, hi = 10; for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; FIN.ncdf(m) < q ? lo = m : hi = m } return (lo + hi) / 2 };
  // ---- ejercicios aleatorios ----
  // plantilla: {id, enun, params:{k:{de:[a,b], paso}}, base:{k:v}, calc:{k:"expr"}, texto:{k:"expr"}, resp:"k", fmt, tol, pasos:[...]}
  // En las expresiones: F es esta biblioteca y cada parámetro o cálculo previo es una variable.
  const ev = (expr, V) => Function('F', ...Object.keys(V), '"use strict";return (' + expr + ')')(FIN, ...Object.values(V));
  FIN.ejGen = (t, useBase, rnd = Math.random) => {
    const V = {};
    for (const [k, p] of Object.entries(t.params || {})) {
      if (useBase && t.base && k in t.base) { V[k] = t.base[k]; continue; }
      if (Array.isArray(p.lista)) { V[k] = p.lista[Math.floor(rnd() * p.lista.length)]; continue; }
      const [a, b] = p.de, s = p.paso || 1, n = Math.floor((b - a) / s + 1e-9);
      V[k] = +(a + s * Math.floor(rnd() * (n + 1))).toFixed(10);
    }
    for (const [k, e] of Object.entries(t.calc || {})) V[k] = ev(e, V);
    for (const [k, e] of Object.entries(t.texto || {})) V[k] = ev(e, V);
    if (t.si && !ev(t.si, V)) return FIN.ejGen(t, false, rnd); // condición de validez (p. ej. evitar bonos a la par)
    return V;
  };
  FIN.ejFill = (s, V, fmts = {}) => s.replace(/\{(\w+)(?:\|(\w+))?\}/g, (m, k, f) => {
    if (!(k in V)) return m;
    const v = V[k];
    if (typeof v === 'string') return v;
    return FIN.fmt(v, f || fmts[k] || (Number.isInteger(v) ? 'int' : 'n2'));
  });
  // compara la respuesta del estudiante; acepta «8,82%», «8,82» o «0,0882» si la respuesta es un porcentaje
  FIN.ejCheck = (t, V, txt) => {
    const ans = V[t.resp]; let x = FIN.parse(txt);
    if (!isFinite(x)) return null;
    const pct = /^pct/.test(t.fmt || '');
    if (pct && !/%/.test(txt) && Math.abs(x) > 1.5 && Math.abs(ans) < 1.5) x /= 100;
    const tol = t.tol != null ? t.tol : (pct ? 0.0005 : 0.001);
    const err = pct ? Math.abs(x - ans) : Math.abs(x - ans) / Math.max(Math.abs(ans), 1e-12);
    // también vale escribir la respuesta tal como la muestra su formato (redondeada a sus decimales)
    const f = t.fmt || '', d = { cop: 0, cop2: 2, n0: 0, int: 0, n1: 1, n2: 2, n3: 3, n4: 4, pct0: 2, pct1: 3, pct: 4, pct2: 4, pct3: 5 }[f];
    const half = d == null ? 0 : 0.5 * 10 ** -d * 1.0001;
    return err <= tol || Math.abs(x - ans) <= half;
  };
  root.FIN = FIN;
  if (typeof module !== 'undefined') module.exports = FIN;
})(typeof window !== 'undefined' ? window : globalThis);
