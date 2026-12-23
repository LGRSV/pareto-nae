"""A mesma conta da página, refeita em Python a partir dos arquivos de dados, para conferir o que aparece na tela.
Cenário: f = filtros {campo: [opções]}, vis = '20' | '80' | 'todos' | 'n', n = quantidade, per = (primeiro mês, último mês, contar preventivas); mês 0 = jan/2020."""
import gzip, json, unicodedata
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
import numpy as np
GEO = ("regional", "polo"); CAMPOS = ("classe", "pic", "causa", "subcausa", "recorte", "expurgo"); TODOS = GEO + CAMPOS
NOMES = dict(regional="Regional", polo="Polo", classe="Classe", pic="PIC", causa="Causa", subcausa="Subcausa", recorte="Recorte", expurgo="Expurgo")
CLASSE = dict(T1="#3b82f6", T2="#22c55e", T3="#facc15"); CIRC = dict(P="#b794ff", I="#2dd4ee", C="#ff7a90", X="#94a3b8"); PIC = dict(P="Preocupação", I="Influência", C="Controle", X="Sem causa"); COR = dict(a="#f08a5d", b="#facc15", c="#c3ccd2", z="#8b959c")
MESES = "jan fev mar abr mai jun jul ago set out nov dez".split(); HOJE = (72, 83, False); SEMDEC = 36; MED = ("T1", "T2", "T3", "P", "I", "C", "X", "dec", "fec"); PREV = "SUBSTITUICAO PREVENTIVA DE CONEXAO"
sem_acento = lambda t: "".join(c for c in unicodedata.normalize("NFD", t) if not unicodedata.combining(c)).lower()

def num(v, d=0):
    v = v.item() if hasattr(v, "item") else v; v = Decimal(repr(v)) if isinstance(v, float) else Decimal(v)      # o navegador arredonda o número mais curto que representa o valor
    s = f"{v.quantize(Decimal(1).scaleb(-d), ROUND_HALF_UP):,.{d}f}"
    return s.replace(",", "x").replace(".", ",").replace("x", ".")
pct = lambda a, b: num(100 * a / b if b else 0, 2) + "%"
dec = lambda v: num(v, 4 if v and v < .1 else 2)
def periodo(de, ate):
    ano = lambda m: 2020 + m // 12; mes = lambda m: f"{MESES[m % 12]}/{ano(m)}"; fim = ate == 83
    if de % 12 == 0 and ate % 12 == 11: return (str(ano(de)) if ano(de) == ano(ate) else f"{ano(de)} a {ano(ate)}") + (" até 06/12" if fim else "")
    if de == ate: return mes(de) + (" até 06/12" if fim else "")
    return f"{mes(de)} a {'06/12/2026' if fim else mes(ate)}"

