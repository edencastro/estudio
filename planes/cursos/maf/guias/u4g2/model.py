"""Modelo de la Guía U4·G2 (Lagrange y la frontera eficiente). Replica el script Portafolio_MSFT_JPM_CVX del curso con los datos
del Caso 4 (Datos 2026-2): μ = exp(media diaria × 252) − 1, Σ = covarianza diaria × 252, r_f = 4%, límites de 15% a 60% por activo."""
import json, os
import numpy as np, pandas as pd
from scipy.optimize import minimize, linprog
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
P = pd.read_csv(os.path.join(D, 'port.csv'), parse_dates=['fecha']).sort_values('fecha')
R = np.log(P[['MSFT', 'JPM', 'CVX']]).diff().dropna(); S = R.cov().values * 252; mu = np.exp(R.mean().values * 252) - 1
mul = R.mean().values * 252
rf = 0.04; lo, hi = 0.15, 0.60; one = np.ones(3); Si = np.linalg.inv(S)
for i, a in enumerate('mjc'):
    M[f'mu_{a}'] = mu[i]; M[f'mul_{a}'] = mul[i]; M[f'sd_{a}'] = np.sqrt(S[i, i])
sr = lambda w: (w @ mu - rf) / np.sqrt(w @ S @ w)
# ---------- Parte 1: Lagrange con dos activos (MSFT y JPM) ----------
s1, s2, s12 = S[0, 0], S[1, 1], S[0, 1]
w1 = (s2 - s12) / (s1 + s2 - 2 * s12); M['l_w1'] = w1; M['l_w2'] = 1 - w1
v = w1 ** 2 * s1 + (1 - w1) ** 2 * s2 + 2 * w1 * (1 - w1) * s12; M['l_var'] = v; M['l_sd'] = np.sqrt(v); M['l_lam'] = 2 * v
M['s1'], M['s2'], M['s12'] = s1, s2, s12
# ---------- Parte 2: mínima varianza con N activos ----------
a = one @ Si @ one; b = one @ Si @ mu; c = mu @ Si @ mu; d = a * c - b * b
wmv = Si @ one / a; M['mv1'], M['mv2'], M['mv3'] = wmv; M['mv_sd'] = np.sqrt(1 / a); M['mv_mu'] = b / a; M['mv_sr'] = sr(wmv)
M['mv_lam'] = 2 / a; M['a'], M['b'], M['c'], M['d'] = a, b, c, d
Sw = S @ wmv; M['mv_cov1'], M['mv_cov2'], M['mv_cov3'] = Sw
# ---------- Parte 3: frontera con retorno objetivo, tangente ----------
def front(m): return np.sqrt((a * m * m - 2 * b * m + c) / d)
M['f_sd20'] = front(0.20); M['f_sd25'] = front(0.25); M['f_sd30'] = front(0.30)
def wfront(m):
    l1 = (c - b * m) / d; l2 = (a * m - b) / d
    return l1 * Si @ one + l2 * Si @ mu
w25 = wfront(0.25); M['w25_1'], M['w25_2'], M['w25_3'] = w25
wt = Si @ (mu - rf); wt /= wt.sum(); M['t1'], M['t2'], M['t3'] = wt; M['t_mu'] = wt @ mu; M['t_sd'] = np.sqrt(wt @ S @ wt); M['t_sr'] = sr(wt)
# combinación de dos fondos: w(25%) = α w(mv) + (1 − α) w(t)
alpha = (wt @ mu - 0.25) / (wt @ mu - wmv @ mu); M['alpha25'] = alpha
# ---------- Parte 4: con límites (KKT) ----------
bnd = [(lo, hi)] * 3; cons = [{'type': 'eq', 'fun': lambda w: w.sum() - 1}]
r = minimize(lambda w: w @ S @ w, one / 3, bounds=bnd, constraints=cons, method='SLSQP', options={'ftol': 1e-14})
wmvb = r.x; M['mvb1'], M['mvb2'], M['mvb3'] = wmvb; M['mvb_sd'] = np.sqrt(wmvb @ S @ wmvb); M['mvb_mu'] = wmvb @ mu
r = minimize(lambda w: -sr(w), one / 3, bounds=bnd, constraints=cons, method='SLSQP', options={'ftol': 1e-14})
ws = r.x; M['sb1'], M['sb2'], M['sb3'] = ws; M['sb_mu'] = ws @ mu; M['sb_sd'] = np.sqrt(ws @ S @ ws); M['sb_sr'] = sr(ws)
lp = linprog(-mu, A_eq=[one], b_eq=[1], bounds=bnd); wx = lp.x; M['mx1'], M['mx2'], M['mx3'] = wx; M['mx_mu'] = wx @ mu; M['mx_sd'] = np.sqrt(wx @ S @ wx)
M['eq_mu'] = one / 3 @ mu; M['eq_sd'] = np.sqrt(one / 3 @ S @ one / 3); M['eq_sr'] = sr(one / 3)
# frontera con límites: 15 portafolios
tg = np.linspace(wmvb @ mu, wx @ mu, 15); fr = []
for m in tg:
    r = minimize(lambda w: w @ S @ w, wmvb, bounds=bnd, constraints=cons + [{'type': 'eq', 'fun': lambda w, m=m: w @ mu - m}], method='SLSQP', options={'ftol': 1e-14})
    fr.append((m, np.sqrt(r.x @ S @ r.x), *r.x))
fr = np.array(fr); M['fr_n'] = len(fr)
p33, p66 = np.quantile(fr[:, 1], [.33, .66]); M['p33'], M['p66'] = p33, p66
cls = np.where(fr[:, 1] <= p33, 0, np.where(fr[:, 1] <= p66, 1, 2)); M['n_cons'], M['n_mod'], M['n_agr'] = [(cls == k).sum() for k in range(3)]
M['fr8_mu'], M['fr8_sd'] = fr[7, 0], fr[7, 1]
# en qué punto JPM toca 60%
k60 = int(np.argmax(fr[:, 3] >= hi - 1e-4)); M['jpm60_mu'] = fr[k60, 0]
# ---------- Parte 5: simulación de 10.000 portafolios factibles ----------
rng = np.random.default_rng(123); W = []; tries = 0
while len(W) < 10000:
    z = rng.exponential(size=3); w = z / z.sum(); tries += 1
    if (w >= lo).all() and (w <= hi).all(): W.append(w)
W = np.array(W); M['acc'] = len(W) / tries
rs = W @ mu; vs = np.sqrt(np.einsum('ij,jk,ik->i', W, S, W)); shs = (rs - rf) / vs
M['sim_sr_max'] = shs.max(); M['sim_sd_min'] = vs.min(); M['sim_mu_max'] = rs.max()
# fracción de simulados a menos de 0,25 pp de la frontera
fsd = np.interp(rs, fr[:, 0], fr[:, 1]); M['sim_cerca'] = float(np.mean(vs - fsd < 0.0025))
# detalle: diferencia de convenciones
M['dif_m'] = mu[0] - mul[0]
if __name__ == '__main__':
    out = {k: float(v) for k, v in M.items()}
    print(json.dumps(out, indent=1))
    json.dump({'fr': np.round(fr, 6).tolist(), 'sim': np.round(np.column_stack([vs, rs])[:2500], 5).tolist(), 'mu': np.round(mu, 6).tolist(), 'S': np.round(S, 6).tolist(), 'p33': round(p33, 6), 'p66': round(p66, 6)}, open('/tmp/u4g2data.json', 'w'))
