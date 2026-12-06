"""Modelo de la Guía U2·G2 (Distribuciones y riesgo de cola). Datos de la clase (Datos 2026-2):
precios de Apple (CA 2 y hoja EWMA) y la distribución conjunta del Caso 5 (PORTAFOLIO POBLAC)."""
import json, os, math
import numpy as np, pandas as pd
from scipy import stats
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
# ---------- Parte 1: variables aleatorias discretas (Caso 5) ----------
p = np.array([.15, .35, .35, .15]); X = np.array([-80, 30, 110, 140]); Y = np.array([220, 140, 60, -80])
M['c5_ex'] = float(p @ X); M['c5_ey'] = float(p @ Y)
M['c5_vx'] = float(p @ (X - M['c5_ex']) ** 2); M['c5_vy'] = float(p @ (Y - M['c5_ey']) ** 2)
M['c5_sx'] = math.sqrt(M['c5_vx']); M['c5_sy'] = math.sqrt(M['c5_vy'])
M['c5_ex2'] = float(p @ X ** 2)
M['c5_cvx'] = M['c5_sx'] / M['c5_ex']; M['c5_cvy'] = M['c5_sy'] / M['c5_ey']
M['c5_ploss'] = 0.15
# binomial: días con pérdida en 10 días, con p = fracción histórica de días negativos de Apple
a = pd.read_csv(os.path.join(D, 'aapl.csv'), parse_dates=['fecha']).sort_values('fecha')
r = np.log(a.AAPL).diff().dropna().values
pn = float(np.mean(r < 0)); M['pneg'] = pn
M['bin_e'] = 10 * pn; M['bin_p7'] = float(1 - stats.binom.cdf(6, 10, pn)); M['bin_p0'] = float(stats.binom.pmf(0, 10, pn))
# Poisson: días de más de 3 desviaciones por año
m, s = r.mean(), r.std(ddof=1)
lam = np.sum(np.abs(r - m) > 3 * s) / (len(r) / 252); M['lam'] = float(lam)
M['poi_0'] = float(stats.poisson.pmf(0, lam)); M['poi_3'] = float(1 - stats.poisson.cdf(2, lam))
# ---------- Parte 2: continuas ----------
M['m'] = m; M['s'] = s; M['n'] = len(r); M['pT'] = float(a.AAPL.iloc[-1]); M['fT'] = str(a.fecha.iloc[-1].date())
M['z_3'] = (-0.03 - m) / s; M['p_n3'] = float(stats.norm.cdf(M['z_3'])); M['p_e3'] = float(np.mean(r < -0.03))
M['z_5'] = (-0.05 - m) / s; M['p_n5'] = float(stats.norm.cdf(M['z_5'])); M['p_e5'] = float(np.mean(r < -0.05))
M['ratio5'] = M['p_e5'] / M['p_n5']
# uniforme y triangular (proyecto con precio entre 80 y 120, más probable 110)
M['uni_e'] = 100; M['uni_s'] = 40 / math.sqrt(12)
M['tri_e'] = (80 + 110 + 120) / 3
M['tri_p100'] = (100 - 80) ** 2 / ((120 - 80) * (110 - 80))
# lognormal: precio en un año
ma, sa = m * 252, s * math.sqrt(252); M['ma'] = ma; M['sa'] = sa
M['ln_e'] = M['pT'] * math.exp(ma + sa ** 2 / 2); M['ln_med'] = M['pT'] * math.exp(ma)
M['ln_p5'] = M['pT'] * math.exp(ma + stats.norm.ppf(.05) * sa); M['ln_p95'] = M['pT'] * math.exp(ma + stats.norm.ppf(.95) * sa)
M['ln_pmenos'] = float(stats.norm.cdf((0 - ma) / sa))
# ---------- Parte 3: ajuste ----------
df, loc, sc = stats.t.fit(r); M['t_df'] = df; M['t_loc'] = loc; M['t_sc'] = sc
ll_n = float(np.sum(stats.norm.logpdf(r, m, r.std(ddof=0)))); ll_t = float(np.sum(stats.t.logpdf(r, df, loc, sc)))
M['aic_n'] = 2 * 2 - 2 * ll_n; M['aic_t'] = 2 * 3 - 2 * ll_t; M['bic_n'] = 2 * math.log(len(r)) - 2 * ll_n; M['bic_t'] = 3 * math.log(len(r)) - 2 * ll_t
kn = stats.kstest(r, stats.norm(m, s).cdf); M['ks_n'] = float(kn.statistic); M['ksp_n'] = float(kn.pvalue)
kt = stats.kstest(r, stats.t(df, loc, sc).cdf); M['ks_t'] = float(kt.statistic); M['ksp_t'] = float(kt.pvalue)
jb = stats.jarque_bera(r); M['jb'] = float(jb.statistic)
M['t_p5'] = float(stats.t.cdf(-0.05, df, loc, sc))
# ---------- Parte 4: VaR y CVaR de US$100 millones en Apple ----------
V = 100e6; M['V'] = V
q = float(np.percentile(r, 5)); M['var_h'] = -q; M['cvar_h'] = -float(r[r <= q].mean())
M['var_n'] = -(m + stats.norm.ppf(.05) * s); M['cvar_n'] = -(m - s * stats.norm.pdf(stats.norm.ppf(.05)) / .05)
qt = stats.t.ppf(.05, df, loc, sc); M['var_t'] = -qt
rng = np.random.default_rng(123); sims = stats.t.rvs(df, loc, sc, size=10000, random_state=rng)
qs = np.percentile(sims, 5); M['cvar_t'] = -float(sims[sims <= qs].mean())
for k in ('h', 'n', 't'): M[f'var_{k}_usd'] = (1 - math.exp(-M[f'var_{k}'])) * V; M[f'cvar_{k}_usd'] = (1 - math.exp(-M[f'cvar_{k}'])) * V
M['var_h99'] = -float(np.percentile(r, 1)); M['var_n99'] = -(m + stats.norm.ppf(.01) * s)
# simulación de precios: 10.000 escenarios con la t ajustada
P = M['pT'] * np.exp(sims)
M['sim_p6'] = float(np.percentile(P, 6)); M['sim_p98'] = float(np.percentile(P, 98)); M['sim_med'] = float(np.median(P))
# ---------- Parte 5: EWMA ----------
lamb = 0.94; s2 = np.empty(len(r)); s2[0] = r.var(ddof=1)
for t in range(1, len(r)): s2[t] = lamb * s2[t - 1] + (1 - lamb) * r[t - 1] ** 2
sT1 = math.sqrt(lamb * s2[-1] + (1 - lamb) * r[-1] ** 2); M['ewma'] = sT1; M['ewma_a'] = sT1 * math.sqrt(252)
M['ewma_max'] = float(np.sqrt(s2.max())); M['ewma_min'] = float(np.sqrt(s2.min()))
M['ewma_max_f'] = str(a.fecha.iloc[1:].iloc[int(np.argmax(s2))].date())
M['r_last'] = float(r[-1]); M['sig_last'] = float(math.sqrt(s2[-1])); M['s2_last'] = float(s2[-1])
M['var_ewma'] = -(stats.norm.ppf(.05) * sT1); M['var_ewma_usd'] = (1 - math.exp(-M['var_ewma'])) * V
# simulación histórica filtrada: residuos estandarizados por EWMA reescalados a sigma(T+1)
zst = r / np.sqrt(s2); fhs = zst * sT1; M['var_fhs'] = -float(np.percentile(fhs, 5)); M['cvar_fhs'] = -float(fhs[fhs <= np.percentile(fhs, 5)].mean())
M['var_fhs_usd'] = (1 - math.exp(-M['var_fhs'])) * V
M['peso_hoy'] = 1 - lamb; M['peso_20'] = (1 - lamb) * lamb ** 20; M['vida'] = math.log(0.5) / math.log(lamb)
# ---------- números del banco ----------
M['q_p2a'] = float(stats.norm.cdf(-2))
M['q_p5a'] = math.sqrt(0.94 * 0.01 ** 2 + 0.06 * 0.03 ** 2)
M['q_pc2'] = math.exp(-2)
M['q_d2'] = 1 - 0.9 ** 5
M['q_d3'] = float(stats.norm.cdf((-0.03 - 0.0005) / 0.015))
M['q_d4m'] = 100 * math.exp(0.3 ** 2 / 2)
M['q_d4x'] = 100 * math.exp(-0.3 ** 2 / 2)
M['q_d8'] = 20 * (1 - math.exp(-1.6448536 * 0.02)); M['q_d8a'] = 20 * (1 - math.exp(-0.02)); M['q_d8b'] = 20 * (1 - math.exp(-2.3263479 * 0.02))
M['q_d9'] = 0.02 * math.sqrt(0.94)
# serie para el laboratorio (volatilidad EWMA anualizada cada 5 días)
M['_ewma'] = [round(float(math.sqrt(x * 252)) * 100, 2) for x in s2[::5]]
print(json.dumps({k: (v if isinstance(v, (str, list)) else float(v)) for k, v in M.items()}, indent=1))
