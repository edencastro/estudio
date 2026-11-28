"""probar.py · Prueba de un plan construido, en Chrome real (Playwright).
  python3 probar.py <carpeta_dist> [gid ...] [--fotos carpeta]
Sirve la carpeta por HTTP, abre todas las pestañas, responde todas las preguntas de cada guía,
resuelve cada ejercicio con su propia solución, mueve cada laboratorio a sus extremos, corre un
simulacro y revisa errores de consola y textos NaN/undefined/Infinity. Toma fotos en 1280 y 390 px."""
import sys, os, re, threading, http.server, functools, json
from playwright.sync_api import sync_playwright

def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=d)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s

BAD = re.compile(r'\b(NaN|undefined|Infinity)\b')

def main():
    args = sys.argv[1:]; fotos = None
    if '--fotos' in args: i = args.index('--fotos'); fotos = args[i + 1]; del args[i:i + 2]; os.makedirs(fotos, exist_ok=True)
    d = args[0]; gids = args[1:]
    s = serve(d); url = f'http://127.0.0.1:{s.server_port}/index.html'
    fallas = []; errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for W, H, tag in ((1280, 900, 'escritorio'), (390, 844, 'celular')):
            pg = b.new_page(viewport={'width': W, 'height': H})
            pg.on('console', lambda m: m.type == 'error' and errs.append(f'[{tag}] consola: {m.text}'))
            pg.on('pageerror', lambda e: errs.append(f'[{tag}] error JS: {e}'))
            pg.goto(url); pg.wait_for_timeout(600)
            def chk(where):
                t = pg.inner_text('body')
                m = BAD.search(t)
                if m: fallas.append(f'[{tag}] {where}: el texto contiene «{m.group(0)}» cerca de «{t[max(0, m.start() - 60):m.end() + 20]}»')
                wide = pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1')
                if wide: fallas.append(f'[{tag}] {where}: la página es más ancha que la pantalla')
            def foto(n):
                if fotos: pg.screenshot(path=os.path.join(fotos, f'{tag}-{n}.png'))
            chk('plan'); foto('plan')
            for v in ('formulas', 'herramientas', 'mapa'):
                pg.evaluate(f'location.hash="{v}"'); pg.wait_for_timeout(500); chk(v); foto(v)
            pg.evaluate('location.hash="plan"'); pg.wait_for_timeout(200)
            gl = gids or pg.evaluate('Object.values(CURSO.unidades).flatMap(u=>u.guias).filter(g=>g.lista).map(g=>g.id)')
            for g in gl:
                pg.evaluate(f'location.hash="{g}"'); pg.wait_for_selector('#gbody .qz', timeout=8000); pg.wait_for_timeout(500)
                chk(g); foto(g + '-inicio')
                if tag == 'escritorio':
                    # todas las preguntas: la primera opción de cada una
                    n = pg.evaluate("""()=>{let n=0;document.querySelectorAll('#gbody .qz').forEach(q=>{const b=q.querySelector('.opt');if(b){b.click();n++}});return n}""")
                    sinfb = pg.evaluate("""()=>[...document.querySelectorAll('#gbody .qz .fb')].filter(f=>f.hidden).length""")
                    if sinfb: fallas.append(f'{g}: {sinfb} preguntas sin retroalimentación tras responder')
                    # ejercicios: abrir la solución y responder con su propio resultado
                    res = pg.evaluate("""()=>{const out=[];document.querySelectorAll('#gbody .ej').forEach(e=>{e.querySelector('[data-a=todo]').click();const bs=[...e.querySelectorAll('ol.st b')];const a=bs.length?bs[bs.length-1].textContent:'';const i=e.querySelector('input');i.value=a.replace(/ E\\.A\\./,'');e.querySelector('[data-a=rev]').click();out.push([a,e.querySelector('.res').textContent]);e.querySelector('[data-a=otro]').click()});return out}""")
                    for a, r in res:
                        if '✓' not in r: fallas.append(f'{g}: un ejercicio no acepta su propia respuesta ({a} → {r})')
                    # laboratorios a sus extremos
                    pg.evaluate("""()=>document.querySelectorAll('#gbody .lab input[type=range]').forEach(i=>{for(const v of [i.min,i.max,i.value]){i.value=v;i.dispatchEvent(new Event('input'))}})""")
                    pg.evaluate("""()=>document.querySelectorAll('#gbody .lab select').forEach(s=>{for(const o of s.options){s.value=o.value;s.dispatchEvent(new Event('change'))}})""")
                    chk(g + ' (tras responder y mover laboratorios)')
                    nlab = pg.evaluate("document.querySelectorAll('#gbody .lab svg, #gbody .lab .kpi').length")
                    if not nlab: fallas.append(f'{g}: los laboratorios no dibujaron nada')
                    print(f'{g}: {n} preguntas respondidas, {len(res)} ejercicios, laboratorios con {nlab} elementos')
                    for lab in pg.query_selector_all('#gbody .lab'):
                        lab.scroll_into_view_if_needed(); pg.wait_for_timeout(150)
                        if fotos: lab.screenshot(path=os.path.join(fotos, f'{tag}-{g}-lab-{lab.get_attribute("data-lab")}.png'))
                else:
                    lab = pg.query_selector('#gbody .lab')
                    if lab: lab.scroll_into_view_if_needed(); pg.wait_for_timeout(200); foto(g + '-lab')
            # repaso
            pg.evaluate('location.hash="repaso"'); pg.wait_for_timeout(500)
            for sub in ('cola', 'errores', 'tarjetas', 'ejercicios', 'simulacro'):
                pg.click(f'#rvtabs [data-rv={sub}]'); pg.wait_for_timeout(300); chk('repaso/' + sub)
                if sub == 'simulacro' and tag == 'escritorio':
                    pg.click('[data-n="10"]'); pg.click('#simgo'); pg.wait_for_timeout(300)
                    pg.evaluate("""()=>document.querySelectorAll('#rvbody .qz').forEach(q=>{const b=q.querySelector('.opt');if(b)b.click();const i=q.querySelector('input');if(i){i.value='1';i.dispatchEvent(new Event('input'))}})""")
                    pg.click('#simend'); pg.wait_for_timeout(300); chk('simulacro calificado')
                    if not pg.query_selector('#rvbody .score'): fallas.append('el simulacro no mostró el resultado')
                foto('repaso-' + sub)
            pg.evaluate('location.hash="plan"'); pg.wait_for_timeout(300); chk('plan con avance'); foto('plan-avance')
            st = pg.evaluate("JSON.parse(localStorage.getItem('plan:'+CURSO.id)||'{}')")
            if tag == 'escritorio': print('estado guardado:', len(st.get('q', {})), 'preguntas,', len(st.get('e', [])), 'en el cuaderno,', len(st.get('sim', [])), 'simulacros')
            pg.close()
        b.close()
    s.shutdown()
    for e in errs + fallas: print('FALLA', e)
    print('OK' if not (errs or fallas) else f'{len(errs) + len(fallas)} fallas')
    sys.exit(1 if errs or fallas else 0)

if __name__ == '__main__':
    main()
