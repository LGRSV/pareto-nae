"""A mesma conta da página, refeita em Python a partir dos .json, para conferir o que aparece na tela."""
import json, unicodedata
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
import numpy as np
GEO = ("regional", "polo"); CAMPOS = ("classe", "pic", "causa", "subcausa", "recorte", "expurgo"); TODOS = GEO + CAMPOS; COLUNA = dict(classe=1, causa=2, subcausa=3, recorte=4, expurgo=5)
NOMES = dict(regional="Regional", polo="Polo", classe="Classe", pic="PIC", causa="Causa", subcausa="Subcausa", recorte="Recorte", expurgo="Expurgo")
CLASSE = dict(T1="#3b82f6", T2="#22c55e", T3="#facc15"); CIRC = dict(P="#b794ff", I="#2dd4ee", C="#ff7a90", X="#94a3b8"); PIC = dict(P="Preocupação", I="Influência", C="Controle", X="Sem causa"); COR = dict(a="#f08a5d", b="#facc15", c="#c3ccd2", z="#8b959c")
sem_acento = lambda t: "".join(c for c in unicodedata.normalize("NFD", t) if not unicodedata.combining(c)).lower()

def num(v, d=0):
    s = f"{Decimal(v).quantize(Decimal(1).scaleb(-d), ROUND_HALF_UP):,.{d}f}"
    return s.replace(",", "x").replace(".", ",").replace("x", ".")
pct = lambda a, b: num(100 * a / b if b else 0, 2) + "%"
dec = lambda v: num(v, 4 if v and v < .1 else 2)

