/* Tela do torneio: chave, grupos, tabelas, painel da partida, sorteio, resultado e desfazer.
   As regras de cada formato ficam em formatos.js; aqui só se desenha e se registra. */

/* ===================== torneio ===================== */
// A pessoa escolheu a aba? Se não, ela acompanha a partida atual.
let abaFixa = false;
// Próxima partida, ou a que escolheram na chave (foco).
const atual = () => F.prox(S.T, foco);
// Quantos jogos o lado l ganhou neste confronto.
const wins = (m, l) => m.games.filter(g => g.w === l).length;
// Abas que existem agora neste formato.
function abasDoTorneio() {
  const T = S.T,
    A = [];
  if (!T) return A;
  const tem = c => T.ms.some(m => m.chave === c);
  if (T.tipo === "elim") A.push({ k: "W", n: TX.torneio.abas.chave });
  if (T.tipo === "dupla")
    A.push(
      { k: "W", n: TX.torneio.abas.vencedores },
      ...(tem("L") ? [{ k: "L", n: TX.torneio.abas.perdedores }] : []),
      {
        k: "F",
        n: TX.torneio.abas.final,
      },
    );
  if (T.tipo === "copa") {
    A.push({ k: "G", n: TX.torneio.abas.grupos });
    if (T.mata) A.push({ k: "W", n: TX.torneio.abas.mata });
  }
  if (T.tipo === "suico" || T.tipo === "liga")
    A.push({ k: "T", n: TX.torneio.abas.classificacao }, { k: "S", n: TX.torneio.abas.rodadas });
  return A;
}
// Aba onde a partida aparece.
function abaDe(m) {
  const t = S.T.tipo;
  return t === "suico" || t === "liga" ? "T" : m.chave === "X" ? "G" : m.chave;
}
function renderTour() {
  if (!S.T) {
    tela = "inicio";
    return render();
  }
  const m = atual(),
    A = abasDoTorneio();
  if (!abaFixa || !A.some(x => x.k === aba)) aba = m ? abaDe(m) : A.at(-1).k === "S" ? "T" : A.at(-1).k;
  renderQuadro();
  renderSide();
}
// Linha de um jogador dentro da partida.
function slotDe(m, l) {
  const x = m[l];
  if (x === -1) return `<div class="slot bye"><span class="nm">${TX.torneio.folga}</span></div>`;
  if (x == null)
    return `<div class="slot tbd"><span class="nm">${m["p" + l]?.[1] === "l" ? TX.torneio.quemCair : TX.torneio.aDefinir}</span></div>`;
  return `<div class="slot ${m.w ? (m.w === l ? "win" : "lose") : ""}"><span class="nm">${esc(pname(x))}</span>${m.bo > 1 && m.games.length ? `<span class="sc">${wins(m, l)}</span>` : ""}</div>`;
}
// Quadrinho da partida na chave.
function partida(m, viva) {
  const gl = [...m.games.map(g => g.g), ...(m.cur ? [m.cur.g] : [])];
  return `<button class="match ${viva ? "live" : ""} ${F.pronta(m) ? "pronta" : ""}" data-m="${m.id}">${slotDe(m, "a")}${slotDe(m, "b")}${gl.length ? `<div class="mg">${gl.map(id => `<span>${esc(G[id].nome)}</span>`).join("")}</div>` : ""}</button>`;
}
const ths = (...l) => l.map(x => `<th>${x}</th>`).join("");
// Lado esquerdo: tabela, grupos ou chave.
function renderQuadro() {
  const T = S.T,
    c = atual(),
    A = abasDoTorneio(),
    W = $("#bracketWrap"),
    v = m => c && c.id === m.id,
    X = TX.torneio;
  $("#abas").classList.toggle("hidden", A.length < 2);
  $("#abas").innerHTML =
    `<kbd>L1</kbd>${A.map(x => `<button data-v="${x.k}" class="${x.k === aba ? "on" : ""}">${x.n}</button>`).join("")}<kbd>R1</kbd>`;
  $("#abas")
    .querySelectorAll("[data-v]")
    .forEach(
      b =>
        (b.onclick = () => {
          aba = b.dataset.v;
          abaFixa = true;
          renderQuadro();
        }),
    );
  const real = m => !(m.a === -1 && m.b === -1);
  if (aba === "T" && T.tipo === "liga") {
    const t = F.tabela(T),
      r = c || T.ms.at(-1);
    W.innerHTML = `<table class="tabela grande"><thead><tr><th></th>${ths(X.jogador, X.p, X.j, X.v, X.d, X.sg)}</tr></thead><tbody>${t.map((x, i) => `<tr class="${T.camp === x.p ? "cam" : ""} ${c && (c.a === x.p || c.b === x.p) ? "viva" : ""}"><td>${i + 1}</td><td>${T.camp === x.p ? "👑 " : ""}${esc(pname(x.p))}</td><td>${x.pts}</td><td>${x.v + x.d}</td><td>${x.v}</td><td>${x.d}</td><td>${x.sg > 0 ? "+" : ""}${x.sg}</td></tr>`).join("")}</tbody></table><p class="muted">${X.sobreSaldo(esc(r.nome))}</p>`;
  } else if (aba === "T") {
    const t = F.tabSuico(T);
    W.innerHTML = `<table class="tabela grande"><thead><tr><th></th>${ths(X.jogador, X.v, X.d, X.forca)}</tr></thead><tbody>${t.map((x, i) => `<tr class="${T.camp === x.p ? "cam" : ""} ${c && (c.a === x.p || c.b === x.p) ? "viva" : ""}"><td>${i + 1}</td><td>${T.camp === x.p ? "👑 " : ""}${esc(pname(x.p))}${x.f ? ` <small>${X.folgou}</small>` : ""}</td><td>${x.v}</td><td>${x.d}</td><td>${x.fa}</td></tr>`).join("")}</tbody></table><p class="muted">${X.sobreForca(T.rod, T.ops.rodadas)}</p>`;
  } else if (aba === "G") {
    const extras = T.ms.filter(m => m.chave === "X");
    W.innerHTML = `<div class="grupos">${T.grupos
      .map((_, gi) => {
        const t = F.tabGrupo(T, gi);
        return `<div class="grupo"><h3>${X.grupo("ABCDEFGHIJKL"[gi])}</h3><table class="tabela"><thead><tr><th></th>${ths("", X.v, X.d)}</tr></thead><tbody>${t.map((x, i) => `<tr class="${i < 2 ? "passa" : ""} ${c && (c.a === x.p || c.b === x.p) ? "viva" : ""}"><td>${i + 1}</td><td>${esc(pname(x.p))}</td><td>${x.v}</td><td>${x.d}</td></tr>`).join("")}</tbody></table>
      <div class="jgrupo">${[...T.ms.filter(m => m.chave === "G" && m.g === gi), ...extras.filter(m => m.g === gi)].map(m => partida(m, v(m))).join("")}</div></div>`;
      })
      .join("")}</div>`;
  } else {
    const ms = T.ms.filter(m => (aba === "S" ? m.chave === "S" || m.chave === "X" : m.chave === aba)),
      fs = [...new Set(ms.map(m => m.fase))];
    W.innerHTML = `<div id="bracket" class="${aba === "S" ? "solta" : ""}">${fs
      .map(f => {
        const r = ms.filter(m => m.fase === f && real(m));
        return r.length
          ? `<div class="round"><h3>${esc(TX.partidas.semAChave(r[0].nome))}</h3><div class="ms">${r.map(m => partida(m, v(m))).join("")}</div></div>`
          : "";
      })
      .join("")}</div>`;
  }
  W.querySelectorAll("[data-m]").forEach(
    b =>
      (b.onclick = () => {
        const m = F.get(T, b.dataset.m);
        if (F.pronta(m)) {
          foco = m.id;
          renderTour();
          fixCur();
          flash(X.agora(pname(m.a), pname(m.b)));
        } else
          flash(
            m.w && m.a >= 0 && m.b >= 0
              ? X.venceuEm(
                  pname(m[m.w]),
                  m.games.map(g => G[g.g].nome),
                )
              : X.naoDefinida,
          );
      }),
  );
  const el = c && W.querySelector(`[data-m="${c.id}"]`);
  if (el && !W.contains(cur)) mostra(el);
}
// Lado direito: a partida da vez, o jogo sorteado e os botões de vencedor.
function renderSide() {
  const T = S.T,
    m = atual(),
    side = $("#side"),
    X = TX.torneio;
  if (T.camp != null) {
    side.innerHTML = `<div class="phase">${X.encerrado}</div><div class="campeao">👑<div><b class="brand" style="${letra(pname(T.camp), 38, 360)}">${esc(pname(T.camp))}</b></div></div><p class="muted">${X.vice(esc(pname(F.vice(T))))}</p><button class="gold big" id="bShowChamp">${X.festejar}</button><button id="bOutro">${TX.comum.novoTorneio}</button>`;
    $("#bShowChamp").onclick = champion;
    $("#bOutro").onclick = novo;
    return;
  }
  if (!m) {
    side.innerHTML = "";
    return;
  }
  const A = pname(m.a),
    B_ = pname(m.b),
    falta = T.ms.filter(F.pronta).length;
  let h = `<div class="phase">${esc(m.nome)}${m.bo > 1 ? X.melhorDe(m.bo, m.games.length + 1) : ""}</div>
    <div class="vs"><div class="p a" style="${letra(A, 25, 148)}">${esc(A)}</div><div class="x">VS</div><div class="p b" style="${letra(B_, 25, 148)}">${esc(B_)}</div></div>`;
  if (m.bo > 1 && m.games.length) h += `<div class="score">${X.placar(wins(m, "a"), wins(m, "b"))}</div>`;
  if (S.notice) h += `<div class="notice">${esc(S.notice)}</div>`;
  const perdeu = escolhe(m);
  if (!m.cur && perdeu)
    h += `<div class="phase q">${X.perdeuEscolhe(esc(pname(m[perdeu])))}</div><button class="gold big" id="bDraw">${X.sortearOutroJogo}</button><button class="big" id="bMesmo">${X.repetir(esc(G[m.games.at(-1).g].nome))}</button><div class="pool">${X.naRoleta(roleta().length)}</div>`;
  else if (!m.cur)
    h += `<button class="gold big" id="bDraw">${jaDefinido(m) ? (S.opts.mode === "round" ? (emRodadas() ? X.verDaRodada : X.verDaFase) : X.jogarOMesmo) : X.sortear}</button><div class="pool">${S.opts.mode === "perd" && m.games.length ? X.decisivo : ""}${X.naRoleta(roleta().length)}${falta > 1 ? X.faltaAlguem : ""}</div>`;
  else
    h +=
      gameCard(G[m.cur.g]) +
      `<div class="pe">${link(G[m.cur.g]) ? `<a class="open" href="${link(G[m.cur.g])}">${TX.comum.abrirNaSteam}</a>` : ""}<div class="phase q">${X.quemVenceu}</div><div class="row"><button class="wbtn a" style="${letra(A, 21, 172)}" data-w="a" data-hold>${esc(A)}</button><button class="wbtn b" style="${letra(B_, 21, 172)}" data-w="b" data-hold>${esc(B_)}</button></div><div class="row">${S.opts.tempo ? `<button id="bTempo">${textoTempo(m)}</button>` : ""}<button class="ghost" id="bRedo">${S.opts.tempo ? X.sortearOutro : X.sortearOutroProblema}</button></div></div>`;
  side.innerHTML = h;
  side.scrollTop = 0;
  if ($("#bDraw")) $("#bDraw").onclick = () => draw(m);
  side
    .querySelectorAll("[data-w]")
    .forEach(b => (b.onclick = e => setWinner(m, b.dataset.w, e.detail === "segurou")));
  if ($("#bMesmo")) $("#bMesmo").onclick = () => joga(m, m.games.at(-1).g);
  if ($("#bTempo")) $("#bTempo").onclick = () => botaoTempo(m);
  if ($("#bRedo")) $("#bRedo").onclick = () => redo(m);
}
/* ---------- sorteio e resultado (S pode ter sido trocado: sempre procurar a partida de novo) ---------- */
const emRodadas = () => ["suico", "liga"].includes(S.T.tipo); // nestes se fala em rodada; nos outros, em fase
const noT = m => F.get(S.T, m.id);
// Jogo já decidido pela regra do sorteio (mesmo da fase ou do confronto), ou null.
const jaDefinido = m =>
  S.opts.mode === "round" ? S.roundGame[m.fase] : S.opts.mode === "conf" ? m.games.at(-1)?.g : null;
