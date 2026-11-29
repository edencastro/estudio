"""Modelo de la Guía U1·G1 (Valor del dinero y tasas). Todos los números de la guía salen de aquí.
Fuente de los casos: archivos de clase «Clase 1.xlsx» y «Clase 2.xlsx» (Matemáticas Financieras, parte 1).
Imprime un JSON {clave: valor}; build.py lo usa para llenar los marcadores {{clave|formato}}."""
import json, math

M = {}
# ---------- Parte 1: equivalencia VP y VF ----------
VA, i, n = 350_000_000, 0.07, 10
M['p1_vf'] = VA * (1 + i) ** n                         # apartamento que sube con la inflación
M['p1_fac'] = (1 + i) ** n
M['p1_i'] = (M['p1_vf'] / VA) ** (1 / n) - 1           # vuelve a dar 7%
M['p1_n'] = math.log(M['p1_vf'] / VA) / math.log(1 + i)
M['p1_vf10m'] = VA * (1 + i) ** (10 / 12)              # 10 meses: el exponente es fracción de año
M['p1_vp'] = M['p1_vf'] / (1 + 0.09) ** n               # si descuentas a 9% en vez de 7%
# tasa implícita en días (base 360 de la clase)
M['p1_d_ea360'] = (1_050_000_000 / 950_000_000) ** (360 / 194) - 1
M['p1_d_ea365'] = (1_050_000_000 / 950_000_000) ** (365 / 194) - 1
M['p1_d_per'] = 1_050_000_000 / 950_000_000 - 1
M['p1_d_dv'] = (1_050_000_000 / 950_000_000) ** (1 / 194) - 1
M['p1_doble'] = math.log(2) / math.log(1.07)            # años para duplicar al 7%

# ---------- Parte 2: flujos múltiples y series ----------
P, ia, na = 500_000_000, 0.12, 5
M['p2_pago'] = P / (((1 + ia) ** na - 1) / (ia * (1 + ia) ** na))
M['p2_suma'] = M['p2_pago'] * na
M['p2_int'] = M['p2_suma'] - P
M['p2_vf'] = M['p2_pago'] * ((1 + ia) ** na - 1) / ia
M['p2_vfva'] = P * (1 + ia) ** na
# varios flujos: recibir 100, 200 y 300 millones en los años 1, 3 y 5 a 12%
fl = [(1, 100e6), (3, 200e6), (5, 300e6)]
M['p2_mvp'] = sum(f / (1 + ia) ** t for t, f in fl)
M['p2_mvf'] = sum(f * (1 + ia) ** (5 - t) for t, f in fl)
M['p2_mvp1'] = 100e6 / 1.12; M['p2_mvp3'] = 200e6 / 1.12 ** 3; M['p2_mvp5'] = 300e6 / 1.12 ** 5
# gradiente aritmético de la clase: abonos mensuales de 0, 200.000, 400.000, … durante 10 meses a 11% E.A.
im = 1.11 ** (1 / 12) - 1; G = 200_000; ng = 10
M['p2_im'] = im
M['p2_grad'] = sum(G * (t - 1) / (1 + im) ** t for t in range(1, ng + 1))
M['p2_grad_f'] = G / im * ((1 - (1 + im) ** -ng) / im - ng / (1 + im) ** ng)
M['p2_grad_suma'] = sum(G * (t - 1) for t in range(1, ng + 1))
# gradiente geométrico: arriendo anual de $30 millones que crece 5% por 10 años, descontado a 12%
C1, g, ig, nn = 30_000_000, 0.05, 0.12, 10
M['p2_geo'] = C1 / (ig - g) * (1 - ((1 + g) / (1 + ig)) ** nn)
M['p2_geo_plano'] = C1 * (1 - (1 + ig) ** -nn) / ig
M['p2_geo_ult'] = C1 * (1 + g) ** (nn - 1)

# ---------- Parte 3: nominales y efectivas ----------
M['p3_mv'] = 1.12 ** (1 / 12) - 1
M['p3_namv'] = M['p3_mv'] * 12
M['p3_ea1'] = 1.01 ** 12 - 1
M['p3_dif1'] = M['p3_ea1'] / 0.12 - 1
M['p3_ea40'] = 1.40 ** 12 - 1
M['p3_dif40'] = M['p3_ea40'] / 4.8 - 1
# nominal a nominal: 15% NATV a NAMV
M['p3_tv'] = 0.15 / 4
M['p3_mv2'] = (1 + M['p3_tv']) ** (1 / 3) - 1
M['p3_namv2'] = M['p3_mv2'] * 12
M['p3_ea2'] = (1 + M['p3_tv']) ** 4 - 1
M['p3_dv'] = 1.12 ** (1 / 360) - 1
for m in (1, 2, 4, 12, 365):
    M[f'p3_nom{m}'] = ((1.12) ** (1 / m) - 1) * m

# ---------- Parte 4: interés continuo ----------
M['p4_e'] = (1 + 1 / 20_000_000) ** 20_000_000
M['p4_ac'] = math.log(1.10)
M['p4_mv'] = 1.10 ** (1 / 12) - 1
M['p4_mc'] = math.log(1 + M['p4_mv'])
M['p4_vf'] = 25_000_000 * 1.10 ** 12
M['p4_vfc'] = 25_000_000 * math.exp(M['p4_ac'] * 12)
M['p4_vp'] = M['p4_vf'] * math.exp(-M['p4_ac'] * 12)
M['p4_ea10c'] = math.exp(0.10) - 1           # si te dicen 10% continuo
for m, k in ((1, 'a'), (12, 'm'), (365, 'd')):
    M['p4_10' + k] = (1 + 0.10 / m) ** m - 1

