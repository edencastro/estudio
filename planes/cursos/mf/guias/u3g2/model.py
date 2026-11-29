"""Modelo de la Guía U3·G2 (Estrategias direccionales). Datos: RV MFAC 2026-2, clase 3b (J. Restrepo); ejemplos ilustrativos."""
import json, math
M = {}
# Parte 2: sorpresa y rendimiento anormal
esp, anun = 1000.0, 900.0
M.update(esp=esp, anun=anun, sorp=anun / esp - 1)
Ri, Rm, b = -0.06, -0.01, 1.2
M.update(Ri=Ri, Rm=Rm, beta=b, Rnorm=b * Rm, AR=Ri - b * Rm)
# Parte 3: captura de dividendos (Ecopetrol, $300 por acción)
Pc, D, Pex = 2800.0, 300.0, 2560.0
M.update(Pcum=Pc, D=D, Pex=Pex, caida=Pc - Pex, capt=D - (Pc - Pex), capt_pct=(D - (Pc - Pex)) / Pc)
M['ret10'] = .10; M['Dn'] = D * .9; M['capt_n'] = M['Dn'] - (Pc - Pex)
M['com'] = .003; M['costo'] = 2 * .003 * Pc
M['capt_nn'] = M['capt_n'] - M['costo']
M['sub'] = (Pc - Pex) / D
# Parte 4: ángeles caídos: recuperación necesaria
for k, x in (('20', .2), ('50', .5), ('77', .77), ('90', .9)):
    M['rec' + k] = x / (1 - x)
# Parte 5: timing perfecto en Bancolombia y Chipotle (clase)
bc = [1.37, 1.24, 1.42, 1.25, 1.34, 1.24]; ch = [1.69, 1.35, 1.45, 1.37]
M['tim_bc'] = math.prod(bc) - 1; M['tim_ch'] = math.prod(ch) - 1; M['bh_ch'] = 3.92
M['bc_anual'] = (1 + M['tim_bc']) ** (1 / 5) - 1
# Riskbusters
M['rb'] = -0.0224; M['sp'] = -0.0035; M['rb_alfa'] = -0.0186
print(json.dumps(M, indent=1))
