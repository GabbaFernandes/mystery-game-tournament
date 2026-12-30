/* Tela de ajustes: controles, biblioteca (pastas, releitura e downloads), som, ajuda e a primeira execução. */

/* ===================== ajustes ===================== */
function renderAjustes() {
  const p = STEAM.pastas.filter(p => p.tipo);
  $("#ajustes").innerHTML =
    `<button class="mbtn" id="bPads"><b>Testar controles</b><small>${pl(pads().length, "controle reconhecido", "controles reconhecidos")} pela Steam</small></button>
    <button class="mbtn" id="bPastas"><b>Biblioteca</b><small>${p.length ? `${pl(STEAM.ids.length, "jogo ou atalho", "jogos e atalhos")} em ${esc(p[0].pasta)}` : "Steam não encontrada: aponte a pasta aqui"}</small></button>
    <button class="mbtn" id="bRegras"><b>Regras dos jogos</b><small>${B.pacotes.length ? pl(B.pacotes.length, "pacote importado", "pacotes importados") : "Pacotes para importar, exportar e compartilhar"}</small></button>
    <button class="mbtn" id="bSound"><b>Som</b><small>${SOM ? "Ligado" : "Desligado"}</small></button>
    <button class="mbtn" id="bAviso"><b>Ouvir o aviso de tempo</b><small>${SOM ? "Despertador e gongos, como no fim do tempo" : "O som está desligado"}</small></button>
    <button class="mbtn" id="bHelp"><b>Como usar</b><small>Botões, fichas nos arcades e resultado</small></button>
    <button class="mbtn" id="bDiag"><b>Algo deu errado?</b><small>Grava um arquivo de diagnóstico, sem nomes</small></button>
    <button class="mbtn" id="bVersao"><b>Versão ${esc(mgt.versao)}</b><small>${esc(resumoVersao())}</small></button>
    ${emJogo() ? `<button class="mbtn" id="bApaga"><b>Apagar torneio</b><small>${F.TIPOS[S.T.tipo].nome} · ${pl(S.players.length, "jogador", "jogadores")}. A biblioteca e os nomes ficam</small></button>` : ""}`;
  $("#bVersao").onclick = telaVersao;
  if (emJogo()) $("#bApaga").onclick = apagaTorneio;
  $("#bDiag").onclick = telaDiagnostico;
  $("#bPads").onclick = telaPads;
  $("#bPastas").onclick = telaPastas;
  $("#bSound").onclick = () => {
    SOM = !SOM;
    save();
    render();
    beep(660, 0.1);
  };
  $("#bRegras").onclick = telaPacotes;
  $("#bAviso").onclick = () => avisoTempo(true);
  $("#bHelp").onclick = () =>
    modal(`<h2>Como usar</h2><ol>
  <li><b>Direcional</b> anda, <b>A</b> confirma e <b>B</b> volta. No DualShock: ✕ e ○.</li>
  <li><b>L1 e R1</b> trocam de etapa ou de aba. Em Meus jogos, <b>X</b> (□) edita o jogo.</li>
  <li><b>Abrir na Steam</b> abre o jogo e trava o controle aqui até ele fechar.</li>
  <li>Nos arcades: <b>Select</b> (Share) põe ficha e <b>Start</b> (Options) entra.</li>
  <li>Acabou? Feche o jogo e <b>segure A</b> no nome do vencedor.</li></ol>
  <p class="muted">O torneio fica salvo neste PC. Errou o vencedor? Use Desfazer. Mouse e teclado também funcionam.</p>`);
}

// Apaga o torneio, com as fotos do Desfazer. Jogadores e regras continuam escolhidos para o próximo.
async function apagaTorneio() {
  if (
    !(await ask("Apagar este torneio? As partidas e os resultados somem, e não dá para desfazer.", "Apagar"))
  )
    return;
  S = { ...fresh(), players: S.players, opts: S.opts };
  H = [];
  ANT = null;
  foco = null;
  save();
  irPara("inicio");
  flash("Torneio apagado");
}

