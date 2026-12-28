// Torneio estragado no disco: o app abre a cópia, avisa e guarda o arquivo ruim.
const fs = require("fs"),
  f = process.env.MGT_DADOS + "/torneio.json";
fs.writeFileSync(f, '{"S":{"phase":"to');
fs.writeFileSync(
  f + ".bak",
  JSON.stringify({ S: { phase: "setup", players: ["Ana", "Bia"] }, known: ["Ana", "Bia"], som: false }),
);
require("../apoio/janela.js")(async ({ js, shot, sl, dados, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  ok(await js('S.players.join()==="Ana,Bia"&&KNOWN.length===2'), "abriu a cópia");
  ok(await js('/Recuperei/.test(q("#modalBox").textContent)&&shown(q("#modal"))'), "avisou");
  await shot("aviso");
  ok(
    fs.readdirSync(dados).some(x => /estragado/.test(x)),
    "guardou o estragado",
  );
  await js('q("#bMClose").click();save();0');
  ok(JSON.parse(fs.readFileSync(f)).S.players.length === 2, "volta a salvar");
  // Enter no campo vazio abre o teclado da tela e ele fica aberto
  await js("novo();0");
  await sl(200);
  ok(
    await js(
      'q("#nameIn").focus(),q("#nameIn").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})),shown(q("#kb"))',
    ),
    "Enter abre o teclado",
  );
  resultado(n, falhas);
});
