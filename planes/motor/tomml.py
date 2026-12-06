"""Convierte la notación HTML de fórmulas de las guías (<i>, <sub>, <sup>, <b>, span.fr, '/') a MathML.
convert_box(inner_html) -> (html_nuevo, ok)   para <div class="formula">…</div>
convert_inline(inner_html) -> (html_nuevo, ok) para <td class="fx">…</td>
Devuelve (None, False) si el contenido es una frase y no una fórmula.
Motor: una segunda igualdad baja de línea solo con doble espacio («  =  »); « = » simple queda en la misma línea.
"""
import re, html as H
from html.parser import HTMLParser

GREEK = set('αβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΦΨΩ')
OPS = {'∗':'∗','=':'=','+':'+','−':'−','-':'−','×':'×','·':'·','≈':'≈','≥':'≥','≤':'≤','>':'&gt;','<':'&lt;','⇒':'⇒','⇔':'⇔','∈':'∈',
       '…':'…',',':',',';':';',':':':','%':'%','Σ':'∑','*':'*','|':'|','⟹':'⟹','′':'′','!':'!','→':'→','±':'±','∞':'∞'}
OPEN, CLOSE = '([{', ')]}'

class Node:
    def __init__(s, tag, attrs=None):
        s.tag, s.attrs, s.kids = tag, dict(attrs or []), []
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.root = Node('root'); s.st = [s.root]
    def handle_starttag(s, t, a):
        n = Node(t, a); s.st[-1].kids.append(n)
        if t not in ('br',): s.st.append(n)
    def handle_endtag(s, t):
        for i in range(len(s.st) - 1, 0, -1):
            if s.st[i].tag == t: del s.st[i:]; break
    def handle_data(s, d): s.st[-1].kids.append(d)
def parse(h):
    p = P(); p.feed(h); p.close(); return p.root

NUM = re.compile(r'\d+(?:\.\d{3})*(?:,\d+)?|\d+')
WORD = re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ_̂̄ȳ²³¹⁰⁺⁻'][A-Za-zÁÉÍÓÚÜÑáéíóúüñ_̂̄ȳ²³¹⁰⁺⁻'0-9]*")

def text_tokens(t, italic):
    out = []; i = 0
    while i < len(t):
        c = t[i]
        if c.isspace():
            out.append(('sp',)); i += 1; continue
        m = NUM.match(t, i)
        if m and c.isdigit():
            v = m.group(); i = m.end()
            if i < len(t) and t[i] == '%': v += '%'; i += 1
            out.append(('num', v)); continue
        if c == 'Σ' and italic:  # <i>Σ</i>: la matriz de covarianzas, no la sumatoria
            out.append(('id', 'Σ', False)); i += 1; continue
        if c in GREEK and not (i + 1 < len(t) and (t[i+1].isalpha() and t[i+1] not in GREEK)):
            g = c; i += 1
            while i < len(t) and t[i] in '̂̄': g += t[i]; i += 1
            out.append(('id', g, True)); continue
        if c in OPEN: out.append(('open', c)); i += 1; continue
        if c in CLOSE: out.append(('close', c)); i += 1; continue
        if c == '/': out.append(('op', '/')); i += 1; continue
        if c == '√': out.append(('sqrt',)); i += 1; continue
        if c in OPS: out.append(('op', c)); i += 1; continue
        m = WORD.match(t, i)
        if m:
            w = m.group(); i = m.end()
            if italic and re.fullmatch(r'[a-z][A-Z]', w): out += [('id', w[0], True), ('id', w[1], True)]
            elif italic: out.append(('id', w, True))
            else: out.append(('txt', w))
            continue
        out.append(('txt', c)); i += 1
    return out

def node_tokens(n, italic=False):
    out = []
    for k in n.kids:
        if isinstance(k, str):
            out += text_tokens(k, italic); continue
        t = k.tag
        if t == 'i': out += node_tokens(k, True)
        elif t in ('sub', 'sup'): out.append(('script', t, merge(node_tokens(k, italic))))
        elif t in ('b', 'strong'): out.append(('bold', merge(node_tokens(k, italic))))
        elif t == 'span' and 'fr' in k.attrs.get('class', '').split():
            parts = [x for x in k.kids if not isinstance(x, str)]
            if len(parts) == 2: out.append(('frac', merge(node_tokens(parts[0], italic)), merge(node_tokens(parts[1], italic))))
            else: raise ValueError('fr')
        elif t == 'span' and k.attrs.get('class') in ('eq', 'fn'): pass
        elif t == 'br': out.append(('br',))
        else: out += node_tokens(k, italic)
    return out

