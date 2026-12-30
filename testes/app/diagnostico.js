// O botão de diagnóstico, com nomes por toda parte: no arquivo não pode sobrar nenhum.
const CASA = require("os").homedir();
require("../apoio/janela.js")(async ({ js, shot, sl, fs, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  await js(
    `S={...fresh(),phase:"novo",players:["Marivalda","Zé Luís","Otto","Pri"]};KNOWN.push("Quitéria");B.listas.push({nome:"Lista da Firma",ids:[]});B.edit.luta1={nome:"Soco do Bairro"};indexa();save();comecar();0`,
  );
  // um erro na tela e um no processo principal, os dois com nomes no meio
  await js(
    `setTimeout(()=>{throw Error("Marivalda não abriu "+G.luta2.nome+" nem "+G.luta1.nome)},0);Promise.reject(Error("Quitéria e Lista da Firma"));0`,
  );
  console.error("steam:", Error("ENOENT, open '" + CASA + "/segredo.vdf'"));
  await js("mgt.launch(GAMES.find(g=>g.steam).steam)");
  await sl(600);
  const nomes = await js(
    '[...S.players,...KNOWN,...Object.values(TODOS).map(g=>g.nome),"Lista da Firma","Soco do Bairro","Punho"]',
  );
  await js('irPara("ajustes");q("#bDiag").click();0');
  await sl(400);
  ok(await js('cur?.id==="bGravaDiag"&&/Sem nomes/.test(q(".diag").textContent)'), "mostra antes de gravar");
  await shot("previa");
  await js('q("#bGravaDiag").click();0');
  await sl(400);
  await shot("gravado");
  const pasta = process.env.MGT_PACOTES,
    arqs = fs.readdirSync(pasta).filter(f => /diagnostico.*\.txt$/.test(f));
  ok(arqs.length === 1, "um arquivo: " + arqs);
  const t = arqs[0] ? fs.readFileSync(pasta + "/" + arqs[0], "utf8") : "";
  // palavra inteira: "Pri" não é "primeiro"
  const palavra = x => new RegExp(`(?<!\\p{L})${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "iu");
  const vazou = nomes.filter(x => x.length > 1 && palavra(x).test(t));
  ok(!vazou.length, "nomes no arquivo: " + vazou);
  ok(!t.includes(CASA) && !/segredo/.test(t), "caminho no arquivo");
  for (const [r, o] of [
    [/Torneio: elim, 4 jogadores, 0 de 3 partidas, esperando sorteio/, "situação do torneio"],
    [/erro na tela: .*não abriu ‹nome›/, "erro da tela"],
    [/erro na tela: .*‹nome› e ‹nome›/, "promessa recusada"],
    [/erro: steam: .*ENOENT/, "erro do processo principal"],
    [/jogo: pedi à Steam para abrir/, "abertura do jogo"],
    [/Jogos: \d+ lidos/, "contas da biblioteca"],
  ])
    ok(r.test(t), o + " faltou em:\n" + t);
  resultado(n, falhas);
});