/* ===================== diagnóstico ===================== */
// Só números e tipos. Nomes de jogadores e de jogos vão em "nomes" para serem tirados das mensagens de erro.
function dadosDiagnostico() {
  const T = S.T,
    m = emJogo() && atual(),
    sim = x => (x ? "sim" : "não");
  return {
    nomes: [
      ...new Set([
        ...KNOWN,
        ...S.players,
        ...Object.values(TODOS).flatMap(g => [g.nome, ORIG[g.id]?.nome]),
        ...Object.values(B.nomes),
        ...B.listas.map(l => l.nome),
        ...B.pacotes.map(p => p.nome),
      ]),
    ].filter(x => typeof x === "string"),
    linhas: [
      ["Modo Jogo", sim(mgt.gamescope)],
      ["Tela", `${innerWidth}×${innerHeight}, zoom ${devicePixelRatio.toFixed(2)}`],
      [
        "Controles",
        pads()
          .map(g => `${g.id} (${g.mapping || "fora do padrão"})`)
          .join("; ") || "nenhum",
      ],
      [
        "Pastas da Steam",
        STEAM.pastas
          .map(p => `${TIPO[p.tipo] || "não encontrada"}${p.extra ? ", apontada" : ""}, ${p.n || 0} jogos`)
          .join("; ") || "nenhuma",
      ],
      [
        "Jogos",
        `${STEAM.ids.length} lidos, ${STEAM.roleta.length} com versus, ${aConfirmar().length} em dúvida, ${ligados().length} ligados`,
      ],
      ["Leitura da Steam", STEAM.erro ? "com erro" : "sem erro"],
      [
        "Lista pública",
        STEAM.info.quando
          ? `de ${new Date(STEAM.info.quando).toLocaleDateString("pt-BR")}${STEAM.info.velha ? ", formato antigo" : ""}`
          : "não baixada",
      ],
      [
        "Biblioteca",
        `${Object.keys(B.edit).length} editados, ${B.manual.length} físicos, ${B.fora.length} tirados, ${B.listas.length} listas, ${B.pacotes.length} pacotes`,
      ],
      [
        "Torneio salvo",
        { ok: "abriu normal", novo: "primeiro uso", copia: "recuperado da cópia", perdido: "não abriu" }[
          mgt.situacao()
        ],
      ],
      [
        "Torneio",
        !emJogo()
          ? "nenhum aberto"
          : `${S.opts.formato}, ${S.players.length} jogadores, ${T.ms.filter(x => x.w).length} de ${T.ms.length} partidas, ${T.camp != null ? "encerrado" : m?.cur ? "jogo sorteado" : "esperando sorteio"}`,
      ],
      ["Regras", JSON.stringify(S.opts)],
      ["Som", sim(SOM)],
    ],
  };
}
async function telaDiagnostico() {
  const d = dadosDiagnostico();
  modal(
    `<h2>🩺 Diagnóstico</h2><p>Este arquivo ajuda a descobrir o que deu errado. <b>Não tem nomes</b> de jogadores, de jogos nem de pastas, e nada é enviado: você manda para quem quiser.</p>
    <p class="muted">Faça isto logo depois do problema, sem fechar o app.</p>
    <div class="row"><button class="gold" id="bGravaDiag">Gravar o arquivo</button></div>
    <pre class="diag">${esc(await mgt.diagnostico(d))}</pre>`,
  );
  $("#bGravaDiag").onclick = async () => {
    const f = await mgt.gravaDiagnostico(d);
    if (!f) return flash("Não consegui gravar o arquivo");
    modal(
      `<h2>🩺 Arquivo gravado</h2><p class="caminho">${esc(f)}</p><p>Mande o arquivo e conte o que estava fazendo, o que esperava e o que aconteceu.</p>`,
    );
    setCur($("#bMClose"));
  };
  setCur($("#bGravaDiag"));
}

