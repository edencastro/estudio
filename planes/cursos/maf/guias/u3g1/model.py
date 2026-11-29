"""Modelo de la Guía U3·G1 (Matrices y sistemas lineales). Usa la matriz de covarianzas de MSFT, JPM y CVX
(hoja PORTAFOLIO de Datos 2026-2, Caso 4) y un mercado de tres estados construido para la guía."""
import json, os
import numpy as np, pandas as pd
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'datos')
M = {}
P = pd.read_csv(os.path.join(D, 'port.csv'), parse_dates=['fecha']).sort_values('fecha')
R = np.log(P[['MSFT', 'JPM', 'CVX']]).diff().dropna()
mu = R.mean().values * 252; S = R.cov().values * 252
for i, a in enumerate('mjc'):
    M[f'mu_{a}'] = mu[i]
    for j, b in enumerate('mjc'): M[f'S_{a}{b}'] = S[i, j]
# ---------- Parte 1: vectores ----------
w = np.ones(3) / 3; M['w_mu'] = float(w @ mu)
w2 = np.array([.5, .3, .2]); M['w2_mu'] = float(w2 @ mu)
r1 = np.array([0.012, -0.004, 0.020]); M['r1_p'] = float(w2 @ r1)
M['norm_w'] = float(np.linalg.norm(w)); M['norm_w2'] = float(np.linalg.norm(w2))
# ---------- Parte 2: mercado de tres estados (recesión, normal, auge) ----------
bono = np.array([1, 1, 1.]); acc = np.array([60, 100, 140.]); fondo = 50 * bono + 0.5 * acc; call = np.maximum(acc - 100, 0)
M['fondo1'], M['fondo2'], M['fondo3'] = fondo
A2 = np.column_stack([bono, acc, fondo]); M['rank2'] = int(np.linalg.matrix_rank(A2))
A3 = np.column_stack([bono, acc, call]); M['rank3'] = int(np.linalg.matrix_rank(A3))
M['call3'] = call[2]
# ---------- Parte 3: w'Σw ----------
Sw = S @ w; M['Sw1'], M['Sw2'], M['Sw3'] = Sw
M['var_p'] = float(w @ S @ w); M['sd_p'] = float(np.sqrt(w @ S @ w))
M['var_p2'] = float(w2 @ S @ w2); M['sd_p2'] = float(np.sqrt(w2 @ S @ w2))
# ---------- Parte 4: determinante e inversa (MSFT y JPM) ----------
S2 = S[:2, :2]; det = float(np.linalg.det(S2)); inv = np.linalg.inv(S2)
M['det2'] = det; M['i11'], M['i12'], M['i21'], M['i22'] = inv.ravel()
one = np.ones(2); wm = inv @ one / (one @ inv @ one); M['wm1'], M['wm2'] = wm
M['wm_sd'] = float(np.sqrt(wm @ S2 @ wm))
M['det3'] = float(np.linalg.det(S))
# matriz singular: dos activos con correlación 1 y misma volatilidad 20%
M['det_sing'] = 0.04 * 0.04 - 0.04 * 0.04
# ---------- Parte 5: replicación ----------
b = np.array([90, 100, 130.]); x = np.linalg.solve(A3, b); M['x_b'], M['x_a'], M['x_c'] = x
precios = np.array([0.95, 95.0, 8.0]); M['p_b'], M['p_a'], M['p_c'] = precios
q = np.linalg.solve(A3.T, precios); M['q1'], M['q2'], M['q3'] = q; M['q_sum'] = float(q.sum()); M['rf_imp'] = 1 / q.sum() - 1
M['precio_obj'] = float(x @ precios); M['precio_obj_q'] = float(q @ b)
# sistema sin solución: replicar con bono, acción y fondo un pago (0, 0, 40)
try:
    np.linalg.solve(A2, np.array([0, 0, 40.])); M['sin_sol'] = 0
except np.linalg.LinAlgError:
    M['sin_sol'] = 1
# pesos con retorno objetivo: w1 + w2 + w3 = 1, w'μ = 18%, w1 = w3
Am = np.array([[1, 1, 1], mu, [1, 0, -1]]); bm = np.array([1, 0.18, 0]); wo = np.linalg.solve(Am, bm)
M['wo1'], M['wo2'], M['wo3'] = wo
print(json.dumps({k: (v if isinstance(v, str) else float(v)) for k, v in M.items()}, indent=1))
