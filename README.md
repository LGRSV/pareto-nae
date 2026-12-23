# Pareto do NAE no mapa

Mapa dos 328 alimentadores do Tocantins com o Pareto do NAE de 2026 (01/01 a 06/12).

Site: https://lgrsv.github.io/pareto-nae/

## O que dá para fazer

- **Visualização:** 20% AL (os 20% de alimentadores com mais NAE), 80% NAE (o menor grupo que junta 80% do NAE) ou Todos.
- **Maiores NAE:** faixa que escolhe quantos alimentadores entram, do maior NAE para o menor.
- **Filtros:** regional, polo, classe, causa, subcausa, recorte e expurgo. Todos os números mudam junto.
- **Cor da rede:** T1, T2 e T3, com a classe por trecho do ARGOS 2.1, ou a posição no Pareto.
- **Fundo:** satélite, ruas ou sem mapa.

## Regra do Pareto

- Alimentador sem NAE também conta no total.
- 20% AL: 0,2 × número de alimentadores do filtro, arredondado, no mínimo 1.
- 80% NAE: o alimentador que cruza a linha dos 80% entra no grupo.
- Empate: ordem alfabética do código do alimentador.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html`, `pagina.js` | a página e o mapa |
| `motor.js` | a conta do Pareto |
| `alimentadores.json` | código, regional, polo, subestação e município |
| `nae.json` | NAE somado por alimentador, classe, causa, subcausa, recorte e expurgo, com DEC e FEC; os números das colunas 2 a 6 apontam para `valores.json` |
| `geometria.json` | traçado da média tensão por alimentador e classe |
| `contorno.json`, `subestacoes.json` | divisa do estado e subestações |

Para atualizar, troque os arquivos `.json` mantendo o formato. Para abrir no computador: `python -m http.server` nesta pasta.
