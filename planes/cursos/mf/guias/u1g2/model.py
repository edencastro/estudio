"""Modelo de la Guía U1·G2 (Índices y microestructura). Datos: clases de renta variable, clase 2 (J. Restrepo)."""
import json
M = {}
# Parte 1: ejercicio de índices de la clase (acciones en millones, base 1.500)
A = {'A': (35, 800, 896), 'B': (50, 1200, 1500), 'C': (15, 2200, 2024)}
for k, (q, p0, p1) in A.items():
    M[f'{k}_q'] = q; M[f'{k}_p0'] = p0; M[f'{k}_p1'] = p1
    M[f'{k}_cap0'] = q * p0; M[f'{k}_cap1'] = q * p1; M[f'{k}_r'] = p1 / p0 - 1
s0 = sum(v[1] for v in A.values()); s1 = sum(v[2] for v in A.values())
M['sp0'] = s0; M['sp1'] = s1; M['div'] = s0 / 1500
M['ip1'] = s1 / M['div']; M['ip_r'] = M['ip1'] / 1500 - 1
c0 = sum(v[0] * v[1] for v in A.values()); c1 = sum(v[0] * v[2] for v in A.values())
M['cap0'] = c0; M['cap1'] = c1; M['iv1'] = 1500 * c1 / c0; M['iv_r'] = M['iv1'] / 1500 - 1
for k, (q, p0, p1) in A.items():
    M[f'{k}_w0'] = q * p0 / c0; M[f'{k}_w1'] = q * p1 / c1; M[f'{k}_wp0'] = p0 / s0
M['eq_r'] = sum(v[2] / v[1] - 1 for v in A.values()) / 3
# Flotante (ejemplo propio): si solo 40% de B está en circulación libre
fl = {'A': 1.0, 'B': 0.4, 'C': 1.0}
f0 = sum(v[0] * v[1] * fl[k] for k, v in A.items()); f1 = sum(v[0] * v[2] * fl[k] for k, v in A.items())
M['if1'] = 1500 * f1 / f0; M['if_r'] = M['if1'] / 1500 - 1; M['B_wf0'] = 50 * 1200 * .4 / f0
# COLCAP: pesos de la clase
col = [2.47, 2.56, 3.06, 4.52, 4.57, 5.06, 5.12, 5.45, 8.76, 9.55, 9.77, 14.93, 24.18]
M['col_top5'] = 63.9 / 100; M['col_cibest'] = (24.18 + 14.93) / 100; M['col_fin'] = .574
# Parte 2: retorno total, base 100 en feb-2010, jul-2026
T = 16 + 5 / 12
M['spx'] = 685.60; M['spxt'] = 927.80; M['div_pts'] = 927.80 - 685.60; M['div_extra'] = (927.80 - 685.60) / 685.60
M['spx_a'] = (6.856) ** (1 / T) - 1; M['spxt_a'] = (9.278) ** (1 / T) - 1; M['dy_impl'] = M['spxt_a'] - M['spx_a']; M['T'] = T
# Parte 3: libro de órdenes ilustrativo (precio, cantidad)
ASK = [(2700, 50000), (2705, 80000), (2710, 120000), (2720, 200000)]
BID = [(2695, 60000), (2690, 90000), (2685, 150000), (2680, 250000)]
M['bb'] = BID[0][0]; M['ba'] = ASK[0][0]; M['mid'] = (BID[0][0] + ASK[0][0]) / 2
M['spread'] = ASK[0][0] - BID[0][0]; M['spread_pct'] = M['spread'] / M['mid']
def comprar(q):
    rest = q; cost = 0
    for p, n in ASK:
        t = min(rest, n); cost += t * p; rest -= t
        if not rest: break
    return cost / (q - rest), q - rest
M['q_mkt'] = 150000; M['avg_mkt'], _ = comprar(150000)
M['imp_mkt'] = M['avg_mkt'] / M['ba'] - 1; M['cost_mkt'] = (M['avg_mkt'] - M['mid']) * 150000
M['book'] = json.dumps({'ask': ASK, 'bid': BID})
# Parte 4: subasta holandesa de la clase: 1.000.000 acciones, precio mínimo $20.000
OF = [('a', 200000, 25000), ('b', 80000, 21000), ('c', 400000, 22000), ('d', 300000, 23000), ('e', 400000, 24000)]
rest = 1_000_000; asig = {}; corte = None
for k, q, p in sorted(OF, key=lambda x: -x[2]):
    t = min(rest, q) if p >= 20000 else 0
    asig[k] = t; rest -= t
    if t: corte = p
    if not rest: break
M['corte'] = corte; M['asig_c'] = asig['c']; M['asig_b'] = asig.get('b', 0)
M['dem_total'] = sum(q for _, q, _ in OF); M['sobre'] = M['dem_total'] / 1_000_000
M['recaudo_unif'] = 1_000_000 * corte
M['recaudo_disc'] = sum(asig[k] * p for k, q, p in OF if k in asig)
print(json.dumps(M, indent=1))
