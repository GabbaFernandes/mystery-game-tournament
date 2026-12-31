# Roadmap até a 1.0

**Hoje: alpha.** Funciona bem em um Steam Deck. Falta provar que funciona no PC dos outros.

| Fase | Versões | Quem usa | Termina quando |
|---|---|---|---|
| **Alpha** (agora) | 0.1 a 0.4 | O dono, no Deck e no notebook | Todas as funções existem e rodam no Deck e no Windows |
| **Beta** | 0.5 a 0.8 | Amigos, cada um no seu PC | A cara, o nome e os idiomas estão prontos |
| **Candidata** | 1.0.0-rc | Os mesmos amigos | Dois torneios inteiros seguidos sem defeito grave |
| **1.0** | 1.0.0 | Qualquer pessoa | |

As fases terminam por critério, não por data. Dentro de uma fase, a ordem é a das versões.

## Alpha

### 0.1: arrumar a casa
- [x] Renumerar: o que foi marcado como 2.0.0 passa a ser 0.1.0. O resto desta lista sai como 0.1.1
- [x] Experimentar no Deck a importação da lista opcional
- [x] Confirmar `npm install` e `npm start` em um PC limpo
- [x] Testar no Deck sem Wi-Fi e logo depois de ligar o aparelho
- [x] Uma issue no GitHub para cada item deste roadmap

### 0.2: Windows
- [x] Achar a Steam, ler a biblioteca e abrir um jogo da loja e um atalho
- [x] Perceber quando um atalho abre e fecha. É o maior risco: disso dependem a trava dos controles e o tempo
- [x] Cada controle contar uma vez só, com Xbox e DualShock
- [x] Testes que rodem no Windows (veja "Testes automáticos")

### 0.3: o que pode mudar o projeto
- [x] **Termos de uso da base do LaunchBox.** O criador liberou o uso no fórum, e outros projetos já usam a base. Decidido: seguir com ela
- [x] Escolher a licença do código. Decidido: sem licença por enquanto
- [x] Biblioteca muito grande e biblioteca quase vazia
- [x] Mensagens claras para: Steam não encontrada, sem internet na primeira vez, nenhum jogo com versus

### 0.4: instalar sem ajuda
Só começa com o ok do dono.
- [x] AppImage para Linux e Deck, e instalador para Windows
- [x] Atualizar sem perder torneio nem escolhas, e desinstalar sem deixar sobras
- [x] Decidir sobre o aviso do Windows para programas sem assinatura: a assinatura é paga. Decidido: sem assinatura por enquanto, com o aviso explicado no README. Rever na 1.0
- [x] Como avisar de versão nova sem quebrar a regra de nada sair do PC sozinho. Decidido: ao abrir, o app pergunta ao GitHub, sem enviar nada, e só baixa se a pessoa aceitar. Dá para desligar

**Para virar beta:** as funções da 1.0 estão todas aqui, não há defeito grave aberto, e uma pessoa de fora instalou e jogou um torneio sem ajuda.

## Beta

A partir daqui não entra função nova. Os itens visuais ficam nesta ordem porque um depende do outro.

### 0.5: primeiros amigos
- [ ] Três a cinco pessoas, com pelo menos um Windows e um Deck que não seja o do dono
- [x] Modelo de issue para defeitos: o que fez, o que esperava, qual aparelho
- [x] Botão que grava um arquivo de diagnóstico sem nomes, para a pessoa mandar se quiser

### 0.6: remodelar a interface
- [x] Listar o que atrapalhou os amigos na 0.5: isso decide o que muda
- [x] Desenhar as telas principais e aprovar **antes** de programar: início, formato, partida, sorteio, campeão
- [x] Definir cores, letras, espaços e movimentos em um lugar só do `style.css`
- [x] Trocar tela por tela, com os testes passando em cada uma
- [x] Legível do sofá: conferir no Deck e em uma TV

### 0.7: identidade
- [ ] Logo, com versões horizontal, quadrada e de uma cor
- [ ] Ícone que se entenda pequeno, para o app, o Windows e a Steam
- [ ] Artes do app na biblioteca da Steam: capa em pé, capa deitada, fundo e logo
- [ ] Capa padrão melhor para jogos sem imagem e para os jogos físicos
- [x] Conferir se o nome já é usado por outro produto. Livre como app e jogo; o nome também é usado, de forma genérica, para torneios de jogo surpresa
- [ ] Guardar os arquivos originais e o direito de uso de cada arte e letra

