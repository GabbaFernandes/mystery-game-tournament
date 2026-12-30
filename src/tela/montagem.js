/* Telas antes do torneio: início, jogadores e formato (com as regras). */

/* ===================== início ===================== */
// Capas sorteadas para o fundo do início; ficam as mesmas até reabrir o app.
let vitrine = null;
function renderInicio() {
  const t = emJogo(),
    m = t && F.prox(S.T, foco),
    cap = GAMES.filter(g => g.cover);
  if (!vitrine || vitrine.some(id => !TODOS[id]))
    vitrine = F.embaralha(cap)
      .slice(0, 20)
      .map(g => g.id);
  const cont = t
    ? S.T.camp != null
      ? `👑 ${esc(pname(S.T.camp))} venceu`
      : m
        ? `Próxima: ${esc(pname(m.a))} × ${esc(pname(m.b))}`
        : ""
    : "";
  $("#inicio").innerHTML =
    `<div class="vitrine">${vitrine.map(id => `<img src="${esc(G[id].cover)}" alt="">`).join("")}</div>
    <div class="menu"><h1 class="brand">Mystery Game<br>Tournament</h1>
    ${t ? `<button class="mbtn gold" id="bCont"><b>${S.T.camp != null ? "Ver o resultado" : "Continuar torneio"}</b><small>${F.TIPOS[S.T.tipo].nome} · ${pl(S.players.length, "jogador", "jogadores")}${cont ? " · " + cont : ""}</small></button>` : ""}
    ${NOVA ? `<button class="mbtn" id="bNova"><b>⬆ Versão ${esc(NOVA.versao)} disponível</b></button>` : ""}
    <button class="mbtn ${t ? "" : "gold"}" id="bNew"><b>Novo torneio</b><small>Jogadores, formato e jogos</small></button>
    <button class="mbtn" id="bJogos"><b>Meus jogos</b><small>${pl(ligados().length, "jogo", "jogos")} ligados</small></button>
    <div class="row"><button class="mbtn" id="bAjustes"><b>Ajustes</b></button><button class="mbtn" id="bQuit"><b>Sair</b></button></div>
    <p class="muted" id="srcInfo">${esc(statusSteam())}</p></div>`;
  if (t) $("#bCont").onclick = () => irPara("tour");
  $("#bNew").onclick = novo;
  if (NOVA) $("#bNova").onclick = telaNova;
  $("#bJogos").onclick = () => {
    vindoDoTorneio = false;
    irPara("jogos");
  };
  $("#bAjustes").onclick = () => irPara("ajustes");
  $("#bQuit").onclick = async () => {
    if (await ask("Sair do Mystery Game Tournament? O torneio fica salvo.", "Sair")) mgt.quit();
  };
}
// Problema ou andamento a mostrar sobre a Steam e a internet ("" = tudo certo).
function statusSteam() {
  if (infoMsg) return infoMsg;
  if (STEAM.erro) return "Não consegui ler a Steam: " + STEAM.erro;
  if (!STEAM.pastas.some(p => p.tipo))
    return "Não achei a Steam neste PC. Aponte a pasta dela em Ajustes › Biblioteca.";
  if (!STEAM.ids.length)
    return "A Steam está aqui, mas não achei jogos instalados nem atalhos. Instale um e leia de novo em Ajustes › Biblioteca.";
  if (!STEAM.info?.quando) return "Falta baixar as informações dos jogos: Ajustes › Biblioteca.";
  return STEAM.info.velha
    ? "As informações dos jogos são antigas: baixe de novo em Ajustes › Biblioteca."
    : "";
}
// Começa a montar outro torneio. O anterior fica guardado em ANT até "Começar torneio".
async function novo() {
  const aberto = emJogo() && S.T.camp == null;
  if (
    aberto &&
    !(await ask("Montar outro torneio? O atual só é apagado quando o novo começar.", "Novo torneio"))
  )
    return;
  if (emJogo()) ANT = { S: JSON.stringify(S), H };
  S = { ...fresh(), players: S.players.slice(), opts: { ...S.opts }, phase: "novo" };
  H = [];
  foco = null;
  save();
  irPara("jogadores");
}

