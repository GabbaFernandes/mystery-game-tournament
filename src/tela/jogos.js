/* Tela "Meus jogos": filtros, ligar/desligar em grupo, editar, criar e listas salvas. */
// Por que um jogo não entra na roleta, e as situações em que ele pode estar.
const { nota: NOTA, situacoes: SIT } = TX.jogos;
// Filtros escolhidos; vazio = todos.
const fil = { plat: [], gen: [], tipo: [], sit: [] };
// Situação do jogo: on, off, sem (sem versus ou não sei) ou fora (tirado).
const sitDe = g => (B.fora.includes(g.id) ? "fora" : existe(g.id) ? (B.enabled[g.id] ? "on" : "off") : "sem");
// Cada filtro: nome, como tirar o valor do jogo e como escrever o valor.
const CAMPOS = {
  plat: { n: TX.jogos.filtros.plat, de: g => g.plat, rot: x => x },
  gen: { n: TX.jogos.filtros.gen, de: g => g.genero, rot: x => GENEROS[x] },
  tipo: { n: TX.jogos.filtros.tipo, de: g => (g.fisico ? "fis" : "dig"), rot: x => TX.jogos.tipos[x] },
  sit: { n: TX.jogos.filtros.sit, de: sitDe, rot: x => SIT[x] },
};
const todosJogos = () => [...new Set(Object.values(TODOS))];
// Jogos que passam nos filtros. menos = ignora um deles, para contar as opções dele.
function filtra(menos) {
  return todosJogos().filter(g =>
    Object.entries(CAMPOS).every(([k, c]) => {
      if (k === menos) return true;
      const f = fil[k];
      if (k === "sit" && !f.length) return ["on", "off"].includes(sitDe(g));
      return !f.length || f.includes(c.de(g));
    }),
  );
}
const ordena = l =>
  l.sort((a, b) => a.sem - b.sem || a.nome.localeCompare(b.nome, TX.idioma, { numeric: true }));

// Liga ou desliga jogos. A roleta do torneio acompanha sozinha: ver roleta() em app.js.
function ligar(ids, on) {
  for (const id of ids) {
    if (on) poeNaLista(id);
    B.enabled[id] = on;
  }
  indexa();
  save();
}
// Traz para a lista um jogo que estava fora dela: tirado, "não tem versus" ou nunca confirmado.
function poeNaLista(id) {
  B.nao = B.nao.filter(x => x !== id);
  B.fora = B.fora.filter(x => x !== id);
  if (TODOS[id].sem && !B.extra.includes(id)) B.extra.push(id);
}
const visiveis = () => ordena(filtra());
// Grade vazia: diz por quê. O que falta na Steam já aparece logo acima, no statusSteam().
const semJogos = filtrando =>
  filtrando ? TX.jogos.vazioFiltro : statusSteam() ? TX.jogos.vazioSteam : TX.jogos.vazioVersus;