// Regra "Quem perdeu escolhe": lado que decide o próximo jogo, ou null (outra regra, 1º jogo ou jogo decisivo).
const escolhe = m => {
  const falta1 = (m.bo - 1) / 2;
  if (S.opts.mode !== "perd" || !m.games.length || (wins(m, "a") === falta1 && wins(m, "b") === falta1))
    return null;
  return m.games.at(-1).w === "a" ? "b" : "a";
};
// Anota o sorteio e aplica a regra "Jogos que já saíram": sai da roleta ou pode repetir.
const gasta = pick => {
  S.sorteados.push(pick);
  if (!S.opts.repete) S.saiu.push(pick);
};
// Põe um jogo já conhecido na partida, sem passar pela máquina.
function joga(m, id) {
  snap();
  noT(m).cur = { g: id };
  S.notice = null;
  save();
  render();
}
// Botão Sortear.
function draw(m) {
  const mesmo = jaDefinido(m);
  if (mesmo) return joga(m, mesmo);
  if (!ligados().length) return flash(TX.torneio.semLigados);
  sorteia(m, opcoes(), true);
}
// Jogos para este sorteio: {lista, repor, aviso}. Quando os limites ou a roleta acabam, o torneio não para: afrouxa e avisa.
// Só calcula; quem muda o torneio é sorteia(), depois que a máquina termina.
function opcoes() {
  if (roleta().length) return { lista: roleta() };
  const repor = !naoSairam().length,
    todos = repor ? ligados().map(g => g.id) : naoSairam(),
    dentro = todos.filter(cabeNoLimite());
  if (repor && dentro.length) return { lista: dentro, repor, aviso: TX.torneio.reabastecida };
  return {
    lista: todos,
    repor,
    aviso: TX.torneio.limiteAcabou,
  };
}
// Escolhe o jogo e abre a máquina. O resultado só é gravado quando a máquina termina; cancelar não gasta o jogo.
function sorteia(m, { lista, repor, aviso }, comSnap) {
  const pick = lista[(Math.random() * lista.length) | 0];
  B.nomes[pick] = G[pick].nome; // para o histórico, se o jogo sumir da Steam depois
  openSlot(lista, pick, () => {
    if (comSnap) snap();
    if (repor) S.saiu = [];
    S.notice = aviso || null;
    gasta(pick);
    noT(m).cur = { g: pick };
    if (S.opts.mode === "round") S.roundGame[m.fase] = pick;
    save();
    render();
  });
}
// "Sortear outro": devolve o jogo de agora e sorteia um diferente.
async function redo(m) {
  const old = m.cur.g;
  const pergunta = TX.torneio.outroPergunta(S.opts.repete ? null : G[old].nome);
  if (!(await ask(pergunta, TX.torneio.outroSim))) return;
  snap();
  const id = G[old].id,
    outros = l => l.filter(x => x !== id);
  S.saiu = S.saiu.filter(x => G[x].id !== id);
  const k = S.sorteados.findLastIndex(x => G[x].id === id);
  if (k >= 0) S.sorteados.splice(k, 1);
  noT(m).cur = null;
  if (S.opts.mode === "round") delete S.roundGame[m.fase];
  S.notice = null;
  save();
  render();
  if (!ligados().length) return;
  // o jogo que deu problema só volta se for o único que existe
  const op = opcoes(),
    lista = [outros(op.lista), outros(naoSairam()), outros(ligados().map(g => g.id)), op.lista].find(
      x => x.length,
    );
  sorteia(m, { ...op, lista }, false);
}
// Registra quem ganhou o jogo. Fecha o confronto quando alguém chega na maioria. sure = segurou A, não pergunta.
async function setWinner(m0, side, sure) {
  const nm = pname(m0[side]),
    X = TX.torneio;
  if (!sure && !(await ask(X.vitoriaPergunta(nm, G[m0.cur.g].nome), X.confirmar, true))) return;
  const m = noT(m0);
  if (!m?.cur) return;
  snap();
  m.games.push({ g: m.cur.g, w: side });
  m.cur = null;
  S.notice = null;
  if (wins(m, side) >= Math.ceil(m.bo / 2)) {
    const rod = S.T.rod,
      mata = S.T.mata,
      ex = S.T.ms.length;
    foco = null;
    abaFixa = false;
    F.resultado(S.T, m.id, side);
    if (S.T.camp != null) {
      save();
      render();
      champion();
      return;
    }
    flash(
      S.T.rod > rod
        ? X.novaRodada(S.T.rod)
        : S.T.mata && !mata
          ? X.comecaMata
          : S.T.ms.length > ex && S.T.ms.at(-1).chave === "F"
            ? X.temDecisiva
            : S.T.ms.length > ex
              ? X.temExtra
              : X.vitoria(nm),
    );
  } else flash(X.ponto(nm, wins(m, "a"), wins(m, "b")));
  save();
  render();
}
// Volta para a última foto (snap). Não mexe na biblioteca nem no som.
async function desfazer() {
  if (!H.length) {
    flash(TX.torneio.nadaADesfazer);
    return;
  }
  if (!(await ask(TX.torneio.desfazerPergunta, TX.torneio.desfazer))) return;
  S = migra(JSON.parse(H.pop()));
  foco = null;
  abaFixa = false;
  save();
  render();
  flash(TX.torneio.desfeito);
}

