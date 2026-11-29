"""Modelo de la Guía U5·G2 (Riesgo de tasa). Datos: módulo de Renta Fija y Derivados (D. Marín), clase 1, bloques 3 y 8."""
import json, math
M = {}
def flujos(vn, c, n): return [vn * c] * (n - 1) + [vn * (1 + c)]
def precio(vn, c, n, y): return sum(f / (1 + y) ** (t + 1) for t, f in enumerate(flujos(vn, c, n)))
def dmac(vn, c, n, y): return sum((t + 1) * f / (1 + y) ** (t + 1) for t, f in enumerate(flujos(vn, c, n))) / precio(vn, c, n, y)
def conv(vn, c, n, y): return sum((t + 1) * (t + 2) * f / (1 + y) ** (t + 3) for t, f in enumerate(flujos(vn, c, n))) / precio(vn, c, n, y)
# Parte 1: bono de clase
vn, c, n, y = 10_000_000, .08, 3, .09
P = precio(vn, c, n, y); M['P'] = P
for t, f in enumerate(flujos(vn, c, n)):
    M[f'vp{t+1}'] = f / (1 + y) ** (t + 1); M[f'w{t+1}'] = M[f'vp{t+1}'] / P
M['D'] = dmac(vn, c, n, y)
M['P8'] = precio(8_000_000, .10, 3, .08); M['D8'] = dmac(8_000_000, .10, 3, .08); M['Dm8'] = M['D8'] / 1.08
M['Dz'] = 3.0
# Parte 2: duración modificada y DV01
M['Dm'] = M['D'] / (1 + y); M['dv01'] = P * M['Dm'] * 1e-4
M['aprox100'] = -M['Dm'] * .01
M['P_lin'] = P * (1 + M['aprox100'])
# Parte 3: convexidad
M['C'] = conv(vn, c, n, y)
M['aprox_c'] = -M['Dm'] * .01 + .5 * M['C'] * .01 ** 2
M['P_conv'] = P * (1 + M['aprox_c']); M['P10'] = precio(vn, c, n, .10)
M['err_lin'] = M['P_lin'] - M['P10']; M['err_conv'] = M['P_conv'] - M['P10']
M['Dm15'] = dmac(100, .07, 15, .07) / 1.07; M['C15'] = conv(100, .07, 15, .07)
for k, dy in (('up', .02), ('dn', -.02)):
    ex = precio(100, .07, 15, .07 + dy) / 100 - 1
    M['ex15_' + k] = ex; M['lin15_' + k] = -M['Dm15'] * dy; M['cv15_' + k] = -M['Dm15'] * dy + .5 * M['C15'] * dy ** 2
# Parte 4: inmunización con cupones cero de 2 y 10 años para un pasivo a 5 años
M['wz2'] = (10 - 5) / (10 - 2); M['wz10'] = 1 - M['wz2']
L, yb = 1000.0, .08
M['L'] = L; M['VPL'] = L / (1 + yb) ** 5
# choque inmediato de +1 pp: valor al año 5 del portafolio (reinvirtiendo a la nueva tasa)
def valor_h(y1, H=5):
    V0 = M['VPL']; a2 = M['wz2'] * V0 * (1 + yb) ** 2; a10 = M['wz10'] * V0 * (1 + yb) ** 10
    return a2 * (1 + y1) ** (H - 2) + a10 / (1 + y1) ** (10 - H)
M['VH_up'] = valor_h(.09); M['VH_dn'] = valor_h(.07)
# un solo bono cero a 10 años (sin inmunizar)
M['V10_up'] = M['VPL'] * (1 + yb) ** 10 / 1.09 ** 5; M['V10_dn'] = M['VPL'] * (1 + yb) ** 10 / 1.07 ** 5
# Parte 5: bullet, barbell y ladder con cupones cero, duración 5
def cz(t, yy): return t * (t + 1) / (1 + yy) ** 2
M['cv_bul'] = cz(5, yb); M['cv_bar'] = M['wz2'] * cz(2, yb) + M['wz10'] * cz(10, yb)
M['cv_lad'] = sum(cz(t, yb) for t in range(1, 10)) / 9
print(json.dumps(M, indent=1))