// Ao ligar ou desligar um jogo só o cartão dele muda: redesenhar milhares travaria a cada botão.
let soEste = null;
function renderJogos() {
  const l = visiveis(),
    cf = aConfirmar().length,
    tem = Object.values(fil).some(f => f.length),
    tour = emJogo() && vindoDoTorneio,
    X = TX.jogos;
  const resta = new Set(tour ? roleta() : []),
    sobra = new Set(tour ? naoSairam() : []);
  const chip = k => {
    const f = fil[k],
      c = CAMPOS[k];
    return `<button class="filtro ${f.length ? "on" : ""}" data-fil="${k}"><span>${c.n}</span><b>${f.length === 0 ? (k === "sit" ? X.comVersus : X.todos) : f.length === 1 ? esc(c.rot(f[0])) : X.escolhidos(f.length)}</b></button>`;
  };
  $("#barra").innerHTML =
    `<div class="linha">${Object.keys(CAMPOS).map(chip).join("")}${tem ? `<button class="ghost" id="bLimpa">${X.limpar}</button>` : ""}</div>
    <div class="linha"><b class="conta">${TX.comum.jogos(l.length)} · ${TX.comum.ligados(l.filter(g => sitDe(g) === "on").length)}${tour ? " · " + X.naRoleta(resta.size) : ""}</b>
    <button id="bLiga" ${l.length ? "" : "disabled"}>${X.ligarTodos}</button><button id="bDesliga" ${l.length ? "" : "disabled"}>${X.desligarTodos}</button>
    <i class="sep"></i><button id="bListas">${X.listas}</button><button id="bNovoJogo">${X.criarBotao}</button>${cf ? `<button class="gold" id="bConf">${X.confirmarN(cf)}</button>` : ""}</div>
    ${statusSteam() ? `<p class="muted" id="srcInfo">${esc(statusSteam())}</p>` : ""}`;
  const cartao = g => {
    const s = sitDe(g),
      saiu = tour && s === "on" && !resta.has(g.id);
    return `<div class="gpick ${s === "on" ? "on" : ""}" data-g="${esc(g.id)}">${capa(g)}<div class="check">✓</div>${saiu ? `<div class="saiu">${sobra.has(g.id) ? X.noLimite : X.jaSaiu}</div>` : ""}<button class="lapis" data-ed="${esc(g.id)}" tabindex="-1" aria-label="${TX.comum.editar}">✎</button><div class="lbl">${esc(g.nome)}<small>${esc(g.plat)}${s === "sem" ? " · " + (B.nao.includes(g.id) ? X.disseQueNao : NOTA[g.local] || X.naoConheco) : ""}</small></div></div>`;
  };
  const grade = $("#gameGrid"),
    velho = soEste && !tour && !fil.sit.length && grade.childElementCount === l.length;
  const este = velho && q(`#gameGrid [data-g="${CSS.escape(soEste)}"]`);
  if (este) este.outerHTML = cartao(TODOS[soEste]);
  else grade.innerHTML = l.map(cartao).join("") || `<p class="muted vazio">${esc(semJogos(tem))}</p>`;
  $("#barra")
    .querySelectorAll("[data-fil]")
    .forEach(b => (b.onclick = () => telaFiltro(b.dataset.fil)));
  const em = (id, f) => {
    const e = $(id);
    if (e) e.onclick = f;
  };
  em("#bLimpa", () => {
    for (const k in fil) fil[k] = [];
    render();
  });
  em("#bLiga", async () => {
    const v = l.filter(g => sitDe(g) !== "on"),
      sem = v.filter(g => ["sem", "fora"].includes(sitDe(g))).length;
    if (!v.length) return flash(X.jaLigados);
    if (sem && !(await ask(X.ligarPergunta(sem), X.ligar))) return;
    ligar(
      v.map(g => g.id),
      true,
    );
    render();
    flash(X.ligou(v.length));
  });
  em("#bDesliga", () => {
    const v = l.filter(g => sitDe(g) === "on");
    if (!v.length) return flash(X.jaDesligados);
    ligar(
      v.map(g => g.id),
      false,
    );
    render();
    flash(X.desligou(v.length));
  });
  em("#bListas", telaListas);
  em("#bNovoJogo", () => telaEditar(null));
  em("#bConf", () => telaConf());
}
// Capa em pé, ou ícone colorido nos jogos físicos.
function capa(g) {
  return g.emoji || !g.cover
    ? `<div class="capa phys" style="background:linear-gradient(150deg,${esc(g.cor || "#2a2158")},#120e26)"><div class="emo">${esc(g.emoji || "🎮")}</div></div>`
    : `<div class="capa"><img src="${esc(g.cover)}" alt="" loading="lazy"></div>`;
}
$("#gameGrid").onclick = e => {
  const ed = e.target.closest("[data-ed]");
  if (ed) return telaEditar(ed.dataset.ed);
  const el = e.target.closest(".gpick");
  if (!el) return;
  const id = el.dataset.g;
  if (sitDe(TODOS[id]) === "fora") return telaEditar(id);
  ligar([id], !B.enabled[id] || sitDe(TODOS[id]) === "sem");
  soEste = id;
  render();
  soEste = null;
};

