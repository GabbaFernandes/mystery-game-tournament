/* Tela "Meus jogos": filtros, ligar/desligar em grupo, editar, criar e listas salvas. */
// Por que um jogo não entra na roleta.
const NOTA = {
  coop: "só coop",
  nao: "sem versus local",
  solo: "1 jogador",
  link: "um aparelho para cada",
  portatil: "portátil",
  reveza: "um de cada vez",
  duvida: "a confirmar",
};
const SIT = { on: "Ligados", off: "Desligados", sem: "Sem versus ou não sei", fora: "Tirados da lista" };
// Filtros escolhidos; vazio = todos.
const fil = { plat: [], gen: [], tipo: [], sit: [] };
// Situação do jogo: on, off, sem (sem versus ou não sei) ou fora (tirado).
const sitDe = g => (B.fora.includes(g.id) ? "fora" : existe(g.id) ? (B.enabled[g.id] ? "on" : "off") : "sem");
// Cada filtro: nome, como tirar o valor do jogo e como escrever o valor.
const CAMPOS = {
  plat: { n: "Plataforma", de: g => g.plat, rot: x => x },
  gen: { n: "Gênero", de: g => g.genero, rot: x => GENEROS[x] },
  tipo: { n: "Tipo", de: g => (g.fisico ? "fis" : "dig"), rot: x => ({ fis: "Físico", dig: "Digital" })[x] },
  sit: { n: "Situação", de: sitDe, rot: x => SIT[x] },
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
  l.sort((a, b) => a.sem - b.sem || a.nome.localeCompare(b.nome, "pt-BR", { numeric: true }));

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
  filtrando
    ? "Nenhum jogo com esses filtros."
    : statusSteam()
      ? "Nada aqui por enquanto. Dá para criar jogos em + Criar jogo."
      : "Nenhum jogo com versus por enquanto. Em Situação, vejam os outros e liguem os que têm.";
// Ao ligar ou desligar um jogo só o cartão dele muda: redesenhar milhares travaria a cada botão.
let soEste = null;
function renderJogos() {
  const l = visiveis(),
    cf = aConfirmar().length,
    tem = Object.values(fil).some(f => f.length),
    tour = emJogo() && vindoDoTorneio;
  const resta = new Set(tour ? roleta() : []),
    sobra = new Set(tour ? naoSairam() : []);
  const chip = k => {
    const f = fil[k],
      c = CAMPOS[k];
    return `<button class="filtro ${f.length ? "on" : ""}" data-fil="${k}"><span>${c.n}</span><b>${f.length === 0 ? (k === "sit" ? "Com versus" : "Todos") : f.length === 1 ? esc(c.rot(f[0])) : f.length + " escolhidos"}</b></button>`;
  };
  $("#barra").innerHTML =
    `<div class="linha">${Object.keys(CAMPOS).map(chip).join("")}${tem ? `<button class="ghost" id="bLimpa">Limpar</button>` : ""}</div>
    <div class="linha"><b class="conta">${pl(l.length, "jogo", "jogos")} · ${pl(l.filter(g => sitDe(g) === "on").length, "ligado", "ligados")}${tour ? ` · ${resta.size} na roleta` : ""}</b>
    <button id="bLiga" ${l.length ? "" : "disabled"}>Ligar todos</button><button id="bDesliga" ${l.length ? "" : "disabled"}>Desligar todos</button>
    <i class="sep"></i><button id="bListas">Listas</button><button id="bNovoJogo">+ Criar jogo</button>${cf ? `<button class="gold" id="bConf">Confirmar ${cf}</button>` : ""}</div>
    ${statusSteam() ? `<p class="muted" id="srcInfo">${esc(statusSteam())}</p>` : ""}`;
  const cartao = g => {
    const s = sitDe(g),
      saiu = tour && s === "on" && !resta.has(g.id);
    return `<div class="gpick ${s === "on" ? "on" : ""}" data-g="${esc(g.id)}">${capa(g)}<div class="check">✓</div>${saiu ? `<div class="saiu">${sobra.has(g.id) ? "no limite" : "já saiu"}</div>` : ""}<button class="lapis" data-ed="${esc(g.id)}" tabindex="-1" aria-label="Editar">✎</button><div class="lbl">${esc(g.nome)}<small>${esc(g.plat)}${s === "sem" ? " · " + (B.nao.includes(g.id) ? "você disse que não tem" : NOTA[g.local] || "não conheço") : ""}</small></div></div>`;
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
    if (!v.length) return flash("Já estão todos ligados");
    if (
      sem &&
      !(await ask(
        `${pl(sem, "destes jogos não tem", "destes jogos não têm")} versus confirmado ou foi tirado da lista. Ligar mesmo assim?`,
        "Ligar",
      ))
    )
      return;
    ligar(
      v.map(g => g.id),
      true,
    );
    render();
    flash(`${pl(v.length, "jogo ligado", "jogos ligados")} ✔`);
  });
  em("#bDesliga", () => {
    const v = l.filter(g => sitDe(g) === "on");
    if (!v.length) return flash("Já estão todos desligados");
    ligar(
      v.map(g => g.id),
      false,
    );
    render();
    flash(pl(v.length, "jogo desligado", "jogos desligados"));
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
    k === "sit" ? Object.keys(SIT) : Object.keys(n).sort((a, b) => c.rot(a).localeCompare(c.rot(b), "pt-BR"));
  modal(
    `<h2>${c.n}</h2><p class="muted">Dá para escolher mais de um.</p><div class="escolhas">${ord.map(x => `<button class="esc ${fil[k].includes(x) ? "on" : ""}" data-fx="${esc(x)}">${esc(c.rot(x))}<small>${n[x] || 0}</small></button>`).join("")}</div>`,
    "Pronto",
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
      `<h2>${g ? "Editar jogo" : "Criar jogo"}</h2><div class="edita"><div>${capa({ ...g, ...d })}${man || g?.emoji ? `<button data-e="icone">Trocar ícone e cor</button>` : ""}<p class="muted">${esc(g ? g.plat : "Jogo físico")}</p></div><div class="campos">
      ${campo("Nome", d.nome, "nome", "Escreva o nome")}${campo("Gênero", GENEROS[d.genero], "genero", "")}
      ${d.regras.map((r, i) => campo(`Regra ${i + 1}`, r, "r" + i, "")).join("")}${d.regras.length < 5 ? campo(d.regras.length ? "Outra regra" : "Regras", "", "r" + d.regras.length, "Escreva uma regra") : ""}
      ${campo("Dica", d.dica, "dica", "Opcional")}${g?.steam ? campo("Botões", d.ctl, "ctl", "O que cada botão faz") : ""}
      <div class="linha">${g && B.edit[g.id] && !man ? `<button data-e="original">Voltar ao original</button>` : ""}${g ? (fora ? `<button data-e="devolve">Devolver à lista</button>` : `<button data-e="tira">Tirar da lista</button>`) : ""}${g && man ? `<button class="perigo" data-e="apaga">Apagar de vez</button>` : ""}</div>
      </div></div>`,
      "Cancelar",
    );
    $("#modalBox .rodape").insertAdjacentHTML(
      "beforeend",
      `<button class="gold" id="bSalva" ${d.nome.trim() ? "" : "disabled"}>Salvar</button>`,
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
      texto("Nome do jogo", d.nome, 50, v => {
        if (v) d.nome = v;
      });
    else if (k === "dica") texto("Dica", d.dica, 140, v => (d.dica = v));
    else if (k === "ctl") texto("Botões do jogo", d.ctl, 140, v => (d.ctl = v));
    else if (/^r\d/.test(k)) {
      const i = +k.slice(1);
      texto(`Regra ${i + 1} (vazia apaga)`, d.regras[i] || "", 140, v => {
        if (v) d.regras[i] = v;
        else d.regras.splice(i, 1);
      });
    } else if (k === "genero") {
      modal(
        `<h2>Gênero</h2><div class="escolhas">${Object.entries(GENEROS)
          .map(([x, n]) => `<button class="esc ${d.genero === x ? "on" : ""}" data-fx="${x}">${n}</button>`)
          .join("")}</div>`,
        "Voltar",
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
      fecha("Voltou ao original ✔");
    } else if (k === "tira") {
      B.fora.push(g.id);
      fecha("Tirado da lista. Está em Situação › Tirados da lista.");
    } else if (k === "devolve") {
      B.fora = B.fora.filter(x => x !== g.id);
      fecha("De volta à lista ✔");
    } else if (k === "apaga") {
      if (!(await ask(`Apagar "${g.nome}" de vez?`, "Apagar"))) return;
      B.nomes[g.id] = g.nome;
      B.manual = B.manual.filter(x => x.id !== g.id);
      B.fora = B.fora.filter(x => x !== g.id);
      B.listas.forEach(l => (l.ids = l.ids.filter(x => x !== g.id)));
      delete B.enabled[g.id];
      fecha("Jogo apagado");
    }
  }
  function icones() {
    modal(
      `<h2>Ícone e cor</h2><div class="icones">${EMOJIS.map(x => `<button data-fx="${x}" class="${d.emoji === x ? "on" : ""}">${x}</button>`).join("")}</div><div class="icones cores">${CORES.map(x => `<button data-cor="${x}" class="${d.cor === x ? "on" : ""}" style="background:${x}" aria-label="Cor ${x}"></button>`).join("")}</div>`,
      "Pronto",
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
      regras: d.regras.length ? d.regras : ["Combinem as regras antes de começar."],
      dica: d.dica,
      ctl: d.ctl,
    };
    if (man) {
      const x = { ...limpo, emoji: d.emoji, cor: d.cor, plat: "Jogo físico" };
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
    fecha(g ? "Salvo ✔" : `${limpo.nome} criado e ligado ✔`);
  }
  desenha();
}

/* ---------- listas salvas ---------- */
// Guardar e usar seleções de jogos.
function telaListas() {
  modal(`<h2>Listas</h2><p class="muted">Guarde a seleção de agora com um nome e volte a ela quando quiser.</p>
    <div class="pads">${B.listas.map((l, i) => `<div class="pasta"><div><b>${esc(l.nome)}</b><small>${pl(l.ids.filter(id => TODOS[id]).length, "jogo", "jogos")}</small></div><button class="green" data-ls="${i}">Usar</button><button data-la="${i}">Apagar</button></div>`).join("") || `<div class="pasta">Nenhuma lista ainda.</div>`}</div>
    <div class="linha" style="margin-top:14px"><button class="gold" id="bSalvaLista">Salvar a seleção atual (${ligados().length})</button></div>`);
  $("#bSalvaLista").onclick = () =>
    openKb({
      rotulo: "Nome da lista",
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
        flash(`Lista "${v}" salva ✔`);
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
        flash(`Lista "${l.nome}" ligada ✔`);
      }),
  );
  b.querySelectorAll("[data-la]").forEach(
    e =>
      (e.onclick = async () => {
        const i = +e.dataset.la;
        if (await ask(`Apagar a lista "${B.listas[i].nome}"? Os jogos continuam.`, "Apagar")) {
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
  const list = aConfirmar();
  modal(`<h2>Tem versus para 2?</h2><p class="muted">${list.length ? "Destes eu não tenho certeza. Se tiver, entra na roleta. A resposta fica guardada." : "Tudo confirmado ✔"}</p>
    <div class="pads">${list.map(g => `<div class="pasta jogo"><img src="${esc(g.cover || "icon.png")}" loading="lazy" alt=""><div><b>${esc(g.nome)}</b><small>${esc(g.plat)} · ${esc(g.motivo || "Não conheço este jogo.")}</small></div><button class="green" data-sim="${g.id}">Tem</button><button data-nao="${g.id}">Não tem</button></div>`).join("")}</div>`);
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
  if (m.fase === "baixando") infoMsg = `Buscando informações dos jogos… ${m.p}%`;
  else if (m.fase === "lendo") infoMsg = "Organizando as informações dos jogos…";
  else {
    const antes = new Set(GAMES.map(g => g.id));
    infoMsg = "";
    STEAM = mgt.scan();
    indexa();
    const n = GAMES.filter(g => !antes.has(g.id)).length;
    if (m.erro)
      infoMsg = STEAM.info.quando ? "" : "Falta baixar as informações dos jogos. " + porQueNaoBaixou(m.erro);
    else if (n && !vendo) flash(`${pl(n, "jogo novo", "jogos novos")} na roleta ✔`);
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