class Conta:
    maior = staticmethod(lambda z, cs: max(cs, key=lambda k: z[k]))      # empate: o primeiro da ordem, igual à página
    dentro = staticmethod(lambda f, a: all(not f.get(c) or a[c] in f[c] for c in GEO))
    def __init__(s, pasta):
        J = lambda n: json.loads((Path(pasta)/n).read_text(encoding="utf-8")); s.A, s.V, s.G = J("alimentadores.json"), J("valores.json"), [(g[0], g[1]) for g in J("geometria.json")]; s.TR = J("trechos.json"); n = s.V["linhas"]
        b = gzip.decompress((Path(pasta)/"nae.bin.gz").read_bytes()); o = 0; c = {}
        for k, t in (("dec", "<f4"), ("fec", "<f4"), ("al", "<u2"), ("nae", "<u2"), ("tre", "<u2"), ("mes", "u1"), ("par", "u1"), ("misto", "u1")): c[k] = np.frombuffer(b, t, n, o); o += n * np.dtype(t).itemsize
        assert o == len(b) and (np.diff(c["mes"].astype(int)) >= 0).all(); pic = {(a, b): p for a, b, p in J("pic.json")}; pares = np.array(s.V["pares"]); s.V["pic"] = list(PIC.values())
        dp = np.array(["PICX".index(pic[s.V["causa"][a], s.V["subcausa"][b]]) for a, b in pares]); par = c["par"].astype(int); m = c["misto"].astype(int)
        s.col = dict(classe=m // 10, recorte=m % 10 // 2, expurgo=m % 2, causa=pares[par, 0], subcausa=pares[par, 1], pic=dp[par]); s.al, s.mes, s.tre = c["al"].astype(int), c["mes"].astype(int), c["tre"].astype(int); s.w = {k: c[k].astype(float) for k in ("nae", "dec", "fec")}
        s.prev = s.col["subcausa"] == s.V["subcausa"].index(PREV); s.tracos = {}; [s.tracos.setdefault(i, set()).add(c) for i, c in s.G]; s.memo = {}; s.mm = {}

    def mascara(s, f, per=HOJE):
        """Linhas que passam nos filtros, no período."""
        ch = json.dumps([sorted((c, sorted(v)) for c, v in f.items() if v), per[2]]); m = s.mm.get(ch)
        if m is None:
            m = np.ones(len(s.al), bool) if per[2] else ~s.prev
            for c in CAMPOS:
                if f.get(c): m = m & np.isin(s.col[c], [s.V[c].index(v) for v in f[c]])
            m = m & np.array([s.dentro(f, a) for a in s.A])[s.al]; s.mm = {ch: m, **dict(list(s.mm.items())[:30])}
        return m & (s.mes >= per[0]) & (s.mes <= per[1])

    def pareto(s, f, per=HOJE):
        """Alimentadores do filtro em ordem (maior NAE primeiro, empate pelo código), com os cortes de 20% e 80%."""
        ch = json.dumps([sorted((c, sorted(v)) for c, v in f.items() if v), per])
        if ch in s.memo: return s.memo[ch]
        m = s.mascara(f, per); n = len(s.A); al, mes = s.al[m], s.mes[m]; x = {}
        # soma mês a mês e depois os meses, na mesma ordem da página, para o arredondamento ser o mesmo
        def por(w, q=None): c = np.bincount(al * 84 + mes if q is None else (al * 84 + mes)[q], weights=w[m] if q is None else w[m][q], minlength=n * 84).reshape(n, 84); t = np.zeros(n); [t.__iadd__(c[:, j]) for j in range(per[0], per[1] + 1)]; return t
        for j, k in enumerate(CLASSE): x[k] = por(s.w["nae"], s.col["classe"][m] == s.V["classe"].index(k))
        for j, k in enumerate("PICX"): x[k] = por(s.w["nae"], s.col["pic"][m] == j)
        x["dec"], x["fec"] = por(s.w["dec"]), por(s.w["fec"]); x["nae"] = x["T1"] + x["T2"] + x["T3"]
        r = [dict(i=i, al=a["al"], **{k: (float if k in ("dec", "fec") else int)(v[i]) for k, v in x.items()}) for i, a in enumerate(s.A) if s.dentro(f, a)]
        r.sort(key=lambda z: (-z["nae"], z["al"])); T = sum(z["nae"] for z in r); N = len(r); k = max(1, int(N * .2 + .5)) if N else 0; ac = 0; q80 = 0
        for j, z in enumerate(r):
            if T and ac < Decimal(T) * 8 / 10: q80 = j + 1
            ac += z["nae"]; z.update(pos=j + 1, ac=ac)
        for z in r: z["g"] = "z" if not z["nae"] else "a" if z["pos"] <= k else "b" if z["pos"] <= q80 else "c"
        s.memo[ch] = dict(r=r, N=N, T=T, k=k, b=q80, A=sum(z["nae"] for z in r[:k])); return s.memo[ch]

    @staticmethod
    def quantos(p, vis, n): return dict(zip(("20", "80", "todos"), (p["k"], p["b"], p["N"]))).get(vis, min(max(1, n), p["N"]))
    @staticmethod
    def soma(r):
        t = dict(nae=0, T1=0, T2=0, T3=0, P=0, I=0, C=0, X=0, dec=0., fec=0.)
        for z in r:
            for k in t: t[k] += z[k]
        return t

    def anual(s, f, prev=False):
        """NAE de cada alimentador em cada ano, com os filtros."""
        m = s.mascara(f, (0, 83, prev)); return np.bincount(s.al[m] * 7 + s.mes[m] // 12, weights=s.w["nae"][m], minlength=len(s.A) * 7).reshape(-1, 7).astype(int)

    def mensal(s, f, vis, n=10, cor="classe", per=HOJE, sel=None):
        """NAE por mês de quem está na lista (ou do alimentador escolhido), por categoria da visão: {categoria: [84 meses]}."""
        p = s.pareto(f, per); L = [z for z in p["r"] if z["i"] == sel] if sel is not None else p["r"][:s.quantos(p, vis, n)]; m = s.mascara(f, (0, 83, per[2])); g = {z["i"]: "c" if z["g"] == "z" else z["g"] for z in L}
        m = m & np.isin(s.al, list(g)); cat = {"classe": lambda k: s.col["classe"] == s.V["classe"].index(k), "pic": lambda k: s.col["pic"] == "PICX".index(k), "pareto": lambda k: np.isin(s.al, [i for i, x in g.items() if x == k])}[cor]
        return {k: np.bincount(s.mes[m & cat(k)], weights=s.w["nae"][m & cat(k)], minlength=84).astype(int).tolist() for k in dict(classe=CLASSE, pic=CIRC, pareto=dict(a=1, b=1, c=1))[cor]}

    def opcoes(s, f, c, lista, per=HOJE):
        """NAE de cada opção do filtro c com os outros filtros valendo: (nome, na lista, total, marcada)."""
        g = {k: v for k, v in f.items() if k != c}; m = s.mascara(g, per); nl = m & np.isin(s.al, list(lista)); V = s.V[c] if c in CAMPOS else sorted({a[c] for a in s.A}); k = s.col[c] if c in CAMPOS else np.array([V.index(a[c]) for a in s.A])[s.al]
        t, l = (np.bincount(k[q], weights=s.w["nae"][q], minlength=len(V)).astype(int) for q in (m, nl)); o = [[v, num(int(l[j])), num(int(t[j])), v in f.get(c, ()), int(t[j])] for j, v in enumerate(V) if t[j] or v in f.get(c, ())]
        r = o if c == "pic" else sorted(o, key=(lambda z: (-z[4], z[0])) if c.endswith("causa") else (lambda z: sem_acento(z[0]))); return [z[:4] for z in r]

    def tela(s, f, vis, n=10, cor="classe", linhas=True, per=HOJE, sel=None):
        """Tudo o que a página deve mostrar para o cenário."""
        p = s.pareto(f, per); q = s.quantos(p, vis, n); L = s.soma(p["r"][:q]); T = s.soma(p["r"]); C = lambda nome, k, F: [nome, F(L[k]), f"{pct(L[k], T[k])} de {F(T[k])}"]
        D = lambda nome, k: [nome, "–", "só desde 2023"] if per[1] < SEMDEC else [nome, dec(L[k]), ("desde 2023: " if per[0] < SEMDEC else "") + f"{pct(L[k], T[k])} de {dec(T[k])}"]
        g = {k: sum(z["g"] == k for z in p["r"][:q]) for k in "abcz"}; al = lambda t, k: [f"{t} {num(k)}"] if k else []; dom = {k: sum(z["nae"] > 0 and s.maior(z, CIRC) == k for z in p["r"][:q]) for k in CIRC}
        cat = [C(k, k, num) for k in CLASSE] if cor != "pic" else [["Sem causa?" if k == "X" else PIC[k], num(L[k]), pct(L[k], L["nae"]) + " do NAE"] for k in CIRC if k != "X" or T["X"]]; an = s.anual(f, per[2]) if linhas else None; x = next((z for z in p["r"] if z["i"] == sel), None)
        o = dict(cards=[["AlimentadoresAL", num(q), f"{pct(q, p['N'])} de {num(p['N'])}"], C("NAE", "nae", num), *cat, D("DEC (h)", "dec"), D("FEC", "fec")],
            seg=[["20", pct(p["A"], p["T"]) + " do NAE", vis == "20" or vis == "n" and q == p["k"]], ["80", num(p["b"]) + " AL", vis == "80" or vis == "n" and q == p["b"]], ["todos", num(p["N"]) + " AL", vis == "todos" or vis == "n" and q == p["N"]]],
            faixa=[str(max(1, q)), str(max(1, p["N"])), str(q), "/ " + num(p["N"]), pct(L["nae"], T["nae"]), not p["T"]], filtros=[NOMES[c] + (": " + (f"{len(f[c])} marcados" if len(f[c]) > 1 else f[c][0]) if f.get(c) else "") for c in TODOS],
            leg=(["T1", "T2", "T3"] if cor == "classe" else [x for k in CIRC if T[k] for x in (al(PIC[k], dom[k]) or [PIC[k]])] if cor == "pic" else al("Nos 20%", g["a"]) + al("Até 80%", g["b"]) + al("Demais", g["c"])) + al("Sem NAE", g["z"]) + al("Fora da lista", len(s.A) - q),
            tempo=[periodo(*per[:2]), f"{x['al']}: {num(x['nae'])} NAE, {x['pos']}º" if x else f"{num(q)} alimentadores, {num(L['nae'])} NAE, {pct(L['nae'], T['nae'])}", [a for a in range(7) if per[:2] == (a * 12, a * 12 + 11)] or (["tudo"] if per[:2] == (0, 83) else []), per[2]])
        if linhas:
            o["linhas"] = [[str(z["pos"]), z["al"], f"{s.A[z['i']]['se']}, {s.A[z['i']]['polo']}", num(z["nae"]), pct(z["nae"], p["T"]), pct(z["ac"], p["T"])] for z in p["r"][:q]] or [["Nenhum NAE com esses filtros."]]
            o["barras"] = [[[CIRC[k], float(num(100 * z[k] / z["nae"], 2).replace(",", "."))] for k in CIRC if z[k]] if cor == "pic" else [] for z in p["r"][:q]] or [[]]
            o["sete"] = [[[int(num(100 * v / max(1, *an[z["i"]]))), per[0] // 12 <= a <= per[1] // 12] for a, v in enumerate(an[z["i"]])] for z in p["r"][:q]] or [[]]
        return o

    def mapa(s, f, vis, n=10, cor="classe", sel=None, per=HOJE):
        """Cor e brilho de cada trecho (aceso = alimentador na lista e com NAE naquela classe) e a bolinha de cada alimentador."""
        p = s.pareto(f, per); q = s.quantos(p, vis, n); por = {z["i"]: z for z in p["r"][:q] if z["nae"]}; o = []; brilho = lambda i: 1 if sel in (None, i) else .35; cor1 = lambda z: COR[z["g"]] if cor == "pareto" else CIRC[s.maior(z, CIRC)] if cor == "pic" else CLASSE[s.maior(z, CLASSE)]
        for i, c in s.G:
            z = por.get(i)
            if not z or not (z[c] or not any(z[k] for k in s.tracos[i])): o.append([COR["z"], 0]); continue
            o.append([CLASSE[c] if cor == "classe" and z[c] else cor1(z), brilho(i)])
        m = p["r"][0]["nae"] if p["r"] else 0
        return [o, [[COR["z"], 0, 0] if i not in por else [cor1(por[i]), brilho(i), float(Decimal(3.5 + 5.5 * (por[i]["nae"] / m) ** .5).quantize(Decimal("0.01"), ROUND_HALF_UP))] for i in range(len(s.A))]]

    def segundo(s, f, lista, per=HOJE):
        """Segundo Pareto: trechos dos alimentadores da lista, T1 e T2 juntos e T3 separado. Trecho sem NAE conta nos 20%."""
        m = s.mascara(f, per) & np.isin(s.al, list(lista)); ch = s.al[m] * 4096 + s.tre[m]; u, inv = np.unique(ch, return_inverse=True); w = {k: np.bincount(inv, weights=s.w[k][m], minlength=len(u)) for k in s.w}; o = []
        for cl in ((1, 2), (3,)):
            N = sum(int(t[0][1]) in cl for i in lista for t in s.TR[i]); r = []; sem = int(s.w["nae"][m][(s.tre[m] == 0) & np.isin(s.col["classe"][m] + 1, cl)].sum())
            for j, c in enumerate(u):
                i, t = divmod(int(c), 4096)
                if t and int(s.TR[i][t - 1][0][1]) in cl: r.append(dict(i=i, t=t - 1, al=s.A[i]["al"], nome=s.TR[i][t - 1][0], metros=s.TR[i][t - 1][1], nae=int(w["nae"][j]), dec=w["dec"][j], fec=w["fec"][j]))
            r.sort(key=lambda z: (-z["nae"], z["al"], z["t"])); T = sum(z["nae"] for z in r); k = max(1, int(N * .2 + .5)) if N else 0; ac = q80 = 0
            for j, z in enumerate(r):
                if ac * 5 < 4 * T: q80 = j + 1
                ac += z["nae"]; z.update(pos=j + 1, ac=ac)
            o.append(dict(r=r, N=N, T=T, k=k, b=q80, A=sum(z["nae"] for z in r[:k]), sem=sem))
        return o

    def sorteia(s, rnd, campos=None, per=HOJE):
        """Um filtro que dá para montar na tela: cada campo escolhe entre as opções que ainda têm NAE."""
        f = {}
        for c in rnd.sample(TODOS, campos or rnd.randint(1, 5)):
            o = [z[0] for z in s.opcoes(f, c, (), per) if z[2] != "0"]; f[c] = sorted(rnd.sample(o, min(len(o), rnd.choice((1, 1, 1, 2, 3)))), key=o.index)
        return f
    def periodo_ao_acaso(s, rnd):
        a, b = sorted((rnd.randrange(84), rnd.randrange(84))); return rnd.choice([(12 * y, 12 * y + 11, rnd.random() < .3) for y in range(7)] + [(a, b, rnd.random() < .3)] * 4 + [(0, 83, False)])
