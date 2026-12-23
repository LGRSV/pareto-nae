"""Usa a página como uma pessoa e confere cada número da tela com a conta em Python.
Uso: python tela.py endereço parte     partes: opcoes1 a 3, faixa1 a 6, combinados1 e 2, sequencias, mapa, mouse, telas, pic1 e 2, excel"""
import io, json, random, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from conta import Conta, TODOS, CAMPOS, CLASSE, CIRC, PIC, COR, num, pct, dec, sem_acento
URL, PARTE = sys.argv[1], sys.argv[2]; RAIZ = Path(__file__).resolve().parent.parent; FOTOS = RAIZ/"fotos"; FOTOS.mkdir(exist_ok=True)
c = Conta(RAIZ/"homolog"); rnd = random.Random(PARTE); feitos = 0; t0 = time.time()
JS = """window.t = {
 id: i => document.getElementById(i), q: s => [...document.querySelectorAll(s)], quadro: () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
 le(linhas = true) { const x = e => e.textContent; return {
   cards: this.q('#cards div').map(d => [...d.children].map(x)), seg: this.q('#seg button').map(b => [b.value, x(b.lastChild), b.getAttribute('aria-pressed') === 'true']),
   faixa: [t.id('faixa').value, t.id('faixa').max, t.id('qtd').value, x(t.id('de')), x(t.id('fpct')), t.id('faixa').disabled], filtros: this.q('.f>button').map(x), leg: this.q('#leg span').map(x),
   tempo: [x(t.id('periodo')), x(t.id('t-texto')), t.q('#anos button').filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.value === 'tudo' ? 'tudo' : +b.value), t.id('prev').checked],
   ...(linhas ? { linhas: this.q('#lista tbody tr').map(r => r.cells.length < 6 ? [x(r)] : [x(r.cells[0]), x(r.cells[1].children[0]), x(r.cells[1].children[1]), x(r.cells[3]), x(r.cells[4]), x(r.cells[5])]), sete: this.q('#lista tbody tr').map(r => [...r.querySelectorAll('.sete i')].map(i => [parseInt(i.style.height), i.classList.contains('on')])), barras: this.q('#lista tbody tr').map(r => [...r.querySelectorAll('.barra i')].map(i => [this.hex(i.style.backgroundColor), parseFloat(i.style.width)])) } : {}) } },
 hex: c => '#' + c.match(/\\d+/g).map(n => (+n).toString(16).padStart(2, '0')).join(''),
 cor: c => t.q('#cor button').find(b => b.value === c).click(),
 poe: n => { const f = t.id('faixa'); f.value = n; f.dispatchEvent(new Event('input', { bubbles: true })); },
 pop: () => t.q('.pop label').map(l => [l.children[1].textContent, l.children[2].textContent, l.children[3].textContent, l.firstChild.checked]),
 filtro(c, vs) { document.querySelector('#f-' + c).click(); const falta = new Set(vs); for (const v of vs) { const i = t.q('.pop input[type=checkbox]').find(i => i.value === v); if (i) { i.click(); falta.delete(v); } } const o = t.pop(); document.querySelector('#f-' + c).click(); return [[...falta], o]; },
 async vista(v, n) { if (v === 'n') { t.poe(n); await t.quadro(); } else t.q('#seg button').find(b => b.value === v).click(); },
 async cena(f, vistas, linhas) { const l = document.querySelector('#limpar'); if (!l.disabled) l.click(); const pops = []; for (const c in f) { const [falta, o] = t.filtro(c, f[c]); if (falta.length) return { falta: [c, falta] }; pops.push(o); }
   const r = []; for (const [v, n] of vistas) { await t.vista(v, n); r.push(t.le(linhas)); } return { r, pops }; },
 mapa: (n, m) => [Array.from({ length: n }, (_, id) => { const s = mapa.getFeatureState({ source: 'al', id }); return [s.cor, s.op]; }), Array.from({ length: m }, (_, id) => { const s = mapa.getFeatureState({ source: 'pt', id }); return [s.cor, s.op, s.r]; })]
}"""
def igual(tem, quer, onde):
    global feitos; feitos += 1
    for k in quer:
        if tem[k] != quer[k]:
            d = next(((a, b) for a, b in zip(tem[k], quer[k]) if a != b), (len(tem[k]), len(quer[k]))); raise AssertionError(f"{onde}: {k} na tela {d[0]} e na conta {d[1]}")
def cenas(g, F, vistas, linhas=True, cor="classe"):
    for f in F:
        x = g.evaluate("([f, v, l]) => t.cena(f, v, l)", [f, vistas, linhas]); assert "r" in x, (f, x)
        for (v, n), r in zip(vistas, x["r"]): igual(r, c.tela(f, v, n, cor, linhas), (f, v, n, cor))