/* ---------- filtros ---------- */
// Janela de escolha de um filtro.
function telaFiltro(k) {
  const c = CAMPOS[k],
    base =
      k === "sit"
        ? todosJogos().filter(g =>
            ["plat", "gen", "tipo"].every(x => !fil[x].length || fil[x].includes(CAMPOS[x].de(g))),
          )
        : filtra(k),
    n = {};
  base.forEach(g => (n[c.de(g)] = (n[c.de(g)] || 0) + 1));
  fil[k].forEach(x => (n[x] = n[x] || 0));
  const ord =
    k === "sit"
      ? Object.keys(SIT)
      : Object.keys(n).sort((a, b) => c.rot(a).localeCompare(c.rot(b), TX.idioma));
  modal(
    `<h2>${c.n}</h2><p class="muted">${TX.jogos.maisDeUm}</p><div class="escolhas">${ord.map(x => `<button class="esc ${fil[k].includes(x) ? "on" : ""}" data-fx="${esc(x)}">${esc(c.rot(x))}<small>${n[x] || 0}</small></button>`).join("")}</div>`,
    TX.comum.pronto,
  );
  $("#modalBox")
    .querySelectorAll("[data-fx]")
    .forEach(
      b =>
        (b.onclick = () => {
          const x = b.dataset.fx;
          fil[k] = fil[k].includes(x) ? fil[k].filter(y => y !== x) : [...fil[k], x];
          telaFiltro(k);
        }),
    );
}

/* ---------- editar e criar ---------- */
const EMOJIS = [..."🎲🃏🎯🏓🎳🥊💪✋✊👀😐🤣🧠🧱🪀🏀⚽🥏🍺🌶🎤💃🎈🪙🧩🎨📦🔥"],
  CORES = [
    "#d63031",
    "#e8590c",
    "#e0a100",
    "#2f9e44",
    "#00a8a8",
    "#1c7ed6",
    "#6c5ce7",
    "#c2255c",
    "#8d5524",
    "#495057",
  ];
