// Meus jogos: filtros, listas, editar, tirar, devolver, criar e apagar.
require("../apoio/janela.js")(async ({ js, resultado }) => {
  const e =
    await js(`(async()=>{const E=[],ok=(c,t)=>{if(!c)E.push(t)};const n0=ligados().length;ask=async()=>true;const clk=s=>document.querySelector(s).click();
   irPara("jogos");fil.gen=["luta"];render();const nl=visiveis().length;telaListas();
   openKb=o=>o.ok("Tudo");clk("#bSalvaLista");ok(B.listas[0].ids.length===n0,"lista tudo");clk("#bMClose");
   clk("#bDesliga");ok(ligados().length===n0-nl,"desliga grupo");telaListas();openKb=o=>o.ok("Sem luta");clk("#bSalvaLista");ok(B.listas.length===2,"2 listas");
   clk('[data-ls="0"]');ok(ligados().length===n0,"usar tudo "+ligados().length);telaListas();clk('[data-ls="1"]');ok(ligados().length===n0-nl,"usar sem luta");telaListas();clk('[data-ls="0"]');
   fil.gen=[];fil.tipo=["fis"];render();ok(visiveis().length===5,"fisicos "+visiveis().length);
   telaEditar("disco");clk('[data-e="tira"]');ok(!existe("disco")&&ligados().length===n0-1,"tirar");fil.tipo=[];fil.sit=["fora"];render();ok(visiveis().map(g=>g.id).join()==="disco","filtro tirados");
   clk('[data-g="disco"]');clk('[data-e="devolve"]');ok(existe("disco")&&ligados().length===n0,"devolver");fil.sit=[];
   telaEditar("disco");openKb=o=>o.ok("Frisbee");clk('[data-e="nome"]');clk("#bSalva");ok(G.disco.nome==="Frisbee"&&G.disco.regras.length>1&&B.edit.disco&&Object.keys(B.edit.disco).join()==="nome","editar "+JSON.stringify(B.edit.disco));
   telaEditar("disco");clk('[data-e="original"]');ok(G.disco.nome==="Disco Voador","original");
   telaEditar(null);openKb=o=>o.ok("<b>Dama</b>");clk('[data-e="nome"]');clk("#bSalva");const m=B.manual[0].id;ok(ligados().some(g=>g.id===m),"criar");ok(!document.querySelector("#gameGrid .lbl b"),"html escapado");
   S.players=["A","B"];S.opts.formato="elim";comecar();vindoDoTorneio=true;irPara("jogos");const p=roleta().length;clk('[data-g="disco"]');ok(roleta().length===p-1&&!B.enabled.disco,"desligar no torneio");clk('[data-g="disco"]');ok(roleta().length===p,"ligar no torneio");
   S.saiu=ligados().map(g=>g.id);irPara("tour");openSlot=(a,k,cb)=>cb();draw(atual());ok(atual().cur&&S.notice,"reabastece");noT(atual()).cur={g:m};telaEditar(m);clk('[data-e="apaga"]');await new Promise(r=>setTimeout(r,50));ok(G[m].nome==="<b>Dama</b>"&&!existe(m),"apagado ainda tem nome");irPara("tour");
   fil.sit=["sem"];fil.gen=["luta"];const q0=visiveis().length;ok(q0>0,"sem versus");const x=visiveis()[0].id;ligar([x],true);ok(existe(x)&&B.enabled[x],"ligar sem versus");indexa();ok(B.enabled[x],"mantem");
   return E})()`);
  resultado(23 - e.length, e);
});
