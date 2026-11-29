"""build.py · Construye un plan de estudio a partir de una carpeta de curso.
  python3 build.py <carpeta_curso> <carpeta_salida>
Carpeta de curso: curso.json y guias/<id>/ con model.py, guia.html, banco.json, ejercicios.json y labs.js (opcional).
Salida (artefacto de varios archivos): index.html, motor.js, motor.css, finlib.js, guias/<id>.html|.js, data/<id>.json.
Pasos por guía: modelo -> marcadores {{clave|formato}} -> ids con prefijo -> fórmulas a MathML -> validación."""
import json, os, re, shutil, subprocess, sys
from decimal import Decimal, ROUND_HALF_UP

MOTOR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, MOTOR)
import tomml, validar

# ---- formato idéntico a FIN.fmt de finlib.js ----
def num(x, d=2):
    q = Decimal(abs(x) + 1e-9).quantize(Decimal(1) / (Decimal(10) ** d), rounding=ROUND_HALF_UP)
    e, _, f = f'{q:.{d}f}'.partition('.')
    e = re.sub(r'\B(?=(\d{3})+(?!\d))', '.', e)
    return ('−' if x < 0 and q != 0 else '') + e + (',' + f if f else '')
def fmt(x, f):
    if isinstance(x, str): return x
    return {'cop': lambda: ('−$' if x < 0 else '$') + num(abs(x), 0), 'cop2': lambda: ('−$' if x < 0 else '$') + num(abs(x), 2), 'pct0': lambda: num(x * 100, 0) + '%',
            'pct1': lambda: num(x * 100, 1) + '%', 'pct': lambda: num(x * 100, 2) + '%', 'pct2': lambda: num(x * 100, 2) + '%',
            'pct3': lambda: num(x * 100, 3) + '%', 'pb': lambda: num(x * 1e4, 0) + ' pb', 'n0': lambda: num(x, 0), 'int': lambda: num(x, 0),
            'n1': lambda: num(x, 1), 'n2': lambda: num(x, 2), 'n3': lambda: num(x, 3), 'n4': lambda: num(x, 4)}.get(f or 'n2', lambda: num(x, 2))()

def llenar(s, M, falt):
    def rep(m):
        k, f = m.group(1), m.group(2)
        if k not in M: falt.add(k); return m.group(0)
        return fmt(M[k], f)
    return re.sub(r'\{\{(\w+)(?:\|(\w+))?\}\}', rep, s)

def llenar_obj(o, M, falt):
    if isinstance(o, str): return llenar(o, M, falt)
    if isinstance(o, list): return [llenar_obj(x, M, falt) for x in o]
    if isinstance(o, dict): return {k: llenar_obj(v, M, falt) for k, v in o.items()}
    return o

def mathml(h):
    def box(m):
        new, ok = tomml.convert_box(m.group(1))
        return m.group(0) if new is None or '<math' in m.group(1) else '<div class="formula m">' + new + '</div>'
    def td(m):
        new, ok = tomml.convert_inline(m.group(1))
        return m.group(0) if new is None or '<math' in m.group(1) else '<td class="fx">' + new + '</td>'
    h2 = re.sub(r'<div class="formula">(.*?)</div>', box, h, flags=re.S)
    return re.sub(r'<td class="fx">(.*?)</td>', td, h2, flags=re.S), h2.count('<math')

def piezas(h):
    """Piezas del ciclo escritas en forma corta en guia.html."""
    h = h.replace('<div class="trampa">', '<div class="box rojo trampa"><div class="lbl">Trampa</div>')
    h = h.replace('<details class="porque"><summary>', '<details class="porque"><summary><span class="lbl">¿Por qué este paso?</span> ')
    return h

