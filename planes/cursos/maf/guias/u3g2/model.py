"""Modelo de la Guía U3·G2 (Autovalores, matrices definidas positivas y componentes principales).
Usa la matriz de covarianzas de MSFT, JPM y CVX (Caso 4) y los índices SPX, UKX, IBOV, COLCAP y NKY (hoja de índices de Datos 2026-2)."""
import json, os
import numpy as np, pandas as pd
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
def eig(A):
    l, V = np.linalg.eigh(A); o = l.argsort()[::-1]; l, V = l[o], V[:, o]
    V = V * np.where(V.sum(0) < 0, -1, 1)  # signo: suma positiva
    return l, V
# ---------- Parte 1: autovalores 2×2 ----------
A = np.array([[2., 1.], [1., 2.]]); l, V = eig(A); M['a_l1'], M['a_l2'] = l; M['a_v'] = V[0, 0]
P = pd.read_csv(os.path.join(D, 'port.csv'), parse_dates=['fecha']).sort_values('fecha')
R = np.log(P[['MSFT', 'JPM', 'CVX']]).diff().dropna(); S = R.cov().values * 252
S2 = S[:2, :2]; l2, V2 = eig(S2)
M['s2_11'], M['s2_12'], M['s2_22'] = S2[0, 0], S2[0, 1], S2[1, 1]
M['s2_l1'], M['s2_l2'] = l2; M['s2_v11'], M['s2_v21'] = V2[:, 0]; M['s2_v12'], M['s2_v22'] = V2[:, 1]
M['s2_tr'] = np.trace(S2); M['s2_det'] = np.linalg.det(S2)
M['s2_sd1'], M['s2_sd2'] = np.sqrt(l2)
M['rho_mj'] = S2[0, 1] / np.sqrt(S2[0, 0] * S2[1, 1])
# ---------- Parte 2: diagonalización y Markov ----------
T = np.array([[0.9, 0.1], [0.3, 0.7]])  # filas: hoy alcista, hoy bajista
lt, Vt = np.linalg.eig(T.T); o = lt.argsort()[::-1]; lt = lt[o]; Vt = Vt[:, o]
M['t_l1'], M['t_l2'] = lt.real
pi = Vt[:, 0].real / Vt[:, 0].real.sum(); M['pi1'], M['pi2'] = pi
T2 = T @ T; M['t2_11'] = T2[0, 0]; M['t2_21'] = T2[1, 0]
T10 = np.linalg.matrix_power(T, 10); M['t10_11'] = T10[0, 0]; M['t10_21'] = T10[1, 0]
M['dist10'] = 0.25 * 0.6 ** 10  # distancia de la fila alcista al estacionario
M['dur_alc'] = 1 / 0.1; M['dur_baj'] = 1 / 0.3
# ---------- Parte 3: definida positiva ----------
Cbad = np.array([[1, .9, .9], [.9, 1, 0], [.9, 0, 1.]]); lb, Vb = eig(Cbad)
M['bad_l1'], M['bad_l2'], M['bad_l3'] = lb; M['bad_min'] = lb[-1]
vb = Vb[:, -1]; M['bad_v1'], M['bad_v2'], M['bad_v3'] = vb; M['bad_var'] = float(vb @ Cbad @ vb)
M['bad_det'] = np.linalg.det(Cbad); M['bad_m2'] = 1 - .81
ls3, Vs3 = eig(S)
M['S_l1'], M['S_l2'], M['S_l3'] = ls3
M['m1'] = S[0, 0]; M['m2'] = np.linalg.det(S[:2, :2]); M['m3'] = np.linalg.det(S)
# corrección: recortar autovalores negativos
lc = np.clip(lb, 1e-4, None); Cc = Vb @ np.diag(lc) @ Vb.T; d = np.sqrt(np.diag(Cc)); Cc = Cc / np.outer(d, d)
M['fix_12'], M['fix_13'], M['fix_23'] = Cc[0, 1], Cc[0, 2], Cc[1, 2]
# ---------- Parte 4: descomposición espectral del Caso 4 ----------
for i in range(3):
    for j in range(3): M[f'Q{i+1}{j+1}'] = Vs3[i, j]
M['S_tr'] = np.trace(S); M['S_pc1'] = ls3[0] / ls3.sum(); M['S_pc2'] = ls3[1] / ls3.sum(); M['S_pc3'] = ls3[2] / ls3.sum()
M['S_cond'] = ls3[0] / ls3[-1]
M['S_sdmin'] = np.sqrt(ls3[-1]); M['S_sdmax'] = np.sqrt(ls3[0])
q3 = Vs3[:, 2] / Vs3[:, 2].sum() if abs(Vs3[:, 2].sum()) > 1e-6 else Vs3[:, 2]
M['err_rec'] = float(np.abs(Vs3 @ np.diag(ls3) @ Vs3.T - S).max())
# ---------- Parte 5: componentes principales de cinco índices ----------
ix = ['SPX', 'UKX', 'IBOV', 'COLCAP', 'NKY']; df = None
for k in ix:
    d_ = pd.read_csv(os.path.join(D, k + '.csv'), parse_dates=['fecha']).set_index('fecha')
    df = d_ if df is None else df.join(d_, how='outer')
w = df.ffill().resample('W-FRI').last().dropna(); r = np.log(w).diff().dropna()
M['n_sem'] = len(r); M['f_ini'] = r.index[0].strftime('%d/%m/%Y'); M['f_fin'] = r.index[-1].strftime('%d/%m/%Y')
C = r.corr().values; lp, Vp = eig(C)
for i, k in enumerate(ix):
    for j, k2 in enumerate(ix):
        if j > i: M[f'c_{k}_{k2}'] = C[i, j]
for j in range(5): M[f'pl{j+1}'] = lp[j]; M[f'pp{j+1}'] = lp[j] / 5
M['pp12'] = (lp[0] + lp[1]) / 5
for i, k in enumerate(ix):
    M[f'v1_{k}'] = Vp[i, 0]; M[f'v2_{k}'] = Vp[i, 1] * np.sign(Vp[3, 1])  # PC2: COLCAP positivo
M['c_mean'] = C[np.triu_indices(5, 1)].mean()
M['lp_kaiser'] = int((lp > 1).sum())
z = (r - r.mean()) / r.std(); pc1 = z.values @ Vp[:, 0]
M['pc1_corr_spx'] = np.corrcoef(pc1, r['SPX'])[0, 1]
if __name__ == '__main__':
    print(json.dumps({k: (v if isinstance(v, str) else float(v)) for k, v in M.items()}, indent=1))
