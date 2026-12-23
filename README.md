# Pareto do NAE no mapa

Mapa dos 328 alimentadores do Tocantins com o Pareto do NAE, de janeiro de 2020 a 06/12/2026.

Site: https://lgrsv.github.io/pare## O que dá para fazer

- **Linha do tempo:** NAE de cada mês de 2020 a 2026. Clique num ano ou em Tudo, arraste um período qualquer ou aperte Tocar para passar ano a ano. Tudo na página muda junto.
- **Visualização:** 20% AL (os 20% de alimentadores com mais NAE), 80% NAE (o menor grupo que junta 80% do NAE) ou Todos.
- **Maiores NAE:** faixa que escolhe quantos alimentadores entram, do maior NAE para o menor.
- **Filtros:** regional, polo, classe, PIC, causa, subcausa, recorte e expurgo. Dentro de cada filtro, o NAE de cada opção na lista e no total.
- **Números:** alimentadores, NAE, T1, T2, T3 (ou os círculos do PIC), DEC e FEC da lista, e quanto isso é do total. DEC e FEC existem a partir de 2023.
- **Mapa:** a rede acende na cor da classe (T1, T2 e T3, a classe por trecho do ARGOS 2.1), da posição no Pareto ou do PIC. Alimentador pequeno demais para o zoom vira uma bolinha, com tamanho pelo NAE. Tela cheia mantém a lista e a linha do tempo.
- **Gráfico:** cada alimentador da lista, ano a ano.
- **2º Pareto:** os trechos dos alimentadores escolhidos, T1 e T2 juntos e T3 separado; clicar num trecho mostra ele no mapa.
- **Excel:** baixa a seleção (período, filtros e quantidade) com tabelas dinâmicas e segmentações.
- **Preventivas:** as substituições preventivas de conexão (2020 a 2024) ficam fora, para os anos serem comparáveis; a caixa Preventivas põe de volta.

m mapa.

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
| `nae.bin.gz` | NAE somado por mês, alimentador, trecho, classe, causa, subcausa, recorte e expurgo, com DEC e FEC, em colunas (o formato está em `motor.js`, função `leBase`); os nomes estão em `valores.json` |
| `pic.json` | círculo do PIC (Preocupação, Influência, Controle) de cada causa e subcausa |
| `trechos.json`, `tracado/` | lista dos trechos de cada alimentador e o traçado de cada um, carregado quando a pessoa abre um trecho |
| `excel.js`, `modelo_excel.json` | o Excel da seleção |
| `geometria.json` | traçado da média tensão por alimentador e classe |
| `contorno.json`, `subestacoes.json` | divisa do estado e subestações |

## Como atualizar

1. Mude os arquivos em `homolog/` e envie. A versão aparece em https://lgrsv.github.io/pareto-nae/homolog/
2. Os testes de `testes/` rodam sozinhos no GitHub Actions: refazem a conta em Python e comparam com cada número da tela, usando a página como uma pessoa.
3. Com tudo certo, copie `homolog/` para a raiz.
