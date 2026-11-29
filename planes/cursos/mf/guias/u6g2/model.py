"""Modelo de la Guía U6·G2 (Futuros y swaps). Datos: Derivados 2026-2 (D. Marín), sesión 1; módulo de Renta Fija y Derivados, clase 3."""
import json
M = {}
k = 50_000                      # USD por contrato de futuro TRM (clase)
M['k'] = k
# Parte 1: liquidación financiera (clase)
M['fv'] = 4010.0; M['trm'] = 3790.0; M['util'] = (4010 - 3790) * k
# Parte 2: margen (clase, ejemplo 2): 20 contratos a 4.200, margen 5%
n, P0, mi = 20, 4200.0, .05
M.update(n=n, P0=P0, mi=mi, nocion=k * P0, marg_c=k * P0 * mi, marg_t=n * k * P0 * mi)
saldo = M['marg_t']; acum = 0
for d, ch in enumerate((15, 10, -5), 1):
    mtm = ch * n * k; acum += mtm; saldo += mtm
    M[f'ch{d}'] = ch; M[f'mtm{d}'] = mtm; M[f'saldo{d}'] = saldo
M['acum'] = acum; M['P3'] = P0 + 20
# Parte 3: número de contratos y rollover (clase, ejemplo 1)
M['usd'] = 1_000_000; M['ncont'] = 1_000_000 / k
cerca, lejos = 4230.0, 4260.0
M.update(cerca=cerca, lejos=lejos, gan_roll=(cerca - P0) * 1_000_000, costo_roll=lejos - cerca, efectivo=lejos - (cerca - P0))
# Parte 4: swap de tasas
N = 10_000_000_000; fija = .09
M.update(Nsw=N, fija=fija)
for t, ibr in ((1, .10), (2, .085)):
    M[f'ibr{t}'] = ibr; M[f'neto{t}'] = (ibr - fija) * N
# tasa swap a 3 años = tasa par con la curva cero de U5·G3 (8%, 9%, 9,5%)
z = {1: .08, 2: .09, 3: .095}
a = sum(1 / (1 + z[t]) ** t for t in (1, 2, 3)); M['swap3'] = (1 - 1 / (1 + z[3]) ** 3) / a
# Parte 5: swap de divisas
U, S0, ru, rc = 10_000_000, 4000.0, .05, .11
M.update(U=U, S0=S0, ru=ru, rc=rc, cop0=U * S0, int_usd=U * ru, int_cop=U * S0 * rc)
M['ST5'] = 4600.0; M['sin_swap'] = U * M['ST5']; M['perdida_evitada'] = U * (M['ST5'] - S0)
print(json.dumps(M, indent=1))
