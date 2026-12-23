# Pareto do NAE no mapa

Mapa dos 328 alimentadores do Tocantins com o Pareto do NAE de 2026 (01/01 a 06/12).

Site: https://lgrsv.github.io/pareto-nae/

## O que dá para fazer

- **Visualização:** 20% AL (os 20% de alimentadores com mais NAE), 80% NAE (o menor grupo que junta 80% do NAE) ou Todos.
- **Maiores NAE:** faixa que escolhe quantos alimentadores entram, do maior NAE para o menor.
- **Filtros:** regional, polo, classe, causa, subcausa, recorte e expurgo. Dentro de cada filtro, o NAE de cada opção na lista e no total.
- **Números:** alimentadores, NAE, T1, T2, T3, DEC e FEC da lista, e quanto isso é do total. Tudo muda junto com a faixa e os filtros.
- **Mapa:** a rede acende na cor da classe (T1, T2 e T3, a classe por trecho do ARGOS 2.1) ou da posição no Pareto. Alimentador pequeno demais para o zoom vira uma bolinha, com tamanho pelo NAE. Filtrar regional ou polo leva o mapa até a área.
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

## Como atualizar

1. Mude os arquivos em `homolog/` e envie. A versão aparece em https://lgrsv.github.io/pareto-nae/homolog/
2. Os testes de `testes/` rodam sozinhos no GitHub Actions: refazem a conta em Python e comparam com cada número da tela, usando a página como uma pessoa.
3. Com tudo certo, copie `homolog/` para a raiz.