def guia(gid, d, meta):
    E = []
    M = json.loads(subprocess.run([sys.executable, 'model.py'], cwd=d, capture_output=True, text=True, check=True).stdout) if os.path.exists(os.path.join(d, 'model.py')) else {}
    falt = set()
    html = llenar(open(os.path.join(d, 'guia.html'), encoding='utf-8').read(), M, falt)
    html = piezas(html)
    banco = llenar_obj(json.load(open(os.path.join(d, 'banco.json'), encoding='utf-8')), M, falt)
    ejs = json.load(open(os.path.join(d, 'ejercicios.json'), encoding='utf-8')) if os.path.exists(os.path.join(d, 'ejercicios.json')) else []
    E += [f'el modelo no tiene la clave «{k}»' for k in sorted(falt)]
    partes = [{'id': m.group(1), 't': m.group(3) or re.sub(r'<[^>]+>', '', m.group(4)).strip()} for m in re.finditer(r'<h2 id="(p\d+)"( data-nav="([^"]*)")?[^>]*>(.*?)</h2>', html, re.S)]
    objetivos = re.findall(r'<li data-obj>(.*?)</li>', html, re.S)
    e2, w2 = validar.validar_guia(gid, html, banco, ejs, partes, objetivos)
    e3, _ = validar.validar_ejercicios(ejs)
    E += e2 + e3
    # ids con prefijo de guía (solo una guía está abierta, pero los hashes del Plan deben ser únicos)
    html = re.sub(r'(\sid=")(?!' + gid + r'-)([^"]+)"', lambda m: f'{m.group(1)}{gid}-{m.group(2)}"', html)
    html = re.sub(r'href="#(?!u\d+g\d+)([^"]+)"', lambda m: f'href="#{gid}-{m.group(1)}"', html)
    html, n = mathml(html)
    formulas = []
    for m in re.finditer(r'<tr><td class="fx">(.*?)</td><td>(.*?)</td><td>(.*?)</td><td><a href="#' + gid + r'-(p\d+)">([^<]+)</a></td></tr>', html, re.S):
        formulas.append({'fx': m.group(1), 'que': m.group(2), 'ej': m.group(3), 'p': m.group(4), 'ref': m.group(5)})
    datos = {'id': gid, 't': meta['t'], 'corto': f"U{meta['u']}·G{meta['n']}", 'partes': partes, 'banco': banco, 'ejercicios': ejs, 'formulas': formulas}
    return html, datos, E, w2, n

