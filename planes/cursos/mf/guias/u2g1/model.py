"""Modelo de la Guía U2·G1 (Eventos corporativos y operaciones apalancadas). Datos: clases de renta variable, clase 3a (J. Restrepo)."""
import json
M = {}
# Parte 1: dividendo y fecha ex (ejemplo ilustrativo con el dividendo de Ecopetrol de la clase 3b: $300 por acción)
M['px_cum'] = 2800; M['dpa'] = 300; M['px_ex'] = M['px_cum'] - M['dpa']; M['dy'] = M['dpa'] / M['px_cum']
M['tax_div'] = .10; M['px_ex_net'] = M['px_cum'] - M['dpa'] * (1 - M['tax_div'])
# Parte 2: splits
M['tsla_pre'] = 900.0; M['tsla_post'] = M['tsla_pre'] / 3
M['nvda_pre'] = 1200.0; M['nvda_post'] = M['nvda_pre'] / 10
M['sp_n'] = 100; M['sp_v'] = 100 * 1200.0
# Parte 3: compra apalancada vía repo (práctica de la clase)
E0 = 100.0; cast = .20; P0 = 50.0; mm = 1 / 11
M['E0'] = E0; M['cast'] = cast; M['mm'] = mm; M['P0'] = P0
M['V0'] = E0 / cast; M['D'] = M['V0'] - E0; M['lev'] = M['V0'] / E0; M['acc'] = M['V0'] / P0
# rondas del repo (las primeras cuatro)
r = []; v = E0
for k in range(4): r.append(v); v *= (1 - cast)
M['rondas'] = json.dumps(r); M['r1'], M['r2'], M['r3'] = r[1], r[2], r[3]
for k, P1 in (('up', 54.0), ('dn', 45.0)):
    V1 = M['acc'] * P1; E1 = V1 - M['D']
    M['V1_' + k] = V1; M['E1_' + k] = E1; M['ret_' + k] = E1 / E0 - 1; M['mg_' + k] = E1 / V1
    M['retsin_' + k] = P1 / P0 - 1
M['pmc'] = M['D'] / (1 - mm) / M['acc']           # precio de llamado al margen
M['Vmc'] = M['D'] / (1 - mm); M['Emc'] = M['Vmc'] - M['D']
M['aporte'] = cast * M['Vmc'] - M['Emc']            # aporte para volver al margen inicial
M['caida_mc'] = M['pmc'] / P0 - 1; M['caida_abs'] = -M['caida_mc']
# Parte 4: venta en corto con TTV (práctica de la clase): 10 millones de acciones, garantía de 120%
Q = 10.0; gar = 1.20
M['Qc'] = Q; M['venta'] = Q * P0; M['gar_tot'] = gar * Q * P0; M['propio'] = M['gar_tot'] - M['venta']
for k, P1 in (('up', 54.0), ('dn', 45.0)):
    E1 = M['gar_tot'] - Q * P1
    M['Ec_' + k] = E1; M['retc_' + k] = E1 / M['propio'] - 1
M['levc'] = M['venta'] / M['propio']
M['pmc_c'] = M['gar_tot'] / (1 + mm) / Q
print(json.dumps(M, indent=1))
