"""validar.py · Reglas del estándar convertidas en pruebas. build.py lo llama por cada guía;
si hay ERRORES no se construye. Las ADVERTENCIAS se imprimen y no detienen el build.
Uso suelto: python3 validar.py <carpeta_curso>"""
import json, re, subprocess, sys, os, html as H, tempfile

MOTOR = os.path.dirname(os.path.abspath(__file__))
CUENTAS = {'cal': 4, 'pre': 4, 'pc': 4, 'dom': 10, 'abiertas': 3}

def texto(h): return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', '', str(h)))).strip()

def preguntas(banco):
    """(seccion, i, pregunta) para todas las de opción múltiple."""
    for s in ('cal', 'pre', 'pc', 'dom'):
        for i, q in enumerate(banco.get(s, [])): yield s, i, q
    for p, l in banco.get('comp', {}).items():
        for i, q in enumerate(l): yield 'comp-' + p, i, q

def validar_guia(gid, html, banco, ejs, partes, objetivos):
    E, W = [], []
    ids_partes = {p['id'] for p in partes}
    # 1. cuentas
    for s, n in CUENTAS.items():
        if len(banco.get(s, [])) != n: E.append(f'{s}: hay {len(banco.get(s, []))}, el estándar pide {n}')
    for p in ids_partes:
        if len(banco.get('comp', {}).get(p, [])) != 2: E.append(f'comp {p}: el estándar pide 2 preguntas de «Comprueba»')
    if len(banco.get('tarjetas', [])) > 12: E.append('tarjetas: máximo 12')
    if len(banco.get('tarjetas', [])) < 6: W.append('tarjetas: menos de 6')
    vistos = {}
    for s, i, q in preguntas(banco):
        tag = f'{s}[{i}]'
        ops = q.get('o', [])
        if len(ops) < 3: E.append(f'{tag}: menos de 3 opciones')
        if sum(1 for o in ops if o[1]) != 1: E.append(f'{tag}: debe tener exactamente una opción correcta')
        if any(len(o) < 3 or not texto(o[2]) for o in ops): E.append(f'{tag}: cada opción necesita su retroalimentación')
        # 2. largo parecido: la correcta no se delata por su longitud
        L = [len(texto(o[0])) for o in ops]
        if L and min(L) > 0:
            c = next((len(texto(o[0])) for o in ops if o[1]), 0); otros = [l for o, l in zip(ops, L) if not o[1]]
            if max(L) / min(L) > 2.2: E.append(f'{tag}: opciones de largo muy distinto ({min(L)} a {max(L)} caracteres)')
            elif otros and c > 1.45 * max(otros) and c - max(otros) > 12: W.append(f'{tag}: la correcta es bastante más larga que las demás')
        # 3. repetidas entre secciones
        k = texto(q['q']).lower()
        if k in vistos: E.append(f'{tag}: repite la pregunta de {vistos[k]}')
        vistos[k] = tag
        # 4. referencias a partes
        for o in ops:
            for m in re.findall(r'parte (\d+)', texto(o[2])):
                if 'p' + m not in ids_partes and 'Guía' not in texto(o[2]): E.append(f'{tag}: cita la parte {m}, que no existe')
        if s in ('dom', 'pc') and q.get('p') not in ids_partes: E.append(f'{tag}: falta «p» (la parte que evalúa) o no existe')
        if s == 'cal' and 'Guía' not in texto(' '.join(o[2] for o in ops)) and 'Unidad' not in texto(' '.join(o[2] for o in ops)):
            W.append(f'{tag}: el calentamiento debería decir a qué guía volver')
    # 5. dominio cubre objetivos
    cub = {q.get('obj') for q in banco.get('dom', [])}
    for i in range(1, len(objetivos) + 1):
        if i not in cub: E.append(f'dominio: ninguna pregunta evalúa el objetivo {i}')
    # 6. pre-preguntas: un recuadro de vuelta por cada una
    for i in range(len(banco.get('pre', []))):
        if f'data-pre="{i}"' not in html: E.append(f'pre[{i}]: falta su <div class="prerev" data-pre="{i}"> al final de su parte')
    # 7. marcadores sin llenar y restos
    for m in re.findall(r'\{\{[^}]*\}\}', html + json.dumps(banco, ensure_ascii=False)): E.append(f'marcador sin llenar: {m}')
    for bad in ('NaN', 'undefined', 'Infinity'):
        if re.search(r'\b' + bad + r'\b', texto(html)): E.append(f'el texto contiene «{bad}»')
    # 8. ids únicos y enlaces internos
    ids = re.findall(r'\sid="([^"]+)"', html)
    for d in {x for x in ids if ids.count(x) > 1}: E.append(f'id repetido: {d}')
    for h in re.findall(r'href="#([^"]+)"', html):
        if h not in ids and not re.fullmatch(r'u\d+g\d+(-\w+)?', h): E.append(f'enlace a #{h}, que no existe')
    # 9. cada parte con su Comprueba, ejercicio y prerev en orden
    for p in ids_partes:
        if f'data-q="comp:{p}"' not in html: E.append(f'{p}: falta su bloque «Comprueba» (data-q="comp:{p}")')
    if 'data-q="pc"' not in html: E.append('falta el punto de control (data-q="pc")')
    for s in ('cal', 'pre', 'dom'):
        if f'data-q="{s}"' not in html: E.append(f'falta el bloque data-q="{s}"')
    for e in re.findall(r'data-e="([^"]+)"', html):
        if e not in {t['id'] for t in ejs}: E.append(f'data-e="{e}" no existe en ejercicios.json')
    # 9b. piezas del ciclo (advertencias mientras las guías se completan)
    trozos = re.split(r'<h2 id="(p\d+)"', html)
    for i in range(1, len(trozos) - 1, 2):
        p, cuerpo = trozos[i], re.split(r'<h2 id="(?!p\d)', trozos[i + 1])[0]
        if 'class="box rojo trampa"' not in cuerpo: W.append(f'{p}: falta su «Trampa» (<div class="trampa">)')
        if 'class="porque"' not in cuerpo: W.append(f'{p}: falta un «¿Por qué este paso?» (<details class="porque">)')
    ll = re.search(r'<ul class="llevas">(.*?)</ul>', html, re.S)
    if not ll: W.append('falta «Lo que te llevas» (<ul class="llevas">)')
    elif not 5 <= ll.group(1).count('<li') <= 7: E.append('«Lo que te llevas»: el estándar pide de 5 a 7 líneas')
    if 'data-a="x"' not in html or not banco.get('explica'): W.append('falta «Explícamelo» (banco.explica y <div class="ab" data-a="x">)')
    elif not texto(banco['explica'].get('a', '')): E.append('explica: falta la respuesta modelo')
    # 10. fórmulas con la forma que el Plan extrae
    filas = re.findall(r'<tr><td class="fx">.*?</td><td>.*?</td><td>.*?</td><td><a href="#[^"]+">[^<]+</a></td></tr>', html, re.S)
    if len(filas) < 3: E.append('tabla de Fórmulas: menos de 3 filas con la forma estándar')
    return E, W