/* ===================== jogadores ===================== */
function renderJogadores() {
  const n = S.players.length,
    inn = new Set(S.players.map(p => p.toLowerCase())),
    k = KNOWN.filter(x => !inn.has(x.toLowerCase()));
  $("#pcount").textContent = n < 2 ? "Adicionem pelo menos 2 jogadores" : pl(n, "jogador", "jogadores");
  $("#chips").innerHTML = S.players
    .map(
      (p, i) =>
        `<div class="ficha"><i>${i + 1}</i><span>${esc(p)}</span><button data-rm="${i}" aria-label="Tirar ${esc(p)}">✕</button></div>`,
    )
    .join("");
  $("#knownT").classList.toggle("hidden", !k.length);
  $("#known").innerHTML = k
    .slice(0, 18)
    .map(x => `<button data-kn="${esc(x)}">+ ${esc(x)}</button>`)
    .join("");
}
// Põe na lista se o nome for novo; devolve se conseguiu.
function poeJogador(v) {
  v = v.trim();
  if (!v) return false;
  if (S.players.some(p => p.toLowerCase() === v.toLowerCase())) {
    flash("Esse nome já está na lista");
    return false;
  }
  if (S.players.length >= 32) {
    flash("O máximo é 32 jogadores");
    return false;
  }
  S.players.push(v);
  KNOWN = [v, ...KNOWN.filter(x => x !== v)].slice(0, 30);
  save();
  render();
  return true;
}
// Botão Adicionar: usa o que foi digitado, ou abre o teclado na tela.
function addName() {
  const v = $("#nameIn").value;
  if (!v.trim()) return tecladoNomes();
  if (poeJogador(v)) $("#nameIn").value = "";
}
// Teclado que continua aberto entre um nome e outro.
function tecladoNomes() {
  openKb({
    rotulo: "Nome do jogador",
    max: 24,
    nomes: true,
    sugere: () => {
      const inn = new Set(S.players.map(p => p.toLowerCase()));
      return KNOWN.filter(n => !inn.has(n.toLowerCase())).slice(0, 10);
    },
    ok: v => {
      if (poeJogador(v)) flash(v.trim() + " entrou!");
    },
  });
}
$("#bAdd").onclick = addName;
$("#nameIn").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  e.stopPropagation(); // senão o mesmo Enter chega ao teclado que acabou de abrir e o fecha
  addName();
});
$("#chips").onclick = e => {
  const i = e.target.dataset.rm;
  if (i !== undefined) {
    S.players.splice(+i, 1);
    save();
    render();
  }
};
$("#known").onclick = e => {
  const v = e.target.dataset.kn;
  if (v !== undefined) poeJogador(v);
};

