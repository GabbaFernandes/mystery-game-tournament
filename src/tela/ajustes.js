/* Tela de ajustes: controles, biblioteca (pastas, releitura e downloads), som, ajuda e a primeira execução. */

/* ===================== ajustes ===================== */
function renderAjustes() {
  const p = STEAM.pastas.filter(p => p.tipo),
    X = TX.ajustes;
  $("#ajustes").innerHTML =
    `<button class="mbtn" id="bPads"><b>${X.controles}</b><small>${X.controlesTxt(pads().length)}</small></button>
    <button class="mbtn" id="bPastas"><b>${X.biblioteca}</b><small>${p.length ? X.bibliotecaTxt(STEAM.ids.length, esc(p[0].pasta)) : X.bibliotecaSem}</small></button>
    <button class="mbtn" id="bRegras"><b>${X.regras}</b><small>${X.regrasTxt(B.pacotes.length)}</small></button>
    <button class="mbtn" id="bSound"><b>${X.som}</b><small>${SOM ? TX.comum.ligado : TX.comum.desligado}</small></button>
    <button class="mbtn" id="bAviso"><b>${X.aviso}</b><small>${SOM ? X.avisoTxt : X.avisoSemSom}</small></button>
    <button class="mbtn" id="bHelp"><b>${X.ajuda}</b><small>${X.ajudaTxt}</small></button>
    <button class="mbtn" id="bDiag"><b>${X.problema}</b><small>${X.problemaTxt}</small></button>
    <button class="mbtn" id="bIdioma"><b>🌐 ${X.idioma}</b><small>${esc(TX.nomeDoIdioma)}</small></button>
    <button class="mbtn" id="bVersao"><b>${X.versao(esc(mgt.versao))}</b><small>${esc(resumoVersao())}</small></button>
    ${emJogo() ? `<button class="mbtn" id="bApaga"><b>${X.apagaTorneio}</b><small>${X.apagaTorneioTxt(F.TIPOS[S.T.tipo].nome, S.players.length)}</small></button>` : ""}`;
  $("#bVersao").onclick = telaVersao;
  $("#bIdioma").onclick = telaIdioma;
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
    modal(
      `<h2>${X.ajuda}</h2><ol>${X.ajudaPassos.map(x => `\n  <li>${x}</li>`).join("")}</ol>
  <p class="muted">${X.ajudaFim}</p>`,
    );
}

// Apaga o torneio, com as fotos do Desfazer. Jogadores e regras continuam escolhidos para o próximo.
async function apagaTorneio() {
  if (!(await ask(TX.ajustes.apagaTorneioPergunta, TX.comum.apagar))) return;
  S = { ...fresh(), players: S.players, opts: S.opts };
  H = [];
  ANT = null;
  foco = null;
  save();
  irPara("inicio");
  flash(TX.ajustes.apagado);
}

/* ===================== idioma ===================== */
// Cada idioma aparece com o nome dele, para quem não entende o de agora achar o seu.
function telaIdioma() {
  const { atual, auto, lista } = mgt.idioma,
    X = TX.ajustes;
  modal(
    `<h2>🌐 ${X.idioma}</h2><p class="muted">${X.idiomaTxt}</p>
    <div class="escolhas"><button class="esc ${auto ? "on" : ""}" data-id="auto">${X.idiomaDoSistema}</button>${lista.map(x => `<button class="esc ${!auto && x.id === atual ? "on" : ""}" data-id="${x.id}" lang="${x.id}">${esc(x.nome)}</button>`).join("")}</div>`,
  );
  for (const b of document.querySelectorAll("#modalBox [data-id]"))
    b.onclick = () => {
      save();
      try {
        sessionStorage.tela = "ajustes";
      } catch {}
      mgt.trocaIdioma(b.dataset.id);
    };
  setCur($("#modalBox .on"));
}

