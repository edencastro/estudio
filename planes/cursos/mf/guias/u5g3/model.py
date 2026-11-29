"""Modelo de la Guía U5·G3 (Curvas y el mercado colombiano). Datos: módulo de Renta Fija y Derivados (D. Marín), clase 1, bloques 4 a 7."""
import json, math
M = {}
# Parte 1: cero cupón por STRIPS y curva par
z = {1: .08, 2: .09, 3: .095}
for t, r in z.items(): M[f'z{t}'] = r; M[f'strip{t}'] = 100 / (1 + r) ** t
M['z1_chk'] = (100 / M['strip1']) - 1
def par(n): 
    a = sum(1 / (1 + z[t]) ** t for t in range(1, n + 1)); return (1 - 1 / (1 + z[n]) ** n) / a
M['par2'] = par(2); M['par3'] = par(3)
# bono de 3 años al 9% descontado con la curva cero frente a una sola TIR
flu = [9, 9, 109]
M['p_cero'] = sum(f / (1 + z[t + 1]) ** (t + 1) for t, f in enumerate(flu))
# Parte 2: forwards (clase)
M['f12'] = 1.09 ** 2 / 1.08 - 1
M['f23'] = 1.092 ** 3 / 1.085 ** 2 - 1
M['f23b'] = (1 + z[3]) ** 3 / (1 + z[2]) ** 2 - 1
M['f12_aprox'] = 2 * .09 - .08
# Parte 3: Nelson-Siegel (clase)
b0, b1, b2, lam = .095, -.03, .02, 1.5
M.update(b0=b0, b1=b1, b2=b2, lam=lam, corto=b0 + b1)
def ns(t):
    x = t / lam; f1 = (1 - math.exp(-x)) / x; return b0 + b1 * f1 + b2 * (f1 - math.exp(-x))
for t in (1, 2, 5, 10, 15): M[f'ns{t}'] = ns(t)
# Parte 5: inflación implícita, UVR, IBR
i, r = .10, .05
M.update(i_tf=i, r_uvr=r, pi_ex=(1 + i) / (1 + r) - 1, pi_ap=i - r)
M['uvr'] = 390.0; M['nom_uvr'] = 100000; M['pesos_uvr'] = M['uvr'] * M['nom_uvr']
M['ibr'] = .09; M['marg'] = .015; M['cup_ibr'] = (M['ibr'] + M['marg']) * 100_000_000 / 4
print(json.dumps(M, indent=1))
