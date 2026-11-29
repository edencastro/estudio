"""Modelo de la Guía U1·G2 (Créditos y decisiones de inversión).
Casos de los archivos de clase «Clase 1.xlsx» (VPN, TIR, TIRM) y «Clase 2.xlsx» (tablas de amortización)."""
import json, math

def mv(ea): return (1 + ea) ** (1 / 12) - 1
def pmt(i, n, p): return p * i / (1 - (1 + i) ** -n)
def npv(r, fl): return sum(f / (1 + r) ** t for t, f in enumerate(fl))
def irr(fl, lo=-0.99, hi=1.0):
    f = lambda r: npv(r, fl)
    for _ in range(300):
        m = (lo + hi) / 2
        if f(lo) * f(m) <= 0: hi = m
        else: lo = m
    return (lo + hi) / 2

M = {}
# ---------- Parte 1: cuota fija frente a abono constante ----------
P, i = 350_000_000, mv(0.15); n = 10
M['p1_i'] = i
M['p1_c'] = pmt(i, n, P)
s = P; tab = []
for t in range(1, n + 1):
    it = s * i; k = M['p1_c'] - it; s -= k; tab.append((t, it, k, s))
for t, it, k, s_ in tab:
    M[f'p1_i{t}'] = it; M[f'p1_k{t}'] = k; M[f'p1_s{t}'] = s_
M['p1_int'] = sum(x[1] for x in tab)
# abono constante a capital, mismo crédito
kc = P / n; s = P; ints = []; cuotas = []
for t in range(1, n + 1):
    it = s * i; ints.append(it); cuotas.append(kc + it); s -= kc
M['p1_kc'] = kc; M['p1_ac1'] = cuotas[0]; M['p1_ac10'] = cuotas[-1]; M['p1_aci1'] = ints[0]
M['p1_acint'] = sum(ints)
M['p1_dif'] = M['p1_int'] - M['p1_acint']
# caso de la clase de abono constante: 1.500 millones al 11% E.A., 10 meses
i2 = mv(0.11); M['p1_b_kc'] = 150_000_000; M['p1_b_c1'] = 150_000_000 + 1_500_000_000 * i2
M['p1_b_c10'] = 150_000_000 + 150_000_000 * i2

# ---------- Parte 2: abonos extraordinarios ----------
P2, i3, n2 = 700_000_000, mv(0.12), 10
M['p2_i'] = i3
c0 = pmt(i3, n2, P2); M['p2_c'] = c0
s = P2
for t in range(1, 4): s -= c0 - s * i3
M['p2_s3'] = s
s4 = s - (c0 - s * i3)                 # saldo después de la cuota 4
M['p2_s4'] = s4
# baja cuota: abono de 100 millones con la cuota 4, misma fecha final
sb = s4 - 100_000_000; M['p2_sb'] = sb
M['p2_c_nueva'] = pmt(i3, 6, sb)
int_base = c0 * n2 - P2
int_bc = c0 * 4 + M['p2_c_nueva'] * 6 + 100_000_000 - P2
M['p2_int_base'] = int_base; M['p2_int_bc'] = int_bc
# baja plazo: mismo abono de 100 millones, se mantiene la cuota
s = sb; k = 0
while s > 1e-6:
    k += 1; it = s * i3
    if s + it <= c0: last = s + it; s = 0
    else: s -= c0 - it
M['p2_plazo_meses'] = k; M['p2_ult'] = last
int_bp = c0 * 4 + c0 * (k - 1) + last + 100_000_000 - P2
M['p2_int_bp'] = int_bp
M['p2_ahorro_bc'] = int_base - int_bc; M['p2_ahorro_bp'] = int_base - int_bp
# abono programado: 150 millones al 11% E.A., 10 meses, abono pactado de 20 millones en el mes 4
i4 = mv(0.11); M['p2_ap_va'] = 20_000_000 / (1 + i4) ** 4
M['p2_ap_neto'] = 150_000_000 - M['p2_ap_va']
M['p2_ap_c'] = pmt(i4, 10, M['p2_ap_neto'])
M['p2_ap_c0'] = pmt(i4, 10, 150_000_000)

# ---------- Parte 3: gracia, cambio de tasa e IBR ----------
P3, i5 = 300_000_000, mv(0.11)
M['p3_i'] = i5
M['p3_int_mes'] = P3 * i5
# gracia solo a capital: pagas intereses 3 meses, luego 7 cuotas sobre 300 millones
M['p3_gk_c'] = pmt(i5, 7, P3)
# gracia a capital e intereses (la de la clase): el saldo crece 3 meses
M['p3_gt_s'] = P3 * (1 + i5) ** 3
M['p3_gt_c'] = pmt(i5, 7, M['p3_gt_s'])
M['p3_gt_crece'] = M['p3_gt_s'] - P3
M['p3_sin_c'] = pmt(i5, 10, P3)
# cambio de tasa (compra de cartera): 900 millones al 18% E.A., 10 meses; en el mes 6 pasa a 10% E.A.
P4, ia, ib = 900_000_000, mv(0.18), mv(0.10)
ca = pmt(ia, 10, P4); M['p3_ca'] = ca; M['p3_ia'] = ia; M['p3_ib'] = ib
s = P4
for t in range(6): s -= ca - s * ia
M['p3_s6'] = s
cb = pmt(ib, 4, s); M['p3_cb'] = cb
fl = [-P4] + [ca] * 6 + [cb] * 4
M['p3_tir_m'] = irr(fl); M['p3_tir_ea'] = (1 + M['p3_tir_m']) ** 12 - 1
M['p3_tasa_comp'] = (((1 + ia) ** 6 * (1 + ib) ** 4) ** (1 / 10)) ** 12 - 1
M['p3_ahorro'] = (ca - cb) * 4
# crédito indexado al IBR (números ilustrativos): 400 millones, IBR 9% NAMV + 3,5 NAMV, 24 meses
ii = (0.09 + 0.035) / 12; M['p3_ibr_i'] = ii; M['p3_ibr_ea'] = (1 + ii) ** 12 - 1
M['p3_ibr_c'] = pmt(ii, 24, 400_000_000)
s = 400_000_000
for t in range(12): s -= M['p3_ibr_c'] - s * ii
M['p3_ibr_s12'] = s
ii2 = (0.08 + 0.035) / 12; M['p3_ibr_c2'] = pmt(ii2, 12, s)

