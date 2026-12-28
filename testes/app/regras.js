// Regras opcionais: quem perdeu escolhe, limite por gênero, tempo e botões. Fecha com 40 torneios misturando tudo.
require("../apoio/janela.js")(async ({ js, shot, sl, resultado }) => {
  const r =
    await js(`(async()=>{const E=[],P=[];const ok=(c,t)=>{(c?P:E).push(t)},$c=s=>{const e=document.querySelector(s);if(!e)throw Error("sem "+s);e.click()},w=ms=>new Promise(r=>setTimeout(r,ms));SOM=false;ask=async()=>true;const abre=openSlot;let pool=null;openSlot=(a,k,cb)=>{pool=a;if(!a.length||!a.includes(k))E.push("maquina sem jogo");cb()};
   const novoT=(f,o,n=4)=>{S={...fresh(),phase:"novo",players:Array.from({length:n},(_,i)=>"J"+i)};Object.assign(S.opts,{formato:f},o);comecar()};
   // quem perdeu escolhe, em 3 e em 5
   for(const bo of [3,5]){novoT("elim",{boFinal:bo,mode:"perd"},2);$c("#bDraw");const g1=atual().cur.g;ok(!q("#bMesmo"),"1o jogo sorteado");await setWinner(atual(),"a",true);ok(/J\\d perdeu e escolhe/.test(q("#side").textContent)&&q("#side").textContent.includes(pname(atual().b)+" perdeu"),"perdedor certo");
    $c("#bMesmo");ok(atual().cur.g===g1&&S.sorteados.length===1,"repetir nao gasta");await setWinner(atual(),"b",true);
    if(bo===3){ok(!q("#bMesmo")&&/decisivo/.test(q("#side").textContent),"decisivo 3");$c("#bDraw");ok(atual().cur.g!==g1,"decisivo e outro")}
    else{ok(q("#bMesmo")&&q("#side").textContent.includes(pname(atual().a)+" perdeu"),"5: 1x1 escolhe");$c("#bDraw");await setWinner(atual(),"a",true);$c("#bMesmo");await setWinner(atual(),"b",true);ok(!q("#bMesmo"),"decisivo 5");$c("#bDraw")}
    await setWinner(atual()||S.T.ms[0],"a",true);ok(S.T.camp!=null,"acabou "+bo);$c("#bChampClose")}
   // limite por genero
   novoT("liga",{lim:{luta:2,puzzle:1}},12);const c={};while(S.T.camp==null&&S.T.ms.filter(m=>m.w).length<40){draw(atual());const g=G[atual().cur.g].genero;if(!S.notice)c[g]=(c[g]||0)+1;await setWinner(atual(),"a",true)}ok(c.luta===2&&c.puzzle===1,"limites "+JSON.stringify(c));
   vindoDoTorneio=true;irPara("jogos");const et=[...document.querySelectorAll(".saiu")].map(e=>e.textContent);ok(et.includes("no limite")&&et.includes("já saiu"),"etiquetas");
   irPara("tour");let nt="";for(let i=0;i<20&&S.T.camp==null;i++){draw(atual());nt+=S.notice||"";await setWinner(atual(),"a",true)}ok(/limite/.test(nt),"afrouxa e avisa");
   draw(atual());const a0=S.sorteados.length,ga=atual().cur.g;await redo(atual());ok(S.sorteados.length===a0&&atual().cur.g!==ga,"sortear outro nao conta 2x");await desfazer();ok(atual().cur.g===ga&&S.sorteados.length===a0,"desfaz sorteio");
   // tempo
   novoT("elim",{tempo:5},2);draw(atual());ok(/Começar 5 min/.test(q("#bTempo").textContent),"botao tempo");comecaTempo(atual());ok(/^⏱ (5:00|4:59)/.test(q("#bTempo").textContent),"contando "+q("#bTempo").textContent);const ini=atual().cur.ini;comecaTempo(atual());ok(atual().cur.ini===ini,"reabrir nao zera");
   let ap=[];avisoTempo=f=>ap.push(f?6:2);atual().cur.ini=Date.now()-4*60000-500;await w(700);ok(ap.join()==="2","1 minuto "+ap);atual().cur.ini=Date.now()-300000+300;await w(1500);ok(ap.join()==="2,6"&&/Tempo!/.test(q("#bTempo").textContent),"fim "+ap+q("#bTempo").textContent);await w(700);ok(ap.length===2,"toca uma vez");
   S=migra(JSON.parse(JSON.stringify(mgt.load().S)));ok(S.T&&atual().cur,"salva");atual().cur.ini=Date.now()-3600000;await w(700);ok(ap.length===2,"velho nao toca");const v0=atual().cur.ini;$c("#bTempo");await w(30);ok(atual().cur.ini>v0,"recomeca");
   // botoes
   const g=G.luta1;ok(/Socos/.test(gameCard(g)),"mostra botoes");S.opts.ctl=false;ok(!/Socos/.test(gameCard(g)),"esconde");S.opts.ctl=true;telaEditar("kart");openKb=o=>o.ok("Z atira");$c('[data-e="ctl"]');$c("#bSalva");ok(G.kart.ctl==="Z atira"&&Object.keys(B.edit.kart).join()==="ctl","campo botoes "+JSON.stringify(B.edit.kart));telaEditar("luta1");$c("#bSalva");ok(!B.edit.luta1,"salvar sem mudar");
   // tela de formato
   await novo();S.opts={...fresh().opts};irPara("formato");const tx=()=>q("#oMode b").textContent,v=[tx()];for(let i=0;i<4;i++){$c("#oMode");v.push(tx())}ok(new Set(v).size===4&&v[0]===v[4],"ciclo "+v);S.opts.mode="perd";S.opts.boFinal=1;render();ok(tx()==="Um jogo por partida","sem serie");$c("#oMode");ok(S.opts.mode==="round","ciclo sem serie");
   $c("#oTempo");ok(S.opts.tempo===5,"tempo 5");$c("#oLim");$c('[data-lg="puzzle"]');$c('[data-lg="puzzle"]');ok(S.opts.lim.puzzle===2,"lim 2");$c("#bMClose");ok(q("#oLim b").textContent==="Puzzle 2","texto lim "+q("#oLim b").textContent);for(let i=0;i<3;i++){$c("#oLim");$c('[data-lg="puzzle"]');$c("#bMClose")}ok(!S.opts.lim.puzzle&&q("#oLim b").textContent==="Sem limite","volta");
   // torneios inteiros com as regras misturadas
   let n=0;for(const f of Object.keys(F.TIPOS))for(const mode of ["perd","match","conf","round"])for(const repete of [false,true]){novoT(f,{mode,repete,bo:3,boFinal:5,lim:{luta:1,corrida:1,festa:2},tempo:5},6+n%3);let k=0;while(S.T.camp==null&&k++<400){const m=atual();if(q("#bMesmo")&&k%2)$c("#bMesmo");else draw(m);if(!atual().cur){E.push("sem jogo "+f+mode);break}await setWinner(atual(),k%3?"a":"b",true)}if(S.T.camp==null)E.push("sem campeao "+f+mode);q("#champ").classList.add("hidden");n++}P.push(n+" torneios");openSlot=abre;
   return [P.length,E,n]})()`);
  resultado(r[0], r[1]);
  await js(
    `S={...fresh(),phase:"novo",players:["Ana","Bia","Caio","Duda","Edu","Fabi"]};Object.assign(S.opts,{formato:"elim",mode:"perd",bo:3,boFinal:5,tempo:10,lim:{puzzle:2}});irPara("formato")`,
  );
  await sl(300);
  await shot("formato");
  await js("telaLimites()");
  await sl(200);
  await shot("limites");
  await js('fechaModal();comecar();noT(atual()).cur={g:"luta1"};comecaTempo(atual());render()');
  await sl(2500);
  await shot("painel");
  await js('(async()=>{await setWinner(atual(),"a",true)})()');
  await sl(2600);
  await shot("escolhe");
});
