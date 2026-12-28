// Primeira execução só com o controle e sem internet: tudo alcançável, erro claro e saída.
process.env.MGT_BASE = "http://127.0.0.1:9/nada.zip";
require("../apoio/janela.js")(
  async ({ js, shot, press, go, ate, sl, resultado }) => {
    const falhas = [];
    let n = 0;
    const ok = (c, t) => (c ? n++ : falhas.push(t));
    await js('irPara("inicio");telaPrimeira();setCur($("#bGo1"));0');
    ok(await go("#bLoja"), "chega na opção da loja");
    await press("A");
    await sl(200);
    ok(await js('STEAM.info.loja&&cur.id==="bLoja"'), "liga e o cursor fica");
    await press("A");
    await sl(200);
    ok(await js("!STEAM.info.loja"), "desliga");
    ok(await go("#bGo1"), "volta ao botão principal");
    await press("A");
    await ate('q("#bDeNovo")');
    ok(
      await js('cur.id==="bDeNovo"&&/sem internet/.test(q("#modalBox").textContent)'),
      "diz que está sem internet",
    );
    await shot("sem-internet");
    await press("B");
    await sl(300);
    ok(await js("layer()===document.body"), "B fecha");
    await js('irPara("ajustes");0');
    await go("#bPastas");
    await press("A");
    await sl(300);
    for (const b of ["#bReler", "#bAddPasta", "#bInfo", "#bLoja", "#bMClose"])
      ok(await go(b), "alcança " + b);
    resultado(n, falhas);
  },
  { controle: true },
);
