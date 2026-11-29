"""Modelo de la Guía U4·G1 (Análisis técnico). Datos: clases de renta variable, clase 4 (J. Restrepo); series ilustrativas."""
import json, math
M = {}
# Parte 1: línea de tendencia por dos pisos
t1, p1, t2, p2, t3 = 10, 2000.0, 30, 2200.0, 45
M.update(t1=t1, p1=p1, t2=t2, p2=p2, t3=t3, pend=(p2 - p1) / (t2 - t1))
M['lin3'] = p2 + M['pend'] * (t3 - t2)
# Parte 2: vela
O, Hh, L, C = 2050.0, 2120.0, 2040.0, 2110.0
M.update(O=O, Hi=Hh, Lo=L, C=C, cuerpo=C - O, rango=Hh - L, sombra_s=Hh - max(O, C), sombra_i=min(O, C) - L)
M['cuerpo_pct'] = M['cuerpo'] / M['rango']
# Parte 3: medias móviles
px = [100, 102, 101, 104, 106, 105, 108, 110, 109, 112]

M['sma5'] = sum(px[-5:]) / 5; M['sma10'] = sum(px) / 10
a = 2 / (5 + 1); M['alfa5'] = a
ema = sum(px[:5]) / 5
for p in px[5:]: ema = a * p + (1 - a) * ema
M['ema5'] = ema
M['ema_prev'] = 108.0; M['p_new'] = 112.0; M['ema_new'] = a * 112 + (1 - a) * 108
# Parte 4: Bollinger, RSI, MACD
sma20, sd20 = 2000.0, 50.0
M.update(sma20=sma20, sd20=sd20, bsup=sma20 + 2 * sd20, binf=sma20 - 2 * sd20)
g, l = 1.2, 0.8
M.update(gan=g, per=l, RS=g / l, RSI=100 - 100 / (1 + g / l))
M['ema12'], M['ema26'], M['sig'] = 2050.0, 2030.0, 15.0
M['macd'] = M['ema12'] - M['ema26']; M['hist'] = M['macd'] - M['sig']
# Parte 5: backtesting
p, W, Ls, c = .45, .03, .02, .002
M.update(acierto=p, gpro=W, ppro=Ls, costo=c, esper=p * W - (1 - p) * Ls - c)
n, mu, s = 100, .003, .03
M.update(n=n, mu=mu, s=s, tstat=mu / (s / math.sqrt(n)))
M['n_sig'] = (1.96 * s / mu) ** 2
print(json.dumps(M, indent=1))
