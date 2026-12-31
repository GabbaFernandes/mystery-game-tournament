# Mudanças

## 0.6.1 (alpha)

- **Inglês, espanhol, japonês e francês.** O app segue o idioma do sistema, e dá para trocar em Ajustes › Idioma, até no meio de um torneio. Quem já usava continua em português.
- Teclado da tela em cada idioma. Em japonês, com hiragana, katakana e letras latinas.
- O instalador e o desinstalador de Windows falam o idioma do Windows.
- Os testes acusam texto sem tradução, texto cortado e regra que não cabe, em todos os idiomas.

## 0.6.0 (alpha)

- Todos os textos do app em um arquivo só, `src/textos/pt-BR.js`, prontos para a tradução. Nada muda na tela.
- Cores, letras, espaços e movimentos em um lugar só, no começo do `style.css`. Tamanhos parecidos viraram um só: a diferença é de 1 ou 2 pixels.
- **Visual novo, Fliperama.** A máquina de sorteio aparece no início, no sorteio e no campeão; o degradê do título marca o botão principal, o jogo sorteado e a partida da vez. A tela do campeão mostra o vice e tem "Festejar de novo".
- Letras próprias (Bungee e Barlow, de licença livre) dentro do app, iguais no Linux e no Windows. A menor letra agora tem 16 pixels.
- Os testes comparam cada tela com uma foto aprovada.

## 0.5.0 (alpha)

- O app se atualiza sozinho: ao abrir, procura versão nova e pergunta se quer instalar. Vale para o AppImage e para o instalador de Windows. Dá para desligar em Ajustes › Versão.
- Ajustes › Apagar torneio apaga o torneio em andamento. Jogadores, regras e biblioteca ficam.
- Ajustes em duas colunas, com tudo à vista.

## 0.4.0 (alpha)

- Instalador para Windows e AppImage para Linux e Steam Deck. Atualizar não mexe no torneio nem nas escolhas.
- Ao desinstalar no Windows, o app pergunta se apaga também os torneios. O padrão é guardar.
- Ajustes › Algo deu errado? grava um arquivo de diagnóstico, sem nomes, para mandar a quem for ajudar.
- A versão do app aparece em Ajustes.
- A etiqueta dos jogos físicos ficou mais legível no sorteio e na partida.
- Os testes provam que os saves de todas as versões anteriores abrem na nova.

## 0.2.0 (alpha)

- Mensagens que dizem o que fazer: Steam não encontrada, Steam sem jogos, sem internet, download que caiu e nenhum jogo com versus.
- Com milhares de jogos, o controle continua rápido em Meus jogos.
- Pacote de Windows que roda sem instalar, testado em um PC de verdade.
- Os testes sem janela rodam no GitHub a cada envio, em Linux e Windows. No Windows, os de tela também, com uma Steam de mentira.
- `npm test` funciona logo depois do `npm install`: ele baixa o Electron se faltar.
- `package-lock.json` no repositório, para todos os PCs usarem as mesmas versões.

## 0.1.1 (alpha)

- Pasta `opcionais/`, com uma lista de jogos pronta para baixar e importar.
- Um pacote de regras pode dizer quais jogos têm versus, trazer botões por emulador, valer para qualquer console e separar um jogo em dois modos.
- O nome dos jogos físicos fica legível na roleta com qualquer cor.
- Crédito à LaunchBox Games Database na primeira execução e em Ajustes › Biblioteca.

## 0.1.0 (alpha)

Primeira versão no repositório.

- App local para Steam Deck, no Modo Jogo e no Desktop, usado só com o controle.
- Cinco formatos de campeonato e regras opcionais.
- Biblioteca lida da Steam, com primeira execução guiada e releitura.
- Regras montadas pelo gênero, editáveis e compartilháveis.
- Nenhum dado de jogo embutido e nenhuma conexão sem apertar um botão.
- Gravação segura: com o disco cheio, o torneio salvo não se estraga, e um arquivo estragado é recuperado da cópia.