/* ===================== diagnóstico ===================== */
// Só números e tipos. Nomes de jogadores e de jogos vão em "nomes" para serem tirados das mensagens de erro.
function dadosDiagnostico() {
  const T = S.T,
    m = emJogo() && atual(),
    X = TX.diagnostico,
    sim = x => (x ? X.sim : X.nao);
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
      [X.modoJogo, sim(mgt.gamescope)],
      [X.tela, X.telaTxt(innerWidth, innerHeight, devicePixelRatio.toFixed(2))],
      [
        X.controles,
        pads()
          .map(g => `${g.id} (${g.mapping || X.foraDoPadrao})`)
          .join("; ") || X.nenhum,
      ],
      [
        X.pastas,
        STEAM.pastas.map(p => X.pastaTxt(TIPO[p.tipo] || X.naoEncontrada, p.extra, p.n || 0)).join("; ") ||
          X.nenhuma,
      ],
      [X.jogos, X.jogosTxt(STEAM.ids.length, STEAM.roleta.length, aConfirmar().length, ligados().length)],
      [X.leitura, STEAM.erro ? X.comErro : X.semErro],
      [
        X.lista,
        STEAM.info.quando
          ? X.listaTxt(new Date(STEAM.info.quando).toLocaleDateString(TX.idioma), STEAM.info.velha)
          : X.naoBaixada,
      ],
      [
        X.biblioteca,
        X.bibliotecaTxt(
          Object.keys(B.edit).length,
          B.manual.length,
          B.fora.length,
          B.listas.length,
          B.pacotes.length,
        ),
      ],
      [X.salvo, X.situacoes[mgt.situacao()]],
      [
        X.torneio,
        !emJogo()
          ? X.nenhumAberto
          : X.torneioTxt(
              S.opts.formato,
              S.players.length,
              T.ms.filter(x => x.w).length,
              T.ms.length,
              T.camp != null ? X.encerrado : m?.cur ? X.sorteado : X.esperando,
            ),
      ],
      [X.regras, JSON.stringify(S.opts)],
      [X.som, sim(SOM)],
    ],
  };
}
async function telaDiagnostico() {
  const d = dadosDiagnostico(),
    X = TX.diagnostico;
  modal(
    `<h2>${X.titulo}</h2><p>${X.explica}</p>
    <p class="muted">${X.quando}</p>
    <div class="row"><button class="gold" id="bGravaDiag">${X.gravar}</button></div>
    <pre class="diag">${esc(await mgt.diagnostico(d))}</pre>`,
  );
  $("#bGravaDiag").onclick = async () => {
    const f = await mgt.gravaDiagnostico(d);
    if (!f) return flash(TX.comum.naoGravou);
    modal(`<h2>${X.gravado}</h2><p class="caminho">${esc(f)}</p><p>${X.gravadoTxt}</p>`);
    setCur($("#bMClose"));
  };
  setCur($("#bGravaDiag"));
}