def mapa_igual(g, f, vis, n=10, cor="classe", sel=None):
    global feitos; feitos += 1; (a, pa), (b, pb) = g.evaluate("([n, m]) => t.mapa(n, m)", [len(c.G), len(c.A)]), c.mapa(f, vis, n, cor, sel)
    ruim = [(c.A[i]["al"], k, x, y) for (i, k), x, y in zip(c.G, a, b) if x != y] + [(z["al"], "bolinha", x, y) for z, x, y in zip(c.A, pa, pb) if x != y]; assert not ruim, (f, vis, n, cor, len(ruim), ruim[:3])

def opcoes(g, parte):
    """Cada opção de cada filtro, sozinha, nas três visualizações e com 10 na faixa."""
    F = [{k: [v]} for k in TODOS for v in (c.V[k] if k in CAMPOS else sorted({a[k] for a in c.A}))]; cenas(g, ([{}] + F)[parte::3], [("20", 0), ("80", 0), ("todos", 0), ("n", 10)])
def faixa(g, parte):
    """A faixa de 1 até o fim, de um em um, com filtros: todo número muda junto. Depois, arrastando com o mouse."""
    f = [{"classe": ["T1"]}, {}, {"classe": ["T1", "T2"], "expurgo": ["Sem dia crítico"]}, {"classe": ["T3"], "regional": ["Norte"]}, {"causa": ["MEIO AMBIENTE"], "classe": ["T1"]}, {"polo": ["Palmas"], "recorte": ["MT no Painel TMAE"], "classe": ["T2"]}][parte]
    p = c.pareto(f); N = p["N"]; ant = -1
    for de in range(1, N + 1, 50):
        x = g.evaluate("([f, v]) => t.cena(f, v, false)", [f, [["n", k] for k in range(de, min(de + 50, N + 1))]])["r"]
        for k, r in enumerate(x, de):
            igual(r, c.tela(f, "n", k, linhas=False), (f, k)); v = int(r["cards"][1][1].replace(".", "")); assert v > ant or not p["r"][k - 1]["nae"], ("o NAE não subiu", f, k); ant = v
    print("faixa de 1 a", N, f, "ok"); g.evaluate("([f, v]) => t.cena(f, v, false)", [f, [["n", 1]]]); b = g.locator("#faixa").bounding_box(); y = b["y"] + b["height"] / 2; w = b["width"] - 20; ts, vistos, refez = [], set(), 0
    g.wait_for_timeout(2500); g.evaluate("() => { window.refeitos = 0; mapa.on('sourcedata', e => { if (e.sourceId === 'al' && e.tile && e.sourceDataType !== 'metadata') refeitos++; }); }")
    g.mouse.move(b["x"] + 10, y); g.mouse.down()
    for k in range(1, 41):
        g.evaluate("() => { requestAnimationFrame(() => { window.t1 = performance.now(); }); }"); g.mouse.move(b["x"] + 10 + w * k / 40, y); r = g.evaluate("async () => { await t.quadro(); return t.le(false); }"); n = int(r["faixa"][0]); vistos.add(n)
        igual(r, c.tela(f, "n", n, linhas=False), ("arrastando", n)); mapa_igual(g, f, "n", n)
    g.mouse.up(); assert len(vistos) > 30, vistos; print("arrastou com o mouse:", len(vistos), "posições, números e mapa certos em cada uma")
    ms = g.evaluate("""async () => { const m = []; for (let n = 5; n <= 325; n += 20) { let a, b; const fim = new Promise(r => { requestAnimationFrame(() => { a = performance.now(); }); t.poe(n); requestAnimationFrame(() => { b = performance.now(); r(); }); }); await fim; m.push(b - a); } return m.sort((x, y) => x - y); }""")
    print(f"tempo para refazer a tela a cada passo: metade abaixo de {ms[len(ms) // 2]:.0f} ms, pior {ms[-1]:.0f} ms | pedaços do mapa refeitos: {g.evaluate('refeitos')}"); assert ms[len(ms) // 2] < 120, ms; assert g.evaluate("refeitos") == 0
def combinados(g, parte):
    """Filtros misturados ao acaso, com qualquer visualização; confere também os números dentro dos filtros."""
    for _ in range(130):
        f = c.sorteia(rnd); v = [(rnd.choice(("20", "80", "todos")), 0), ("n", rnd.randint(1, 328)), ("n", rnd.randint(1, 40))]; cenas(g, [f], v)
        for k in rnd.sample(TODOS, 2):
            o = g.evaluate("c => { document.querySelector('#f-' + c).click(); const o = t.pop(); document.querySelector('#f-' + c).click(); return o; }", k); p = c.pareto(f); q = c.quantos(p, *v[-1]); quer = c.opcoes(f, k, [z["i"] for z in p["r"][:q]])
            assert o == quer, (f, v[-1], k, [z for z in zip(o, quer) if z[0] != z[1]][:3]); mapa_igual(g, f, *v[-1])

def sequencias(g):
    """O que uma pessoa faz em seguida: a tela tem de acompanhar e voltar ao que era."""
    diz = lambda t: print("ok", t); ve = lambda f, v, n=10, onde="": igual(g.evaluate("async () => { await t.quadro(); return t.le(); }"), c.tela(f, v, n), onde or (f, v, n))
    def marca(k, v): g.click("#f-" + k); g.locator(".pop label", has=g.locator(f'input[value="{v}"]')).click(); g.keyboard.press("Escape")
    ve({}, "80", onde="abertura"); diz("abre em 80% NAE")
    g.fill("#qtd", "151"); marca("polo", "Palmas"); ve({"polo": ["Palmas"]}, "n", 151); g.click("#limpar"); ve({}, "n", 151); diz("filtrou e limpou: a quantidade escolhida volta")
    for n in (66, 151, 328, 100): g.fill("#qtd", str(n)); ve({}, "n", n)
    diz("faixa em 66, 151 e 328 acende 20% AL, 80% NAE e Todos")
    g.fill("#qtd", "500"); ve_caixa = lambda: g.input_value("#qtd"); g.evaluate("t.quadro()"); assert g.input_value("#faixa") == "328"; g.locator("h1").click(); g.locator("#qtd").blur(); assert ve_caixa() == "328"
    g.fill("#qtd", ""); g.evaluate("t.quadro()"); g.locator("#qtd").blur(); assert ve_caixa() == "328"; g.fill("#qtd", "0"); g.evaluate("t.quadro()"); g.locator("#qtd").blur(); assert ve_caixa() == "328"; ve({}, "n", 328); diz("caixa com 500, vazia e zero")
    g.locator("#faixa").focus(); g.keyboard.press("Home"); ve({}, "n", 1); [g.keyboard.press("ArrowRight") for _ in range(9)]; ve({}, "n", 10); g.keyboard.press("End"); ve({}, "n", 328); diz("faixa pelo teclado")
    # filtro aberto: marcar várias opções seguidas, com os números de dentro acompanhando
    g.fill("#qtd", "40"); f = {}
    for k in ("classe", "causa", "polo", "subcausa", "recorte"):
        g.click("#f-" + k); f[k] = []
        for v in [z[0] for z in c.opcoes(f, k, ())][:3]:
            g.locator(".pop label", has=g.locator(f'input[value="{v}"]')).click(); f[k].append(v); p = c.pareto(f); nl = [z["i"] for z in p["r"][:c.quantos(p, "n", 40)]]; assert g.evaluate("t.pop()") == c.opcoes(f, k, nl), (k, v)
            ve(f, "n", 40)
        if k != "recorte": g.locator(".pop label", has=g.locator(f'input[value="{f[k][-1]}"]')).click(); f[k].pop()
        g.keyboard.press("Escape"); assert not g.locator(".pop").count()
    g.click("#limpar"); ve({}, "n", 40); diz("filtro aberto: números de dentro mudam a cada marca")
    g.click("#f-subcausa"); g.fill("#q-subcausa", "conexao"); vis = g.locator(".pop label:visible").count(); assert vis == sum("conexao" in sem_acento(v) for v in c.V["subcausa"]), vis; g.keyboard.press("Escape"); diz("busca no filtro sem acento")
    # alimentador escolhido: o quadro dele acompanha filtro e faixa
    def ficha(f, i):
        p = c.pareto(f); z = next(z for z in p["r"] if z["i"] == i); quer = [f"{z['pos']}º de {p['N']}", num(z["nae"]), pct(z["nae"], p["T"]), pct(z["ac"], p["T"]), dec(z["dec"]), dec(z["fec"])]; tem = g.locator("#det dd").all_inner_texts(); assert tem == quer, (f, tem, quer)
        assert g.locator("#det .cl b").all_inner_texts() == [num(z[k]) for k in [*CLASSE, "P", "I", "C", *(["X"] if z["X"] else [])]]
    g.click('#seg [value="80"]'); g.locator("#lista tbody tr").nth(2).click(); i = c.pareto({})["r"][2]["i"]; ficha({}, i); mapa_igual(g, {}, "80", sel=i); marca("classe", "T1"); ficha({"classe": ["T1"]}, i); mapa_igual(g, {"classe": ["T1"]}, "80", sel=i)
    g.fill("#qtd", "2"); g.evaluate("t.quadro()"); ficha({"classe": ["T1"]}, i); mapa_igual(g, {"classe": ["T1"]}, "n", 2, sel=i); outra = next(r for r in ("Norte", "Sul", "Centro") if r != c.A[i]["regional"]); marca("regional", outra); assert g.locator("#det").is_hidden(); g.click("#limpar"); diz("quadro do alimentador acompanha filtro e faixa, e fecha quando ele sai do filtro")
    g.locator("#lista tbody tr").nth(0).click(); assert g.locator("#det").is_visible(); g.keyboard.press("Escape"); assert g.locator("#det").is_hidden(); g.locator("#lista tbody tr").nth(0).click(); g.click("#fecha"); assert g.locator("#det").is_hidden(); mapa_igual(g, {}, "n", 2); diz("fecha com Esc e com o x")
    g.fill("#qtd", "10"); g.fill("#busca", "paraiso"); g.evaluate("t.quadro()"); t = g.locator("#lista tbody tr"); quer = [z for z in c.pareto({})["r"] if "paraíso" in f"{c.A[z['i']]['se']} {c.A[z['i']]['municipio']}".lower()]; assert t.count() == len(quer) and g.locator("#lista tbody tr.fora").count() == sum(z["pos"] > 10 for z in quer), t.count()
    g.fill("#busca", "zzz"); assert "Nenhum alimentador" in g.inner_text("#lista tbody"); g.fill("#busca", ""); ve({}, "n", 10); diz("busca acha também quem está fora da lista")
    # filtro que zera tudo: polo sem a causa escolhida
    a, b, x = next((a, b, x) for x in c.V["causa"] for a in sorted({z["polo"] for z in c.A}) for b in sorted({z["polo"] for z in c.A}) if not c.pareto({"polo": [a], "causa": [x]})["T"] and c.pareto({"polo": [b], "causa": [x]})["T"])
    marca("polo", a); marca("polo", b); marca("causa", x); marca("polo", b)
    for v in ("80", "todos", "20"): g.click(f'#seg [value="{v}"]'); ve({"polo": [a], "causa": [x]}, v) if v == "80" else igual(g.evaluate("t.le(false)"), c.tela({"polo": [a], "causa": [x]}, v, linhas=False), "zerado")
    g.click("#limpar"); ve({}, "20"); diz(f"filtro sem nenhum NAE ({a} e {x}) e volta")

def mapa_(g):
    """O mapa: cor de cada trecho e bolinha em cenários variados."""
    F = [{}, {"classe": ["T1"]}, {"classe": ["T2"]}, {"classe": ["T1", "T3"]}, {"regional": ["Norte"]}, {"causa": ["MEIO AMBIENTE"], "classe": ["T1"]}] + [c.sorteia(rnd) for _ in range(24)]
    for f in F:
        for v, n in (("20", 0), ("80", 0), ("todos", 0), ("n", 7)):
            g.evaluate("([f, v]) => t.cena(f, v, false)", [f, [[v, n]]])
            for cor in ("classe", "pareto", "pic"): g.evaluate("c => t.cor(c)", cor); mapa_igual(g, f, v, n, cor); assert g.evaluate("t.le(false).leg") == c.tela(f, v, n, cor, False)["leg"]
    print("trechos e bolinhas certos em", len(F) * 12, "cenários")
def mouse(g):
    """Cor de verdade na imagem, satélite, zoom na área filtrada, roda do mouse e clique."""
    g.evaluate("t.cena({}, [['todos', 0]], false)"); sat = []; g.on("response", lambda r: "arcgisonline" in r.url and sat.append(r.status))
    def cores(nome, quer, nao=()):
        g.wait_for_timeout(2500); im = Image.open(io.BytesIO(g.locator("#mapa").screenshot())).convert("RGB"); W, H = im.size; px = im.crop((30, 0, W - 60, H - 110)).getcolors(10**7); rgb = lambda h: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5))
        q = {k: sum(n for n, x in px if all(abs(a - b) < 26 for a, b in zip(x, rgb(h)))) for k, h in {**CLASSE, "top": COR["a"], "demais": COR["c"]}.items()}; print("cores", nome, q); g.screenshot(path=FOTOS/f"mapa_{nome}.png")
        assert all(q[k] > 250 for k in quer) and all(q[k] < 60 for k in nao), (nome, q)
    g.click('#base [value="nada"]'); g.click('#cor [value="classe"]'); cores("classe", ("T1", "T2", "T3"), ("top",)); g.evaluate("t.cena({classe: ['T1']}, [['todos', 0]], false)"); cores("so_T1", ("T1",), ("T2", "T3", "top")); g.evaluate("t.cena({classe: ['T1']}, [['n', 15]], false)"); cores("T1_15_maiores", ("T1",), ("T2", "T3", "top"))
    g.evaluate("t.cena({}, [['todos', 0]], false)"); g.click('#cor [value="pareto"]'); cores("pareto", ("top", "T3", "demais"), ("T1", "T2")); g.click('#seg [value="20"]'); cores("pareto_20", ("top",), ("T1", "T2", "T3")); g.click('#cor [value="classe"]')
    for b in ("rua", "sat"): sat.clear(); g.click(f'#base [value="{b}"]'); g.wait_for_timeout(3500); g.screenshot(path=FOTOS/f"mapa_{b}.png"); print("fundo", b, len(sat), "imagens", set(sat)); assert set(sat) <= {200} and (sat or b == "sat")
    # regional e polo levam o mapa até a área; limpar volta ao estado
    para = lambda: (g.wait_for_timeout(300), g.wait_for_function("() => !mapa.isMoving()", timeout=30000), g.wait_for_timeout(200)); para(); z0 = g.evaluate("mapa.getZoom()"); geo = json.loads((RAIZ/"homolog/geometria.json").read_text(encoding="utf-8"))
    for f in ({"polo": ["Palmas"]}, {"regional": ["Norte"]}, {"polo": ["Dianópolis"], "classe": ["T1"]}):
        g.evaluate("f => t.cena(f, [['80', 0]], false)", f); para(); P = [q for i, _, L in geo if c.dentro(f, c.A[i]) for l in L for q in l]; r = g.evaluate("(() => { const b = mapa.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth(), mapa.getZoom()]; })()")
        cx = [min(q[0] for q in P), min(q[1] for q in P), max(q[0] for q in P), max(q[1] for q in P)]; assert r[0] <= cx[0] and r[1] <= cx[1] and r[2] >= cx[2] and r[3] >= cx[3] and r[4] > z0 + .3, (f, cx, r, z0); g.screenshot(path=FOTOS/f"mapa_{list(f.values())[0][0]}.png")
    g.evaluate("t.cena({}, [['todos', 0]], false)"); para(); assert abs(g.evaluate("mapa.getZoom()") - z0) < .05; print("zoom vai até a área filtrada e volta")
    # roda do mouse com o Windows em 1 linha por giro (33 px, 120 por dente): cada giro anda um nível
    b = g.locator("#mapa").bounding_box(); X, Y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2; z = g.evaluate("mapa.getZoom()")
    for s, alvo in ((1, z + 1), (1, z + 2), (-1, z + 1)):
        ant = g.evaluate("([x, y]) => { const r = mapa.getCanvas().getBoundingClientRect(), p = mapa.unproject([x - r.left, y - r.top]); return [p.lng, p.lat]; }", [X, Y]); g.evaluate("([x, y, s]) => mapa.getCanvas().dispatchEvent(new WheelEvent('wheel', { deltaY: -33.33 * s, wheelDeltaY: 120 * s, clientX: x, clientY: y, bubbles: true, cancelable: true }))", [X, Y, s])
        g.wait_for_function("z => Math.abs(mapa.getZoom() - z) < .005 && !mapa.isMoving()", arg=alvo, timeout=15000); d = g.evaluate("([x, y]) => { const r = mapa.getCanvas().getBoundingClientRect(), p = mapa.unproject([x - r.left, y - r.top]); return [p.lng, p.lat]; }", [X, Y]); assert abs(d[0] - ant[0]) + abs(d[1] - ant[1]) < .01, (ant, d)
    print("roda do mouse: um giro, um nível, com o ponto parado")
    # clique no traçado abre o alimentador que está ali; clique fora fecha
    g.evaluate("t.cena({}, [['n', 5]], false)"); i = c.pareto({})["r"][0]["i"]; g.locator("#lista tbody tr").nth(0).click(); para(); g.wait_for_timeout(1500); g.screenshot(path=FOTOS/"mapa_escolhido.png"); g.keyboard.press("Escape")
    pt = g.evaluate("""async i => { const geo = await (await fetch('geometria.json')).json(), r = mapa.getCanvas().getBoundingClientRect(); for (const g of geo) if (g[0] === i && g[1] === 'T1') for (const l of g[2]) for (const q of l) { const p = mapa.project(q); if (p.x > 380 && p.x < r.width - 80 && p.y > 60 && p.y < r.height - 130) return [p.x + r.left, p.y + r.top]; } }""", i)
    g.mouse.move(*pt); g.wait_for_timeout(1200); assert g.locator(".maplibregl-popup").count() == 1; g.mouse.click(*pt); g.wait_for_timeout(600); assert g.locator("#det h2").inner_text() == c.A[i]["al"], g.locator("#det h2").inner_text(); print("passar o mouse mostra o balão e o clique abre", c.A[i]["al"])

