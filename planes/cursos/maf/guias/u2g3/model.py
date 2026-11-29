"""Modelo de la Guía U2·G3 (Dependencia, portafolio y regresión). Datos de la clase (Datos 2026-2):
Caso 5 (PORTAFOLIO POBLAC), precios de MSFT, JPM y CVX (PORTAFOLIO), Apple (CA 2) y S&P 500 (INDICES)."""
import json, os, math
import numpy as np, pandas as pd
from scipy import stats
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
# ---------- Caso 5 ----------
p = np.array([.15, .35, .35, .15]); X = np.array([-80, 30, 110, 140.]); Y = np.array([220, 140, 60, -80.])
ex, ey = p @ X, p @ Y; sx, sy = math.sqrt(p @ (X - ex) ** 2), math.sqrt(p @ (Y - ey) ** 2)
cov = float(p @ ((X - ex) * (Y - ey))); M['c5_cov'] = cov; M['c5_rho'] = cov / (sx * sy)
M['c5_ex'] = ex; M['c5_ey'] = ey; M['c5_sx'] = sx; M['c5_sy'] = sy
M['c5_exy'] = float(p @ (X * Y))
M['c5_m50'] = 0.5 * ex + 0.5 * ey; M['c5_s50'] = math.sqrt(.25 * sx ** 2 + .25 * sy ** 2 + 2 * .25 * cov)
wmin = (sy ** 2 - cov) / (sx ** 2 + sy ** 2 - 2 * cov); M['c5_wmin'] = wmin
M['c5_mmin'] = wmin * ex + (1 - wmin) * ey; M['c5_smin'] = math.sqrt(wmin ** 2 * sx ** 2 + (1 - wmin) ** 2 * sy ** 2 + 2 * wmin * (1 - wmin) * cov)
M['c5_s50_0'] = math.sqrt(.25 * sx ** 2 + .25 * sy ** 2)   # si fueran independientes
M['c5_s50_1'] = .5 * sx + .5 * sy                           # si la correlación fuera 1
rng = np.random.default_rng(2026); w = rng.random(1000)
mus = w * ex + (1 - w) * ey; sds = np.sqrt(w ** 2 * sx ** 2 + (1 - w) ** 2 * sy ** 2 + 2 * w * (1 - w) * cov)
i = int(np.argmin(sds)); M['c5_sim_w'] = float(w[i]); M['c5_sim_s'] = float(sds[i]); M['c5_sim_m'] = float(mus[i])
# ---------- MSFT, JPM y CVX ----------
P = pd.read_csv(os.path.join(D, 'port.csv'), parse_dates=['fecha']).sort_values('fecha')
R = np.log(P[['MSFT', 'JPM', 'CVX']]).diff().dropna()
M['pf0'] = str(P.fecha.iloc[0].date()); M['pf1'] = str(P.fecha.iloc[-1].date()); M['pn'] = len(R)
mu = R.mean().values * 252; S = R.cov().values * 252; C = R.corr().values
for k, nm in enumerate(['MSFT', 'JPM', 'CVX']):
    M[f'mu_{nm}'] = mu[k]; M[f'sd_{nm}'] = math.sqrt(S[k, k])