/* ===================== teste de controles ===================== */
let padLoop = null;
// Mostra ao vivo o que cada controle aperta. Aqui só vale segurar B, para poder testar todos os botões.
function telaPads() {
  const order = []; // ordem em que cada controle aparece
  modal(`<h2>🎮 Testar controles</h2>
   <p class="muted">Estes são os controles que a Steam reconheceu. Aperte os botões de cada um: eles ficam amarelos.</p>
   <div class="pads" id="padList"></div>
   <p class="muted"><b>Segure B</b> para sair daqui.</p><p class="muted" style="margin-top:10px">Falta algum? Conecte pela Steam e ele aparece aqui sozinho. Nos jogos, quem cuida dos controles é a Steam.</p>`);
  const names = [
    "A",
    "B",
    "X",
    "Y",
    "L1",
    "R1",
    "L2",
    "R2",
    "Select",
    "Start",
    "L3",
    "R3",
    "↑",
    "↓",
    "←",
    "→",
    "Home",
  ];
  const tick = () => {
    if ($("#modal").classList.contains("hidden") || !$("#padList")) {
      padLoop = null;
      return;
    }
    const gp = pads();
    if (mgt.linux) order.splice(0, order.length, ...gp.map(g => g.index));
    gp.forEach(g => {
      if (!order.includes(g.index)) order.push(g.index);
    });
    for (let i = order.length - 1; i >= 0; i--) if (!gp.find(g => g.index === order[i])) order.splice(i, 1);
    const el = $("#padList");
    if (!gp.length) {
      el.innerHTML = `<div class="pad muted">Nenhum controle reconhecido pela Steam ainda.</div>`;
    } else
      el.innerHTML = order
        .map((ix, n) => {
          const g = gp.find(x => x.index === ix);
          const ax = g.axes.slice(0, 4).map(a => Math.abs(a) > 0.5);
          const stick = ax.some(Boolean);
          return `<div class="pad"><span class="pl">🎮 ${esc(g.id)}</span><span class="pid">${g.mapping === "standard" ? "" : " · ⚠ mapeamento não padrão"}</span>
        <div class="btns">${g.buttons.map((b, i) => `<span class="${b.pressed ? "on" : ""}">${names[i] || i}</span>`).join("")}<span class="${stick ? "on" : ""}">analóg.</span></div></div>`;
        })
        .join("");
    padLoop = requestAnimationFrame(tick);
  };
  if (padLoop) cancelAnimationFrame(padLoop);
  tick();
}
const TIPO = { steam: "Steam completa", biblioteca: "só jogos instalados" };
// Linha que liga a busca de atalhos de PC. Diz exatamente o que sai do PC.
function linhaLoja() {
  const n = STEAM.pc.length,
    ex = STEAM.pc.slice(0, 3).join(", ") + (n > 3 ? "…" : "");
  return `<div class="pasta"><div><b>Procurar atalhos de PC na loja da Steam</b><small>${n ? `Envia à loja da Steam o nome de ${pl(n, "atalho", "atalhos")}: ${esc(ex)}` : "Nenhum atalho de PC para procurar"}</small></div><button id="bLoja">${STEAM.info.loja ? "Ligado" : "Desligado"}</button></div>`;
}
// Biblioteca: pastas lidas, refazer a leitura e o que vem da internet.
function telaPastas() {
  modal(`<h2>📚 Biblioteca</h2><p class="muted">O app lê a Steam toda vez que abre e não altera nada nela. A internet só é usada quando você aperta um botão daqui.</p>
    <div class="pads">${STEAM.pastas.map(p => `<div class="pasta"><div><b>${esc(p.pasta)}</b><small>${p.tipo ? `${TIPO[p.tipo]} · ${pl(p.n, "jogo ou atalho", "jogos e atalhos")}` : "⚠ não encontrada agora (HD desconectado?)"}${p.extra ? "" : " · automática"}</small></div>${p.extra ? `<button data-rp="${esc(p.pasta)}">Tirar</button>` : ""}</div>`).join("") || `<div class="pasta">Nenhuma pasta da Steam encontrada.</div>`}</div>
    <div class="row" style="margin-top:14px"><button class="gold" id="bReler">🔄 Ler a Steam de novo</button><button id="bAddPasta">+ Adicionar pasta</button></div>
    <div class="pads" style="margin-top:14px"><div class="pasta"><div><b>Informações dos jogos</b><small>${STEAM.info.quando ? "Baixadas em " + new Date(STEAM.info.quando).toLocaleDateString("pt-BR") + ". Funciona sem internet" : "Ainda não baixadas"}</small></div><button id="bInfo">${STEAM.info.quando ? "Baixar de novo" : "Baixar"}</button></div>
    ${linhaLoja()}</div>${CREDITO}`);
  $("#bAddPasta").onclick = () => telaEscolher(null);
  $("#bInfo").onclick = baixaInfo;
  $("#bReler").onclick = relerSteam;
  $("#bLoja").onclick = () => {
    trocaLoja();
    telaPastas();
    if (STEAM.info.loja) mgt.info("loja");
  };
  $("#modalBox")
    .querySelectorAll("[data-rp]")
    .forEach(
      e =>
        (e.onclick = async () => {
          await mgt.rmPasta(e.dataset.rp);
          recarrega("Pasta retirada");
        }),
    );
}
// Crédito da base pública. Não há licença formal: o uso se apoia no que o criador escreveu (docs/privacidade.md).
const CREDITO = `<p class="muted credito">Dados: <b>LaunchBox Games Database</b>. Uso com base no que o criador, Jason Carr, escreveu no fórum oficial: dados livres para qualquer aplicativo (forums.launchbox-app.com, tópico 30050). Este app não tem ligação com o LaunchBox.</p>`;
function trocaLoja() {
  STEAM.info.loja = !STEAM.info.loja;
  mgt.loja(STEAM.info.loja);
}
// Lê a Steam outra vez, sem internet, e conta o que mudou. As escolhas da pessoa continuam.
function relerSteam() {
  const antes = new Set(STEAM.ids);
  STEAM = mgt.scan();
  indexa();
  save();
  render();
  telaPastas();
  const novos = STEAM.ids.filter(x => !antes.has(x)).length,
    sairam = [...antes].filter(x => !STEAM.ids.includes(x)).length;
  flash(
    STEAM.erro
      ? "Não consegui ler a Steam"
      : novos || sairam
        ? `Biblioteca atualizada: ${pl(novos, "novo", "novos")}, ${pl(sairam, "saiu", "saíram")}`
        : "Biblioteca lida de novo: nada mudou ✔",
  );
}