/* ===================== formato ===================== */
// Cartões dos formatos e botões das regras. As opções só aparecem quando valem para o formato.
function renderFormato() {
  const n = S.players.length,
    o = S.opts,
    su = o.formato === "suico",
    li = o.formato === "liga",
    fin = !su && !li,
    nbo = x => (x === 1 ? "Uma partida" : "Melhor de " + x),
    serie = o.bo > 1 || (fin && o.boFinal > 1),
    modo = serie || o.mode === "round" ? o.mode : "match", // as outras só existem em melhor de 3 ou 5
    rod = n >= 4 ? Math.min(F.rodadasMax(n), o.rodadas || F.rodadasPadrao(n)) : 0;
  $("#formato").innerHTML = `<div class="formatos">${Object.entries(F.TIPOS)
    .map(([k, t]) => {
      const ok = n >= t.min,
        emSerie = o.bo > 1 || (k !== "suico" && k !== "liga" && o.boFinal > 1),
        [a, b] = ok ? F.conta(k, n, o) : [];
      const det = !ok
        ? `A partir de ${t.min} jogadores`
        : (a === b
            ? pl(a, ...(emSerie ? ["confronto", "confrontos"] : ["partida", "partidas"]))
            : `${a} ou ${b} ${emSerie ? "confrontos" : "partidas"}`) +
          (k === "copa"
            ? ` · ${pl(F.numGrupos(n), "grupo", "grupos")}`
            : k === "suico"
              ? ` · ${rod} rodadas`
              : k === "liga"
                ? ` · ${(n % 2 ? n : n - 1) * o.turnos} rodadas`
                : "");
      return `<button class="fcard ${o.formato === k ? "on" : ""}" data-fm="${k}" ${ok ? "" : "disabled"}>${ICONE[k]}<b>${t.nome}</b><span>${t.txt}</span><em>${det}</em></button>`;
    })
    .join("")}</div>
    <h3>Regras</h3><div class="opcoes">
    <button class="opc" id="oBo"><span>${fin ? "Etapas normais" : "Confrontos"}</span><b>${nbo(o.bo)}</b></button>
    ${fin ? `<button class="opc" id="oFinal"><span>Final</span><b>${nbo(o.boFinal)}</b></button>` : ""}
    ${li ? `<button class="opc" id="oTurnos"><span>Turnos</span><b>${o.turnos === 2 ? "Turno e returno" : "Turno único"}</b></button>` : ""}
    ${su && n >= 4 ? `<div class="opc"><span>Rodadas</span><div class="passador"><button id="oMenos" ${rod <= 2 ? "disabled" : ""}>−</button><b>${rod}</b><button id="oMais" ${rod >= F.rodadasMax(n) ? "disabled" : ""}>+</button></div></div>` : ""}
    <button class="opc" id="oMode"><span>Sorteio</span><b>${{ round: fin ? "Um jogo por fase" : "Um jogo por rodada", conf: "O mesmo no confronto todo", perd: "Quem perdeu escolhe", match: "Um jogo por partida" }[modo]}</b></button>
    <button class="opc" id="oRepete"><span>Jogos que já saíram</span><b>${o.repete ? "Podem repetir" : "Saem da roleta"}</b></button>
    <button class="opc" id="oTempo"><span>Tempo por jogo</span><b>${o.tempo ? o.tempo + " minutos" : "Sem limite"}</b></button>
    <button class="opc" id="oLim"><span>Limite por gênero</span><b>${esc(textoLimites())}</b></button>
    <button class="opc" id="oCtl"><span>Botões do jogo</span><b>${o.ctl ? "Mostrar" : "Descubram jogando"}</b></button></div>
    <p class="muted">${o.formato === "copa" ? "Empate no grupo: vale o confronto direto. Se três empatarem, o app marca partidas extras." : li ? "Empate em pontos: vale o saldo de jogos, depois o confronto direto. Se ainda empatar no topo, tem partida extra." : su ? "Empate no fim: conta a força dos adversários. Se ainda empatar no topo, tem partida extra." : o.formato === "dupla" ? "Se quem vem da chave dos perdedores ganhar a grande final, joga-se uma final decisiva." : "Os confrontos são sorteados. Se o número não fechar, alguns folgam na 1ª fase."}</p>
    ${modo === "perd" ? `<p class="muted">Quem perdeu um jogo decide se repete ou sorteia outro. O jogo decisivo é sempre sorteado.</p>` : ""}
    ${o.tempo ? `<p class="muted">O tempo conta desde que o jogo abre. O app toca um aviso faltando 1 minuto e outro no fim: quem estiver na frente vence${SOM ? "." : ". O som está desligado em Ajustes."}</p>` : ""}`;
  // cada botão muda uma opção; os que não valem para o formato nem existem na tela
  const aperta = (id, muda) => {
    if ($(id))
      $(id).onclick = () => {
        muda();
        save();
        render();
      };
  };
  const proximo = (l, x) => l[(l.indexOf(x) + 1) % l.length];
  for (const k in F.TIPOS) aperta(`[data-fm="${k}"]`, () => (o.formato = k));
  aperta("#oBo", () => (o.bo = proximo([1, 3], o.bo)));
  aperta("#oFinal", () => (o.boFinal = proximo([1, 3, 5], o.boFinal)));
  aperta("#oTurnos", () => (o.turnos = proximo([1, 2], o.turnos)));
  aperta("#oMenos", () => (o.rodadas = Math.max(2, rod - 1)));
  aperta("#oMais", () => (o.rodadas = Math.min(F.rodadasMax(n), rod + 1)));
  aperta(
    "#oMode",
    () => (o.mode = proximo(serie ? ["match", "perd", "conf", "round"] : ["match", "round"], modo)),
  );
  aperta("#oRepete", () => (o.repete = !o.repete));
  aperta("#oTempo", () => (o.tempo = proximo([0, 5, 10, 15, 20], o.tempo)));
  aperta("#oCtl", () => (o.ctl = !o.ctl));
  $("#oLim").onclick = telaLimites;
}
// Resumo dos limites para o botão: "Puzzle 2, Luta 3" ou só a quantidade quando são muitos.
function textoLimites() {
  const l = Object.entries(S.opts.lim);
  if (!l.length) return "Sem limite";
  return l.length > 2 ? l.length + " gêneros" : l.map(([k, n]) => `${GENEROS[k]} ${n}`).join(", ");
}
// Janela dos limites: cada toque passa para o próximo valor.
function telaLimites() {
  const lim = S.opts.lim,
    V = [0, 1, 2, 3, 5];
  modal(
    `<h2>Limite por gênero</h2><p class="muted">Quantas vezes cada gênero pode ser sorteado no torneio inteiro. Aperte para mudar.</p>
    <div class="escolhas">${Object.entries(GENEROS)
      .map(([k, nome]) => {
        const tem = ligados().filter(g => g.genero === k).length;
        return `<button class="esc ${lim[k] ? "on" : ""}" data-lg="${k}">${nome}<small>${lim[k] ? "até " + lim[k] : "sem limite"} · ${pl(tem, "ligado", "ligados")}</small></button>`;
      })
      .join("")}</div>`,
    "Pronto",
  );
  $("#modalBox")
    .querySelectorAll("[data-lg]")
    .forEach(
      b =>
        (b.onclick = () => {
          const k = b.dataset.lg,
            v = V[(V.indexOf(lim[k] || 0) + 1) % V.length];
          if (v) lim[k] = v;
          else delete lim[k];
          save();
          telaLimites();
        }),
    );
}
const svg = p => `<svg viewBox="0 0 64 40" aria-hidden="true"><path d="${p}"/></svg>`;
const ICONE = {
  elim: svg("M4 6h16v10h14M4 26h16V16M34 16h24"),
  dupla: svg("M4 4h14v8h14M4 18h14v-6M4 26h14v8h14M4 38h14v-4M32 12h12v22H32M44 23h16"),
  suico: svg("M4 6h22M38 6h22M4 20h22M38 20h22M4 34h22M38 34h22M26 6l12 14M38 6L26 20M26 34h12"),
  liga: svg("M4 36V22h12v14M22 36V6h12v30M40 36V14h12v22M2 36h56"),
  copa: svg("M4 4h16v14H4zM4 23h16v14H4zM30 11h10v18H30M40 20h20"),
};
// Sorteia a chave e entra no torneio.
function comecar() {
  S.saiu = [];
  S.sorteados = [];
  ANT = null;
  S.T = F.cria(S.opts.formato, S.players.length, S.opts);
  S.roundGame = {};
  S.notice = null;
  S.phase = "tour";
  H = [];
  foco = null;
  abaFixa = false;
  save();
  irPara("tour");
  flash("Sorteio feito! 🎲");
}