class Conta:
    def __init__(s, pasta):
        J = lambda n: json.loads((Path(pasta)/n).read_text(encoding="utf-8"))
        s.A, s.V, L, s.G = J("alimentadores.json"), J("valores.json"), J("nae.json"), [(g[0], g[1]) for g in J("geometria.json")]
        s.al = np.array([l[0] for l in L]); s.col = {c: np.array([l[j] for l in L]) for c, j in COLUNA.items()}; pic = {(a, b): p for a, b, p in J("pic.json")}; s.V["pic"] = list(PIC.values()); s.col["pic"] = np.array(["PICX".index(pic[s.V["causa"][l[2]], s.V["subcausa"][l[3]]]) for l in L])
        s.w = dict(nae=np.array([float(l[6]) for l in L]), dec=np.array([l[7] or 0. for l in L]), fec=np.array([l[8] or 0. for l in L]))
        s.tracos = {}; [s.tracos.setdefault(i, set()).add(c) for i, c in s.G]; s.memo = {}

    def mascara(s, f):
        m = np.ones(len(s.al), bool)
        for c in CAMPOS:
            if f.get(c): m &= np.isin(s.col[c], [s.V[c].index(v) for v in f[c]])
        return m & np.array([s.dentro(f, a) for a in s.A])[s.al]
    dentro = staticmethod(lambda f, a: all(not f.get(c) or a[c] in f[c] for c in GEO))

    def pareto(s, f):
        """Alimentadores do filtro em ordem (maior NAE primeiro, empate pelo código), com os cortes de 20% e 80%."""
        ch = json.dumps({c: sorted(v) for c, v in f.items() if v}, sort_keys=True)
        if ch in s.memo: return s.memo[ch]
        m = s.mascara(f); n = len(s.A); b = lambda w, mm: np.bincount(s.al[mm], weights=w[mm], minlength=n)
        x = {k: b(w, m) for k, w in s.w.items()}; x.update({c: b(s.w["nae"], m & (s.col["classe"] == s.V["classe"].index(c))) for c in CLASSE}); x.update({c: b(s.w["nae"], m & (s.col["pic"] == j)) for j, c in enumerate("PICX")})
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

    def opcoes(s, f, c, lista):
        """NAE de cada opção do filtro c com os outros filtros valendo: (nome, na lista, total, marcada)."""
        g = {k: v for k, v in f.items() if k != c}; m = s.mascara(g); nl = np.isin(s.al, list(lista)); o = {}
        for v in (s.V[c] if c in CAMPOS else sorted({a[c] for a in s.A})):
            e = s.col[c] == s.V[c].index(v) if c in CAMPOS else np.array([a[c] == v for a in s.A])[s.al]
            t = int(s.w["nae"][m & e].sum())
            if t or v in f.get(c, ()): o[v] = [v, num(int(s.w["nae"][m & e & nl].sum())), num(t), v in f.get(c, ())]; o[v].append(t)
        r = list(o.values()) if c == "pic" else sorted(o.values(), key=(lambda z: (-z[4], z[0])) if c.endswith("causa") else (lambda z: sem_acento(z[0])))
        return [z[:4] for z in r]

    def tela(s, f, vis, n=10, cor="classe", linhas=True):
        """Tudo o que a página deve mostrar para o cenário."""
        p = s.pareto(f); q = s.quantos(p, vis, n); L = s.soma(p["r"][:q]); T = s.soma(p["r"]); C = lambda nome, k, F: [nome, F(L[k]), f"{pct(L[k], T[k])} de {F(T[k])}"]
        g = {k: sum(z["g"] == k for z in p["r"][:q]) for k in "abcz"}; al = lambda t, k: [f"{t} {num(k)}"] if k else []
        dom = {k: sum(z["nae"] > 0 and s.maior(z, CIRC) == k for z in p["r"][:q]) for k in CIRC}; cat = [C(k, k, num) for k in CLASSE] if cor != "pic" else [["Sem causa?" if k == "X" else PIC[k], num(L[k]), pct(L[k], L["nae"]) + " do NAE"] for k in CIRC if k != "X" or T["X"]]
        barras = dict(barras=[[[CIRC[k], float(num(100 * z[k] / z["nae"], 2).replace(",", "."))] for k in CIRC if z[k]] if cor == "pic" else [] for z in p["r"][:q]] or [[]]) if linhas else {}
        return dict(**barras, cards=[["Alimentadores", num(q), f"{pct(q, p['N'])} de {num(p['N'])}"], C("NAE", "nae", num), *cat, C("DEC (h)", "dec", dec), C("FEC", "fec", dec)],
            seg=[["20", pct(p["A"], p["T"]) + " do NAE", vis == "20" or vis == "n" and q == p["k"]], ["80", num(p["b"]) + " AL", vis == "80" or vis == "n" and q == p["b"]], ["todos", num(p["N"]) + " AL", vis == "todos" or vis == "n" and q == p["N"]]],
            faixa=[str(max(1, q)), str(max(1, p["N"])), str(q), "/ " + num(p["N"]), pct(L["nae"], T["nae"]), not p["T"]],
            filtros=[NOMES[c] + (": " + (f"{len(f[c])} marcados" if len(f[c]) > 1 else f[c][0]) if f.get(c) else "") for c in TODOS],
            leg=(["T1", "T2", "T3"] if cor == "classe" else [x for k in CIRC for x in al(PIC[k], dom[k])] if cor == "pic" else al("Nos 20%", g["a"]) + al("Até 80%", g["b"]) + al("Demais", g["c"])) + al("Sem NAE", g["z"]) + al("Fora da lista", len(s.A) - q),
            **(dict(linhas=[[str(z["pos"]), z["al"], f"{s.A[z['i']]['se']}, {s.A[z['i']]['polo']}", num(z["nae"]), pct(z["nae"], p["T"]), pct(z["ac"], p["T"])] for z in p["r"][:q]] or [["Nenhum NAE com esses filtros."]]) if linhas else {}))

    maior = staticmethod(lambda z, cs: max(cs, key=lambda k: z[k]))      # empate: o primeiro da ordem, igual à página
    def mapa(s, f, vis, n=10, cor="classe", sel=None):
        """Cor e brilho de cada trecho (aceso = alimentador na lista e com NAE naquela classe) e a bolinha de cada alimentador."""
        p = s.pareto(f); q = s.quantos(p, vis, n); por = {z["i"]: z for z in p["r"][:q] if z["nae"]}; o = []; brilho = lambda i: 1 if sel in (None, i) else .35; cor1 = lambda z: COR[z["g"]] if cor == "pareto" else CIRC[s.maior(z, CIRC)] if cor == "pic" else CLASSE[s.maior(z, CLASSE)]
        for i, c in s.G:
            z = por.get(i)
            if not z or not (z[c] or not any(z[k] for k in s.tracos[i])): o.append([COR["z"], 0]); continue
            o.append([CLASSE[c] if cor == "classe" and z[c] else cor1(z), brilho(i)])
        m = p["r"][0]["nae"] if p["r"] else 0
        return [o, [[COR["z"], 0, 0] if i not in por else [cor1(por[i]), brilho(i), float(Decimal(3.5 + 5.5 * (por[i]["nae"] / m) ** .5).quantize(Decimal("0.01"), ROUND_HALF_UP))] for i in range(len(s.A))]]

    def sorteia(s, rnd, campos=None):
        """Um filtro que dá para montar na tela: cada campo escolhe entre as opções que ainda têm NAE."""
        f = {}
        for c in rnd.sample(TODOS, campos or rnd.randint(1, 5)):
            o = [z[0] for z in s.opcoes(f, c, ()) if z[2] != "0"]; f[c] = sorted(rnd.sample(o, min(len(o), rnd.choice((1, 1, 1, 2, 3)))), key=o.index)
        return f
