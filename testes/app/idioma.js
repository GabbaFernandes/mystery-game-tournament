// Trocar de idioma: a escolha fica, o torneio aberto acompanha, quem já usava continua em português e o teclado japonês escreve.
require("../apoio/janela.js")(async ({ js, ate, resultado, fs, dados }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  const cfg = () => JSON.parse(fs.readFileSync(dados + "/config.json")).idioma;
  const troca = async (id, espera = id) => {
    await js(`document.body.id="velha";mgt.trocaIdioma("${id}");0`);
    await ate(`document.body.id!=="velha"&&typeof procuraAoAbrir==="function"&&TX.idioma==="${espera}"`);
    await js("pads=()=>[];0");
  };
  ok(cfg() === "auto", "a primeira vez segue o sistema, e gravou " + cfg());
  ok(
    await js('TX.idioma==="pt-BR"&&document.documentElement.lang==="pt-BR"'),
    "não abriu no idioma do sistema",
  );

  // começa um torneio de cada tipo em português e confere o nome das partidas no outro idioma
  const { idioma, IDIOMAS } = {
    ...require("../../src/principal/idioma.js"),
    idioma: require("../../src/principal/idioma.js"),
  };
  for (const [f, jogadas] of [
    ["dupla", 14],
    ["copa", 99],
    ["suico", 99],
    ["liga", 99],
  ]) {
    await js(
      `S={...fresh(),phase:"novo",players:["Ana","Bia","Caio","Duda","Edu","Fabi","Gil"]};S.opts.formato="${f}";comecar();for(let i=0;i<${jogadas}&&S.T.camp==null;i++)F.resultado(S.T,atual().id,i%3?"a":"b");save();0`,
    );
    const antes = await js("S.T.ms.map(m=>m.nome)");
    await troca("ja");
    const la = await js("S.T.ms.map(m=>m.nome)");
    ok(
      la.length === antes.length && la.every(x => /[ぁ-龠]/.test(x)),
      `${f}: ficou nome em português: ${la.filter(x => !/[ぁ-龠]/.test(x))}`,
    );
    await troca("pt-BR");
    ok(
      JSON.stringify(await js("S.T.ms.map(m=>m.nome)")) === JSON.stringify(antes),
      f + ": os nomes não voltaram iguais",
    );
  }
  // jogo físico criado em um idioma aparece com a etiqueta do outro
  await js(
    'B.manual.push({id:"mx",nome:"Par ou Impar",genero:"festa",regras:["x"],emoji:"🎲",cor:"#6c5ce7",plat:TX.comum.jogoFisico});indexa();save();0',
  );
  await troca("fr");
  ok((await js("G.mx.plat")) === "Jeu physique", "a etiqueta do jogo físico não mudou");
  ok(cfg() === "fr", "a escolha não ficou gravada");

  // a janela de Ajustes, com os botões de verdade
  await js('irPara("ajustes");q("#bIdioma").click();0');
  ok(
    (await js('[...document.querySelectorAll("#modalBox [data-id]")].map(b=>b.dataset.id).join()')) ===
      "auto," + IDIOMAS.join(),
    "faltam idiomas na janela",
  );
  ok(await js('q("#modalBox .on").dataset.id==="fr"'), "a janela não marca o idioma de agora");
  await js('document.body.id="velha";q(\'[data-id="es"]\').click();0');
  await ate('document.body.id!=="velha"&&typeof procuraAoAbrir==="function"&&TX.idioma==="es"');
  ok(await js('tela==="ajustes"&&q("#titulo").textContent==="Ajustes"'), "não voltou para Ajustes");

  // teclado japonês: か → が, は → ば → ぱ → は, つ → っ, katakana e letras latinas
  await troca("ja");
  const escreve = l =>
    js(
      `kbV="";kbPag=0;kbTeclas();for(const k of ${JSON.stringify(l)})q('#kbK [data-k="'+k+'"]').click();kbV`,
    );
  await js('usePad(true);irPara("jogadores");tecladoNomes();0');
  ok(await js('cur.dataset.k==="あ"'), "o cursor não começa em あ");
  for (const [l, quer] of [
    [["か", "troca"], "が"],
    [["は", "troca", "troca"], "ぱ"],
    [["は", "troca", "troca", "troca"], "は"],
    [["つ", "troca"], "っ"],
    [["ん", "troca"], "ん"],
    [["troca"], ""],
    [["pagina", "サ", "troca", "ー"], "ザー"],
    [["pagina", "pagina", "L", "E", "O"], "Leo"],
    [["pagina", "pagina", "pagina", "め"], "め"],
  ]) {
    const deu = await escreve(l);
    ok(deu === quer, `${l.join(" ")}: escreveu "${deu}", não "${quer}"`);
  }
  await js("kbClose();0");

  // quem já usava, sem ter escolhido: português, mesmo com o sistema em outra língua. É o que main.js decide ao abrir
  const D = idioma.doSistema;
  for (const [lista, quer] of [
    [["es-MX", "en"], "es"],
    [["pt-PT"], "pt-BR"],
    [["de-DE", "fr-CA"], "fr"],
    [["ja_JP.UTF-8"], "ja"],
    [["de-DE"], "en"],
    [[], "en"],
  ])
    ok(D(lista) === quer, `${lista}: escolheu ${D(lista)}, não ${quer}`);
  resultado(n, falhas);
});