// Edita um jogo, ou cria um quando id é null. Dos jogos da Steam só se guarda a diferença (B.edit).
function telaEditar(id) {
  const X = TX.jogos;
  const g = id ? TODOS[id] : null,
    man = !g || B.manual.some(x => x.id === id),
    orig = g && (man ? B.manual.find(x => x.id === id) : ORIG[g.id]);
  const d = g
    ? {
        nome: g.nome,
        genero: g.genero,
        regras: [...regrasDe(g)],
        dica: g.dica || "",
        ctl: g.ctl || "",
        emoji: g.emoji,
        cor: g.cor,
      }
    : { nome: "", genero: "festa", regras: [], dica: "", emoji: "🎲", cor: "#6c5ce7" };
  const campo = (rot, val, k, vazio) =>
    `<button class="campo" data-e="${k}"><span>${rot}</span><b class="${val ? "" : "muted"}">${esc(val || vazio)}</b></button>`;
  const desenha = () => {
    const fora = g && B.fora.includes(g.id);
    modal(
      `<h2>${g ? X.editar : X.criar}</h2><div class="edita"><div>${capa({ ...g, ...d })}${man || g?.emoji ? `<button data-e="icone">${X.trocarIcone}</button>` : ""}<p class="muted">${esc(g ? g.plat : TX.comum.jogoFisico)}</p></div><div class="campos">
      ${campo(X.nome, d.nome, "nome", X.nomeVazio)}${campo(X.genero, GENEROS[d.genero], "genero", "")}
      ${d.regras.map((r, i) => campo(X.regra(i + 1), r, "r" + i, "")).join("")}${d.regras.length < 5 ? campo(d.regras.length ? X.outraRegra : X.regras, "", "r" + d.regras.length, X.regraVazia) : ""}
      ${campo(X.dica, d.dica, "dica", X.dicaVazia)}${g?.steam ? campo(X.botoes, d.ctl, "ctl", X.botoesVazio) : ""}
      <div class="linha">${g && B.edit[g.id] && !man ? `<button data-e="original">${X.original}</button>` : ""}${g ? (fora ? `<button data-e="devolve">${X.devolver}</button>` : `<button data-e="tira">${X.tirarDaLista}</button>`) : ""}${g && man ? `<button class="perigo" data-e="apaga">${X.apagarDeVez}</button>` : ""}</div>
      </div></div>`,
      TX.comum.cancelar,
    );
    $("#modalBox .rodape").insertAdjacentHTML(
      "beforeend",
      `<button class="gold" id="bSalva" ${d.nome.trim() ? "" : "disabled"}>${X.salvar}</button>`,
    );
    $("#bSalva").onclick = salva;
    $("#modalBox")
      .querySelectorAll("[data-e]")
      .forEach(b => (b.onclick = () => acao(b.dataset.e)));
  };
  const texto = (rotulo, valor, max, fn) =>
    openKb({
      rotulo,
      valor,
      max,
      ok: v => {
        fn(v.trim());
        desenha();
      },
    });
  const fecha = m => {
    indexa();
    save();
    $("#modal").classList.add("hidden");
    render();
    flash(m);
  };
  async function acao(k) {
    if (k === "nome")
      texto(X.nomeDoJogo, d.nome, 50, v => {
        if (v) d.nome = v;
      });
    else if (k === "dica") texto(X.dica, d.dica, 140, v => (d.dica = v));
    else if (k === "ctl") texto(X.botoesDoJogo, d.ctl, 140, v => (d.ctl = v));
    else if (/^r\d/.test(k)) {
      const i = +k.slice(1);
      texto(X.regraTeclado(i + 1), d.regras[i] || "", 140, v => {
        if (v) d.regras[i] = v;
        else d.regras.splice(i, 1);
      });
    } else if (k === "genero") {
      modal(
        `<h2>${X.genero}</h2><div class="escolhas">${Object.entries(GENEROS)
          .map(([x, n]) => `<button class="esc ${d.genero === x ? "on" : ""}" data-fx="${x}">${n}</button>`)
          .join("")}</div>`,
        TX.comum.voltar,
      );
      $("#bMClose").onclick = desenha;
      $("#modalBox")
        .querySelectorAll("[data-fx]")
        .forEach(
          b =>
            (b.onclick = () => {
              // regra ainda igual à montada pelo gênero? acompanha a troca
              const auto = o => JSON.stringify(d.regras) === JSON.stringify(regrasDe(o));
              const x = g && { ...g, regras: null, genero: d.genero };
              if (x && auto(x)) d.regras = [...regrasDe({ ...x, genero: b.dataset.fx })];
              d.genero = b.dataset.fx;
              desenha();
            }),
        );
    } else if (k === "icone") icones();
    else if (k === "original") {
      delete B.edit[g.id];
      fecha(X.voltouOriginal);
    } else if (k === "tira") {
      B.fora.push(g.id);
      fecha(X.tirado);
    } else if (k === "devolve") {
      B.fora = B.fora.filter(x => x !== g.id);
      fecha(X.devolvido);
    } else if (k === "apaga") {
      if (!(await ask(X.apagarPergunta(g.nome), TX.comum.apagar))) return;
      B.nomes[g.id] = g.nome;
      B.manual = B.manual.filter(x => x.id !== g.id);
      B.fora = B.fora.filter(x => x !== g.id);
      B.listas.forEach(l => (l.ids = l.ids.filter(x => x !== g.id)));
      delete B.enabled[g.id];
      fecha(X.apagado);
    }
  }
  function icones() {
    modal(
      `<h2>${X.iconeECor}</h2><div class="icones">${EMOJIS.map(x => `<button data-fx="${x}" class="${d.emoji === x ? "on" : ""}">${x}</button>`).join("")}</div><div class="icones cores">${CORES.map(x => `<button data-cor="${x}" class="${d.cor === x ? "on" : ""}" style="background:${x}" aria-label="${X.cor(x)}"></button>`).join("")}</div>`,
      TX.comum.pronto,
    );
    $("#bMClose").onclick = desenha;
    $("#modalBox")
      .querySelectorAll("[data-fx]")
      .forEach(
        b =>
          (b.onclick = () => {
            d.emoji = b.dataset.fx;
            icones();
          }),
      );
    $("#modalBox")
      .querySelectorAll("[data-cor]")
      .forEach(
        b =>
          (b.onclick = () => {
            d.cor = b.dataset.cor;
            icones();
          }),
      );
  }
  function salva() {
    const limpo = {
      nome: d.nome.trim(),
      genero: d.genero,
      regras: d.regras.length ? d.regras : [TX.comum.combinem],
      dica: d.dica,
      ctl: d.ctl,
    };
    if (man) {
      const x = { ...limpo, emoji: d.emoji, cor: d.cor, plat: TX.comum.jogoFisico };
      if (g) Object.assign(orig, x);
      else {
        const novoId = "m" + Date.now().toString(36);
        B.manual.push({ id: novoId, ...x });
        B.enabled[novoId] = true;
      }
    } else {
      // guarda só o que é diferente; a regra montada pelo gênero não conta como texto da pessoa
      const e = {},
        base = { ...orig, regras: regrasDe(orig) };
      if (
        !orig.regras &&
        JSON.stringify(limpo.regras) === JSON.stringify(regrasDe({ ...orig, genero: d.genero }))
      )
        limpo.regras = base.regras;
      for (const k of ["nome", "regras", "dica", "ctl"])
        if (JSON.stringify(limpo[k] || "") !== JSON.stringify(base[k] || "")) e[k] = limpo[k];
      if (d.genero !== (GENEROS[orig.genero] ? orig.genero : "outro")) e.genero = d.genero;
      if (orig.emoji && (d.emoji !== orig.emoji || d.cor !== orig.cor))
        Object.assign(e, { emoji: d.emoji, cor: d.cor });
      if (Object.keys(e).length) B.edit[g.id] = e;
      else delete B.edit[g.id];
    }
    fecha(g ? X.salvo : X.criado(limpo.nome));
  }
  desenha();
}

