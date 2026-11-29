"""Modelo de la Guía U6·G3 (Opciones y gestión de riesgo). Datos: módulo de Renta Fija y Derivados (D. Marín), clase 3; ejemplos ilustrativos."""
import json
M = {}
# Parte 1 y 2: call de un importador
S, K, c = 4250.0, 4150.0, 160.0
M.update(S=S, K=K, c=c, be_c=K + c)
for k, ST in (('a', 4500.0), ('b', 4200.0), ('d', 4000.0)):
    pay = max(ST - K, 0); M['ST_' + k] = ST; M['pay_' + k] = pay; M['ben_' + k] = pay - c
N = 1_000_000; M['N'] = N; M['ben_tot_a'] = M['ben_a'] * N; M['perd_max'] = c * N
# put de un exportador
Kp, p = 4100.0, 90.0
M.update(Kp=Kp, p=p, be_p=Kp - p)
M['payp_x'] = max(Kp - 3900, 0); M['benp_x'] = M['payp_x'] - p
# Parte 3: valor intrínseco y temporal
M['vi'] = max(S - K, 0); M['vt'] = c - M['vi']; M['vt_pct'] = M['vt'] / c
M['K2'] = 4300.0; M['c2'] = 70.0; M['vi2'] = max(S - 4300, 0); M['vt2'] = 70.0
# Parte 4: paridad put-call sobre USD/COP
S0, rc, ru, T, K4, C4 = 4000.0, .10, .04, .5, 4080.0, 125.0
F = S0 * ((1 + rc) / (1 + ru)) ** T; DF = 1 / (1 + rc) ** T
M.update(S0=S0, rc=rc, ru=ru, T=T, F=F, DF=DF, K4=K4, C4=C4)
M['FKDF'] = (F - K4) * DF; M['P4'] = C4 - M['FKDF']
M['Pmk'] = 85.0; M['arb'] = M['P4'] - M['Pmk']; M['arb_tot'] = M['arb'] * 1_000_000
# Parte 5: LTCM
E, A = 4.7, 129.0
M.update(E=E, A=A, lev=A / E, loss_pct=0.02, loss=A * .02)
M['loss_E'] = M['loss'] / E
print(json.dumps(M, indent=1))
