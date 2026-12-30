// Apagar o torneio em andamento: pergunta antes, apaga de verdade e não leva junto a biblioteca nem os nomes.
require("../apoio/janela.js")(async ({ js, shot, fs, dados, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  await js('irPara("ajustes");0');
  ok(await js('!q("#bApaga")'), "sem torneio, sem botão");
  await js(
    `irPara("inicio");S={...fresh(),phase:"novo",players:["Ana","Bia","Caio","Duda"]};S.opts.formato="liga";KNOWN.push("Zeca");B.listas.push({nome:"Festa",ids:[]});save();comecar();0`,
  );
  await js(
    'ask=((a)=>(...x)=>{window.PERGUNTA=x[0];return a(...x)})(ask);snap();irPara("ajustes");new Promise(r=>setTimeout(r,400))',
  );
  await shot("ajustes");
  ok(await js('items().includes(q("#bApaga"))'), "o cursor alcança");
  const bib = await js("JSON.stringify([B,KNOWN])"),
    lig = await js("ligados().length");
  await js('q("#bApaga").click();0');
  await shot("pergunta");
  ok(await js('cur?.id==="askN"'), "o cursor começa em Cancelar");
  await js('q("#askN").click();0');
  ok(await js("emJogo()&&H.length>0"), "cancelar não apaga");
  await js('q("#bApaga").click();q("#askY").click();new Promise(r=>setTimeout(r,200))');
  await shot("depois");
  ok(await js('!emJogo()&&!H.length&&tela==="inicio"&&!q("#bCont")'), "apagou, com o Desfazer");
  ok((await js("JSON.stringify([B,KNOWN])")) === bib, "biblioteca e nomes ficam");
  ok(
    (await js("ligados().length")) === lig && (await js("roleta().length")) === lig,
    "a roleta volta inteira",
  );
  const g = JSON.parse(fs.readFileSync(dados + "/torneio.json"));
  ok(!g.S.T && g.S.phase === "setup" && !g.H.length && !g.ant, "apagou no disco");
  ok(g.S.players.length === 4 && g.S.opts.formato === "liga", "jogadores e formato ficam para o próximo");
  await js('q("#bNew").click();comecar();0');
  ok(await js("emJogo()&&S.T.ms.every(m=>!m.w||m.b==null||m.b<0)"), "dá para começar outro");
  // apagar o que já acabou também vale
  await js('S.T.camp=0;irPara("ajustes");0');
  ok(await js('!!q("#bApaga")'), "torneio encerrado também se apaga");
  resultado(n, falhas);
});