# ---------- Parte 4: VPN y TIR (flujo de caja libre de la clase 1) ----------
td = 0.10
fcl = [-1000, 150, 100, 0, 25, 500, 100, 100, 200 + 200 / td]
M['p4_vt'] = 200 / td; M['p4_f8'] = 200 + 200 / td
M['p4_vpn'] = npv(td, fcl); M['p4_tir'] = irr(fcl)
for t, f in enumerate(fcl[1:], 1): M[f'p4_vp{t}'] = f / (1 + td) ** t
M['p4_vp_sinvt'] = npv(td, fcl[:-1] + [200])
M['p4_vpn15'] = npv(0.15, fcl)
M['p4_vt_peso'] = (M['p4_vt'] / (1 + td) ** 8) / (M['p4_vpn'] + 1000)

# ---------- Parte 5: límites de la TIR y TIRM (apartamento de la clase 1) ----------
A, renta, val = 700_000_000, 0.012, 0.06
fa = [-A] + [A * renta] * 11 + [A * renta + A * (1 + val)]
M['p5_renta'] = A * renta; M['p5_venta'] = A * (1 + val)
M['p5_tir_m'] = irr(fa); M['p5_tir_ea'] = (1 + M['p5_tir_m']) ** 12 - 1
M['p5_renta_ea'] = (1 + renta) ** 12 - 1
M['p5_suma'] = (1 + M['p5_renta_ea']) * (1 + val) - 1
# TIRM: rentas reinvertidas al 0,5% mensual
vf = sum(f * 1.005 ** (12 - t) for t, f in enumerate(fa) if t > 0)
M['p5_vf'] = vf
M['p5_tirm_m'] = (vf / A) ** (1 / 12) - 1; M['p5_tirm_ea'] = (1 + M['p5_tirm_m']) ** 12 - 1
vf0 = sum(f for t, f in enumerate(fa) if t > 0); M['p5_vf0'] = vf0; M['p5_tasa0'] = vf0 / A - 1
# conflicto de escala
M['p5_a_tir'] = 0.30; M['p5_b_tir'] = 0.20
M['p5_a_vpn'] = -100 + 130 / 1.1; M['p5_b_vpn'] = -1000 + 1200 / 1.1
# dos TIR: -100, +230, -132
M['p5_m1'] = 0.10; M['p5_m2'] = 0.20; M['p5_m_vpn5'] = npv(0.05, [-100, 230, -132]); M['p5_m_vpn15'] = npv(0.15, [-100, 230, -132])

# ---------- Parte 6: perpetuidades, Gordon y EVA ----------
M['p6_perp'] = 12_000_000 / 0.08
M['p6_gordon'] = 12_000_000 / (0.08 - 0.03)
M['p6_g_sens'] = 12_000_000 / (0.08 - 0.04)
M['p6_roic'] = 150 / 1000; M['p6_eva'] = (0.15 - 0.10) * 1000
M['p6_mva'] = M['p6_eva'] / 0.10; M['p6_vpn'] = 150 / 0.10 - 1000

# ---------- números del banco ----------
M['q_pre2'] = npv(0.10, [-1000] + [220] * 5)
M['q_p5a_a'] = -200 + 250 / 1.08; M['q_p5a_b'] = -2000 + 2300 / 1.08
M['q_p6a'] = 6 / 0.12
M['q_pc1'] = 10 + 1.2; M['q_pc1f'] = pmt(0.01, 12, 120)
M['q_pc2'] = pmt(0.01, 5, 40); M['q_pc2s'] = pmt(0.01, 5, 50)
M['q_pc3'] = 100 * 1.01 ** 2
M['q_d3'] = pmt(0.01, 8, 80); M['q_d3m'] = pmt(0.01, 10, 80)
M['q_d4'] = 10 / 1.01 ** 6
M['q_d7'] = npv(0.10, [-500, 300, 300]); M['q_d7m'] = -500 + 600 / 1.21
M['q_d9'] = npv(0.08, [-100, 230, -132])
M['q_d10'] = 2000 / (0.12 - 0.04); M['q_d10m'] = 2000 * 1.04 / (0.12 - 0.04)
print(json.dumps(M, indent=1))
