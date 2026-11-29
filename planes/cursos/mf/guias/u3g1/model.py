"""Modelo de la Guía U3·G1 (Estrategias de pares). Datos: clases de renta variable, clase 3b (J. Restrepo); precios de ADR ilustrativos."""
import json
M = {}
# Parte 1 y 2: arbitraje con ADR (ilustrativo): PFCIBEST local y CIB en NYSE, 4 acciones por ADR
Ploc, Padr, trm, k = 38000.0, 38.5, 4000.0, 4
M.update(Ploc=Ploc, Padr=Padr, trm=trm, kadr=k)
M['eq'] = Padr * trm / k                      # precio equivalente en pesos por acción
M['prima'] = M['eq'] / Ploc - 1
M['N'] = 4000; M['Nadr'] = M['N'] / k
M['largo'] = M['N'] * Ploc; M['corto'] = M['Nadr'] * Padr * trm
M['gan'] = M['corto'] - M['largo']; M['gan_acc'] = M['eq'] - Ploc
for tag, Pc in (('a', 36000.0), ('b', 40000.0)):
    adr1 = Pc * k / trm
    M['pl_loc_' + tag] = M['N'] * (Pc - Ploc); M['pl_adr_' + tag] = M['Nadr'] * (Padr - adr1) * trm
    M['adr1_' + tag] = adr1; M['Pc_' + tag] = Pc
    M['pl_' + tag] = M['pl_loc_' + tag] + M['pl_adr_' + tag]
# riesgo cambiario: la venta del ADR queda en dólares y la TRM cierra en 3.900
trm2 = 3900.0; M['trm2'] = trm2
M['pl_fx'] = M['Nadr'] * Padr * trm2 - M['largo']
# Ecopetrol: 20 acciones por ADR (ilustrativo)
M['ec_adr'] = 9.6; M['ec_k'] = 20; M['ec_loc'] = 1950.0
M['ec_eq'] = M['ec_adr'] * trm / M['ec_k']; M['ec_prima'] = M['ec_eq'] / M['ec_loc'] - 1
# Parte 3: cuasiarbitraje: razón preferencial/ordinaria
mu, sd, r = 0.97, 0.02, 0.93
M.update(mu=mu, sdr=sd, rhoy=r, z=(r - mu) / sd)
# Parte 4: pares estructural sin corto (clase): preferencial 22.000, común 20.000, diferencia normal 5%
Np, Pp, Pc, kn = 10000, 22000.0, 20000.0, 1.05
M.update(Np=Np, Pp=Pp, Pcom=Pc, kn=kn, dif=Pp / Pc - 1)
M['Ncom'] = Np * Pp / Pc; M['Npf'] = M['Ncom'] / kn; M['gan_es'] = M['Npf'] - Np; M['gan_es_pct'] = M['Npf'] / Np - 1
# Parte 5: beta neutral (clase): beta X 0,80, beta Y 1,20
bX, bY = 0.8, 1.2
M.update(bX=bX, bY=bY)
M['largoX'] = 10 * bY / bX          # millones de X por cada 10 millones vendidos de Y
M['neto'] = M['largoX'] - 10
M['largoY'] = 10 * bX / bY          # millones de Y por cada 10 millones vendidos de X
M['expo_slide'] = 15 * bY - 10 * bX  # exposición si se compran 15 de Y y se venden 10 de X
print(json.dumps(M, indent=1))
