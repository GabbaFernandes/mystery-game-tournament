// Um torneio jogado só com o controle, do sorteio ao vencedor.
require("../apoio/janela.js")(
  async ({ js, shot, sl, press, dn, go, ate, fs, dados, resultado }) => {
    const falhas = [];
    let passou = 0;
    const ok = (c, t) => (c ? passou++ : falhas.push(t));
    const cl = async q => {
      await go(q);
      await press("A");
      await sl(250);
    };
    const seg = async q => {
      await go(q);
      dn("A", 1);
      await sl(1050);
      dn("A", 0);
      await sl(300);
    };
    await js(
      'S={...fresh(),phase:"novo",players:["Ana","Bia","Caio","Du"]};S.opts.formato="dupla";S.opts.boFinal=1;for(const g of GAMES)B.enabled[g.id]=["festa1","tiro1","acao1"].includes(g.id);irPara("jogos");comecar()',
    );
    await js("curKey=null;cur=null;fixCur()");
    let k = 0;
    for (; k < 3 && (await js("S.T.camp==null")); k++) {
      await go("#bDraw");
      await press("A");
      await sl(200);
      await press("A");
      await ate('shown(q("#reveal"))');
      await cl("#bGo");
      if (!k) {
        await sl(200);
        await shot("partida");
        ok(await js('q("[data-w]").getBoundingClientRect().bottom<innerHeight-38'), "vencedor visível");
      }
      await seg('[data-w="a"]');
      ok((await js("S.T.ms.filter(m=>m.w).length")) === k + 1, "partida " + (k + 1));
    }
    await press("B");
    await sl(200);
    ok((await js("tela")) === "inicio", "B volta ao início");
    await shot("home");
    await press("A");
    await sl(200);
    ok((await js("tela")) === "tour", "continuar");
    await press("R1");
    await sl(150);
    ok((await js("aba")) === "L", "R1 troca de aba");
    await cl("#bUndo");
    await cl("#askY");
    ok((await js("S.T.ms.filter(m=>m.w).length")) === 2 && (await js("!!atual().cur")), "desfazer");
    const d = JSON.parse(fs.readFileSync(dados + "/torneio.json"));
    ok(d.S.T.tipo === "dupla", "salvo no disco");
    resultado(passou, falhas);
  },
  { controle: true },
);
