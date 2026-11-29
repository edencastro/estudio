"""Modelo de la Guía U2·G2 (Rendimiento y riesgo). Datos: clases de renta variable, clase 3a (J. Restrepo); ejemplos ilustrativos."""
import json, math
M = {}
def irr(cf):
    lo, hi = -0.99, 5.0
    for _ in range(200):
        mid = (lo + hi) / 2
        v = sum(c / (1 + mid) ** t for t, c in enumerate(cf))
        lo, hi = (mid, hi) if v > 0 else (lo, mid)
    return (lo + hi) / 2
# Parte 1: HPR de un período
VP, VF, DIV = 2500.0, 2650.0, 150.0
M.update(VP=VP, VF=VF, DIV=DIV, gk=(VF - VP) / VP, dyk=DIV / VP, hpr=(VF + DIV - VP) / VP)
# Parte 2: varios períodos (3 años, dividendos 400, 450, 500 y venta en 11.500)
P0, divs, PV = 10000.0, [400.0, 450.0, 500.0], 11500.0
cf = [-P0, divs[0], divs[1], divs[2] + PV]
M.update(P0=P0, d1=divs[0], d2=divs[1], d3=divs[2], PV3=PV, sdiv=sum(divs), f3=divs[2] + PV)
M['ap_gk'] = (PV - P0) / P0; M['ap_dy'] = sum(divs) / P0; M['ap_tot'] = M['ap_gk'] + M['ap_dy']
M['ap_anual'] = (1 + M['ap_tot']) ** (1 / 3) - 1
M['tir3'] = irr(cf)
# dinero ponderado frente a tiempo ponderado: compras 1 acción a 100, otra a 110 en t1, vendes las dos a 99 en t2
M['tw1'] = 110 / 100 - 1; M['tw2'] = 99 / 110 - 1
M['twr'] = ((1 + M['tw1']) * (1 + M['tw2'])) ** 0.5 - 1
M['mwr'] = irr([-100, -110, 198])
# Parte 3: escenarios
esc = [(.25, .30), (.50, .10), (.25, -.16)]
ER = sum(p * r for p, r in esc); VAR = sum(p * (r - ER) ** 2 for p, r in esc)
M.update(ER=ER, VAR=VAR, SD=math.sqrt(VAR), var_pp=VAR * 1e4)
M['dv_a'], M['dv_n'], M['dv_r'] = [(r - ER) for p, r in esc]
M['dq_a'], M['dq_n'], M['dq_r'] = [p * (r - ER) ** 2 * 1e4 for p, r in esc]
M['z0'] = -ER / M['SD']
M['ploss'] = 0.5 * (1 + math.erf(M['z0'] / math.sqrt(2)))
# Parte 4: riesgo sistemático e idiosincrático
sM, sE = .20, .30
M.update(sM=sM, sE=sE)
for n in (1, 8, 30):
    M[f'sp{n}'] = math.sqrt(sM ** 2 + sE ** 2 / n)
M['sh_sist'] = sM ** 2 / (sM ** 2 + sE ** 2)
# Parte 5: volatilidad diaria y anual
M['sd_d'] = .01; M['sd_a'] = .01 * math.sqrt(252); M['raiz252'] = math.sqrt(252)
M['sd_calma'] = .008 * math.sqrt(252); M['sd_crisis'] = .025 * math.sqrt(252)
print(json.dumps(M, indent=1))
