"""Modelo de la Guía U4·G1 (Derivadas y óptimos). Usa MSFT, JPM y CVX (Caso 4, Datos 2026-2) con la convención
de los scripts del curso: μ = exp(media diaria × 252) − 1, Σ = covarianza diaria × 252 y r_f = 4%."""
import json, os
import numpy as np, pandas as pd
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
P = pd.read_csv(os.path.join(D, 'port.csv'), parse_dates=['fecha']).sort_values('fecha')
R = np.log(P[['MSFT', 'JPM', 'CVX']]).diff().dropna(); S = R.cov().values * 252; mu = np.exp(R.mean().values * 252) - 1
rf = 0.04; M['rf'] = rf; M['n_ret'] = len(R)
for i, a in enumerate('mjc'):
    M[f'mu_{a}'] = mu[i]; M[f'sd_{a}'] = np.sqrt(S[i, i])
    for j, b in enumerate('mjc'): M[f'S_{a}{b}'] = S[i, j]
# ---------- Parte 1: derivadas parciales de la varianza (MSFT y JPM, pesos libres) ----------
w = np.array([.5, .5]); S2 = S[:2, :2]
M['d1'], M['d2'] = 2 * S2 @ w
M['v12'] = w @ S2 @ w
# contribuciones al riesgo (Euler) con pesos iguales en los tres
w3 = np.ones(3) / 3; Sw = S @ w3; sp = np.sqrt(w3 @ S @ w3); M['sp3'] = sp
mc = Sw / sp; M['mc1'], M['mc2'], M['mc3'] = mc
rc = w3 * mc / sp; M['rc1'], M['rc2'], M['rc3'] = rc
# ---------- Parte 2: gradiente y Hessiana ----------
g = 2 * Sw; M['g1'], M['g2'], M['g3'] = g
# f(x, y) = x² + xy + 2y² − 4x: gradiente en (1, 1) y punto crítico
M['fx11'] = 2 * 1 + 1 - 4; M['fy11'] = 1 + 4 * 1
Hf = np.array([[2, 1], [1, 4.]]); xs = np.linalg.solve(Hf, [4, 0]); M['fxs'], M['fys'] = xs
M['fmin'] = xs[0] ** 2 + xs[0] * xs[1] + 2 * xs[1] ** 2 - 4 * xs[0]
M['Hdet'] = np.linalg.det(Hf)
# paso pequeño contra el gradiente: mover 5 pp de MSFT a CVX
w_new = w3 + np.array([-.02, 0, .02]); M['sp_new'] = np.sqrt(w_new @ S @ w_new)
M['dv_lin'] = float(g @ np.array([-.02, 0, .02])); M['dv_real'] = float(w_new @ S @ w_new - w3 @ S @ w3)
# ---------- Parte 3: convexidad ----------
M['Seig_min'] = float(np.linalg.eigvalsh(2 * S).min())
# ---------- Parte 4: CPO y CSO ----------
# f(x, y) = x³ − 3x + y²: puntos críticos (1, 0) mínimo y (−1, 0) silla
M['c_min'] = 1 ** 3 - 3 * 1; M['c_silla'] = (-1) ** 3 - 3 * (-1)
A = 10.0; M['A'] = A
ws = np.linalg.solve(S, mu - rf) / A; M['ws1'], M['ws2'], M['ws3'] = ws; M['ws_sum'] = ws.sum(); M['ws_rf'] = 1 - ws.sum()
M['ws_mu'] = rf + ws @ (mu - rf); M['ws_sd'] = np.sqrt(ws @ S @ ws); M['U_star'] = M['ws_mu'] - A / 2 * ws @ S @ ws
# un solo activo: JPM
M['w1a'] = (mu[1] - rf) / (A * S[1, 1])
# ---------- Parte 5: métodos numéricos ----------
def U(x): return rf + x @ (mu - rf) - A / 2 * x @ S @ x
x = np.ones(3) / 3; it = []; eta = 1.0
for k in range(200):
    gr = (mu - rf) - A * S @ x; x = x + eta * gr; it.append(np.abs(x - ws).max())
    if np.abs(x - ws).max() < 1e-4: break
M['gd_it'] = k + 1; M['eta'] = eta
lam = np.linalg.eigvalsh(A * S); M['eta_max'] = 2 / lam.max()
x0 = np.ones(3) / 3; x1 = x0 + np.linalg.solve(A * S, (mu - rf) - A * S @ x0); M['newton_err'] = float(np.abs(x1 - ws).max())
M['U0'] = U(x0)
M['dv_lin4'] = M['dv_lin'] * 1e4; M['dv_real4'] = M['dv_real'] * 1e4; M['dv_q4'] = (M['dv_real'] - M['dv_lin']) * 1e4
M['U_ex'] = U(np.array([0, 1., 0]))
if __name__ == '__main__':
    print(json.dumps({k: float(v) for k, v in M.items()}, indent=1))