INDEX = """<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
__FUENTES__<link rel="stylesheet" href="motor.css"><style>__CSS__</style>
</head><body>
<div class="bar"><div class="in"><div class="mark">__MARK__</div><nav class="tabs" id="tabs" aria-label="Secciones del plan"></nav><span class="sync" id="sync" aria-live="polite"></span><button class="theme" id="theme" type="button">Modo oscuro</button></div></div>
<div class="wrap">
<section id="v-plan">
 <div class="hero"><div><div class="eyebrow">__SUB__</div><h1>__TITULO__</h1><p class="lead">__LEAD__</p><div class="chips" id="pvchips"></div></div><div class="next" id="pvnext"></div></div>
 <div class="band" id="pvband"></div>
 <h2>Las unidades</h2><p class="small">Toca una unidad para ver sus guías. Verde es dominada, ámbar en curso y gris sin empezar.</p>
 <div class="route" id="pvroute"></div><div class="upanel" id="pvpanel" aria-live="polite"></div>
 <h2>Cómo estudiar con estas guías</h2>
 <p>Cada guía se estudia sola: trae la explicación completa, ejemplos resueltos, laboratorios, ejercicios que cambian de números y pruebas para saber si ya la dominas.</p>
 <ol class="stepper">
  <li><h4>Antes</h4><div class="when">Unos 10 minutos</div><ul><li>Lee los objetivos.</li><li>Haz el calentamiento: preguntas de concepto, razona el porqué.</li><li>Responde las pre-preguntas sin saber: equivocarte ahí fija lo que viene.</li></ul></li>
  <li><h4>Cada parte</h4><div class="when">20 a 25 minutos</div><ul><li>Intenta el reto antes de leer.</li><li>Lee el desarrollo y su ejemplo.</li><li>Mueve el laboratorio: predice antes de cambiar un valor.</li><li>Abre cada «¿Por qué este paso?» después de pensarlo.</li><li>Lee la trampa y haz «Ahora tú» y «Comprueba».</li></ul></li>
  <li><h4>Cierre</h4><div class="when">Unos 20 minutos</div><ul><li>Punto de control a mitad de camino.</li><li>Receta, fórmulas y «Lo que te llevas».</li><li>Prueba de dominio: 8 de 10 o más.</li><li>«Explícamelo»: la idea central en tus palabras.</li></ul></li>
  <li><h4>Después</h4><div class="when">Cuando vuelvas</div><ul><li>Abre «Qué repasar ahora» en Repaso.</li><li>Vacía tu cuaderno de errores.</li><li>Haz un simulacro que mezcle unidades.</li></ul></li>
 </ol>
 <h3>Haz esto, no esto</h3>
 <div class="swaps">
  <div class="swap"><span class="from">Leer la solución y asentir</span><span class="to">Intentar antes de mirar</span><p>Buscar la respuesta, aunque falles, deja huella.</p></div>
  <div class="swap"><span class="from">Releer y subrayar</span><span class="to">Cerrar la guía y recordar</span><p>Sacar la idea de la memoria la fortalece.</p></div>
  <div class="swap"><span class="from">Repetir el mismo ejercicio</span><span class="to">Pedir números nuevos</span><p>Si recuerdas la respuesta, ya no estás practicando el método.</p></div>
  <div class="swap"><span class="from">Repasar todo la misma noche</span><span class="to">Volver días después</span><p>Recordar cuando ya cuesta un poco es lo que hace que dure.</p></div>
  <div class="swap"><span class="from">Veinte ejercicios del mismo tema</span><span class="to">Mezclar temas</span><p>Aprendes a reconocer qué herramienta usar.</p></div>
  <div class="swap"><span class="from">Ver la respuesta y seguir</span><span class="to">Encontrar tu error</span><p>El cuaderno de errores te devuelve lo que fallaste hasta que lo aciertes.</p></div>
 </div>
 <h3>Después de la prueba de dominio</h3>
 <div class="swaps">
  <div class="swap"><span class="to">8 a 10 de 10 · Guía dominada</span><p>Pasa a la siguiente guía. Lo que fallaste queda en el cuaderno de errores y vuelve en «Qué repasar ahora».</p></div>
  <div class="swap"><span class="to">6 o 7 de 10 · Casi</span><p>Repasa solo las partes que te indica la prueba, rehaz sus «Ahora tú» con números nuevos y repite la prueba otro día.</p></div>
  <div class="swap"><span class="to">0 a 5 de 10 · Todavía no</span><p>Vuelve a hacer las partes completas, empezando por el intento, y haz otra vez el punto de control antes de repetir la prueba.</p></div>
 </div>
 <div class="box ambar"><div class="lbl">Si te atascas más de 15 minutos</div><p>Vuelve a la idea central de la parte, revisa los símbolos y la fórmula, rehaz el ejemplo resuelto tapando la solución y abre la solución paso a paso de «Ahora tú» un paso a la vez. Si sigues atascado, anota la duda y avanza: volver con la cabeza fresca casi siempre lo resuelve.</p></div>
</section>
<section id="v-guias" hidden><div class="guides"><nav class="gindex" id="gindex" aria-label="Guías"></nav><main id="gmain"><div class="gmob"><label><span>Guía</span><select id="gsel"></select></label><label><span>Sección</span><select id="gsec"></select></label></div><div id="gbody"></div></main></div></section>
<section id="v-formulas" hidden><div class="eyebrow">Consulta rápida</div><h1>Fórmulas</h1><p class="lead">Todas las fórmulas de las guías, con qué calculan, un ejemplo con números y un enlace a la parte que las explica.</p><div class="fbar"><input id="fq" type="search" aria-label="Buscar fórmula" placeholder="Buscar: duración, precio sucio, forward…"><select id="fg" aria-label="Filtrar por guía"></select></div><div id="flist" class="scroll"></div></section>
<section id="v-repaso" hidden><div class="eyebrow">Repaso sin calendario</div><h1>Repaso</h1><p class="lead">La cola te trae primero lo que fallaste y lo que te cuesta, mezclado entre guías. El cuaderno guarda cada error hasta que lo aciertes. Los ejercicios y el simulacro cambian de números cada vez.</p><div class="subtabs" id="rvtabs"><button class="b" data-rv="cola" type="button">Qué repasar ahora</button><button class="b" data-rv="errores" type="button">Cuaderno de errores</button><button class="b" data-rv="tarjetas" type="button">Tarjetas</button><button class="b" data-rv="ejercicios" type="button">Ejercicios</button><button class="b" data-rv="simulacro" type="button">Simulacro</button></div><div id="rvbody"></div></section>
<section id="v-herramientas" hidden><div class="eyebrow">Calculadoras del curso</div><h1>Herramientas</h1><p class="lead">Los laboratorios de las guías, sueltos, para comprobar un cálculo o un caso propio.</p><div class="tools" id="tools"></div></section>
<section id="v-mapa" hidden><div class="eyebrow">La materia de un vistazo</div><h1>Mapa del curso</h1><p class="lead">__MAPALEAD__</p><div id="mapa"></div>
<h2>Bibliografía</h2><ul>__BIB__</ul></section>
</div>
<script>window.CURSO=__CURSO__;</script>
<script src="finlib.js"></script><script src="motor.js"></script>
</body></html>"""