def merge(toks):
    """Une palabras de texto seguidas (con espacios) en un solo mtext."""
    out = []
    for t in toks:
        if t[0] == 'txt' and len(out) > 1 and out[-1][0] == 'sp' and out[-2][0] == 'id' and len(out[-2][1]) == 1 and out[-2][1] in GREEK and t[1][:1].islower():
            out.pop(); g = out.pop(); out.append(('txt', g[1] + ' ' + t[1])); continue
        if t[0] == 'txt' and out and (out[-1][0] == 'txt' or (out[-1][0] == 'sp' and len(out) > 1 and out[-2][0] == 'txt')):
            if out[-1][0] == 'sp': out.pop(); prev = out.pop(); out.append(('txt', prev[1] + ' ' + t[1]))
            else: prev = out.pop(); out.append(('txt', prev[1] + t[1]))
        else: out.append(t)
    return out

def esc(s): return H.escape(s, quote=False)
def tok_mml(t):
    k = t[0]
    if k == 'id':
        w = t[1]
        if len(w.replace('̂', '').replace('̄', '')) == 1: return f'<mi>{esc(w)}</mi>'
        return f'<mi mathvariant="italic">{esc(w)}</mi>'
    if k == 'num': return f'<mn>{t[1]}</mn>'
    if k == 'txt': return f'<mtext>{esc(t[1])}</mtext>'
    if k == 'op': return f'<mo>{OPS.get(t[1], esc(t[1]))}</mo>'
    raise ValueError(k)

def strip_sp(toks): return [t for t in toks if t[0] != 'sp']

def build(toks, inscript=False):
    toks = list(toks)
    def group(i):
        items = []
        while i < len(toks):
            t = toks[i]
            if t[0] == 'open':
                inner, i = group(i + 1)
                close = toks[i][1] if i < len(toks) else ''
                items.append(['grp', t[1], inner, close]); i += 1; continue
            if t[0] == 'close': return items, i
            items.append(t); i += 1
        return items, i
    items, _ = group(0)
    return render_seq(items, inscript)

def single_frac(m):
    if not m.startswith('<mfrac>') or not m.endswith('</mfrac>'): return False
    d = 0
    for t in re.finditer(r'</?mfrac>', m):
        d += -1 if t.group().startswith('</') else 1
        if d == 0 and t.end() != len(m): return False
    return True

def is_space(x): return isinstance(x, tuple) and x[0] == 'sp'

def render_item(x, inscript):
    if isinstance(x, list):
        inner = render_seq(x[2], inscript); st = 'true' if '<mfrac' in inner else 'false'
        return f'<mrow><mo stretchy="{st}">' + esc(x[1]) + '</mo>' + inner + (f'<mo stretchy="{st}">' + esc(x[3]) + '</mo>' if x[3] else '') + '</mrow>'
    k = x[0]
    if k == 'frac': return '<mfrac>' + mrow(build(x[1], True)) + mrow(build(x[2], True)) + '</mfrac>'
    if k == 'bold': return '<mrow class="mb">' + build(x[1], inscript) + '</mrow>'
    if k == 'br': return ''
    return tok_mml(x)

def mrow(s): return '<mrow>' + s + '</mrow>'