RESERVADAS = {'F', 'Math', 'Number', 'String', 'Object', 'Array', 'JSON', 'Infinity', 'NaN', 'undefined', 'arguments', 'eval',
              'new', 'var', 'let', 'const', 'if', 'else', 'for', 'in', 'of', 'do', 'while', 'return', 'function', 'this', 'class', 'delete', 'case', 'default'}

def validar_nombres(ejs):
    """Las variables de un ejercicio no pueden llamarse F (es finlib.js) ni como una palabra reservada de JavaScript."""
    E = []
    for t in ejs:
        for sec in ('params', 'calc', 'texto'):
            for k in t.get(sec, {}):
                if k in RESERVADAS: E.append(f'ejercicio {t.get("id")}: la variable «{k}» de {sec} choca con un nombre reservado; usa otro (por ejemplo Fw)')
    return E

def validar_referencias(partes_por_guia, textos):
    """Toda referencia «Unidad X, Guía Y, parte Z» debe apuntar a una guía disponible y a una parte que exista.
    partes_por_guia: {gid: {p1, p2, ...}}; textos: {gid: texto de guia.html + banco.json}."""
    E = []
    for gid, t in textos.items():
        for u, g, p in sorted(set(re.findall(r'Unidad (\d+), Guía (\d+), parte (\d+)', t))):
            k = f'u{u}g{g}'
            if k not in partes_por_guia: E.append(f'{gid}: cita la Unidad {u}, Guía {g}, que no está disponible')
            elif f'p{p}' not in partes_por_guia[k]: E.append(f'{gid}: cita la Unidad {u}, Guía {g}, parte {p}, que no existe')
    return E

def validar_ejercicios(ejs, n=400):
    """Ejecuta cada plantilla n veces en Node con finlib.js: respuesta finita, textos completos
    y la respuesta formateada debe pasar su propia revisión (ida y vuelta)."""
    if not ejs: return [], []
    pre = validar_nombres(ejs)
    if pre: return pre, []
    code = """
const FIN=require(%s); const T=%s; const out=[];
for(const t of T){let bad=new Set(); for(let k=0;k<%d;k++){let V;try{V=FIN.ejGen(t,k===0&&!!t.base)}catch(e){bad.add('error: '+e.message);break}
 const a=V[t.resp]; if(typeof a!=='number'||!isFinite(a)) bad.add('respuesta no finita');
 const txt=[t.enun,...t.pasos].map(s=>FIN.ejFill(s,V,t.fmts)).join(' '); const m=txt.match(/\\{\\w+(\\|\\w+)?\\}/); if(m) bad.add('marcador sin llenar '+m[0]);
 if(/NaN|undefined|Infinity|—/.test(txt)) bad.add('texto con NaN/undefined');
 if(isFinite(a)&&!FIN.ejCheck(t,V,FIN.fmt(a,t.fmt))) bad.add('la respuesta formateada no pasa su propia revisión ('+FIN.fmt(a,t.fmt)+')');}
 out.push([t.id,[...bad]]);}
console.log(JSON.stringify(out));""" % (json.dumps(os.path.join(MOTOR, 'finlib.js')), json.dumps(ejs, ensure_ascii=False), n)
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f: f.write(code); p = f.name
    r = subprocess.run(['node', p], capture_output=True, text=True); os.unlink(p)
    if r.returncode: return [f'ejercicios: Node falló: {r.stderr[:300]}'], []
    E = [f'ejercicio {i}: {b}' for i, bs in json.loads(r.stdout) for b in bs]
    return E, []

if __name__ == '__main__':
    sys.path.insert(0, MOTOR); import build
    build.main(sys.argv[1], None, solo_validar=True)