/* ---------- tempo por jogo ---------- */
/* m.cur.ini = quando começou a contar. Fica salvo, então fechar o app não zera o tempo. */
const restaTempo = m => (m.cur?.ini ? S.opts.tempo * 60000 - (Date.now() - m.cur.ini) : null);
function textoTempo(m) {
  const r = restaTempo(m);
  if (r === null) return TX.torneio.tempoComecar(S.opts.tempo);
  if (r <= 0) return TX.torneio.tempoFim;
  const s = Math.ceil(r / 1000);
  return `⏱ ${(s / 60) | 0}:${String(s % 60).padStart(2, "0")}`;
}
// Começa a contar. O jogo aberto pela Steam chama sozinho; nos físicos, é o botão.
function comecaTempo(m) {
  if (!S.opts.tempo || !m?.cur || m.cur.ini) return;
  m.cur.ini = Date.now();
  save();
  render();
}
async function botaoTempo(m0) {
  if (m0.cur.ini && !(await ask(TX.torneio.tempoDeNovo, TX.torneio.recomecar))) return;
  const m = noT(m0);
  if (!m?.cur) return;
  delete m.cur.ini;
  comecaTempo(m);
}
// Roda duas vezes por segundo: atualiza o relógio e toca os avisos, mesmo com o jogo na frente.
const avisados = new Set();
function relogio() {
  if (!emJogo() || !S.opts.tempo) return;
  const m = atual();
  if ($("#bTempo") && m?.cur) $("#bTempo").textContent = textoTempo(m);
  for (const x of S.T.ms) {
    const r = restaTempo(x);
    if (r === null) continue;
    const toca = (nome, quando, fn) => {
      const k = x.id + x.cur.ini + nome;
      // só na hora em que passa do ponto: reabrir o app muito depois não dispara o alarme
      if (r > quando || r < quando - 5000 || avisados.has(k)) return;
      avisados.add(k);
      fn();
    };
    toca("1min", 60000, () => {
      avisoTempo(false);
      flash(TX.torneio.falta1);
    });
    toca("fim", 0, () => {
      avisoTempo(true);
      flash(TX.torneio.acabou);
    });
  }
}
setInterval(relogio, 500);