def main(curso_dir, out, solo_validar=False):
    C = json.load(open(os.path.join(curso_dir, 'curso.json'), encoding='utf-8'))
    errores = 0; res = {}
    for u in C['unidades']:
        for g in u['guias']:
            d = os.path.join(curso_dir, 'guias', g['id'])
            g['lista'] = os.path.exists(os.path.join(d, 'guia.html'))
            if not g['lista']: continue
            html, datos, E, W, n = guia(g['id'], d, {'t': g['t'], 'u': u['n'], 'n': g['n']})
            for w in W: print(f'  ADVERTENCIA {g["id"]}: {w}')
            for e in E: print(f'  ERROR {g["id"]}: {e}')
            errores += len(E)
            print(f'{g["id"]}: {len(E)} errores, {len(W)} advertencias, {n} fórmulas en MathML, {len(datos["formulas"])} filas de fórmulas, {len(datos["ejercicios"])} ejercicios')
            res[g['id']] = (html, datos, d)
    # referencias cruzadas entre guías («Unidad X, Guía Y, parte Z»)
    partes = {gid: {q['id'] for q in datos['partes']} for gid, (html, datos, d) in res.items()}
    textos = {gid: html + json.dumps(datos['banco'], ensure_ascii=False) for gid, (html, datos, d) in res.items()}
    for e in validar.validar_referencias(partes, textos): print(f'  ERROR {e}'); errores += 1
    if errores: print(f'\n{errores} errores: no se construye.'); sys.exit(1)
    if solo_validar or not out: return
    for sub in ('guias', 'data'): os.makedirs(os.path.join(out, sub), exist_ok=True)
    for gid, (html, datos, d) in res.items():
        open(os.path.join(out, 'guias', gid + '.html'), 'w', encoding='utf-8').write(html)
        js = os.path.join(d, 'labs.js')
        open(os.path.join(out, 'guias', gid + '.js'), 'w', encoding='utf-8').write(open(js, encoding='utf-8').read() if os.path.exists(js) else '')
        json.dump(datos, open(os.path.join(out, 'data', gid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    for f in ('motor.js', 'motor.css', 'finlib.js'): shutil.copy(os.path.join(MOTOR, f), out)
    # paleta del curso: claro en :root y oscuro en los dos selectores del modo oscuro (van después de motor.css, así que ganan)
    pal = ''.join(f'--{k}:{v};' for k, v in C.get('paleta', {}).items())
    osc = ''.join(f'--{k}:{v};' for k, v in C.get('paleta_oscura', {}).items())
    css = open(os.path.join(MOTOR, 'mathml.css'), encoding='utf-8').read()
    if pal: css += f':root{{{pal}}}'
    if osc: css += f':root[data-theme="dark"]{{{osc}}}@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{{osc}}}}}'
    pub = {k: v for k, v in C.items() if k not in ('bibliografia',)}
    rep = {'__TITLE__': C['titulo'], '__MARK__': C['titulo'], '__SUB__': C['sub'], '__TITULO__': C['titulo'], '__LEAD__': C['lead'],
           '__MAPALEAD__': C.get('mapa_lead', ''), '__BIB__': ''.join(f'<li>{b}</li>' for b in C.get('bibliografia', [])),
           '__CSS__': css, '__FUENTES__': (f'<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="{C["fuentes"]}">' if C.get('fuentes') else ''), '__CURSO__': json.dumps(pub, ensure_ascii=False).replace('<', '\\u003c')}
    h = INDEX
    for k, v in rep.items(): h = h.replace(k, v)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(h)
    print('construido en', out)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
