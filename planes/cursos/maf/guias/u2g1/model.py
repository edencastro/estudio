"""Modelo de la Guía U2·G1 (Describir un activo). Datos de la clase: «Datos 2026-2.xlsx»
(hojas Caso 1, CA 2 con los precios de AAPL e INDICES), copiados en ../../datos/*.csv."""
import json, os
import numpy as np, pandas as pd
from scipy import stats
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
# ---------- AAPL: retornos logarítmicos diarios ----------
a = pd.read_csv(os.path.join(D, 'aapl.csv'), parse_dates=['fecha']).sort_values('fecha')
r = np.log(a.AAPL).diff().dropna().values
M['n'] = len(r); M['f0'] = str(a.fecha.iloc[0].date()); M['f1'] = str(a.fecha.iloc[-1].date())
M['p0'] = float(a.AAPL.iloc[0]); M['pT'] = float(a.AAPL.iloc[-1])
m, s = r.mean(), r.std(ddof=1)
M['m'] = m; M['med'] = float(np.median(r)); M['s'] = s; M['v'] = s ** 2
M['m_a'] = m * 252; M['s_a'] = s * np.sqrt(252)
simple = np.exp(r) - 1
M['ms'] = simple.mean(); M['vs'] = simple.var(ddof=1)
M['geo'] = np.exp(m) - 1
M['geo_aprox'] = simple.mean() - simple.var(ddof=1) / 2
M['geo_total'] = M['pT'] / M['p0'] - 1
M['geo_check'] = (1 + M['geo']) ** len(r) - 1
M['min'] = r.min(); M['max'] = r.max(); M['rango'] = r.max() - r.min()
for p in (1, 3, 5, 25, 50, 75, 95, 98, 99): M[f'pc{p}'] = float(np.percentile(r, p))
M['iqr'] = M['pc75'] - M['pc25']
M['skew'] = float(stats.skew(r, bias=False)); M['kurt'] = float(stats.kurtosis(r, fisher=False, bias=False)); M['exc'] = M['kurt'] - 3
for k in (1, 2, 3): M[f'cob{k}'] = float(np.mean(np.abs(r - m) < k * s))
M['cheb2'] = 1 - 1 / 4; M['cheb3'] = 1 - 1 / 9
M['lo2'] = m - 2 * s; M['hi2'] = m + 2 * s
M['n_cola'] = int(np.sum(np.abs(r - m) > 3 * s)); M['n_cola_norm'] = len(r) * (1 - stats.norm.cdf(3) + stats.norm.cdf(-3))
M['semidesv'] = float(np.sqrt(np.mean(np.minimum(r - m, 0) ** 2)))
M['peor'] = float(r.min()); M['peor_fecha'] = str(a.fecha.iloc[1:].iloc[int(np.argmin(r))].date())
M['mejor_fecha'] = str(a.fecha.iloc[1:].iloc[int(np.argmax(r))].date())
M['peor_z'] = abs((r.min() - m) / s)
M['s2half'] = M['vs'] / 2
# ---------- Caso 1: inversiones A y B ----------
c = pd.read_csv(os.path.join(D, 'caso1.csv'))
for k in ('A', 'B'):
    x = c[k]; M[f'c1_m{k}'] = x.mean(); M[f'c1_s{k}'] = x.std(ddof=1); M[f'c1_sp{k}'] = x.std(ddof=0)
    M[f'c1_med{k}'] = x.median(); M[f'c1_min{k}'] = x.min(); M[f'c1_max{k}'] = x.max(); M[f'c1_cv{k}'] = x.std(ddof=1) / x.mean()
M['c1_n'] = len(c)
M['c1_ratio'] = M['c1_sB'] / M['c1_sA']
# ---------- Caso 2: X e Y ----------
M['c2_cvX'] = 45 / 500; M['c2_cvY'] = 36 / 180
# ---------- media ponderada: portafolio de tres activos (ilustrativo) ----------
w = np.array([.5, .3, .2]); rr = np.array([.12, .08, .20])
M['mp'] = float(w @ rr); M['mp_simple'] = float(rr.mean())
# ---------- índices: CV diario y anual ----------
for nm in ('SPX', 'UKX', 'IBOV', 'COLCAP', 'NKY'):
    d = pd.read_csv(os.path.join(D, nm + '.csv'), parse_dates=['fecha']).sort_values('fecha')
    x = np.log(d[nm]).diff().dropna()
    M[f'i_{nm}_m'] = x.mean() * 252; M[f'i_{nm}_s'] = x.std() * np.sqrt(252)
    M[f'i_{nm}_cvd'] = x.std() / x.mean(); M[f'i_{nm}_cva'] = M[f'i_{nm}_s'] / M[f'i_{nm}_m']
M['i_raiz'] = np.sqrt(252)
# ---------- números del banco ----------
M['q_c1a'] = np.sqrt(1.1 * 0.9) - 1
M['q_c2a'] = 0.015 * np.sqrt(252)
M['q_c3b'] = 22 / np.sqrt(252)
M['q_pc1'] = 0.7 * 0.10 + 0.3 * 0.04
M['q_pc3'] = float(np.std([2, 4, 6], ddof=1)); M['q_pc3p'] = float(np.std([2, 4, 6]))
M['q_d1'] = (1.2 * 0.9 * 1.15) ** (1 / 3) - 1; M['q_d1a'] = (0.2 - 0.1 + 0.15) / 3
M['q_d3'] = 0.05 * np.sqrt(12)
M['q_c4a'] = 1 - 1 / 16
# histograma para el laboratorio (en %)
h, e = np.histogram(r * 100, bins=np.arange(-10, 15.5, 0.5))
M['_hist'] = h.tolist()
print(json.dumps({k: (v if isinstance(v, (str, list)) else float(v)) for k, v in M.items()}, indent=1))
