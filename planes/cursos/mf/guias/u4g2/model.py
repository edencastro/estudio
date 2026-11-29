"""Modelo de la Guía U4·G2 (Análisis fundamental y asignación). Datos: clases de renta variable, clase 4b (J. Restrepo); empresa ilustrativa."""
import json
M = {}
# Parte 2: atribución (benchmark 60/40 frente a portafolio 70/30)
wb, wp = (0.6, 0.4), (0.7, 0.3)
rb, rp = (0.10, 0.04), (0.12, 0.04)
Rb = sum(w * r for w, r in zip(wb, rb)); Rp = sum(w * r for w, r in zip(wp, rp))
M.update(Rb=Rb, Rp=Rp, exc=Rp - Rb)
M['asig_a'] = (wp[0] - wb[0]) * (rb[0] - Rb); M['asig_b'] = (wp[1] - wb[1]) * (rb[1] - Rb)
M['asig'] = M['asig_a'] + M['asig_b']
M['sel_a'] = wp[0] * (rp[0] - rb[0]); M['sel_b'] = wp[1] * (rp[1] - rb[1]); M['sel'] = M['sel_a'] + M['sel_b']
# Parte 3: DDM con CAPM
rf, beta, prima = 0.06, 1.2, 0.05
k = rf + beta * prima; D1, g = 330.0, 0.04
M.update(rf=rf, beta=beta, prima=prima, k=k, D1=D1, g=g, P0=D1 / (k - g))
M['P0_g5'] = D1 / (k - 0.05); M['P0_k13'] = D1 / (0.13 - g)
M['dg'] = M['P0_g5'] / M['P0'] - 1; M['dk'] = M['P0_k13'] / M['P0'] - 1
# Parte 4: múltiplos
eps, pe_par = 400.0, 9.0
M.update(eps=eps, pe_par=pe_par, p_obj=eps * pe_par)
cap, deuda, caja, ebitda = 10000.0, 4000.0, 1000.0, 2000.0
M.update(cap=cap, deuda=deuda, caja=caja, ebitda=ebitda, EV=cap + deuda - caja)
M['ev_ebitda'] = M['EV'] / ebitda
# Parte 5: P/E justificado y PVGO
E1, pay, roe = 550.0, 0.6, 0.10
b = 1 - pay; gg = roe * b
M.update(E1=E1, pay=pay, roe=roe, bret=b, gg=gg, pe_j=pay / (k - gg))
M['P_ddm'] = E1 * pay / (k - gg); M['P_nog'] = E1 / k; M['PVGO'] = M['P_ddm'] - M['P_nog']
roe2 = 0.15; g2 = roe2 * b
M.update(roe2=roe2, gg2=g2, P2=E1 * pay / (k - g2)); M['PVGO2'] = M['P2'] - M['P_nog']; M['pe2'] = pay / (k - g2)
print(json.dumps(M, indent=1))