def pic(g, parte):
    """Visão PIC: cartões, legenda, barrinhas da lista, mapa, filtro e quadro do alimentador, com filtros e com a faixa."""
    g.evaluate("t.cor('pic')"); nomes = list(PIC.values())
    if parte == 0:
        F = [{}] + [{"pic": [n]} for n in nomes] + [{"pic": ["Influência", "Controle"]}, {"pic": ["Influência"], "classe": ["T1"]}, {"pic": ["Preocupação"], "regional": ["Norte"]}, {"causa": ["MEIO AMBIENTE"]}, {"expurgo": ["Sem dia crítico"], "pic": ["Controle"]}] + [c.sorteia(rnd) for _ in range(40)]
        for f in F:
            v = [("20", 0), ("80", 0), ("todos", 0), ("n", rnd.randint(1, 60))]; cenas(g, [f], v, cor="pic"); mapa_igual(g, f, *v[-1], cor="pic"); p = c.pareto(f); q = c.quantos(p, *v[-1])
            for k in ("pic", "subcausa"): o = g.evaluate("c => { document.querySelector('#f-' + c).click(); const o = t.pop(); document.querySelector('#f-' + c).click(); return o; }", k); quer = c.opcoes(f, k, [z["i"] for z in p["r"][:q]]); assert o == quer, (f, k, [z for z in zip(o, quer) if z[0] != z[1]][:3])
        print("visão PIC certa em", len(F) * 4, "cenários")
    else:
        for f in ({}, {"pic": ["Influência"]}):
            N = c.pareto(f)["N"]
            for de in range(1, N + 1, 50):
                x = g.evaluate("([f, v]) => t.cena(f, v, false)", [f, [["n", k] for k in range(de, min(de + 50, N + 1))]])["r"]
                for k, r in enumerate(x, de): igual(r, c.tela(f, "n", k, "pic", False), (f, k, "pic"))
        print("faixa de 1 a", N, "na visão PIC ok")
        for f in ({}, {"pic": ["Influência"]}, {"classe": ["T1"], "pic": ["Controle", "Influência"]}):
            g.evaluate("([f, v]) => t.cena(f, v, false)", [f, [["80", 0]]])
            for j in (0, 3, 9):
                z = c.pareto(f)["r"][j]; g.locator("#lista tbody tr").nth(j).click(); assert g.locator("#det .cl b").all_inner_texts() == [num(z[k]) for k in [*CLASSE, "P", "I", "C", *(["X"] if z["X"] else [])]], (f, z["al"])
                m = c.mascara(f) & (c.al == z["i"]); s = {}
                for a, b, n in zip(c.col["pic"][m], c.col["subcausa"][m], c.w["nae"][m]): s["PICX"[a], c.V["subcausa"][b]] = s.get(("PICX"[a], c.V["subcausa"][b]), 0) + int(n)
                tem = g.evaluate("t.q('.cau span:nth-child(odd)').map(e => [t.hex(e.firstChild.style.backgroundColor), e.textContent, e.nextElementSibling.textContent])"); assert [int(x[2].replace(".", "")) for x in tem] == sorted(s.values(), reverse=True)[:5] and all(num(s[next(k for k in CIRC if CIRC[k] == h), t]) == n for h, t, n in tem), (f, z["al"], tem); mapa_igual(g, f, "80", cor="pic", sel=z["i"]); g.keyboard.press("Escape")
        print("quadro do alimentador na visão PIC ok"); g.evaluate("t.cor('classe')"); cenas(g, [{}], [("80", 0)])

