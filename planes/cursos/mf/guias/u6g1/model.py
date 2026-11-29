"""Modelo de la Guía U6·G1 (Forwards). Datos: Derivados 2026-2 (D. Marín), sesión 1; módulo de Renta Fija y Derivados, clase 2."""
import json
M = {}
# Parte 1 y 2: CIP
S, rc, ru, t = 4000.0, .10, .04, .5
M.update(S=S, rc=rc, ru=ru, t=t)
M['F'] = S * ((1 + rc) / (1 + ru)) ** t
M['pesos_hoy'] = S; M['usd_inv'] = 1 / (1 + ru) ** t; M['cop_deuda'] = S / (1 + ru) ** t; M['cop_pagar'] = M['cop_deuda'] * (1 + rc) ** t
M['F_hi'] = 4150.0; M['arb'] = M['F_hi'] - M['F']
# clase: spot 4.227,26, r = 3%, 60 días
Sc, r, tc = 4227.26, .03, 60 / 365
M.update(Sc=Sc, rcl=r, Fc=Sc * (1 + r) ** tc)
M['pts_c'] = M['Fc'] - Sc
# Parte 3: puntos y devaluación implícita
M['pts'] = M['F'] - S; M['dev'] = (M['F'] / S) ** (1 / t) - 1; M['dev_aprox'] = rc - ru
M['dev_c'] = (M['Fc'] / Sc) ** (1 / tc) - 1
# Parte 4: P&G intradía y al vencimiento (clase)
S1 = 4255.0; M['S1'] = S1; M['pg_spot_d'] = S1 - Sc; M['F1'] = S1 * (1 + r) ** tc; M['pg_fwd_d'] = M['F1'] - M['Fc']
ST = 4310.0; M['ST'] = ST; M['pg_fwd_T'] = ST - M['Fc']; M['pg_spot_T'] = ST - Sc
M['carry'] = M['pg_spot_T'] - M['pg_fwd_T']
# Parte 5: cobertura de un importador con bid-offer
N, bid, offer = 1_000_000, 4100.0, 4120.0
M.update(N=N, bid=bid, offer=offer, costo_cub=N * offer)
for k, s in (('a', 4300.0), ('b', 3950.0)):
    M['sT_' + k] = s; M['sin_' + k] = N * s; M['dif_' + k] = N * (s - offer); M['difabs_' + k] = abs(N * (s - offer))
print(json.dumps(M, indent=1))