/* ---------- listas salvas ---------- */
// Guardar e usar seleções de jogos.
function telaListas() {
  const X = TX.jogos;
  modal(`<h2>${X.listas}</h2><p class="muted">${X.listasTxt}</p>
    <div class="pads">${B.listas.map((l, i) => `<div class="pasta"><div><b>${esc(l.nome)}</b><small>${TX.comum.jogos(l.ids.filter(id => TODOS[id]).length)}</small></div><button class="green" data-ls="${i}">${X.usar}</button><button data-la="${i}">${TX.comum.apagar}</button></div>`).join("") || `<div class="pasta">${X.semListas}</div>`}</div>
    <div class="linha" style="margin-top:14px"><button class="gold" id="bSalvaLista">${X.salvarSelecao(ligados().length)}</button></div>`);
  $("#bSalvaLista").onclick = () =>
    openKb({
      rotulo: X.nomeDaLista,
      max: 24,
      ok: v => {
        v = v.trim();
        if (!v) return;
        const ids = ligados().map(g => g.id),
          x = B.listas.find(l => l.nome.toLowerCase() === v.toLowerCase());
        if (x) x.ids = ids;
        else B.listas.push({ nome: v, ids });
        save();
        telaListas();
        flash(X.listaSalva(v));
      },
    });
  const b = $("#modalBox");
  b.querySelectorAll("[data-ls]").forEach(
    e =>
      (e.onclick = () => {
        const l = B.listas[+e.dataset.ls],
          ids = l.ids.map(id => TODOS[id]?.id).filter(Boolean);

        GAMES.forEach(g => (B.enabled[g.id] = false));
        ids.forEach(id => {
          poeNaLista(id);
          B.enabled[id] = true;
        });
        indexa();
        save();
        fechaModal();
        flash(X.listaLigada(l.nome));
      }),
  );
  b.querySelectorAll("[data-la]").forEach(
    e =>
      (e.onclick = async () => {
        const i = +e.dataset.la;
        if (await ask(X.apagarLista(B.listas[i].nome), TX.comum.apagar)) {
          B.listas.splice(i, 1);
          save();
          telaListas();
        }
      }),
  );
}