/* ===================== primeira execução ===================== */
// Aparece enquanto as informações não foram baixadas. Nada vai para a internet antes do botão.
function telaPrimeira() {
  const falta = faltaSteam();
  if (falta) return telaSemSteam(falta);
  modal(
    `<h2>👋 Vamos montar a sua biblioteca</h2>
    <p>Achei <b>${pl(STEAM.ids.length, "jogo ou atalho", "jogos e atalhos")}</b> na Steam deste PC.</p>
    <p class="muted">Para saber quais têm versus, o app baixa uma lista pública de jogos (LaunchBox, cerca de 115 MB) e compara aqui no PC. Os nomes dos seus jogos não são enviados.</p><div class="pads">${STEAM.pc.length ? linhaLoja() : ""}</div>${CREDITO}
    <div class="row" style="margin-top:14px"><button class="gold" id="bGo1">Baixar e montar</button></div>`,
    "Agora não",
  );
  $("#bGo1").onclick = baixaInfo;
  if ($("#bLoja"))
    $("#bLoja").onclick = () => {
      trocaLoja();
      telaPrimeira();
    };
}
// O que impede de montar a biblioteca: "erro", "pasta" (nenhuma Steam), "vazia" (Steam sem jogos) ou null.
const faltaSteam = () =>
  STEAM.erro ? "erro" : !STEAM.pastas.some(p => p.tipo) ? "pasta" : !STEAM.ids.length ? "vazia" : null;
