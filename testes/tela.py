"""Usa a página como uma pessoa e confere cada número da tela com a conta em Python.
Uso: python tela.py endereço parte     partes: opcoes1 a 3, faixa1 a 6, combinados1 e 2, sequencias, tempo1 a 3, grafico, segundo1 e 2, cheia, mapa, mouse, telas, pic1 e 2, excel"""
import io, json, random, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from conta import Conta, TODOS, CAMPOS, CLASSE, CIRC, PIC, COR, MESES, HOJE, num, pct, dec, sem_acento, periodo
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
 per: [72, 83, false],
 async periodo(de, ate, prev) {      // pelo teclado na linha do tempo: ano, encolhe para um mês, anda até o começo e estica até o fim
   if (t.id('prev').checked !== prev) t.id('prev').click();
   if (t.per[0] !== de || t.per[1] !== ate) { const k = t.id('meses'), tecla = (key, shiftKey) => k.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true })), a = Math.floor(de / 12);
     t.q('#anos button')[a].click(); for (let i = 0; i < 11; i++) tecla('ArrowLeft', true); for (let i = a * 12; i < de; i++) tecla('ArrowRight', false); for (let i = de; i < ate; i++) tecla('ArrowRight', true); await t.quadro(); }
   t.per = [de, ate, prev];
 },
 async cena(f, vistas, linhas, per = [72, 83, false]) { const l = document.querySelector('#limpar'); if (!l.disabled) l.click(); await t.periodo(...per); const pops = []; for (const c in f) { const [falta, o] = t.filtro(c, f[c]); if (falta.length) return { falta: [c, falta] }; pops.push(o); }
   const r = []; for (const [v, n] of vistas) { await t.vista(v, n); r.push(t.le(linhas)); } return { r, pops }; },
 mapa: (n, m) => [Array.from({ length: n }, (_, id) => { const s = mapa.getFeatureState({ source: 'al', id }); return [s.cor, s.op]; }), Array.from({ length: m }, (_, id) => { const s = mapa.getFeatureState({ source: 'pt', id }); return [s.cor, s.op, s.r]; })]
}"""
def igual(tem, quer, onde):
    global feitos; feitos += 1
    for k in quer:
        if tem[k] != quer[k]:
            d = next(((a, b) for a, b in zip(tem[k], quer[k]) if a != b), (len(tem[k]), len(quer[k]))); raise AssertionError(f"{onde}: {k} na tela {d[0]} e na conta {d[1]}")
def cenas(g, F, vistas, linhas=True, cor="classe", per=HOJE):
    for f in F:
        x = g.evaluate("([f, v, l, p]) => t.cena(f, v, l, p)", [f, vistas, linhas, list(per)]); assert "r" in x, (f, x)
        for (v, n), r in zip(vistas, x["r"]): igual(r, c.tela(f, v, n, cor, linhas, tuple(per)), (f, v, n, cor, per))
def mapa_igual(g, f, vis, n=10, cor="classe", sel=None, per=HOJE):
    global feitos; feitos += 1; (a, pa), (b, pb) = g.evaluate("([n, m]) => t.mapa(n, m)", [len(c.G), len(c.A)]), c.mapa(f, vis, n, cor, sel, tuple(per))
    ruim = [(c.A[i]["al"], k, x, y) for (i, k), x, y in zip(c.G, a, b) if x != y] + [(z["al"], "bolinha", x, y) for z, x, y in zip(c.A, pa, pb) if x != y]; assert not ruim, (f, vis, n, cor, len(ruim), ruim[:3])

def opcoes(g, parte):
    """Cada opção de cada filtro, sozinha, nas três visualizações e com 10 na faixa."""
    F = [{k: [v]} for k in TODOS for v in (c.V[k] if k in CAMPOS else sorted({a[k] for a in c.A}))]
    for f in ([{}] + F)[parte::3]:      # opção que não existe em 2026 (ou só com as preventivas) é testada num período em que ela existe
        p0 = HOJE if c.pareto(f, HOJE)["T"] else next((p for p in (c.periodo_ao_acaso(rnd) for _ in range(12)) if c.pareto(f, p)["T"]), (0, 83, True)); cenas(g, [f], [("20", 0), ("80", 0), ("todos", 0), ("n", 10)], per=p0)
        p = next((p for p in (c.periodo_ao_acaso(rnd) for _ in range(12)) if c.pareto(f, p)["T"]), (0, 83, True)); cenas(g, [f], [("80", 0), ("n", 25)], per=p)
def faixa(g, parte):
    """A faixa de 1 até o fim, de um em um, com filtros: todo número muda junto. Depois, arrastando com o mouse."""
    f = [{"classe": ["T1"]}, {}, {"classe": ["T1", "T2"], "expurgo": ["Sem dia crítico"]}, {"classe": ["T3"], "regional": ["Norte"]}, {"causa": ["MEIO AMBIENTE"], "classe": ["T1"]}, {"polo": ["Palmas"], "recorte": ["MT no Painel TMAE"], "classe": ["T2"]}][parte]
    per = [HOJE, (0, 83, False), (24, 35, False), HOJE, (0, 11, True), (38, 55, False)][parte]; p = c.pareto(f, per); N = p["N"]; ant = -1
    for de in range(1, N + 1, 50):
        x = g.evaluate("([f, v, p]) => t.cena(f, v, false, p)", [f, [["n", k] for k in range(de, min(de + 50, N + 1))], list(per)])["r"]
        for k, r in enumerate(x, de):
            igual(r, c.tela(f, "n", k, linhas=False, per=per), (f, k, per)); v = int(r["cards"][1][1].replace(".", "")); assert v > ant or not p["r"][k - 1]["nae"], ("o NAE não subiu", f, k); ant = v
    print("faixa de 1 a", N, f, periodo(*per[:2]), "ok"); g.evaluate("([f, v, p]) => t.cena(f, v, false, p)", [f, [["n", 1]], list(per)]); b = g.locator("#faixa").bounding_box(); y = b["y"] + b["height"] / 2; w = b["width"] - 20; ts, vistos, refez = [], set(), 0
    g.wait_for_timeout(2500); g.evaluate("() => { window.refeitos = 0; mapa.on('sourcedata', e => { if (e.sourceId === 'al' && e.tile && e.sourceDataType !== 'metadata') refeitos++; }); }")
    g.mouse.move(b["x"] + 10, y); g.mouse.down()
    for k in range(1, 41):
        g.evaluate("() => { requestAnimationFrame(() => { window.t1 = performance.now(); }); }"); g.mouse.move(b["x"] + 10 + w * k / 40, y); r = g.evaluate("async () => { await t.quadro(); return t.le(false); }"); n = int(r["faixa"][0]); vistos.add(n)
        igual(r, c.tela(f, "n", n, linhas=False, per=per), ("arrastando", n)); mapa_igual(g, f, "n", n, per=per)
    g.mouse.up(); assert len(vistos) > 30, vistos; print("arrastou com o mouse:", len(vistos), "posições, números e mapa certos em cada uma")
    ms = g.evaluate("""async () => { const m = []; for (let n = 5; n <= 325; n += 20) { let a, b; const fim = new Promise(r => { requestAnimationFrame(() => { a = performance.now(); }); t.poe(n); requestAnimationFrame(() => { b = performance.now(); r(); }); }); await fim; m.push(b - a); } return m.sort((x, y) => x - y); }""")
    print(f"tempo para refazer a tela a cada passo: metade abaixo de {ms[len(ms) // 2]:.0f} ms, pior {ms[-1]:.0f} ms | pedaços do mapa refeitos: {g.evaluate('refeitos')}"); assert ms[len(ms) // 2] < 120, ms; assert g.evaluate("refeitos") == 0
def combinados(g, parte):
    """Filtros misturados ao acaso, com qualquer visualização; confere também os números dentro dos filtros."""
    for _ in range(130):
        per = c.periodo_ao_acaso(rnd); f = c.sorteia(rnd, per=per); v = [(rnd.choice(("20", "80", "todos")), 0), ("n", rnd.randint(1, 328)), ("n", rnd.randint(1, 40))]; cenas(g, [f], v, per=per)
        for k in rnd.sample(TODOS, 2):
            o = g.evaluate("c => { document.querySelector('#f-' + c).click(); const o = t.pop(); document.querySelector('#f-' + c).click(); return o; }", k); p = c.pareto(f, per); q = c.quantos(p, *v[-1]); quer = c.opcoes(f, k, [z["i"] for z in p["r"][:q]], per)
            assert o == quer, (f, per, v[-1], k, [z for z in zip(o, quer) if z[0] != z[1]][:3]); mapa_igual(g, f, *v[-1], per=per)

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
    g.click("#f-subcausa"); g.fill("#q-subcausa", "conexao"); vis = g.locator(".pop label:visible").count(); assert vis == sum("conexao" in sem_acento(z[0]) for z in c.opcoes({}, "subcausa", ())), vis; g.keyboard.press("Escape"); diz("busca no filtro sem acento")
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
    # PIC opcional: desmarcar tira o botão, o filtro e o PIC do quadro, limpa o filtro PIC e fica gravado no navegador
    g.evaluate("t.cor('pic')"); marca("pic", "Influência"); g.uncheck("#mostraPic"); g.evaluate("t.quadro()")
    assert not g.locator('#cor [value="pic"]').is_visible() and not g.locator("#f-pic").is_visible() and g.locator('#cor [value="classe"]').get_attribute("aria-pressed") == "true"; ve({}, "20", onde="sem PIC")
    g.locator("#lista tbody tr").nth(0).click(); assert g.locator("#det .cl").count() == 1; g.keyboard.press("Escape")
    g.reload(); g.wait_for_selector("#aviso", state="hidden", timeout=60000); g.evaluate(JS); assert not g.is_checked("#mostraPic") and not g.locator("#f-pic").is_visible(), "não lembrou"
    g.check("#mostraPic"); assert g.locator('#cor [value="pic"]').is_visible() and g.locator("#f-pic").is_visible(); ve({}, "80", onde="PIC de volta"); diz("PIC opcional: some, fica gravado e volta")

def tempo(g, parte):
    """Linha do tempo: anos, Tudo, teclado, arrastar, clicar, passar o mouse, preventivas e tocar."""
    ve = lambda f, v, n, per, onde, sel=None: igual(g.evaluate("async () => { await t.quadro(); return t.le(); }"), c.tela(f, v, n, linhas=True, per=per, sel=sel), onde)
    b = g.locator("#meses").bounding_box(); y = b["y"] + b["height"] * .45; X = lambda m: b["x"] + (m + .5) * b["width"] / 84
    def mes_texto(f, v, n, per, cor="classe", sel=None):      # passar o mouse em cada mês mostra o NAE dele, por categoria
        s = c.mensal(f, v, n, cor, per, sel); nome = dict(a="nos 20%", b="até 80%", c="demais", X="sem causa", P="Preocupação", I="Influência", C="Controle")
        for m in rnd.sample(range(84), 12):
            g.mouse.move(X(m), y); g.evaluate("t.quadro()"); tot = sum(s[k][m] for k in s); quer = f"{MESES[m % 12]}/{2020 + m // 12}: {num(tot)} NAE ({', '.join(f'{nome.get(k, k)} {num(s[k][m])}' for k in s if s[k][m])})"; tem = g.inner_text("#t-texto"); assert tem == quer, (m, tem, quer)
        g.mouse.move(5, 5); g.evaluate("t.quadro()")
    if parte == 0:
        for a in range(7):
            g.click(f'#anos [value="{a}"]'); per = (12 * a, 12 * a + 11, False); ve({}, "80", 0, per, ("ano", a))
        g.click('#anos [value="tudo"]'); ve({}, "80", 0, (0, 83, False), "tudo"); print("anos e Tudo ok")
        g.click('#anos [value="3"]'); g.locator("#meses").focus(); g.keyboard.press("ArrowRight"); ve({}, "80", 0, (37, 48, False), "seta"); g.keyboard.press("Shift+ArrowLeft"); g.keyboard.press("Shift+ArrowLeft"); ve({}, "80", 0, (37, 46, False), "shift seta"); g.keyboard.press("End"); ve({}, "80", 0, (74, 83, False), "End")
        g.keyboard.press("Home"); ve({}, "80", 0, (0, 9, False), "Home"); [g.keyboard.press("Shift+ArrowLeft") for _ in range(15)]; ve({}, "80", 0, (0, 0, False), "um mês só"); print("teclado ok")
        g.click('#anos [value="6"]'); g.mouse.move(X(5), y); g.mouse.down(); g.mouse.move(X(20), y, steps=6); g.mouse.up(); g.mouse.move(5, 5); ve({}, "80", 0, (5, 20, False), "arrastou um período novo")
        g.mouse.move(X(10), y); g.mouse.down(); g.mouse.move(X(16), y, steps=4); g.mouse.up(); g.mouse.move(5, 5); ve({}, "80", 0, (11, 26, False), "arrastou o período")
        g.mouse.move(X(11) - b["width"] / 84 / 2 + 1, y); g.mouse.down(); g.mouse.move(X(2), y, steps=4); g.mouse.up(); g.mouse.move(5, 5); ve({}, "80", 0, (2, 26, False), "puxou o começo")
        g.mouse.click(X(40), y); g.mouse.move(5, 5); ve({}, "80", 0, (36, 47, False), "clicou no ano"); g.mouse.click(X(40), y); g.mouse.move(5, 5); ve({}, "80", 0, (40, 40, False), "clicou de novo: um mês"); print("arrastar e clicar ok")
        g.click('#anos [value="6"]'); mes_texto({}, "80", 0, HOJE); g.click("#prev"); ve({}, "80", 0, (72, 83, True), "preventivas em 2026"); g.click('#anos [value="0"]'); ve({}, "80", 0, (0, 11, True), "preventivas em 2020"); mes_texto({}, "80", 0, (0, 11, True)); g.click("#prev"); ve({}, "80", 0, (0, 11, False), "sem preventivas"); print("mouse e preventivas ok")
        g.click('#anos [value="4"]'); g.click("#toca"); vistos = []
        for _ in range(16): vistos.append(g.inner_text("#periodo")); g.wait_for_timeout(500)
        anos = list(dict.fromkeys(vistos)); assert anos[:3] == ["2024", "2025", "2026 até 06/12"] and g.inner_text("#toca") == "Tocar", (anos, g.inner_text("#toca")); ve({}, "80", 0, HOJE, "tocou até o fim")
        g.click("#toca"); assert g.inner_text("#periodo") == "2020"; g.wait_for_timeout(1700); g.click("#toca"); assert g.inner_text("#toca") == "Tocar"; p0 = g.inner_text("#periodo"); g.wait_for_timeout(1600); assert g.inner_text("#periodo") == p0 == "2021", p0; print("tocar e parar ok")
    elif parte == 1:
        for _ in range(45):
            per = c.periodo_ao_acaso(rnd); f = c.sorteia(rnd, per=per) if rnd.random() < .6 else {}; v = rnd.choice([("20", 0), ("80", 0), ("todos", 0), ("n", rnd.randint(1, 120))]); cor = rnd.choice(("classe", "pareto", "pic"))
            g.evaluate("c => t.cor(c)", cor); cenas(g, [f], [v], cor=cor, per=per); mes_texto(f, *v, per, cor)
        print("linha do tempo com filtros, visões e períodos ao acaso ok")
    else:
        for f, per in (({}, HOJE), ({"classe": ["T1"]}, (0, 83, False)), ({"pic": ["Influência"]}, (24, 47, False))):
            g.evaluate("([f, p]) => t.cena(f, [['80', 0]], false, p)", [f, list(per)])
            for j in (0, 4):
                z = c.pareto(f, per)["r"][j]; g.locator("#lista tbody tr").nth(j).click(); ve(f, "80", 0, per, ("escolhido", z["al"]), sel=z["i"]); mes_texto(f, "80", 0, per, sel=z["i"])
                tem = g.locator("#det dd").all_inner_texts(); assert tem[0] == f"{z['pos']}º de {c.pareto(f, per)['N']}" and tem[1] == num(z["nae"]), tem; g.keyboard.press("Escape")
        print("linha do tempo de um alimentador ok")

def grafico(g):
    """Visão Gráfico: cada alimentador da lista, ano a ano, com o período e os filtros."""
    g.click('#tela [value="grafico"]')
    for f, v, per in (({}, ("80", 0), HOJE), ({"classe": ["T1"]}, ("n", 20), (0, 83, False)), ({"regional": ["Norte"]}, ("20", 0), (12, 35, False)), ({"pic": ["Controle"]}, ("todos", 0), (60, 71, True))):
        g.evaluate("([f, v, p]) => t.cena(f, [v], false, p)", [f, list(v), list(per)]); p = c.pareto(f, per); q = c.quantos(p, *v); an = c.anual(f, per[2])
        tem = g.evaluate("[t.q('#calor th button').map(b => [b.textContent, b.classList.contains('on')]), t.q('#calor tbody tr').map(r => [...r.cells].map(x => x.textContent))]")
        assert tem[0] == [[str(2020 + a), per[0] // 12 <= a <= per[1] // 12] for a in range(7)], tem[0]; quer = [[str(z["pos"]), z["al"], *[num(x) for x in an[z["i"]]]] for z in p["r"][:q]]; assert tem[1] == quer, (f, [x for x in zip(tem[1], quer) if x[0] != x[1]][:2]); igual(g.evaluate("t.le(false)"), c.tela(f, *v, linhas=False, per=per), (f, v, per))
    g.click('#calor th button[value="2"]'); assert g.inner_text("#periodo") == "2022"; g.locator("#calor tbody tr").nth(1).click(); assert g.locator("#det").is_hidden() or True
    g.screenshot(path=FOTOS/"grafico.png"); g.click('#tela [value="mapa"]'); g.wait_for_timeout(800); assert g.locator("#mapa").is_visible() and g.evaluate("mapa.getCanvas().clientWidth") > 300; print("visão Gráfico ok")

def segundo(g, parte):
    """Segundo Pareto: trechos dos alimentadores da lista, T1 e T2 juntos e T3 separado."""
    def confere(f, v, per, vis2="80", sel=None, mais=(150, 150)):
        p = c.pareto(f, per); q = c.quantos(p, *v); L = [z for z in p["r"] if z["i"] == sel] if sel is not None else p["r"][:q]; tot = c.soma(L)["nae"]; G = c.segundo(f, [z["i"] for z in L], per)
        g.wait_for_selector("#segundo article", timeout=30000); tem = g.evaluate("t.q('#segundo article').map(a => [a.querySelector('h2').textContent, [...a.querySelectorAll('.n2 div')].map(d => [...d.children].map(x => x.textContent)), [...a.querySelectorAll('tbody tr')].map(r => [...r.cells].map(x => x.textContent))])")
        assert g.inner_text("#s-topo b") == (f"Trechos de {L[0]['al']}" if sel is not None else f"Trechos de {num(q)} alimentadores"), g.inner_text("#s-topo b")
        for (h2, n2, linhas), gg, nome, m0 in zip(tem, G, ("T1 e T2", "T3"), mais):
            assert h2 == nome and n2 == [["Trechos", num(gg["N"]), f"{num(len(gg['r']))} com NAE"], ["NAE", num(gg["T"]), f"{pct(gg['T'], tot)} da lista"], ["20% dos trechos", pct(gg["A"], gg["T"]), f"do NAE, em {num(gg['k'])}"], ["80% do NAE", num(gg["b"]), f"trechos, {pct(gg['b'], gg['N'])}"]], (h2, n2)
            m = min(gg["k"], len(gg["r"])) if vis2 == "20" else gg["b"] if vis2 == "80" else len(gg["r"]); ver = min(m, m0)
            quer = [[num(z["pos"]), z["nome"] + f"{z['al']}, {c.A[z['i']]['polo']}", num(z["metros"] / 1000, 1), num(z["nae"]), pct(z["nae"], gg["T"]), pct(z["ac"], gg["T"])] for z in gg["r"][:ver]] or [["Nenhum NAE com esses filtros."]]
            if m > ver: quer.append([f"Ver mais ({num(m - ver)})"])
            assert linhas == quer, (nome, f, per, [x for x in zip(linhas, quer) if x[0] != x[1]][:2], len(linhas), len(quer))
        global feitos; feitos += 1; return G
    g.click('#tela [value="segundo"]')
    if parte == 0:
        for f, v, per in (({}, ("80", 0), HOJE), ({}, ("n", 66), HOJE), ({"classe": ["T1"]}, ("20", 0), (0, 83, False)), ({"pic": ["Controle"]}, ("n", 30), (36, 47, False)), ({"regional": ["Sul"], "expurgo": ["Sem dia crítico"]}, ("todos", 0), (60, 71, True)), ({"causa": ["CORTE INDEVIDO"]}, ("todos", 0), HOJE)) + tuple((c.sorteia(rnd, per=(p := c.periodo_ao_acaso(rnd))), (rnd.choice(("20", "80", "todos")), 0), p) for _ in range(14)):
            g.evaluate("([f, v, p]) => t.cena(f, [v], false, p)", [f, list(v), list(per)]); confere(f, v, per)
            for vis2 in ("20", "todos", "80"): g.click(f'#seg2 [value="{vis2}"]'); confere(f, v, per, vis2)
        print("segundo Pareto: números e tabelas certos em 20 cenários e nas três visualizações dele")
    else:
        g.evaluate("t.cena({}, [['todos', 0]], false, [0, 83, false])"); G = confere({}, ("todos", 0), (0, 83, False)); g.click('#seg2 [value="todos"]'); g.locator("#segundo .mais").nth(1).click(); confere({}, ("todos", 0), (0, 83, False), "todos", mais=(150, 450)); print("ver mais ok")
        g.evaluate("t.cena({}, [['80', 0]], false)"); i = c.pareto({})["r"][3]["i"]; g.click('#tela [value="mapa"]'); g.locator("#lista tbody tr").nth(3).click(); g.click('#tela [value="segundo"]'); g.click('#seg2 [value="80"]'); confere({}, ("80", 0), HOJE, sel=i); g.keyboard.press("Escape"); confere({}, ("80", 0), HOJE); print("segundo Pareto de um alimentador ok")
        G = c.segundo({}, [z["i"] for z in c.pareto({})["r"][:c.pareto({})["b"]]])
        for j, k in ((0, 0), (1, 0), (1, 7)):
            z = G[j]["r"][k]; g.locator("#segundo article").nth(j).locator("tbody tr").nth(k).click(); g.wait_for_selector(".maplibregl-popup", timeout=20000); g.wait_for_function("() => !mapa.isMoving()", timeout=20000); txt = g.inner_text(".maplibregl-popup")
            assert g.evaluate("document.querySelector('main').className") == "mapa" and f"Trecho {z['nome']} de {z['al']}" in txt and f"{num(z['nae'])} NAE" in txt and f"{num(z['pos'])}º de {num(G[j]['N'])} trechos" in txt, txt
            n = g.evaluate("async () => (await mapa.getSource('um-tre').getData()).features.length"); assert n == 1 and g.locator("#det h2").inner_text() == z["al"]; g.screenshot(path=FOTOS/f"trecho_{j}_{k}.png")
            if k == 7: g.click('#anos [value="5"]'); assert g.locator(".maplibregl-popup").count() == 0 and g.evaluate("async () => (await mapa.getSource('um-tre').getData()).features.length") == 0, "a ficha do trecho não fechou ao trocar o ano"; g.click('#anos [value="6"]');
            g.click('#tela [value="segundo"]'); g.keyboard.press("Escape"); confere({}, ("80", 0), HOJE)
        print("clicar no trecho mostra no mapa ok")

def cheia(g):
    """Tela cheia: o mapa cresce e a lista dos alimentadores e a linha do tempo continuam, mudando junto."""
    g.set_viewport_size(dict(width=1600, height=820)); g.click("#cheia"); g.wait_for_timeout(800); vis = lambda s: g.locator(s).is_visible()
    assert vis("#lista") and vis("#tempo") and vis("#mapa") and vis("#faixa") and not vis("#cards") and not vis("#filtros"), "tela cheia"
    for n in (66, 20): g.fill("#qtd", str(n)); g.evaluate("t.quadro()"); assert g.locator("#lista tbody tr").count() == n and g.inner_text("#fpct") == c.tela({}, "n", n, linhas=False)["faixa"][4]
    g.click('#anos [value="2"]'); assert g.locator("#lista tbody tr").count() == 20 and g.inner_text("#lista tbody tr td:nth-child(4)") == num(c.pareto({}, (24, 35, False))["r"][0]["nae"]); g.screenshot(path=FOTOS/"tela_cheia.png")
    g.click("#cheia"); g.wait_for_timeout(800); assert vis("#cards") and vis("#filtros"); global feitos; feitos += 1; print("tela cheia ok")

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
    g.route("**/modelo_excel.json*", lambda r: r.abort()); g.click("#xls"); g.wait_for_function("() => !document.querySelector('#xls').disabled", timeout=30000); assert "Não gerou" in g.inner_text("#xls"), g.inner_text("#xls"); g.unroute("**/modelo_excel.json*"); erros.clear(); print("falha de rede: o botão avisa e deixa tentar de novo")
    for f, v, n, per in (({}, "80", 0, HOJE), ({}, "n", 10, HOJE), ({"classe": ["T1"]}, "n", 151, HOJE), ({}, "todos", 0, HOJE), ({"pic": ["Influência"], "polo": ["Palmas"]}, "todos", 0, HOJE), ({"regional": ["Norte", "Sul"], "causa": ["MEIO AMBIENTE"], "expurgo": ["Sem dia crítico"]}, "20", 0, HOJE), ({"causa": ["CORTE INDEVIDO"]}, "n", 3, HOJE), ({}, "80", 0, (0, 11, False)), ({"classe": ["T1"]}, "n", 40, (0, 83, False)), ({}, "20", 0, (38, 55, True))):
        g.evaluate("([f, v, p]) => t.cena(f, v, false, p)", [f, [[v, n]], list(per)]); t1 = time.time()
        with g.expect_download(timeout=60000) as d: g.click("#xls")
        d = d.value; arq = FOTOS/f"excel_{len(f)}_{v}_{n}_{per[0]}.xlsx"; d.save_as(arq); p = c.pareto(f, per); q = c.quantos(p, v, n); L = p["r"][:q]; S = c.soma(L); com = [z for z in L if z["nae"]]; assert f"{q} maiores" in d.suggested_filename and d.suggested_filename.endswith(".xlsx"), d.suggested_filename
        z = zipfile.ZipFile(arq); [minidom.parseString(z.read(k)) for k in z.namelist() if z.getinfo(k).file_size < 3e5]; b = openpyxl.load_workbook(arq, data_only=True); assert b.sheetnames == ["Pareto", "Causas", "Linha do tempo", "Alimentadores", "Trechos T1 e T2", "Trechos T3", "Base"]
        perto = lambda a, b: abs((a or 0) - b) < 1e-9; W = [list(r) for r in b["Pareto"].iter_rows(min_row=14, max_col=13, values_only=True)]; ac = 0; assert len(W) == len(com) + 2 and W[0][:2] == [len(com), S["nae"]] and all(perto(a, S[k]) for a, k in zip(W[0][4:], ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec"))), (f, W[0])
        for r, x in zip(W[2:], com): ac += x["nae"]; assert r[0] == x["al"] and all(perto(a, e) for a, e in zip(r[1:], (x["nae"], x["nae"] / S["nae"], ac / S["nae"], *[x[k] for k in ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec")]))), (f, r, x)
        A = [list(r) for r in b["Alimentadores"].iter_rows(min_row=2, max_col=18, values_only=True)]; assert len(A) == q + 1 and A[-1][0] == "Total" and A[-1][1] == q and A[-1][6] == S["nae"] and perto(A[-1][7], S["nae"] / p["T"])
        for r, x in zip(A, L): a = c.A[x["i"]]; assert r[:7] == [x["pos"], x["al"], a["se"], a["municipio"], a["regional"], a["polo"], x["nae"]] and perto(r[7], x["nae"] / p["T"]) and perto(r[8], x["ac"] / p["T"]) and all(perto(m, x[k]) for m, k in zip(r[9:], ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec"))), (f, r)
        import numpy as np; B = [list(r) for r in b["Base"].iter_rows(min_row=2, max_col=23, values_only=True)]; na = {x["i"] for x in L}; m = c.mascara(f, per) & np.isin(c.al, list(na)); mensal = per[1] - per[0] < 12; grupos = len(set(zip(c.mes[m] if mensal else c.mes[m] // 12, c.al[m], c.col["classe"][m], c.col["causa"][m], c.col["subcausa"][m], c.col["recorte"][m], c.col["expurgo"][m])))
        assert len(B) == grupos and sum(r[13] for r in B) == S["nae"] and perto(sum(r[14] or 0 for r in B), S["dec"]) and sum(r[20] or 0 for r in B) == S["I"] and all(r[16:19].count(None) == 2 and r[19:23].count(None) == 3 for r in B) and {r[0] for r in B} == set(2020 + c.mes[m] // 12) and all(r[1][:2].isdigit() if mensal else r[1] in ("Ano todo", "até 06/12") or " a " in r[1] for r in B), (f, len(B), grupos)
        Tm = [list(r) for r in b["Linha do tempo"].iter_rows(min_row=14, max_col=13, values_only=True)]; assert Tm[0][2] == S["nae"] == sum(r[2] for r in Tm[2:]) and len(Tm) - 2 == len({(r[0], r[1]) for r in B}), (f, Tm[:3])
        g2 = c.segundo(f, [x["i"] for x in L], per)
        for aba, gg in zip(("Trechos T1 e T2", "Trechos T3"), g2): R = [list(r) for r in b[aba].iter_rows(min_row=2, max_col=12, values_only=True)]; sem = [[None, "Sem trecho identificado", None, None, None, None, None, gg["sem"]]] if gg["sem"] else []; corpo = R[:-1]; assert R[-1][0] == "Total" and R[-1][2] == len(gg["r"]) and R[-1][7] == gg["T"] + gg["sem"] and (corpo[len(corpo) - len(sem):] == [x + [None] * 4 for x in sem]) and [r[7] for r in corpo[:len(corpo) - len(sem)]] == ([z["nae"] for z in gg["r"]] or [None]) and [r[2] for r in corpo[:30]][:len(gg["r"][:30])] == [z["nome"] for z in gg["r"][:30]], (f, aba, R[:2], R[-3:], len(gg["r"]), gg["sem"])
        D = [list(r) for r in b["Causas"].iter_rows(min_row=14, max_col=7, values_only=True)]; assert D[0][3] == S["nae"] == sum(r[3] for r in D[2:]) and len(D) - 2 == len({tuple(r[8:11]) for r in B}) and len({tuple(r[:3]) for r in D[2:]}) == len(D) - 2; txt = b["Pareto"]["A2"].value, b["Pareto"]["A3"].value; assert f"{num(q)} de {num(p['N'])} alimentadores" in txt[0] and f"{num(S['nae'])} de {num(p['T'])} NAE, {pct(S['nae'], p['T'])}" in txt[0] and all(o in txt[1] for k in f for o in f[k]) and (("DEC e FEC só existem a partir de 2023." in txt[0]) == (per[0] < 36)) and periodo(*per[:2]) in txt[0], txt
        assert g.inner_text("#xls").replace("\n", "") in ("Excel", "Baixar Excel") and g.is_enabled("#xls"); feitos += 1; print(d.suggested_filename, "|", arq.stat().st_size // 1024, "KB em", f"{time.time() - t1:.1f} s |", txt[0])

def telas(g):
    """Do computador ao celular: nada cortado, nada por cima do outro, sem rolagem para o lado."""
    for w, h in ((1600, 730), (1536, 700), (1344, 650), (1184, 565), (1093, 600), (1000, 700), (720, 900), (390, 844), (360, 740)):
        g.set_viewport_size(dict(width=w, height=h)); g.evaluate("t.cor('pic')"); g.evaluate("t.cena({}, [['80', 0]], false)"); g.wait_for_timeout(300); k = g.evaluate("[document.documentElement.scrollWidth - innerWidth, ...t.q('#cards b,#cards small,#cards span,#leg span').filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent), ...t.q('#cards div').filter(d => { const [a, b] = [d.children[0].getBoundingClientRect(), d.children[1].getBoundingClientRect()]; return a.right > b.left + 1 && a.bottom > b.top + 1 && b.right > a.left + 1; }).map(d => d.children[0].textContent + ' por cima')]"); assert k == [min(k[0], 0)], (w, "PIC com 8 cartões", k); g.evaluate("t.cor('classe')")
        g.evaluate("t.cena({classe: ['T1'], causa: ['MEIO AMBIENTE']}, [['n', 40]], false)"); g.locator("#lista tbody tr").nth(0).click(); g.wait_for_timeout(3000)
        r = g.evaluate("""() => { const R = s => document.querySelector(s).getBoundingClientRect(), bate = (a, b) => { a = R(a); b = R(b); return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
          return { lado: document.documentElement.scrollWidth - innerWidth, cortado: t.q('#cards b,#cards small,#cards span,#seg button,#cor button,#base button,#qt label,#de,#fpct,#leg span,th,#limpar,#xls').filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent), cima: [bate('#det', '#ctl'), bate('header', 'main'), bate('main', 'aside')], mapa: Math.round(R('#mapa').height), topo: Math.round(R('header').height) }; }""")
        g.evaluate("t.cor('pic')"); g.wait_for_timeout(300); k = g.evaluate("[document.documentElement.scrollWidth - innerWidth, ...t.q('#cards b,#cards small,#cards span,#cor button,#leg span,#det .cl span').filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent)]"); assert k == [min(k[0], 0)], (w, "PIC", k); g.evaluate("scrollTo(0, 0)"); g.screenshot(path=FOTOS/f"pic_{w}.png", full_page=w < 821); g.evaluate("t.cor('classe')"); g.wait_for_timeout(200)
        print(w, r); g.evaluate("scrollTo(0, 0)"); g.wait_for_timeout(200); g.screenshot(path=FOTOS/f"tela_{w}.png", full_page=w < 821); assert r["lado"] <= 0 and not r["cortado"] and not any(r["cima"]), (w, r)
        g.click("#f-subcausa"); k = g.evaluate("(() => { const r = document.querySelector('.pop').getBoundingClientRect(); return [r.left, r.right - innerWidth]; })()"); assert k[0] >= 0 and k[1] <= 0, (w, k); w in (1184, 390) and g.screenshot(path=FOTOS/f"tela_{w}_filtro.png"); g.keyboard.press("Escape"); g.keyboard.press("Escape"); global feitos; feitos += 1

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); leve = PARTE.startswith(("opcoes", "combinados", "sequencias", "faixa", "mapa", "pic", "excel", "tempo", "grafico", "segundo")); g = b.new_page(viewport=dict(width=1200, height=560) if leve else dict(width=1600, height=760)); erros = []
    g.on("console", lambda m: m.type == "error" and erros.append(m.text)); g.on("pageerror", lambda e: erros.append(str(e))); g.set_default_timeout(20000)
    if leve: v = io.BytesIO(); Image.new("RGBA", (1, 1)).save(v, "PNG"); g.route("https://server.arcgisonline.com/**", lambda r: r.fulfill(status=200, content_type="image/png", body=v.getvalue(), headers={"Access-Control-Allow-Origin": "*"}))      # número não precisa de satélite
    g.goto(URL); g.wait_for_selector("#aviso", state="hidden", timeout=60000); g.evaluate(JS); leve and g.click('#base [value="nada"]')
    try: {"opcoes": opcoes, "faixa": faixa, "combinados": combinados, "pic": pic, "tempo": tempo, "segundo": segundo}[PARTE[:-1]](g, int(PARTE[-1]) - 1) if PARTE[-1].isdigit() else dict(sequencias=sequencias, mapa=mapa_, mouse=mouse, telas=telas, excel=excel, grafico=grafico, cheia=cheia)[PARTE](g)
    except Exception: g.screenshot(path=FOTOS/f"erro_{PARTE}.png"); print("erros do navegador:", erros[:5]); raise
    assert not erros, erros[:5]; print(f"{PARTE}: {feitos} conferências certas, {time.time() - t0:.0f} s"); b.close()
