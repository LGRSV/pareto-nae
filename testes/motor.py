"""Compara a conta da página (motor.js, no Node) com a conta em Python em milhares de cenários. Uso: python motor.py pasta_do_site"""
import json, random, subprocess, sys, time
from pathlib import Path
from conta import Conta, TODOS, CAMPOS
P = Path(sys.argv[1]).resolve(); c = Conta(P); r = random.Random(2026); t0 = time.time()
pares = {(c.V['causa'][a], c.V['subcausa'][b]) for a, b in zip(c.col['causa'], c.col['subcausa'])}; lista = [tuple(x[:2]) for x in json.loads((P/'pic.json').read_text(encoding='utf-8'))]; assert len(lista) == len(set(lista)) and set(lista) == pares, 'pic.json não tem todas as causas, ou sobra alguma'
V = {k: c.V[k] if k in CAMPOS else sorted({a[k] for a in c.A}) for k in TODOS}
F = [{}] + [{k: [v]} for k in TODOS for v in V[k]]                                                             # cada opção de cada filtro, sozinha
F += [{"classe": [a], "regional": [b], "expurgo": [d]} for a in V["classe"] for b in V["regional"] for d in V["expurgo"]] + [{"classe": [a], "polo": [b], "recorte": [d]} for a in V["classe"] for b in V["polo"] for d in V["recorte"]]
F += [c.sorteia(r) for _ in range(900)]; NS = (1, 2, 5, 10, 33, 66, 100, 151, 250, 327, 328, 999)
E = [dict(f=f, vis=v, n=n, campo=r.choice(TODOS)) for f in F for v, n in [("20", 0), ("80", 0), ("todos", 0)] + [("n", k) for k in r.sample(NS, 2)]]
JS = """const fs=require('fs'),vm=require('vm'),J=n=>JSON.parse(fs.readFileSync(process.argv[1]+'/'+n+'.json','utf8'));vm.runInThisContext(fs.readFileSync(process.argv[1]+'/motor.js','utf8')+';globalThis.M={pareto,quantos,soma,contagem,marcaPic}');
const a=J('alimentadores'),l=J('nae'),v=J('valores'),E=JSON.parse(fs.readFileSync(0,'utf8'));M.marcaPic(l,v,J('pic'));let p,ch;
console.log(JSON.stringify(E.map(e=>{const f=Object.fromEntries(Object.entries(e.f).map(([k,x])=>[k,new Set(x)])),c=JSON.stringify(e.f);if(c!==ch){p=M.pareto(a,l,v,f);ch=c}const q=M.quantos(p,e.vis,e.n),L=p.r.slice(0,q);
return [p.N,p.T,p.k,p.b,p.A,q,M.soma(L),M.soma(p.r),L.map(x=>x.i),[...M.contagem(a,l,v,f,e.campo,new Set(L.map(x=>x.i)))].map(([k,n])=>[k,...n]).sort((x,y)=>x[0]<y[0]?-1:1)]})))"""
R = json.loads(subprocess.run(["node", "-e", JS, str(P)], input=json.dumps(E), capture_output=True, text=True, encoding="utf-8", check=True).stdout); ruins = 0
perto = lambda a, b: all(abs(a[k] - b[k]) < 1e-9 for k in b)
for e, x in zip(E, R):
    p = c.pareto(e["f"]); q = c.quantos(p, e["vis"], e["n"]); L = p["r"][:q]; o = sorted([z[0], int(z[1].replace(".", "")), int(z[2].replace(".", ""))] for z in c.opcoes(e["f"], e["campo"], [z["i"] for z in L]))
    ok = x[:6] == [p["N"], p["T"], p["k"], p["b"], p["A"], q] and perto(x[6], c.soma(L)) and perto(x[7], c.soma(p["r"])) and x[8] == [z["i"] for z in L] and x[9] == o
    if e["campo"] in e["f"] and p["T"]: ok = ok and sum(z[1] for z in o if z[0] in e["f"][e["campo"]]) == c.soma(L)["nae"]        # as opções marcadas somam o NAE da lista
    if not ok: ruins += 1; ruins < 4 and print("ERRO", e, x[:7], [p["N"], p["T"], p["k"], p["b"], p["A"], q])
print(f"{len(E)} cenários em {len(F)} filtros, {ruins} errados, {time.time() - t0:.0f} s"); sys.exit(ruins > 0)
