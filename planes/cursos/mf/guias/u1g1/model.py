"""Modelo de la Guía U1·G1 (Sistema financiero y tipos de mercado). Datos: clases de renta variable, clases 1 y 2 (J. Restrepo)."""
import json, math
M = {}
# Parte 1: intermediación (ejemplo propio): banco capta 1.000 millones en CDT al 9% y presta al 16%
M['capta'] = 1_000_000_000; M['i_capta'] = .09; M['i_presta'] = .16
M['margen'] = M['capta'] * (M['i_presta'] - M['i_capta'])
# Parte 2: OPI (ejemplo propio): 50 millones de acciones a $4.000, comisión de colocación de 2%
M['opi_n'] = 50_000_000; M['opi_p'] = 4000; M['opi_c'] = .02
M['opi_bruto'] = M['opi_n'] * M['opi_p']; M['opi_neto'] = M['opi_bruto'] * (1 - M['opi_c'])
# Parte 3: ADR (clase 3b, tabla de ADR): PFCIBEST ↔ CIB, 4 acciones por ADR. Datos ilustrativos de precio y TRM
M['adr_usd'] = 99.50; M['trm'] = 3053.46; M['adr_ratio'] = 4; M['pf_local'] = 75600.0
M['adr_eq'] = M['adr_usd'] * M['trm'] / M['adr_ratio']
M['adr_dif'] = M['adr_eq'] / M['pf_local'] - 1
# Parte 4: Ibbotson SBBI, valor en 2023 de US$1 invertido en 1926 (97 años)
SBBI = {'small': 57813, 'large': 14568, 'gov': 133, 'tbill': 23, 'infl': 17}
for k, v in SBBI.items():
    M['v_' + k] = v; M['cagr_' + k] = v ** (1 / 97) - 1
M['real_large'] = (1 + M['cagr_large']) / (1 + M['cagr_infl']) - 1
M['real_tbill'] = (1 + M['cagr_tbill']) / (1 + M['cagr_infl']) - 1
M['poder_large'] = 14568 / 17          # dólares de 1926 de poder de compra
# Retorno compuesto 1926-2018 que muestra la clase
for k, v in {'small': .118, 'large': .10, 'gov': .059, 'tbill': .033}.items(): M['c18_' + k] = v
# Regla del 72 frente al cálculo exacto con 10%
M['dup_exacto'] = math.log(2) / math.log(1.10); M['dup_72'] = 72 / 10
# Parte 5: emisiones primarias en la BVC (precio de emisión frente al 14 ago 2026)
EM = [('NUTRESA', 2011, 20900, 313880), ('ISA', 2007, 7076, 29200), ('PFCIBEST', 2014, 24200, 75600), ('PFCEMARGOS', 2013, 7700, 12620),
      ('PFGRUPSURA', 2011, 32500, 48200), ('GEB', 2018, 2018, 2860), ('PFDAVVNDA', 2011, 20000, 25060), ('CELSIA', 2018, 4480, 4960),
      ('PFCORFICOL', 2018, 20000, 17820), ('CORFICOLCF', 2018, 24000, 20000), ('PFGRUPOARG', 2012, 19000, 15800), ('ECOPETROL', 2011, 3700, 2695),
      ('PFAVAL', 2011, 1300, 828), ('BOGOTA', 2014, 62990, 38320), ('ELCONDOR', 2012, 1415, 579), ('CONCONCRET', 2011, 1315, 436),
      ('EXITO', 2011, 21900, 4650), ('ETB', 2003, 700, 75), ('PFAVH', 2011, 5000, 0)]
var = [(n, a, p0, p1, p1 / p0 - 1) for n, a, p0, p1 in EM]
M['em_n'] = len(var); M['em_arriba'] = sum(1 for v in var if v[4] > 0); M['em_abajo'] = M['em_n'] - M['em_arriba']
M['em_pct_arriba'] = M['em_arriba'] / M['em_n']; M['em_pct_abajo'] = M['em_abajo'] / M['em_n']
M['nut_var'] = 313880 / 20900 - 1; M['nut_anual'] = (313880 / 20900) ** (1 / 15) - 1
M['isa_var'] = 29200 / 7076 - 1; M['isa_anual'] = (29200 / 7076) ** (1 / 19) - 1
M['ecop_var'] = 2695 / 3700 - 1; M['ecop_anual'] = (2695 / 3700) ** (1 / 15) - 1
M['exito_var'] = 4650 / 21900 - 1
M['davv_var'] = 25060 / 20000 - 1; M['davv_anual'] = (25060 / 20000) ** (1 / 15) - 1
M['em_json'] = json.dumps([[n, a, p0, p1] for n, a, p0, p1 in EM])
# Tamaño: capitalización mundial 72 (2016) y 110 (2023) billones de US$; EE. UU. 75,04 de los 10 mayores (abr-2026)
M['cap16'] = 72; M['cap23'] = 110; M['cap_cagr'] = (110 / 72) ** (1 / 7) - 1
top10 = [75.04, 14.84, 8.19, 7.41, 4.97, 4.49, 4.48, 4.04, 3.88, 3.45]
M['us_vs_9'] = 75.04 / sum(top10[1:])
M['spacex_vs_aramco'] = 75 / 26
print(json.dumps(M, indent=1))
