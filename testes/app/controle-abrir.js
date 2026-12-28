// Abre um jogo pela Steam de mentira: trava os controles, espera fechar e volta para o resultado.
require("../apoio/janela.js")(
  async ({ js, shot, sl, press, dn, go, ate, resultado }) => {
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
    await go("#bDraw");
    await press("A");
    await sl(200);
    await press("A");
    await ate('shown(q("#reveal"))');
    await sl(300);
    await shot("revelado");
    await go("#reveal a.open");
    await press("A");
    await ate('shown(q("#lock"))');
    const antes = await js("JSON.stringify(S.T)");
    for (const k of ["A", "B", "X", "R1", "start"]) await press(k);
    ok(
      antes === (await js("JSON.stringify(S.T)")) && (await js('shown(q("#lock"))')),
      "travado, os botões não fazem nada",
    );
    await ate('!shown(q("#lock"))');
    await sl(300);
    ok((await js("cur?.dataset.w")) === "a", "volta com o cursor no vencedor");
    await shot("voltou");
    ok(
      await js('q("#side .rules").getBoundingClientRect().bottom<=q(".pe").getBoundingClientRect().top'),
      "regras inteiras",
    );
    await press("A");
    await sl(150);
    ok(await js("!!atual().cur"), "toque curto não confirma");
    dn("A", 1);
    await sl(1050);
    dn("A", 0);
    await sl(300);
    ok((await js("S.T.ms.filter(m=>m.w).length")) === 1, "segurar confirma");
    await go("#bPool");
    await press("A");
    await sl(300);
    ok(
      await js('tela=="jogos"&&roleta().length==2&&document.querySelectorAll(".saiu").length==1'),
      "roleta mostra o que saiu",
    );
    await press("B");
    await sl(200);
    ok((await js("tela")) === "tour", "B volta ao torneio");
    await press("B");
    await sl(200);
    await go("#bAjustes");
    await press("A");
    await sl(200);
    await shot("ajustes");
    await go("#bPads");
    await press("A");
    await sl(200);
    await press("B");
    ok(await js('!!q("#padList")&&shown(q("#modal"))'), "no teste de controles, B curto fica");
    await press("B", 1100);
    await sl(200);
    ok(!(await js('shown(q("#modal"))')), "B longo sai");
    resultado(passou, falhas);
  },
  { controle: true },
);