/* ---------- confirmar: só o que não da para saber ---------- */
// Jogos em que nem a internet garante o versus.
function aConfirmar() {
  return OUTROS.filter(
    g => (g.local === "duvida" || (!g.local && STEAM.info?.quando)) && !B.nao.includes(g.id),
  ).sort((a, b) => (a.local ? 0 : 1) - (b.local ? 0 : 1));
}
// Pergunta um a um se tem versus.
function telaConf(foco = 0) {
  const list = aConfirmar(),
    X = TX.jogos;
  modal(`<h2>${X.temVersus}</h2><p class="muted">${list.length ? X.temVersusTxt : X.tudoConfirmado}</p>
    <div class="pads">${list.map(g => `<div class="pasta jogo"><img src="${esc(g.cover || "icon.png")}" loading="lazy" alt=""><div><b>${esc(g.nome)}</b><small>${esc(g.plat)} · ${esc(g.motivo || X.naoConhecoEste)}</small></div><button class="green" data-sim="${g.id}">${X.tem}</button><button data-nao="${g.id}">${X.naoTem}</button></div>`).join("")}</div>`);
  const b = $("#modalBox"),
    bs = [...b.querySelectorAll("[data-sim]")];
  const resp = (id, sim) => {
    const i = list.findIndex(g => g.id === id);
    if (sim) ligar([id], true);
    else {
      B.nao.push(id);
      save();
    }
    telaConf(i);
  };
  bs.forEach(e => (e.onclick = () => resp(e.dataset.sim, true)));
  b.querySelectorAll("[data-nao]").forEach(e => (e.onclick = () => resp(e.dataset.nao, false)));
  if (document.body.classList.contains("pad")) setCur(bs[Math.min(foco, bs.length - 1)] || $("#bMClose"));
}

/* ---------- informações da internet ---------- */
mgt.onInfo(m => {
  // está acompanhando na janela de download? Se fechou, só avisa embaixo
  const vendo = m.oque !== "loja" && $("#prog") && shown($("#modal"));
  if (m.fase === "baixando") infoMsg = TX.situacao.buscando(m.p);
  else if (m.fase === "lendo") infoMsg = TX.situacao.organizando;
  else {
    const antes = new Set(GAMES.map(g => g.id));
    infoMsg = "";
    STEAM = mgt.scan();
    indexa();
    const n = GAMES.filter(g => !antes.has(g.id)).length;
    if (m.erro) infoMsg = STEAM.info.quando ? "" : TX.situacao.naoBaixou(porQueNaoBaixou(m.erro));
    else if (n && !vendo) flash(TX.situacao.novosNaRoleta(n));
    save();
    if (vendo) {
      render();
      telaPronta(m.erro);
    } else if (!shown($("#modal")) && !shown($("#slotOv"))) render();
    return;
  }
  if (vendo) $("#prog").textContent = infoMsg;
  const e = $("#srcInfo");
  if (e && (tela === "inicio" || tela === "jogos")) e.textContent = infoMsg;
  else if (tela === "jogos" && !shown($("#modal"))) render();
});