As capas dos jogos continuam vindo da Steam de cada pessoa.

### 0.8: tradução
- [x] Juntar os textos, antes espalhados pelo código, em um arquivo por idioma
- [x] Português, inglês, espanhol, japonês e francês. O idioma segue o sistema e pode ser trocado em Ajustes
- [x] Traduzir também as regras montadas por gênero
- [ ] Traduzir a página do projeto e as listas de `opcionais/`
- [ ] Revisão de cada idioma por alguém que o fale e jogue

Vem depois da interface para não traduzir texto que ainda vai mudar. O arquivo de textos foi adiantado: na 0.6, os textos novos já nascem nele.

**Para virar candidata:** nada visual ou de texto pendente, e todos os defeitos dos amigos respondidos.

## 1.0

- [ ] Versão candidata: só correções. Defeito grave corrigido recomeça a contagem de torneios
- [x] Histórico do repositório revisado antes de abrir ao público, inclusive o e-mail dos commits
- [ ] Repositório público, com licença, fotos novas e instruções para quem não programa
- [x] Procurar versão nova e atualizar pelo próprio app. Só funciona com o repositório público
- [ ] Página de download com os instaladores e o código de conferência de cada arquivo

## Depois da 1.0

Coop, repositório público de listas de regras, mais idiomas e outras lojas. Ideias novas entram aqui até lá.

## Testes automáticos

| Quando | O que roda | Situação |
|---|---|---|
| A cada mudança | Os testes da área | Já existe |
| Antes de juntar na `main` | Todos, no Deck: `npm test` | Já existe |
| A cada envio ao GitHub | Os testes sem janela, em Linux e Windows, e os de tela no Windows | Já existe |
| Antes de cada versão | Todos, mais `npm run test:rede` | Já existe |
| Antes de cada versão, com instalador | Instalar, abrir, atualizar por cima e desinstalar | Já existe |

O que acrescentar em cada fase:

- **0.2:** abrir o app no Windows com a Steam de mentira. Feito.
- **0.3:** biblioteca com milhares de jogos, medindo o tempo de abertura. Feito.
- **0.4:** saves de todas as versões anteriores abrem na nova. Feito.
- **0.6:** comparar fotos das telas com as aprovadas; contraste e tamanho de letra. Feito.
- **0.8:** nenhum texto sem tradução e nenhum texto cortado, em todos os idiomas. Feito.

Todo defeito corrigido ganha um teste que falharia sem a correção.

## Testes pessoais

O que só uma pessoa percebe: jogo de verdade, controle na mão, som e diversão. Anote cada problema como issue, mesmo pequeno.

### A cada mudança instalada
- [ ] O app abre pelo atalho, no Modo Jogo
- [ ] O que mudou funciona com o controle
- [ ] O torneio que estava aberto continua lá

### Antes de cada versão: um torneio curto
Com quatro nomes, em mata-mata:
- [ ] Sortear, abrir um jogo da loja, um de emulador e um físico
- [ ] Com o jogo aberto, os botões não mexem no app
- [ ] Fechar o jogo e registrar quem venceu
- [ ] Desfazer um resultado
- [ ] Ouvir o gongo do tempo por cima do som do jogo
- [ ] Fechar o app no meio e continuar depois
- [ ] Chegar ao campeão

### Uma vez por fase: noite de jogos
Com pessoas de verdade, sem o dono explicar nada:
- [ ] Onde alguém parou, perguntou ou apertou o botão errado?
- [ ] Alguma regra gerou discussão ou não fez sentido?
- [ ] Algum jogo sorteado não funcionava para dois?
- [ ] Usariam de novo? O que tirariam?

Variar o formato e o número de jogadores a cada noite, para passar pelos cinco formatos até a 1.0.

### Aparelhos a cobrir até a 1.0

| | Deck na mão | Deck na TV | Windows | Outro Linux |
|---|---|---|---|---|
| Controle do Deck | [ ] | – | – | – |
| Dois Xbox | – | [ ] | [ ] | [ ] |
| Dois DualShock ou DualSense | – | [ ] | [ ] | [ ] |
| Um de cada | – | [ ] | [ ] | [ ] |
| Primeira execução | [ ] | – | [ ] | [ ] |
| Sem internet | [ ] | – | [ ] | – |

## O que é defeito grave

Perder ou estragar um torneio, travar, não abrir o jogo, controle sem resposta, ou enviar algo sem permissão. Um defeito grave aberto segura a versão. Os outros podem ficar anotados para a próxima.
