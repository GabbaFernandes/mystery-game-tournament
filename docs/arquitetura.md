# Como o código é organizado

Electron puro, sem bibliotecas nem etapa de compilação. São dois lados, que só conversam pelo `preload.js`.

## `src/principal/`: acesso ao PC

| Arquivo | O que faz |
|---|---|
| `main.js` | Janela, abrir o jogo pela Steam e vigiar se ele está aberto, atender os pedidos da tela |
| `preload.js` | A ponte: tudo que a tela pode pedir está aqui, no objeto `mgt` |
| `disco.js` | Gravação segura e recuperação do torneio |
| `steam.js` | Lê a Steam: pastas, atalhos, jogos instalados, capas. Nunca escreve nela |
| `vdf.js` | Formatos de arquivo da Steam |
| `internet.js` | Baixa e resume a base pública; decide versus, coop ou dúvida. Roda em processo separado |
| `atualiza.js` | Procura a versão nova no GitHub, baixa e confere. Roda em processo separado |
| `instala.js` | Troca o AppImage ou chama o instalador de Windows, e reabre o app |
| `pacotes.js` | Lê, confere e grava arquivos de regras |
| `diagnostico.js` | Anota erros enquanto o app está aberto e monta o arquivo de diagnóstico, sem nomes |
| `pads-linux.js` | Lê os controles no Linux. No Windows, quem lê é o navegador |

## `src/tela/`: o que aparece

Os arquivos dividem as mesmas variáveis globais. A ordem de carga está no `index.html`, e `fim.js` é o último.

| Arquivo | O que faz |
|---|---|
| `formatos.js` | Regras dos campeonatos, sem nada de tela. Também roda sozinho nos testes |
| `games.js` | Junta a leitura da Steam com o que a pessoa mudou |
| `regras.js` | Monta a regra de um jogo pelo gênero; tela dos pacotes |
| `app.js` | Estado, salvar, desfazer, navegação e janelas |
| `controle.js` | Cursor, teclado na tela, perguntas e trava durante o jogo |
| `montagem.js` | Início, jogadores e formato |
| `torneio.js` | Chave, tabelas, sorteio, resultado e tempo |
| `roleta.js` | Máquina de sorteio, sons e festa |
| `jogos.js` | Meus jogos: filtros, edição, listas e conferência |
| `ajustes.js` | Controles, biblioteca, som, ajuda, apagar o torneio e primeira execução |
| `versao.js` | Aviso de versão nova e as janelas da atualização |

## `src/textos/`: o que se lê

Um arquivo por idioma: `pt-BR`, `en`, `es`, `ja` e `fr`. O português é o modelo: os outros têm as mesmas chaves.

- **Qual vale:** `src/principal/idioma.js` decide e `config.json` guarda. `"auto"` segue o sistema (sem o idioma dele, inglês). Quem já tinha um `torneio.json` antes dos idiomas fica em português. A pessoa troca em Ajustes › Idioma, e a tela recarrega.
- **Na tela**, `src/tela/idioma.js` carrega o arquivo antes de todos os outros. `src/principal/` usa `const { TX } = require("./idioma.js")`, que sempre responde no idioma do momento: não guarde um texto em uma constante.
- **Teclado da tela:** cada idioma tem o seu, em `TX.teclado`: páginas de letras e, em japonês, a tecla que troca か por が.

- Os textos ficam agrupados por tela: `TX.jogos.salvar`. Frase com número ou nome é uma função, `TX.jogos.ligou(3)`, para cada idioma cuidar do plural e da ordem.
- No `index.html`, `data-tx="comum.fechar"` enche o elemento e `data-tx-title="..."` enche o atributo.
- O teste `textos` acusa texto escrito fora daqui, chave que não existe, sem uso ou faltando em um idioma, e texto que ficou em português. Os `telas-*` acusam texto cortado, e o `painel`, regra que não cabe.
- **No torneio salvo,** cada partida guarda o nome e a receita dele (`tx`: chave e números). Ao abrir, `F.renomeia` refaz os nomes no idioma atual. Partida de antes dos idiomas não tem receita e fica com o nome em português. As regras que a pessoa escreveu nunca mudam.
- **Ainda fora:** as listas de `opcionais/`, o `README.md`, o `LEIA-ME.txt` do zip e o nome dos erros técnicos do diagnóstico.

## A cara do app

Cores, letras, espaços, cantos e movimentos têm nome, no primeiro bloco do `style.css`. Mudou ali, mudou no app inteiro; no código, `estilo("ouro")` lê o valor. O teste `estilo` acusa cor, letra ou tempo escrito fora dali e nome que não existe.

O degradê (`--degrade`) é a marca do app: título, jogo sorteado, campeão, botão principal e contorno do que está em jogo. As letras vêm em `src/tela/fontes/`, com as licenças; `--fonte-titulo` é a de letreiro, só em maiúsculas.

A máquina de sorteio é um desenho: as cores dela têm nome (`--maq-...`), mas as medidas ficam em cada peça.

## Estado

| Nome | O que guarda |
|---|---|
| `S` | O torneio: jogadores, opções (`opts`), partidas (`T`), o que já saiu (`saiu`) |
| `B` | A biblioteca da pessoa: ligados, edições, listas, pacotes. Vale para todos os torneios |
| `H` | Fotos do `S` para o Desfazer. Não inclui a biblioteca |
| `STEAM` | A última leitura da Steam. Não é salva |
| `ANT` | O torneio anterior, guardado até o novo começar |

Tudo que é salvo fica em `torneio.json`. Um save antigo passa por `migra()`, em `app.js`: **ao mudar o formato do save, trate o anterior ali**.

A roleta não é guardada. `roleta()` calcula na hora: ligados, menos os que saíram, menos os gêneros no limite.

## Do sorteio ao resultado

1. `draw()` escolhe entre `opcoes()` e abre a máquina. Cancelar não gasta o jogo.
2. `mgt.launch(id)` chama a Steam, só com ids que a leitura encontrou.
3. `main.js` verifica a cada segundo se o jogo está aberto e manda `aberto`, `fechou`, `demora` ou `nao-abriu`.
4. A tela trava os controles em `aberto` e solta em `fechou`.
5. `setWinner()` registra o ponto; `F.resultado()` avança a chave.

## De onde vem a regra de um jogo

Vale o último que existir:

1. modelo do gênero (`MODELOS`, em `regras.js`);
2. `pacote.json` na pasta de dados, opcional e só daquele PC;
3. pacotes importados;
4. o que a pessoa escreveu em Meus jogos.

## Decisões que não são óbvias

- **X11 no Modo Jogo, Wayland no desktop.** O gamescope cuida do foco pelo X11; no desktop do Deck, em X11, o processo de vídeo travava.
- **Controles lidos direto do Linux.** O Chromium não entrega todos os controles virtuais da Steam.
- **Atualizador próprio, sem biblioteca.** São poucas linhas, e o app continua sem dependências. No Linux, o arquivo é baixado ao lado do AppImage e trocado de uma vez: se algo falhar antes, o velho está inteiro. Quem reabre fecha antes tudo que herdou, senão seguraria o arquivo velho no disco.
- **No Windows, o app volta fora da Steam depois de atualizar.** Quem o reabre é o instalador. Fechar e abrir pela Steam resolve.
- **Nada de dados por jogo no código.** Se a leitura erra, melhore a leitura; não crie exceção para um jogo.
