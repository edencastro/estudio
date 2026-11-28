"""Modelo de la Guía U5·G1 (Valoración de bonos). Todos los números de la guía salen de aquí.
Imprime un JSON {clave: valor}; build.py lo usa para llenar los marcadores {{clave|formato}}."""
import json
from datetime import date

def precio(vn, c, n, y, m=1):
    cup = vn * c / m
    return sum(cup / (1 + y) ** (t / m) for t in range(1, n * m + 1)) + vn / (1 + y) ** n

M = {}
# Parte 1: un solo flujo (CDT o cupón cero), base 365 días
M['vf1'] = 100 * 1.08 ** (365 / 365)
M['vp_venta'] = 108 / 1.079 ** (335 / 365)
M['tir_ten'] = (M['vp_venta'] / 100) ** (365 / 31) - 1
M['ret_31'] = M['vp_venta'] / 100 - 1
# Parte 2: bono de clase
M['p_clase'] = precio(10_000_000, .08, 3, .09)
M['vpf1'] = 800_000 / 1.09; M['vpf2'] = 800_000 / 1.09**2; M['vpf3'] = 10_800_000 / 1.09**3
M['p_ahora'] = precio(5_000_000, .06, 4, .07)
M['p_prima'] = precio(8_000_000, .10, 3, .08)
M['p_par'] = precio(10_000_000, .09, 3, .09)
# convexidad de la relación precio-tasa: ±200 pb sobre el bono de 15 años al 7%
b0 = precio(100, .07, 15, .07); bu = precio(100, .07, 15, .09); bd = precio(100, .07, 15, .05)
M['b15_up'] = bu / b0 - 1; M['b15_dn'] = bd / b0 - 1
# pull to par: el bono de clase un año después, misma TIR
M['p_clase_1a'] = precio(10_000_000, .08, 2, .09)
# Parte 3: limpio y sucio
M['sucio90'] = M['p_clase'] * 1.09 ** (90 / 365)
M['ia90'] = 800_000 * 90 / 365
M['limpio90'] = M['sucio90'] - M['ia90']
# TES 10% AV, vence 24/07/2024, se negocia 19/09/2018 a 6,27%
hoy = date(2018, 9, 19); fechas = [date(a, 7, 24) for a in range(2019, 2025)]
flujos = [10] * 5 + [110]
# Convención de la clase: años de 365 días, sin el 29 de febrero (flujo k a k - 57/365 años)
M['tes_dias'] = (hoy - date(2018, 7, 24)).days
M['tes_sucio'] = sum(f / 1.0627 ** (k + 1 - M['tes_dias'] / 365) for k, f in enumerate(flujos))
M['tes_sucio_real'] = sum(f / 1.0627 ** ((d - hoy).days / 365) for f, d in zip(flujos, fechas))
M['tes_giro'] = M['tes_sucio'] * 5e9 / 100
M['tes_ia'] = 10 / 365 * M['tes_dias'] * 5e9 / 100
M['tes_ia_pct'] = 10 / 365 * M['tes_dias']
M['tes_limpio'] = M['tes_giro'] - M['tes_ia']
M['tes_limpio_pct'] = M['tes_sucio'] - 10 / 365 * M['tes_dias']
# Parte 4: tenencia con cupones. Bono de clase comprado a 9%, vendido al año a 8% o a 10%
for k, y1 in (('b', .08), ('s', .10)):
    p1 = precio(10_000_000, .08, 2, y1)
    M['p1_' + k] = p1
    M['hpy_' + k] = (p1 + 800_000 - M['p_clase']) / M['p_clase']
p1m = precio(10_000_000, .08, 2, .09); M['p1_m'] = p1m
M['hpy_m'] = (p1m + 800_000 - M['p_clase']) / M['p_clase']
# Parte 5: fuentes de retorno a vencimiento, reinversión a 9%, 7% y 11%
for k, r in (('9', .09), ('7', .07), ('11', .11)):
    vf_cup = 800_000 * (1 + r) ** 2 + 800_000 * (1 + r) + 800_000
    M['ioi_' + k] = vf_cup - 3 * 800_000
    M['rend_' + k] = ((vf_cup + 10_000_000) / M['p_clase']) ** (1 / 3) - 1
M['gk'] = 10_000_000 - M['p_clase']
M['cupones'] = 3 * 800_000
print(json.dumps(M, indent=1))