# ---------- Parte 5: anticipada y vencida, DTF y IBR ----------
M['p5_ma'] = 0.02 / 1.02
M['p5_mv'] = M['p5_ma'] / (1 - M['p5_ma'])
dtf, sp = 0.11, 0.05
M['p5_tv'] = (1 + dtf) ** (3 / 12) - 1
M['p5_ta'] = M['p5_tv'] / (1 + M['p5_tv'])
M['p5_nata'] = M['p5_ta'] * 4
M['p5_nata_sp'] = M['p5_nata'] + sp
M['p5_ta2'] = M['p5_nata_sp'] / 4
M['p5_tv2'] = M['p5_ta2'] / (1 - M['p5_ta2'])
M['p5_ea'] = (1 + M['p5_tv2']) ** 4 - 1
M['p5_mala'] = dtf + sp
M['p5_gap'] = M['p5_ea'] - M['p5_mala']
# IBR (números ilustrativos): IBR 9% NAMV + 4 puntos NAMV
M['p5_ibr_mv'] = (0.09 + 0.04) / 12
M['p5_ibr_ea'] = (1 + M['p5_ibr_mv']) ** 12 - 1
M['p5_ibr_mala'] = 1.09 ** 1 - 1 + 0.04   # sumar el spread a la IBR efectiva: error
M['p5_ibr_sola_ea'] = (1 + 0.09 / 12) ** 12 - 1

# ---------- Parte 6: tasas compuestas ----------
cop, s0, s1, mes, iu = 300_000_000, 3000, 3500, 10, 0.05
M['p6_usd'] = cop / s0
M['p6_vfusd'] = M['p6_usd'] * (1 + iu) ** (mes / 12)
M['p6_vfcop'] = M['p6_vfusd'] * s1
M['p6_tot'] = M['p6_vfcop'] / cop - 1
M['p6_dev'] = s1 / s0 - 1
M['p6_iusd'] = (1 + iu) ** (mes / 12) - 1
M['p6_mala'] = M['p6_dev'] + M['p6_iusd']
M['p6_tot_ea'] = (M['p6_vfcop'] / cop) ** (12 / mes) - 1
M['p6_dev_ea'] = (1 + M['p6_dev']) ** (12 / mes) - 1
M['p6_tot_ea2'] = (1 + M['p6_dev_ea']) * (1 + iu) - 1
M['p6_real'] = 1.14 / 1.08 - 1
M['p6_real_mala'] = 0.14 - 0.08
# si la TRM baja a 2.800
M['p6_intusd'] = M['p6_vfusd'] - M['p6_usd']
M['p1_gap'] = M['p1_vf'] - 595_000_000
M['p6_baja'] = (cop / s0 * (1 + iu) ** (mes / 12) * 2800) / cop - 1

# ---------- números del banco de preguntas ----------
def dtf_sp(d, sp):
    tv = (1 + d) ** .25 - 1; ta = tv / (1 + tv); ta2 = (ta * 4 + sp) / 4
    return (1 + ta2 / (1 - ta2)) ** 4 - 1
M['q_pre0'] = 1.02 ** 12 - 1
M['q_pre1'] = 0.03 / 0.97
M['q_pre2'] = dtf_sp(0.10, 0.04)
M['q_pre3'] = 1.04 * 1.10 - 1
M['q_dob9'] = 2 ** (1 / 9) - 1
M['q_A'] = (1 + 0.14 / 4) ** 4 - 1
M['q_B'] = (1 + 0.138 / 12) ** 12 - 1
M['q_c8'] = math.exp(0.08) - 1
M['q_ln8'] = math.log(1.08)
M['q_ta3'] = 0.03 / 0.97
M['q_ta3m'] = 0.03 / 1.03
M['q_usd'] = 1.05 * 0.95 - 1
M['q_pc1'] = 50 / 1.09 ** 3
M['q_pc1s'] = 50 / 1.27
M['q_pc2'] = 1 * (1 - 1.1 ** -10) / 0.1
M['q_pc2d'] = 10 / 1.1 ** 10
M['q_pc3'] = (1 + .18 / 12) ** 12 - 1
M['q_pc3t'] = (1 + .18 / 4) ** 4 - 1
M['q_pc4'] = 10 / 1.1 ** 2 + 10 / 1.1 ** 4
M['q_pc4d'] = 20 / 1.1 ** 4
M['q_d1'] = 40 * 1.08 ** 5
M['q_d2'] = 1.6 ** .25 - 1
M['q_d2c'] = math.log(1.6) / 4
M['q_d3'] = 80 * .15 / (1 - 1.15 ** -3)
M['q_d5'] = (1 + .30 / 12) ** 12 - 1
M['q_d5t'] = (1 + .30 / 4) ** 4 - 1
M['q_d6'] = (1.1 ** .25 - 1) * 4
M['q_d6t'] = 1.1 ** .25 - 1
M['q_d7u'] = math.log(1.2)
M['q_d8'] = math.exp(.095) - 1
M['q_d9'] = (1 + .12 / 12) ** 12 - 1
M['q_d9m'] = ((1 + .10 / 12) ** 12 - 1) + .02
M['q_d10'] = 1.11 / 1.055 - 1
M['q_d10m'] = 1.11 * 1.055 - 1
M['q_d10'] = 1.11 / 1.055 - 1
M['p6_baja_abs'] = abs(M['p6_baja'])
print(json.dumps(M, indent=1))