def excel(g):
    """Baixa o Excel como a pessoa baixa e confere cada aba com a conta."""
    import openpyxl, zipfile; from xml.dom import minidom; global feitos
    for f, v, n in (({}, "80", 0), ({}, "n", 10), ({"classe": ["T1"]}, "n", 151), ({}, "todos", 0), ({"pic": ["Influência"], "polo": ["Palmas"]}, "todos", 0), ({"regional": ["Norte", "Sul"], "causa": ["MEIO AMBIENTE"], "expurgo": ["Sem dia crítico"]}, "20", 0), ({"causa": ["CORTE INDEVIDO"]}, "n", 3)):
        g.evaluate("([f, v]) => t.cena(f, v, false)", [f, [[v, n]]]); t1 = time.time()
        with g.expect_download(timeout=60000) as d: g.click("#xls")
        d = d.value; arq = FOTOS/f"excel_{len(f)}_{v}_{n}.xlsx"; d.save_as(arq); p = c.pareto(f); q = c.quantos(p, v, n); L = p["r"][:q]; S = c.soma(L); com = [z for z in L if z["nae"]]; assert f"{q} maiores" in d.suggested_filename and d.suggested_filename.endswith(".xlsx"), d.suggested_filename
        z = zipfile.ZipFile(arq); [minidom.parseString(z.read(k)) for k in z.namelist() if z.getinfo(k).file_size < 3e5]; b = openpyxl.load_workbook(arq, data_only=True); assert b.sheetnames == ["Pareto", "Causas", "Linha do tempo", "Alimentadores", "Trechos T1 e T2", "Trechos T3", "Base"]
        perto = lambda a, b: abs((a or 0) - b) < 1e-9; W = [list(r) for r in b["Pareto"].iter_rows(min_row=14, max_col=13, values_only=True)]; ac = 0; assert len(W) == len(com) + 2 and W[0][:2] == [len(com), S["nae"]] and all(perto(a, S[k]) for a, k in zip(W[0][4:], ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec"))), (f, W[0])
        for r, x in zip(W[2:], com): ac += x["nae"]; assert r[0] == x["al"] and all(perto(a, e) for a, e in zip(r[1:], (x["nae"], x["nae"] / S["nae"], ac / S["nae"], *[x[k] for k in ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec")]))), (f, r, x)
        A = [list(r) for r in b["Alimentadores"].iter_rows(min_row=2, max_col=18, values_only=True)]; assert len(A) == q + 1 and A[-1][0] == "Total" and A[-1][1] == q and A[-1][6] == S["nae"] and perto(A[-1][7], S["nae"] / p["T"])
        for r, x in zip(A, L): a = c.A[x["i"]]; assert r[:7] == [x["pos"], x["al"], a["se"], a["municipio"], a["regional"], a["polo"], x["nae"]] and perto(r[7], x["nae"] / p["T"]) and perto(r[8], x["ac"] / p["T"]) and all(perto(m, x[k]) for m, k in zip(r[9:], ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec"))), (f, r)
        import numpy as np; B = [list(r) for r in b["Base"].iter_rows(min_row=2, max_col=23, values_only=True)]; na = {x["i"] for x in L}; m = c.mascara(f) & np.isin(c.al, list(na)); grupos = len(set(zip(c.mes[m], c.al[m], c.col["classe"][m], c.col["causa"][m], c.col["subcausa"][m], c.col["recorte"][m], c.col["expurgo"][m])))
        assert len(B) == grupos and sum(r[13] for r in B) == S["nae"] and perto(sum(r[14] or 0 for r in B), S["dec"]) and sum(r[20] or 0 for r in B) == S["I"] and all(r[16:19].count(None) == 2 and r[19:23].count(None) == 3 for r in B) and {r[0] for r in B} == {2026} and all(r[1][:2].isdigit() for r in B), (f, len(B), grupos)
        Tm = [list(r) for r in b["Linha do tempo"].iter_rows(min_row=14, max_col=13, values_only=True)]; assert Tm[0][2] == S["nae"] == sum(r[2] for r in Tm[2:]) and len(Tm) - 2 == len({r[1] for r in B}), (f, Tm[:3])
        g2 = c.segundo(f, [x["i"] for x in L])
        for aba, gg in zip(("Trechos T1 e T2", "Trechos T3"), g2): R = [list(r) for r in b[aba].iter_rows(min_row=2, max_col=12, values_only=True)]; assert (len(R) == len(gg["r"]) + 1 or not gg["r"] and len(R) == 2) and R[-1][0] == "Total" and (not gg["r"] or R[-1][7] == gg["T"] and [r[2] for r in R[:-1][:30]] == [z["nome"] for z in gg["r"][:30]] and [r[7] for r in R[:-1]] == [z["nae"] for z in gg["r"]]), (f, aba, R[:2], len(R), len(gg["r"]))
        D = [list(r) for r in b["Causas"].iter_rows(min_row=14, max_col=7, values_only=True)]; assert D[0][3] == S["nae"] == sum(r[3] for r in D[2:]) and len(D) - 2 == len({tuple(r[8:11]) for r in B}) and len({tuple(r[:3]) for r in D[2:]}) == len(D) - 2; txt = b["Pareto"]["A2"].value, b["Pareto"]["A3"].value; assert f"{num(q)} de {num(p['N'])} alimentadores" in txt[0] and f"{num(S['nae'])} de {num(p['T'])} NAE, {pct(S['nae'], p['T'])}" in txt[0] and all(o in txt[1] for k in f for o in f[k]), txt
        assert g.inner_text("#xls").replace("\n", "") in ("Excel", "Baixar Excel") and g.is_enabled("#xls"); feitos += 1; print(d.suggested_filename, "|", arq.stat().st_size // 1024, "KB em", f"{time.time() - t1:.1f} s |", txt[0])

def telas(g):
    """Do computador ao celular: nada cortado, nada por cima do outro, sem rolagem para o lado."""
    for w, h in ((1600, 730), (1344, 650), (1184, 565), (1000, 700), (720, 900), (390, 844), (360, 740)):
        g.set_viewport_size(dict(width=w, height=h)); g.evaluate("t.cena({classe: ['T1'], causa: ['MEIO AMBIENTE']}, [['n', 40]], false)"); g.locator("#lista tbody tr").nth(0).click(); g.wait_for_timeout(3000)
        r = g.evaluate("""() => { const R = s => document.querySelector(s).getBoundingClientRect(), bate = (a, b) => { a = R(a); b = R(b); return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
          return { lado: document.documentElement.scrollWidth - innerWidth, cortado: t.q('#cards b,#cards small,#cards span,#seg button,#cor button,#base button,#qt label,#de,#fpct,#leg span,th,#limpar,#xls').filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent), cima: [bate('#det', '#ctl'), bate('header', 'main'), bate('main', 'aside')], mapa: Math.round(R('#mapa').height), topo: Math.round(R('header').height) }; }""")
        g.evaluate("t.cor('pic')"); g.wait_for_timeout(300); k = g.evaluate("[document.documentElement.scrollWidth - innerWidth, ...t.q('#cards b,#cards small,#cards span,#cor button,#leg span,#det .cl span').filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent)]"); assert k == [min(k[0], 0)], (w, "PIC", k); g.evaluate("scrollTo(0, 0)"); g.screenshot(path=FOTOS/f"pic_{w}.png", full_page=w < 821); g.evaluate("t.cor('classe')"); g.wait_for_timeout(200)
        print(w, r); g.evaluate("scrollTo(0, 0)"); g.wait_for_timeout(200); g.screenshot(path=FOTOS/f"tela_{w}.png", full_page=w < 821); assert r["lado"] <= 0 and not r["cortado"] and not any(r["cima"]), (w, r)
        g.click("#f-subcausa"); k = g.evaluate("(() => { const r = document.querySelector('.pop').getBoundingClientRect(); return [r.left, r.right - innerWidth]; })()"); assert k[0] >= 0 and k[1] <= 0, (w, k); w in (1184, 390) and g.screenshot(path=FOTOS/f"tela_{w}_filtro.png"); g.keyboard.press("Escape"); g.keyboard.press("Escape"); global feitos; feitos += 1

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); leve = PARTE.startswith(("opcoes", "combinados", "sequencias", "faixa", "mapa", "pic", "excel")); g = b.new_page(viewport=dict(width=1200, height=560) if leve else dict(width=1600, height=760)); erros = []
    g.on("console", lambda m: m.type == "error" and erros.append(m.text)); g.on("pageerror", lambda e: erros.append(str(e))); g.set_default_timeout(20000)
    if leve: v = io.BytesIO(); Image.new("RGBA", (1, 1)).save(v, "PNG"); g.route("https://server.arcgisonline.com/**", lambda r: r.fulfill(status=200, content_type="image/png", body=v.getvalue(), headers={"Access-Control-Allow-Origin": "*"}))      # número não precisa de satélite
    g.goto(URL); g.wait_for_selector("#aviso", state="hidden", timeout=60000); g.evaluate(JS); leve and g.click('#base [value="nada"]')
    try: {"opcoes": opcoes, "faixa": faixa, "combinados": combinados, "pic": pic}[PARTE[:-1]](g, int(PARTE[-1]) - 1) if PARTE[-1].isdigit() else dict(sequencias=sequencias, mapa=mapa_, mouse=mouse, telas=telas, excel=excel)[PARTE](g)
    except Exception: g.screenshot(path=FOTOS/f"erro_{PARTE}.png"); print("erros do navegador:", erros[:5]); raise
    assert not erros, erros[:5]; print(f"{PARTE}: {feitos} conferências certas, {time.time() - t0:.0f} s"); b.close()