/* ===================== teste de controles ===================== */
let padLoop = null;
// Mostra ao vivo o que cada controle aperta. Aqui só vale segurar B, para poder testar todos os botões.
function telaPads() {
  const X = TX.controles;
  const order = []; // ordem em que cada controle aparece
  modal(`<h2>🎮 ${TX.ajustes.controles}</h2>
   <p class="muted">${X.explica}</p>
   <div class="pads" id="padList"></div>
   <p class="muted">${X.sair}</p><p class="muted solto">${X.falta}</p>`);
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
      el.innerHTML = `<div class="pad muted">${X.nenhum}</div>`;
    } else
      el.innerHTML = order
        .map((ix, n) => {
          const g = gp.find(x => x.index === ix);
          const ax = g.axes.slice(0, 4).map(a => Math.abs(a) > 0.5);
          const stick = ax.some(Boolean);
          return `<div class="pad"><span class="pl">🎮 ${esc(g.id)}</span><span class="pid">${g.mapping === "standard" ? "" : " · " + X.foraDoPadrao}</span>
        <div class="btns">${g.buttons.map((b, i) => `<span class="${b.pressed ? "on" : ""}">${names[i] || i}</span>`).join("")}<span class="${stick ? "on" : ""}">${X.analogico}</span></div></div>`;
        })
        .join("");
    padLoop = requestAnimationFrame(tick);
  };
  if (padLoop) cancelAnimationFrame(padLoop);
  tick();
}
const TIPO = TX.biblioteca.tipo;
// Linha que liga a busca de atalhos de PC. Diz exatamente o que sai do PC.
function linhaLoja() {
  const n = STEAM.pc.length,
    X = TX.biblioteca,
    ex = STEAM.pc.slice(0, 3).join(", ") + (n > 3 ? "…" : "");
  return `<div class="pasta"><div><b>${X.loja}</b><small>${n ? X.lojaTxt(n, esc(ex)) : X.lojaNada}</small></div><button id="bLoja">${STEAM.info.loja ? TX.comum.ligado : TX.comum.desligado}</button></div>`;
}
// Biblioteca: pastas lidas, refazer a leitura e o que vem da internet.
function telaPastas() {
  const X = TX.biblioteca;
  modal(`<h2>📚 ${TX.ajustes.biblioteca}</h2><p class="muted">${X.explica}</p>
    <div class="pads">${STEAM.pastas.map(p => `<div class="pasta"><div><b>${esc(p.pasta)}</b><small>${p.tipo ? X.pastaTxt(TIPO[p.tipo], p.n) : X.pastaSumiu}${p.extra ? "" : " · " + X.automatica}</small></div>${p.extra ? `<button data-rp="${esc(p.pasta)}">${TX.comum.tirar}</button>` : ""}</div>`).join("") || `<div class="pasta">${X.semPasta}</div>`}</div>
    <div class="row solto"><button class="gold" id="bReler">${X.reler}</button><button id="bAddPasta">${X.adicionar}</button></div>
    <div class="pads solto"><div class="pasta"><div><b>${X.info}</b><small>${STEAM.info.quando ? X.infoTxt(new Date(STEAM.info.quando).toLocaleDateString(TX.idioma)) : X.infoSem}</small></div><button id="bInfo">${STEAM.info.quando ? X.baixarDeNovo : X.baixar}</button></div>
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
          recarrega(X.retirada);
        }),
    );
}
// Crédito da base pública. Não há licença formal: o uso se apoia no que o criador escreveu (docs/privacidade.md).
const CREDITO = `<p class="muted credito">${TX.biblioteca.credito}</p>`;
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
      ? TX.biblioteca.naoLeu
      : novos || sairam
        ? TX.biblioteca.atualizada(novos, sairam)
        : TX.biblioteca.nadaMudou,
  );
}

/* ===================== primeira execução ===================== */
// Aparece enquanto as informações não foram baixadas. Nada vai para a internet antes do botão.
function telaPrimeira() {
  const falta = faltaSteam(),
    X = TX.primeira;
  if (falta) return telaSemSteam(falta);
  modal(
    `<h2>${X.titulo}</h2>
    <p>${X.achei(STEAM.ids.length)}</p>
    <p class="muted">${X.explica}</p><div class="pads">${STEAM.pc.length ? linhaLoja() : ""}</div>${CREDITO}
    <div class="row solto"><button class="gold" id="bGo1">${X.baixar}</button></div>`,
    TX.comum.agoraNao,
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
  const X = TX.primeira,
    { titulo, oque, fazer } = X.semSteam[falta];
  modal(
    `<h2>🔍 ${titulo}</h2><p>${oque(esc(STEAM.erro))}</p><p class="muted">${fazer}</p>
    <div class="row solto"><button class="gold" id="bGo1">${X.procurarDeNovo}</button><button id="bApontar">${X.apontar}</button></div>
    <p class="muted">${X.semSteamDica}</p>`,
    TX.comum.agoraNao,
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
    if (ainda) flash(X.aindaNao);
  };
  $("#bApontar").onclick = () => telaEscolher(null);
}
// O erro do download em palavras que ajudam. Os textos em inglês vêm do sistema.
function porQueNaoBaixou(erro) {
  if (/ENOSPC|no space/i.test(erro)) return TX.comum.discoCheio;
  if (/fetch|network|timeout|terminated|aborted|socket|ECONN|ENOTFOUND/i.test(erro))
    return TX.primeira.semRede;
  if (/^HTTP/.test(erro)) return TX.primeira.siteRuim(erro);
  if (/incompleto|formato/.test(erro)) return TX.primeira.listaRuim(erro);
  return TX.comum.deuErrado(erro);
}
function baixaInfo() {
  modal(
    `<h2>${TX.primeira.montando}</h2><p id="prog">${TX.primeira.conectando}</p><p class="muted">${TX.primeira.podeFechar}</p>`,
  );
  mgt.info("tudo");
}
function telaPronta(erro) {
  const n = aConfirmar().length,
    v = GAMES.filter(g => g.steam).length,
    X = TX.primeira;
  if (erro)
    modal(
      `<h2>${X.naoBaixou}</h2><p>${esc(porQueNaoBaixou(erro))}</p>${STEAM.info.quando ? `<p class="muted">${X.continuaValendo}</p>` : ""}<div class="row"><button class="gold" id="bDeNovo">${TX.comum.tentarDeNovo}</button></div>`,
    );
  else if (faltaSteam()) return telaPrimeira(), setCur($("#bGo1"));
  else if (!v)
    modal(
      `<h2>${X.semVersus}</h2><p>${X.semVersusTxt(STEAM.ids.length)}</p><p class="muted">${n ? X.comecemPor(n) : X.sabemQueTem}</p><div class="row">${n ? `<button class="gold" id="bConfere">${X.conferir(n)}</button>` : ""}<button id="bVerJogos">${X.verJogos}</button></div>`,
      TX.comum.agoraNao,
    );
  else
    modal(
      `<h2>${X.pronta}</h2><p>${X.prontaTxt(v)}</p>${n ? `<p class="muted">${X.valeConferir(n)}</p><div class="row"><button class="gold" id="bConfere">${X.conferir(n)}</button></div>` : ""}`,
      TX.comum.pronto,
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
  const r = await mgt.dirs(d),
    X = TX.biblioteca;
  modal(`<h2>📁 ${X.ondeEsta}</h2><p class="caminho">${esc(r.pasta || X.porOnde)}</p>
    <div class="row">${r.pasta ? `<button id="bUsar" class="${r.ok ? "green" : ""}" ${r.ok ? "" : "disabled"}>${r.ok ? X.usarPasta : X.naoEstaAqui}</button><button id="bAcima">${X.acima}</button>` : ""}</div>
    <div class="plist">${r.lista.map(x => `<div class="pitem" data-d="${esc(x.p)}">${x.s ? "⭐" : "📁"} ${esc(x.n)}</div>`).join("") || `<p class="muted">${X.vazia}</p>`}</div>`);
  if (r.pasta) {
    $("#bAcima").onclick = () => telaEscolher(r.acima);
    $("#bUsar").onclick = async () => {
      const p = await mgt.addPasta(r.pasta);
      if (p) recarrega(X.adicionada);
      else flash(X.naoAchei);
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