M['cov_mj'] = S[0, 1]; M['cov_mc'] = S[0, 2]; M['cov_jc'] = S[1, 2]
M['var_m'] = S[0, 0]; M['var_j'] = S[1, 1]; M['var_c'] = S[2, 2]
M['rho_mj'] = C[0, 1]; M['rho_mc'] = C[0, 2]; M['rho_jc'] = C[1, 2]
we = np.ones(3) / 3; M['eq_mu'] = float(we @ mu); M['eq_sd'] = float(math.sqrt(we @ S @ we)); M['eq_sdprom'] = float(we @ np.sqrt(np.diag(S)))
M['eq_div'] = 1 - M['eq_sd'] / M['eq_sdprom']
# ---------- Regresión: Apple contra el S&P 500, dos años ----------
a = pd.read_csv(os.path.join(D, 'aapl.csv'), parse_dates=['fecha']); s = pd.read_csv(os.path.join(D, 'SPX.csv'), parse_dates=['fecha'])
d = a.merge(s, on='fecha').sort_values('fecha'); d = d[d.fecha > d.fecha.iloc[-1] - pd.DateOffset(years=2)]
y = np.log(d.AAPL).diff().dropna().values; x = np.log(d.SPX).diff().dropna().values
M['rf0'] = str(d.fecha.iloc[0].date()); M['rf1'] = str(d.fecha.iloc[-1].date()); n = len(y); M['rn'] = n
b = np.cov(x, y, ddof=1)[0, 1] / np.var(x, ddof=1); al = y.mean() - b * x.mean()
e = y - al - b * x; sse = float(e @ e); sst = float(((y - y.mean()) ** 2).sum()); r2 = 1 - sse / sst
se = math.sqrt(sse / (n - 2)); sxx = float(((x - x.mean()) ** 2).sum()); seb = se / math.sqrt(sxx); sea = se * math.sqrt(1 / n + x.mean() ** 2 / sxx)
tc = stats.t.ppf(.975, n - 2)
M.update({'b': b, 'a': al, 'r2': r2, 'r': math.copysign(math.sqrt(r2), b), 'se': se, 'seb': seb, 'sea': sea, 'tcrit': tc,
          'tb1': (b - 1) / seb, 'pb1': float(2 * (1 - stats.t.cdf(abs((b - 1) / seb), n - 2))), 'ta': al / sea,
          'b_lo': b - tc * seb, 'b_hi': b + tc * seb, 'sy': float(y.std(ddof=1)), 'sx': float(x.std(ddof=1)),
          'sist': r2, 'idio': 1 - r2, 'my': float(y.mean()), 'mx': float(x.mean())})
M['var_tot'] = float(y.var(ddof=1)); M['var_sis'] = b ** 2 * float(x.var(ddof=1)); M['var_idi'] = M['var_tot'] - M['var_sis']
x0 = 0.01; yh = al + b * x0; sm = se * math.sqrt(1 / n + (x0 - x.mean()) ** 2 / sxx); sp = se * math.sqrt(1 + 1 / n + (x0 - x.mean()) ** 2 / sxx)
M.update({'x0': x0, 'yh': yh, 'ci_lo': yh - tc * sm, 'ci_hi': yh + tc * sm, 'pi_lo': yh - tc * sp, 'pi_hi': yh + tc * sp})
# diagnóstico
M['dw'] = float(np.sum(np.diff(e) ** 2) / sse)
e2 = e ** 2; bb = np.cov(x, e2, ddof=1)[0, 1] / np.var(x, ddof=1); aa = e2.mean() - bb * x.mean(); r2a = 1 - np.sum((e2 - aa - bb * x) ** 2) / np.sum((e2 - e2.mean()) ** 2)
M['bp'] = n * r2a; M['bp_p'] = float(1 - stats.chi2.cdf(n * r2a, 1))
jb = stats.jarque_bera(e); M['jb'] = float(jb.statistic); M['jb_p'] = float(jb.pvalue)
M['e_kurt'] = float(stats.kurtosis(e, fisher=False)); M['rho1'] = float(np.corrcoef(e[:-1], e[1:])[0, 1])
# CAPM con supuestos ilustrativos: rf 4% y rentabilidad esperada del mercado 10% anual
rf, rm = 0.04, 0.10; ke = rf + b * (rm - rf); M['ke'] = ke; M['ke_s'] = (1 + ke) ** 0.5 - 1
M['rf'] = rf; M['rm'] = rm
# datos para el laboratorio
M['_x'] = [round(float(v) * 100, 3) for v in x]; M['_y'] = [round(float(v) * 100, 3) for v in y]
print(json.dumps({k: (v if isinstance(v, (str, list)) else float(v)) for k, v in M.items()}, indent=1))
