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
      { chaves: ["snes:blocosmalucos4"], modo: "Um", regras: ["Regra do um."] },
      { chaves: ["snes:blocosmalucos4"], modo: "Dois", nome: "Blocos em Dupla", genero: "festa" },
      { chaves: ["nes:seraquetem2"], modo: "Um", local: "versus" },
      { chaves: ["nes:seraquetem2"], modo: "Dois", local: "versus" },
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
  await js(
    "ask=async()=>true;B.nao.push(OUTROS.find(g=>g.nome==='Será que Tem 2').id);B.enabled[GAMES.find(g=>g.nome==='Blocos Malucos 4').id]=false;0",
  );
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
  ok((await js("GAMES.length")) === antes + 4, "mais quatro, menos dois, um separado em dois e um físico");
  ok(await js("new Set(GAMES.map(g=>g.id)).size===GAMES.length"), "sem repetidos");
  const m = 'GAMES.filter(g=>g.id.includes("~"))';
  ok(
    await js(
      m +
        '.map(g=>g.nome).sort().join()==="Blocos Malucos 4 — Um,Blocos em Dupla,Será que Tem 2 — Dois,Será que Tem 2 — Um"',
    ),
    "um jogo por modo " + (await js(m + ".map(g=>g.nome).join()")),
  );
  ok(await js(m + ".every(g=>!B.enabled[g.id])"), "os modos herdam o desligado");
  ok(
    await js(
      '(l=>l.length===2&&l[0].steam===l[1].steam&&link(l[0])===link(l[1])&&l[0].regras[0]==="Regra do um."&&!l[1].regras&&l[1].genero==="festa")(GAMES.filter(g=>/^Blocos( Malucos 4 —| em D)/.test(g.nome)))',
    ),
    "mesmo jogo na Steam, regra de cada modo",
  );
  ok(
    await js(
      '(id=>{B.enabled[id]=true;B.edit[id]={regras:["Minha"]};indexa();const r=G[id].regras[0]==="Minha"&&B.enabled[id]&&minhasRegras().some(j=>j.modo==="Um"&&j.regras[0]==="Minha");delete B.edit[id];return r})(GAMES.find(g=>g.modo==="Um"&&/^Blocos/.test(g.nome)).id)',
    ),
    "escolha e edição de um modo ficam nele",
  );
  await js('B.extra.push(OUTROS.find(g=>g.nome==="Punho Lendário 8").id);indexa();0');
  ok(await tem("Punho Lendário 8"), "a escolha da pessoa vale mais");
  await js("B.extra=[];0");
  await js("telaPacotes();q('[data-pk=\"0\"]').click();0");
  await sl(300);
  ok((await js("GAMES.length")) === antes && !(await tem("Será que Tem 1")), "tirar o pacote desfaz tudo");
  ok(
    await js('GAMES.some(g=>g.nome==="Blocos Malucos 4"&&!B.enabled[g.id])&&!GAMES.some(g=>g.modo)'),
    "e volta a ser um só, como estava",
  );
  resultado(n, falhas);
});