// Diz o que falta e o que fazer. Sem baixar nada: sem jogos, a lista pública não serve.
function telaSemSteam(falta) {
  const [titulo, oque, fazer] = {
    erro: [
      "Não consegui ler a Steam",
      `A leitura parou no meio: ${esc(STEAM.erro)}`,
      "Abra a Steam uma vez, espere carregar e procure de novo.",
    ],
    pasta: [
      "Não achei a Steam neste PC",
      "O app usa os jogos da sua Steam, e ela não está nas pastas de sempre.",
      "Se ainda não tem a Steam, instale e abra uma vez, com a sua conta. Se ela está em outro lugar ou em outro HD, aponte a pasta.",
    ],
    vazia: [
      "A Steam está aqui, mas sem jogos",
      "Não achei nenhum jogo instalado nem atalho.",
      "Instale um jogo, ou adicione um atalho na Steam, e procure de novo. Se os jogos estão em outro HD, aponte a pasta.",
    ],
  }[falta];
  modal(
    `<h2>🔍 ${titulo}</h2><p>${oque}</p><p class="muted">${fazer}</p>
    <div class="row" style="margin-top:14px"><button class="gold" id="bGo1">Procurar de novo</button><button id="bApontar">Apontar a pasta</button></div>
    <p class="muted">Dá para jogar sem a Steam também: em Meus jogos, crie jogos físicos.</p>`,
    "Agora não",
  );
  $("#bGo1").onclick = () => {
    STEAM = mgt.scan();
    indexa();
    save();
    render();
    const ainda = faltaSteam();
    if (ainda || !STEAM.info.quando) telaPrimeira();
    else telaPronta();
    setCur($("#bGo1") || $("#bConfere") || $("#bMClose"));
    if (ainda) flash("Procurei de novo e ainda não achei");
  };
  $("#bApontar").onclick = () => telaEscolher(null);
}
// O erro do download em palavras que ajudam. Os textos em inglês vêm do sistema.
function porQueNaoBaixou(erro) {
  if (/ENOSPC|no space/i.test(erro)) return "O disco está cheio. Libere uns 300 MB e tente de novo.";
  if (/fetch|network|timeout|terminated|aborted|socket|ECONN|ENOTFOUND/i.test(erro))
    return "Parece que este PC está sem internet, ou a conexão caiu no meio. Conecte e tente de novo: é só na primeira vez.";
  if (/^HTTP/.test(erro)) return `O site da lista não respondeu direito (${erro}). Tente de novo mais tarde.`;
  if (/incompleto|formato/.test(erro))
    return `A lista veio com problema (${erro}). Tente de novo. Se repetir, o app precisa de uma atualização.`;
  return `Algo deu errado: ${erro}. Tente de novo.`;
}
function baixaInfo() {
  modal(
    `<h2>📥 Montando a biblioteca</h2><p id="prog">Conectando…</p><p class="muted">Pode fechar esta janela: continua em segundo plano.</p>`,
  );
  mgt.info("tudo");
}
function telaPronta(erro) {
  const n = aConfirmar().length,
    v = GAMES.filter(g => g.steam).length;
  if (erro)
    modal(
      `<h2>Não deu para baixar</h2><p>${esc(porQueNaoBaixou(erro))}</p>${STEAM.info.quando ? `<p class="muted">As informações que você já tinha continuam valendo.</p>` : ""}<div class="row"><button class="gold" id="bDeNovo">Tentar de novo</button></div>`,
    );
  else if (faltaSteam()) return telaPrimeira(), setCur($("#bGo1"));
  else if (!v)
    modal(
      `<h2>Nenhum jogo com versus ainda</h2><p>Li ${pl(STEAM.ids.length, "jogo ou atalho", "jogos e atalhos")}, mas não achei versus confirmado em nenhum.</p><p class="muted">${n ? `Em ${pl(n, "jogo", "jogos")} não deu para ter certeza. Comecem por eles.` : "Sabem que algum tem? Liguem em Meus jogos. Lá também dá para criar jogos físicos."}</p><div class="row">${n ? `<button class="gold" id="bConfere">Conferir ${n}</button>` : ""}<button id="bVerJogos">Ver os meus jogos</button></div>`,
      "Agora não",
    );
  else
    modal(
      `<h2>✔ Biblioteca pronta</h2><p><b>${pl(v, "jogo", "jogos")}</b> com versus já na roleta.</p>${n ? `<p class="muted">Em ${pl(n, "jogo", "jogos")} não deu para ter certeza. Vale conferir.</p><div class="row"><button class="gold" id="bConfere">Conferir ${n}</button></div>` : ""}`,
      "Pronto",
    );
  if ($("#bDeNovo")) $("#bDeNovo").onclick = baixaInfo;
  if ($("#bConfere")) $("#bConfere").onclick = () => telaConf();
  if ($("#bVerJogos"))
    $("#bVerJogos").onclick = () => {
      fechaModal();
      for (const k in fil) fil[k] = [];
      fil.sit = ["sem"];
      vindoDoTorneio = false;
      irPara("jogos");
    };
  setCur($("#bDeNovo") || $("#bConfere") || $("#bVerJogos") || $("#bMClose"));
}
// Navegador de pastas; d = null mostra os discos.
async function telaEscolher(d) {
  const r = await mgt.dirs(d);
  modal(`<h2>📁 Onde está a Steam?</h2><p class="caminho">${esc(r.pasta || "Escolha por onde começar")}</p>
    <div class="row">${r.pasta ? `<button id="bUsar" class="${r.ok ? "green" : ""}" ${r.ok ? "" : "disabled"}>${r.ok ? "✔ Usar esta pasta" : "A Steam não está aqui"}</button><button id="bAcima">⬆ Voltar uma pasta</button>` : ""}</div>
    <div class="plist">${r.lista.map(x => `<div class="pitem" data-d="${esc(x.p)}">${x.s ? "⭐" : "📁"} ${esc(x.n)}</div>`).join("") || `<p class="muted">Pasta vazia.</p>`}</div>`);
  if (r.pasta) {
    $("#bAcima").onclick = () => telaEscolher(r.acima);
    $("#bUsar").onclick = async () => {
      const p = await mgt.addPasta(r.pasta);
      if (p) recarrega("Pasta adicionada ✔");
      else flash("Não achei a Steam nessa pasta");
    };
  }
  $("#modalBox")
    .querySelectorAll("[data-d]")
    .forEach(e => (e.onclick = () => telaEscolher(e.dataset.d)));
  $("#modalBox").scrollTop = 0;
  setCur($("#bUsar:not(:disabled)") || $("#modalBox [data-d]") || $("#bAcima"));
}
// Recarrega a página para ler a Steam do zero; o aviso atravessa pelo sessionStorage.
function recarrega(msg) {
  save();
  try {
    sessionStorage.aviso = msg;
    sessionStorage.tela = "ajustes";
  } catch {}
  mgt.reload();
}
