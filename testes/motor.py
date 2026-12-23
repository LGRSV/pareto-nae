"""Compara a conta da página (motor.js, no Node) com a conta em Python em milhares de cenários. Uso: python motor.py pasta_do_site"""
import json, random, subprocess, sys, time
from pathlib import Path
from conta import Conta, TODOS, CAMPOS, HOJE
P = Path(sys.argv[1]).resolve(); c = Conta(P); r = random.Random(2026); t0 = time.time(); J = lambda n: json.loads((P/n).read_text(encoding="utf-8"))
pares = {(c.V["causa"][a], c.V["subcausa"][b]) for a, b in c.V["pares"]}; lista = [tuple(x[:2]) for x in J("pic.json")]; assert len(lista) == len(set(lista)) and set(lista) == pares, "pic.json não tem todas as causas, ou sobra alguma"
assert c.pareto({})["T"] == 106048 and [c.pareto({}, (12 * y, 12 * y + 11, True))["T"] for y in range(7)] == [129524, 126527, 126234, 123170, 116936, 107169, 106048], "total do ano diferente da base do TMAE"
V = {k: c.V[k] if k in CAMPOS else sorted({a[k] for a in c.A}) for k in TODOS}; NS = (1, 2, 5, 10, 33, 66, 100, 151, 250, 327, 328, 999)
F = [({}, p) for p in [HOJE, (0, 83, False), (0, 83, True), (35, 36, False), (83, 83, False), (0, 0, True)] + [(12 * y, 12 * y + 11, b) for y in range(7) for b in (False, True)]] + [({k: [v]}, HOJE) for k in TODOS for v in V[k]]
F += [({"classe": [a], "regional": [b], "expurgo": [d]}, c.periodo_ao_acaso(r)) for a in V["classe"] for b in V["regional"] for d in V["expurgo"]]
while len(F) < 760: p = c.periodo_ao_acaso(r); F.append((c.sorteia(r, per=p), p))
E = [dict(f=f, per=p, vis=v, n=n, campo=r.choice(TODOS), dois=j % 9 == 0 and v == "20") for j, (f, p) in enumerate(F) for v, n in [("20", 0), ("80", 0), ("todos", 0), ("n", r.choice(NS))]]
JS = """const fs=require('fs'),vm=require('vm'),z=require('zlib'),D=process.argv[1]+'/',J=n=>JSON.parse(fs.readFileSync(D+n+'.json','utf8'));vm.runInThisContext(fs.readFileSync(D+'motor.js','utf8')+';globalThis.M={leBase,cubo,pareto,quantos,soma,contagem,nomePeriodo,naePorTrecho,paretoTrechos}');
const a=J('alimentadores'),v=J('valores'),tr=J('trechos'),u=z.gunzipSync(fs.readFileSync(D+'nae.bin.gz')),b=M.leBase(u.buffer.slice(u.byteOffset,u.byteOffset+u.length),v,J('pic')),E=JSON.parse(fs.readFileSync(0,'utf8'));let p,ch;
console.log(JSON.stringify(E.map(e=>{const f=Object.fromEntries(Object.entries(e.f).map(([k,x])=>[k,new Set(x)])),[de,ate,pr]=e.per,c=JSON.stringify([e.f,e.per]);if(c!==ch){p=M.pareto(a,v,f,M.cubo(b,a,v,f,pr),de,ate);ch=c}const q=M.quantos(p,e.vis,e.n),L=p.r.slice(0,q),l=L.map(x=>x.i);
const g=e.dois?(s=>[[1,2],[3]].map(k=>{const y=M.paretoTrechos(s,a,tr,l,k);return [y.N,y.T,y.k,y.b,y.A,y.sem,y.r.length,y.r.slice(0,50).map(x=>[x.i,x.t,x.nae,x.ac,x.nome,x.metros])]}))(M.naePorTrecho(b,a,v,f,de,ate,pr,tr,l)):0;
return [p.N,p.T,p.k,p.b,p.A,q,M.soma(L),M.soma(p.r),l,[...M.contagem(b,a,v,f,de,ate,pr,e.campo,new Set(l))].map(([k,n])=>[k,...n]).sort((x,y)=>x[0]<y[0]?-1:1),M.nomePeriodo(v,de,ate),g]})))"""
R = json.loads(subprocess.run(["node", "--max-old-space-size=4000", "-e", JS, str(P)], input=json.dumps(E), capture_output=True, text=True, encoding="utf-8", check=True).stdout); ruins = dois = 0
from conta import periodo
perto = lambda a, b: all(abs(a[k] - b[k]) < 1e-9 for k in b)
for e, x in zip(E, R):
    per = tuple(e["per"]); p = c.pareto(e["f"], per); q = c.quantos(p, e["vis"], e["n"]); L = p["r"][:q]; l = [z["i"] for z in L]; o = sorted([z[0], int(z[1].replace(".", "")), int(z[2].replace(".", ""))] for z in c.opcoes(e["f"], e["campo"], l, per))
    ok = [x[:6] == [p["N"], p["T"], p["k"], p["b"], p["A"], q], perto(x[6], c.soma(L)), perto(x[7], c.soma(p["r"])), x[8] == l, x[9] == o, x[10] == periodo(*per[:2])]
    if e["campo"] in e["f"] and p["T"]: ok.append(sum(z[1] for z in o if z[0] in e["f"][e["campo"]]) == c.soma(L)["nae"])        # as opções marcadas somam o NAE da lista
    if e["dois"]:
        dois += 1; g = c.segundo(e["f"], l, per); ok.append(x[11] == [[y["N"], y["T"], y["k"], y["b"], y["A"], y["sem"], len(y["r"]), [[z["i"], z["t"], z["nae"], z["ac"], z["nome"], z["metros"]] for z in y["r"][:50]]] for y in g]); ok.append(sum(y["T"] + y["sem"] for y in g) == c.soma(L)["nae"])
    if not all(ok): ruins += 1; ruins < 5 and print("ERRO", ok, {k: e[k] for k in ("f", "per", "vis", "n", "campo")})
print(f"{len(E)} cenários em {len(F)} filtros e períodos, {dois} com segundo Pareto, {ruins} errados, {time.time() - t0:.0f} s"); sys.exit(ruins > 0)