def render_seq(items, inscript):
    atoms = []
    i = 0
    items = [x for x in items]
    while i < len(items):
        x = items[i]
        if is_space(x): atoms.append({'sp': True}); i += 1; continue
        if isinstance(x, tuple) and x[0] == 'script':
            j = len(atoms) - 1
            while j >= 0 and atoms[j].get('sp'): j -= 1
            base = atoms[j] if j >= 0 else {'m': '<mrow></mrow>', 'kind': 'atom'}
            if base.get('paren'): base['m'] = base.pop('paren')
            sc = mrow(build(x[2], True))
            if base.get('sub') is not None and x[1] == 'sup':
                base['m'] = f'<msubsup>{base["base"]}{base["sub"]}{sc}</msubsup>'; base['sub'] = None
            elif base.get('sup') is not None and x[1] == 'sub':
                base['m'] = f'<msubsup>{base["base"]}{sc}{base["sup"]}</msubsup>'; base['sup'] = None
            elif x[1] == 'sub':
                base['base'] = base['m']; base['sub'] = sc; base['sup'] = None; base['m'] = f'<msub>{base["m"]}{sc}</msub>'
            else:
                base['base'] = base['m']; base['sup'] = sc; base['sub'] = None; base['m'] = f'<msup>{base["m"]}{sc}</msup>'
            base['grp'] = False; base['kind'] = 'atom'
            if j < 0: atoms.append(base)
            i += 1; continue
        if isinstance(x, tuple) and x[0] == 'sqrt':
            atoms.append({'m': None, 'kind': 'sqrt'}); i += 1; continue
        if isinstance(x, list):
            inner = render_seq(x[2], inscript); full = render_item(x, inscript)
            if single_frac(inner) and x[1] in '([' and x[3] in ')]':
                atoms.append({'m': inner, 'paren': full, 'grp': False, 'inner': inner, 'kind': 'atom'})
            else:
                atoms.append({'m': full, 'grp': x[1] in '([' and x[3] in ')]', 'inner': inner, 'kind': 'atom'})
        elif x[0] == 'op' and x[1] == '′' and atoms and atoms[-1].get('kind') == 'atom':
            atoms[-1]['m'] = '<mrow>' + atoms[-1]['m'] + '<mo lspace="0" rspace="0">′</mo></mrow>'; atoms[-1]['grp'] = False; atoms[-1].pop('paren', None)
        elif x[0] == 'op' and x[1] == '*' and atoms and atoms[-1].get('kind') == 'atom':
            items = items[:i] + [('script', 'sup', [('op', '∗')])] + items[i + 1:]; continue
        elif x[0] == 'op':
            atoms.append({'m': render_item(x, inscript), 'kind': 'op', 'op': x[1]})
        else:
            atoms.append({'m': render_item(x, inscript), 'kind': 'atom', 'grp': False, 'txt': x[0] == 'txt', 'multi': x[0] == 'id' and len(x[1].replace('̂','').replace('̄','')) > 1})
        i += 1
    out = []
    k = 0
    while k < len(atoms):
        a = atoms[k]
        if a.get('kind') == 'sqrt':
            n = k + 1
            while n < len(atoms) and atoms[n].get('sp'): n += 1
            if n < len(atoms) and atoms[n].get('kind') == 'atom':
                b = atoms[n]; body = b['inner'] if b.get('grp') else b['m']
                out.append({'m': f'<msqrt>{body}</msqrt>', 'kind': 'atom', 'grp': False}); k = n + 1; continue
            out.append({'m': '<mo>√</mo>', 'kind': 'op', 'op': '√'}); k += 1; continue
        out.append(a); k += 1
    atoms = out
    def is_atom(a): return a.get('kind') == 'atom'
    def is_sum(a): return a.get('kind') == 'op' and a.get('op') == 'Σ'
    if not inscript:
        changed = True
        while changed:
            changed = False
            for k, a in enumerate(atoms):
                if not (a.get('kind') == 'op' and a.get('op') == '/'): continue
                l = k - 1
                while l >= 0 and atoms[l].get('sp'): l -= 1
                if l < 0 or not is_atom(atoms[l]): continue
                l0 = l
                while l0 - 1 >= 0 and is_atom(atoms[l0 - 1]): l0 -= 1
                r = k + 1
                while r < len(atoms) and atoms[r].get('sp'): r += 1
                r0 = r
                p = l0 - 1
                if p >= 0 and atoms[p].get('sp'): p -= 1
                if p >= 0 and is_sum(atoms[p]) and r < len(atoms) and is_sum(atoms[r]): l0 = p
                if r < len(atoms) and is_sum(atoms[r]):
                    r += 1
                    while r < len(atoms) and atoms[r].get('sp'): r += 1
                if r >= len(atoms) or not is_atom(atoms[r]): continue
                r1 = r
                while r1 + 1 < len(atoms) and is_atom(atoms[r1 + 1]): r1 += 1
                def mm(run):
                    run = [x for x in run if not x.get('sp')]
                    if len(run) == 1 and run[0].get('grp'): return run[0]['inner']
                    return ''.join(x['m'] for x in run)
                num = mm(atoms[l0:l + 1]); den = mm(atoms[r0:r1 + 1])
                plain = lambda m: len(re.sub(r'<[^>]+>', '', m))
                if (plain(num) > 30 or plain(den) > 30) and ('<mtext>' in num or '<mtext>' in den):
                    a['op'] = '/ '; continue
                atoms[l0:r1 + 1] = [{'m': f'<mfrac>{mrow(num)}{mrow(den)}</mfrac>', 'kind': 'atom', 'grp': False}]
                changed = True; break
    s = ''
    for n, a in enumerate(atoms):
        if a.get('sp'):
            prev = next((atoms[m] for m in range(n - 1, -1, -1) if not atoms[m].get('sp')), None)
            nxt = next((atoms[m] for m in range(n + 1, len(atoms)) if not atoms[m].get('sp')), None)
            def wordy(x): return x.get('txt') or x.get('multi')
            both = prev and nxt and prev.get('kind') == 'atom' and nxt.get('kind') == 'atom'
            if (both and (wordy(prev) or wordy(nxt))) or (prev and prev.get('kind') == 'op' and prev.get('op') in ';:'):
                if not s.endswith('<mspace width="0.35em"/>'): s += '<mspace width="0.35em"/>'
            continue
        if a.get('kind') == 'op' and a.get('op') in ('+', '−', '-', '×'):
            prev = next((atoms[m] for m in range(n - 1, -1, -1) if not atoms[m].get('sp')), None)
            if prev is not None and prev.get('kind') == 'atom':
                s += '<mspace width="0.2em"/>' + a['m'].replace('<mo>', '<mo form="infix" lspace="0" rspace="0">', 1) + '<mspace width="0.2em"/>'; continue
        s += a['m']
    return s

