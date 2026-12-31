# Mystery Game Tournament

App local (Electron puro) de torneios de sofá com jogos sorteados da biblioteca da Steam. Usado só com o controle, principalmente no Steam Deck.

Converse em português, de forma simples e direta. Código, comentários e textos do app também são em português.

Leia antes de mexer: `docs/arquitetura.md` (código e estado), `docs/desenvolvimento.md` (testes, versões) e `docs/privacidade.md`.

## Decisões do dono do projeto

- **O app é uma casca.** Nada de jogos, capas, ROMs ou textos por jogo no código. A única exceção é `opcionais/`: arquivos que a pessoa baixa e importa se quiser. O app nunca os carrega, instala nem baixa sozinho. Tudo vem da Steam do PC e da base baixada na primeira execução. Se a leitura erra um jogo, melhore a leitura; não crie lista nem exceção para ele.
- **Nada sobre a pessoa sai do PC por padrão.** Internet só quando a pessoa aperta um botão que diz o que envia. A única exceção, decidida pelo dono: ao abrir, o app pergunta ao GitHub se há versão nova, sem enviar nada, e só baixa se a pessoa aceitar. Dá para desligar. A busca de atalhos na loja da Steam vem desligada.
- **Nunca escrever na pasta da Steam.** O app só lê, e só abre ids que a leitura encontrou.
- **Tudo alcançável pelo controle**, sem mouse nem teclado. Quem cuida dos controles e dos jogos é a Steam.
- **Capas e logos** vêm dos arquivos da Steam.
- **Textos do app** só em `src/textos/`, para a tradução. Veja `docs/arquitetura.md`.
- **Cores, letras e espaços** só pelos nomes do começo do `style.css`.
- **Só versus** por enquanto; coop fica para depois.
- **Regras de jogo** são montadas pelo gênero. Não gerar textos com IA: custa, exige internet e pode inventar modos.
- **O torneio nunca se perde.** Gravação só por `disco.js`; save antigo passa por `migra()`.

## Não faça sem o dono pedir

- Pagar assinatura de código, ou publicar os instaladores fora deste repositório.
- Escolher a licença.
- Abrir jogos de verdade em testes, ou mexer nos dados reais de quem usa. Para testar, use `MGT_DADOS` com outra pasta e a Steam de mentira.

## Como trabalhar

1. `git pull` antes de começar: o projeto é editado em mais de um PC.
2. Um ramo por assunto. Junte em `main` depois que o dono experimentar e aprovar.
3. Corrigiu um defeito? Acrescente a verificação nos testes.
4. Rode os testes da área e, antes de juntar, todos. Diga com clareza o que não deu para testar.
5. Anote em `CHANGELOG.md`, em "A seguir". Mudou o comportamento? Atualize `docs/`.
6. Faça `git push` ao terminar, senão o outro PC não vê.

Não coloque nomes de pessoas, e-mails, caminhos de um PC nem nomes de jogos da biblioteca de alguém em código, testes ou documentos. Nomes de jogos só em `opcionais/`.

## Comandos

| Para | Comando |
|---|---|
| Abrir | `npm start` |
| Todos os testes (Linux com gamescope) | `npm test` |
| Alguns testes | `testes/rodar.sh regras telas` |
| Provar que nada sai para a rede | `npm run test:rede` |
| Formatar | `npm run formatar` |
| Instalar no Deck | `ferramentas/instalar.sh` |
| Montar o AppImage | `ferramentas/instaladores/montar.sh linux` |
| Guardar os saves de uma versão lançada | `ferramentas/guardar-saves.sh v0.2.0` |

**No Steam Deck** não há Node: use os scripts de `testes/` direto, que acham o Electron em `~/MysteryGameTournament/electron`. A pasta `~/MysteryGameTournament/app` é só a cópia instalada: edite aqui no repositório e rode o script.

**No Windows** os testes rodam no GitHub a cada envio (`node testes/windows.js`), menos os de controle, e o app já foi testado pelo dono em um PC de verdade. O zip sai de `ferramentas/empacotar-windows.sh`. Se aparecer defeito, olhe primeiro:
- cada controle contar duas vezes (`pads()`, em `controle.js`);
- atalhos que não são da loja não serem percebidos como abertos, o que deixa os controles sem trava e o tempo parado (`running()`, em `main.js`).

## Pendências

O plano completo está em `ROADMAP.md`, e cada item tem uma issue no GitHub, agrupada por versão (milestone). Siga a ordem das fases. Ao terminar um item, marque no roadmap e feche a issue.

- Base do LaunchBox: o dono decidiu seguir com ela, porque o criador liberou o uso no fórum e outros projetos já a usam. Se o LaunchBox reclamar, o dono abre uma issue com outra solução. Não tire o crédito do app.
- O código não tem licença, por decisão do dono. Não escolha uma sem ele pedir.
- O repositório é público: nada de e-mail pessoal nos commits. Use o endereço `noreply` do GitHub.
