// Pacote que corrige quem tem versus, nos dois sentidos, com botões por emulador e chave de qualquer console.
const fs = require("fs");
fs.writeFileSync(
  process.env.MGT_PACOTES + "/lista.json",
  JSON.stringify({
    formato: "mgt-regras",
    id: "teste-opcional",
    nome: "Lista",
    jogos: [
      { chaves: ["nes:seraquetem1"], local: "versus", regras: ["Modo batalha."] },
      { chaves: ["*:duplaimbativel"], local: "versus" },
      { chaves: ["ps2:punholendario8"], local: "coop" },
      { chaves: ["ps2:punholendario9"], local: "duvida", motivo: "Vejam o modo." },
      { chaves: ["*:punholendario10"], regras: ["De qualquer console."] },
      { chaves: ["arcade:punholendario4"], botoes: { fbneo: "X soca", mame: "Y soca" } },
      { chaves: ["*:nuncaexistiu"], local: "versus" },
      { fisico: true, nome: "Par ou Ímpar", regras: ["Melhor de 3."] },
    ],
  }),
);
require("../apoio/janela.js")(async ({ js, sl, shot, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  const tem = nome => js(`GAMES.some(g=>g.nome===${JSON.stringify(nome)})`),
    jogo = (nome, x) => js(`(g=>${x})([...GAMES,...OUTROS].find(g=>g.nome===${JSON.stringify(nome)}))`);
  await js("ask=async()=>true;0");
  const antes = await js("GAMES.length");
  ok(!(await tem("Será que Tem 1")) && (await tem("Punho Lendário 8")), "antes de importar");
  await js('irPara("ajustes");telaPacotes();telaImportar();0');
  await sl(500);
  await shot("importar");
  await js('q("[data-pi]").click();0');
  await sl(300);
  ok((await tem("Será que Tem 1")) && (await tem("Dupla Imbatível")), "entram na roleta");
  ok(
    await jogo("Será que Tem 1", "B.enabled[g.id]&&regrasDe(g)[0]==='Modo batalha.'"),
    "entra ligado e com a regra",
  );
  ok(!(await tem("Punho Lendário 8")) && !(await tem("Punho Lendário 9")), "saem da roleta");
  ok(
    await js('aConfirmar().some(g=>g.nome==="Punho Lendário 9"&&g.motivo==="Vejam o modo.")'),
    "dúvida vai para conferir",
  );
  ok(await jogo("Punho Lendário 10", "regrasDe(g)[0]==='De qualquer console.'"), "qualquer console");
  ok(
    await jogo("Punho Lendário 4", "/^X soca/.test(g.ctl)&&!/Y soca/.test(g.ctl)&&/ficha/.test(g.ctl)"),
    "botões do emulador certo",
  );
  ok((await js("GAMES.length")) === antes + 1, "mais dois, menos dois e um físico");
  ok(await js("new Set(GAMES.map(g=>g.id)).size===GAMES.length"), "sem repetidos");
  await js('B.extra.push(OUTROS.find(g=>g.nome==="Punho Lendário 8").id);indexa();0');
  ok(await tem("Punho Lendário 8"), "a escolha da pessoa vale mais");
  await js("B.extra=[];0");
  await js("telaPacotes();q('[data-pk=\"0\"]').click();0");
  await sl(300);
  ok((await js("GAMES.length")) === antes && !(await tem("Será que Tem 1")), "tirar o pacote desfaz tudo");
  resultado(n, falhas);
});
