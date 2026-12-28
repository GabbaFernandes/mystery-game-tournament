// Exportar e importar regras, inclusive um arquivo malicioso.
require("../apoio/janela.js")(async ({ js, shot, sl, fs, resultado }) => {
  const AQ = process.env.MGT_PACOTES;
  fs.writeFileSync(AQ + "/lixo.json", "{nao e json");
  fs.writeFileSync(AQ + "/outro.json", '{"a":1}');
  fs.writeFileSync(
    AQ + "/mau.json",
    JSON.stringify({
      formato: "mgt-regras",
      nome: "<img src=x onerror=window.MAU=1>",
      jogos: [
        {
          fisico: true,
          nome: "<img src=x onerror=window.MAU=1>",
          emoji: '"><script>',
          cor: "red;x",
          regras: ["<img src=x onerror=window.MAU=1>", 5, "a".repeat(999)],
          genero: "__proto__",
          steam: "123",
          id: "luta1",
        },
        { nome: "sem chave" },
        null,
        { chaves: ['a"b:c'], nome: "z" },
      ],
    }),
  );
  const r =
    await js(`(async()=>{const E=[],P=[];const ok=(c,t)=>{(c?P:E).push(t)},$c=s=>{const e=document.querySelector(s);if(!e)throw Error("sem "+s);e.click()},w=ms=>new Promise(r=>setTimeout(r,ms));ask=async()=>true;SOM=false;
   const n0=GAMES.length;ok(GAMES.every(g=>regrasDe(g).length),"todo jogo tem regra");ok(OUTROS.every(g=>regrasDe(g).length),"outros tambem");
   const semT=GAMES.filter(g=>!g.regras&&g.steam);ok(semT.length>0,"montadas "+semT.length);ok(regrasDe(semT[0],{tempo:5}).at(-1).startsWith("Acabou o tempo"),"linha do tempo");
   const a=semT[0].id;telaEditar(a);$c("#bSalva");ok(!B.edit[a],"abrir e salvar nao cria texto "+JSON.stringify(B.edit[a]));
   telaEditar(a);$c('[data-e="genero"]');const gx=[...document.querySelectorAll("[data-fx]")].map(e=>e.dataset.fx).find(x=>x!==G[a].genero);$c('[data-fx="'+gx+'"]');$c("#bSalva");ok(G[a].genero===gx&&!B.edit[a].regras&&regrasDe(G[a])[0]===regrasDe({genero:gx,steam:1,max:G[a].max,tela2:G[a].tela2})[0],"trocar genero troca regra "+JSON.stringify(B.edit[a]));
   B.edit.luta1={regras:["Regra da Ana"],ctl:"X soca"};B.manual.push({id:"m1",nome:"Queda de braço",genero:"festa",regras:["Melhor de 3"],emoji:"💪",cor:"#aa3300",plat:"Jogo físico"});indexa();save();
   irPara("ajustes");$c("#bRegras");await w(50);ok(/Exportar as minhas \\(3\\)/.test(q("#bExporta").textContent),"conta "+q("#bExporta").textContent);
   openKb=o=>o.ok("Minhas Ação");$c("#bExporta");await w(300);ok(/regras-minhas-acao\\.json/.test(q("#modalBox").textContent),"gravou");
   $c("#bMClose");$c("#bExporta");await w(300);ok(/regras-minhas-acao-2\\.json/.test(q("#modalBox").textContent),"nao sobrescreve");
   // outro PC: nada escrito
   B.edit={};B.manual=[];indexa();ok(G.luta1.regras[0]!=="Regra da Ana"&&GAMES.length===n0,"limpo");
   telaPacotes();$c("#bImporta");await w(300);const cs=[...document.querySelectorAll("#modalBox .pasta b")].map(e=>e.textContent);ok(cs.length===3&&!window.MAU,"lista so os validos "+cs.length);
   const im=n=>{const b=[...document.querySelectorAll("#modalBox .pasta")].find(e=>e.textContent.includes(n));b.querySelector("button").click()};im("Minhas");await w(50);
   ok(G.luta1.regras[0]==="Regra da Ana"&&G.luta1.ctl==="X soca","veio a regra "+G.luta1.ctl);ok(G[a].genero===gx,"veio o genero");ok(GAMES.length===n0+1&&GAMES.some(g=>g.nome==="Queda de braço"&&B.enabled[g.id]),"veio o fisico");
   B.edit.luta1={regras:["Minha"]};indexa();ok(G.luta1.regras[0]==="Minha","a da pessoa vale mais");delete B.edit.luta1;
   telaPacotes();$c("#bImporta");await w(300);im("Minhas");ok(B.pacotes.length===1,"importar de novo atualiza");
   $c("#bImporta");await w(300);im("onerror");await w(200);const m=GAMES.find(g=>g.id.startsWith("x<"));ok(m&&!m.steam&&m.emoji==="🎲"&&m.cor==="#6c5ce7"&&m.genero==="outro"&&m.regras.length===2&&m.regras[1].length===140&&G.luta1.nome!==m.nome,"mau foi limpo "+JSON.stringify(m).slice(0,200));
   irPara("jogos");await w(200);S={...fresh(),phase:"novo",players:["A","B"]};comecar();noT(atual()).cur={g:m.id};render();await w(200);ok(!window.MAU,"nada executou");
   irPara("ajustes");telaPacotes();$c('[data-pk="1"]');await w(100);ok(B.pacotes.length===1&&!GAMES.some(g=>g.id.startsWith("x<")),"tirar");
   B.pacotes=[];$c('[data-pk="padrao"]');await w(50);ok(GAMES.length===n0&&!G.luta3?.regras&&regrasDe(G.luta1).length===2&&!/Socos/.test(G.luta1.ctl),"sem padrao: mesmos jogos, regra do genero");telaPacotes();$c('[data-pk="padrao"]');await w(50);ok(G.luta1.regras?.length&&/Socos/.test(G.luta1.ctl),"padrao volta");
   ok(JSON.parse(JSON.stringify(mgt.load().bib)).pacotes.length===0,"salva");return [P.length,E]})()`);
  resultado(r[0], r[1]);
  await js('fechaModal();irPara("ajustes")');
  await sl(300);
  await shot("ajustes");
  await js(
    'B.pacotes=[{nome:"Regras da Bia",jogos:[{chaves:["id:luta1"],regras:["x"]}]}];B.edit.luta2={regras:["y"]};telaPacotes()',
  );
  await sl(300);
  await shot("pacotes");
  await js("telaImportar()");
  await sl(400);
  await shot("importar");
  await js(
    'fechaModal();S={...fresh(),phase:"novo",players:["Ana","Bia"]};S.opts.tempo=10;comecar();noT(atual()).cur={g:GAMES.find(g=>g.steam&&!g.regras).id};render()',
  );
  await sl(2400);
  await shot("painel");
});
