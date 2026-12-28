// O jogo demora mais que o limite para abrir: o app destrava, mas trava de novo quando ele finalmente abre.
process.env.MGT_ESPERA = "3"; // limite de 3 s em vez de 5 min
process.env.MGT_JOGO = "12"; // e fica aberto 12 s
process.env.MGT_DEMORA = "9"; // a Steam de mentira leva 9 s
require("../apoio/janela.js")(async ({ js, ate, resultado }) => {
  await js('S.players=["A","B"];S.opts.formato="elim";comecar();noT(atual()).cur={g:"festa1"};render();0');
  await js('q("#side a.open").click();0');
  let n = 0;
  for (const [c, t] of [
    ['shown(q("#lock"))', "chamou"],
    ['!shown(q("#lock"))&&/não abriu/.test(q("#flash").textContent)', "passou do limite e destravou"],
    ['shown(q("#lock"))&&/aberto/.test(q("#lockT").textContent)', "abriu tarde e travou"],
    ['!shown(q("#lock"))&&/venceu/.test(q("#flash").textContent)', "fechou"],
  ])
    if (await ate(c, 25000)) n++;
  resultado(n, []);
});