SEP = re.compile(r'(?: | |\s)+[·](?: | |\s)+|(?: | ){2,}=(?: | ){2,}|(?<![,;⇒⇔])(?: | ){2,}(?![=·,⇒⇔])|,(?: | |\s)*(?: | )(?: | |\s)*(?=con\b)')

def notes(h):
    ns = re.findall(r'<span class="(?:eq|fn)">(.*?)</span>', h, re.S)
    body = re.sub(r'<span class="(?:eq|fn)">.*?</span>', '', h, flags=re.S)
    return body, ns

def is_prose(body):
    txt = re.sub(r'<[^>]+>', '', H.unescape(body))
    if not re.search(r'[=≈≥≤<>⇒×+−/]', txt) and len(txt) > 40: return True
    words = re.findall(r'[a-záéíóúñ]{4,}', txt)
    return len(txt) > 160 and len(words) > 18

def plain_len(toks):
    n = 0
    for t in toks:
        if t[0] in ('id', 'num', 'txt', 'op'): n += len(t[1])
        elif t[0] == 'sp': n += 1
        elif t[0] in ('open', 'close'): n += 1
        elif t[0] == 'script': n += plain_len(t[2]) * 0.6
        elif t[0] == 'frac': n += max(plain_len(t[1]), plain_len(t[2]))
        elif t[0] == 'bold': n += plain_len(t[1])
    return n

def split_top(toks, seps, keep_first):
    d = 0; parts = [[]]; seen = 0
    for t in toks:
        if t[0] == 'open': d += 1
        if t[0] == 'close': d -= 1
        if d == 0 and t[0] == 'op' and t[1] in seps:
            seen += 1
            if t[1] == ';':
                parts.append([]); continue
            if not (keep_first and seen == 1): parts.append([])
        parts[-1].append(t)
    return [p for p in parts if strip_sp(p)]

def pack(chunks, width=58):
    lines = []; cur = []
    for c in chunks:
        if cur and plain_len(cur) + plain_len(c) > width: lines.append(cur); cur = []
        cur = cur + c
    if cur: lines.append(cur)
    return lines

def to_math(body, display):
    toks = merge(node_tokens(parse(body)))
    if not display:
        return '<math displaystyle="true">' + build(toks) + '</math>'
    L = plain_len(toks)
    lines = []
    if L > 75:
        for piece in split_top(toks, ';⇒', False):
            if plain_len(piece) > 62: lines += pack(split_top(piece, '=≈', True))
            else: lines.append(piece)
    else: lines = [toks]
    small = any(plain_len(c) > 60 for c in lines)
    out = ''
    for c in lines:
        sty = ' style="font-size:.86em"' if small else ''
        out += f'<math display="block"{sty}>' + build(c) + '</math>'
    return out

def convert_box(h):
    if '<math' in h: return h, True
    body, ns = notes(h)
    if is_prose(body): return None, False
    parts = [p for p in SEP.split(body) if p.strip()]
    seps = SEP.findall(body)
    lines = []
    for idx, p in enumerate(parts):
        pre = '= ' if idx > 0 and '=' in seps[idx - 1] else ''
        lines.append(to_math(pre + p, True))
    return ''.join(lines) + ''.join(f'<span class="fn">{n}</span>' for n in ns), True

def convert_inline(h):
    if '<math' in h: return h, True
    body, ns = notes(h)
    if is_prose(body): return None, False
    parts = [p for p in SEP.split(body) if p.strip()]
    return '<br>'.join(to_math(p, False) for p in parts) + ''.join(f'<span class="fn">{n}</span>' for n in ns), True
