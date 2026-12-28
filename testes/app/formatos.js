// 57 torneios inteiros pelo app: todos os formatos, tamanhos e tipos de sorteio, com desfazer no meio.
require("../apoio/janela.js")(async ({ js, shot, sl, resultado }) => {
  const erros =
    await js(`(async()=>{const E=[];addEventListener("error",e=>E.push(e.message));addEventListener("unhandledrejection",e=>E.push(String(e.reason)));openSlot=(p,k,cb)=>cb();SOM=false;champion=()=>{};const R=[];
   for(const f of Object.keys(F.TIPOS))for(const [mode,bo,boFinal,repete] of [["match",1,5,false],["round",3,3,true],["conf",3,5,false]])for(const n of [2,3,6,9,14]){if(n<F.TIPOS[f].min)continue;
     S={...fresh(),phase:"novo",notice:null,players:Array.from({length:n},(_,i)=>"Jogador "+(i+1))};S.opts.formato=f;Object.assign(S.opts,{mode,bo,boFinal,repete});irPara("formato");irPara("jogos");comecar();let k=0;
     while(S.T.camp==null&&++k<900){const m=atual();if(!m){E.push("sem partida "+f+n);break}if(!m.cur){draw(m)}if(k%7===1)for(const a of abasDoTorneio()){aba=a.k;abaFixa=true;renderQuadro();if(/undefined|NaN|null/.test($("#bracketWrap").textContent+$("#side").textContent))E.push("texto "+f+n+a.k)}
       const x=JSON.stringify(S.T),hh=H.length;await setWinner(atual(),Math.random()<.5?"a":"b",true);if(k===3){const s2=JSON.stringify(S);ask=async()=>true;await desfazer();if(JSON.stringify(S.T)!==x)E.push("desfazer "+f+n);H.push(JSON.stringify(S));S=JSON.parse(s2);render()}}
     render();if(S.T.camp==null)E.push("sem campeao "+f+n);if(repete&&roleta().length!==ligados().length)E.push("repete gastou "+f+n);if(!repete&&n===6&&roleta().length===ligados().length)E.push("nao gastou "+f);if(mode==="conf"&&S.T.ms.some(m=>new Set(m.games.map(g=>g.g)).size>1))E.push("conf trocou jogo "+f+n);R.push(f+n+mode[0]+":"+S.T.ms.length)}
   return [E,R.length]})()`);
  const falhas = erros[0];
  const mig = await js(
    `(()=>{const s={phase:"tour",players:["A","B","C"],opts:{finalBo3:true,mode:"round"},enabled:{disco:false},pool:["disco"],roundGame:{0:"disco"},rounds:[[{a:0,b:-1,w:"a",games:[],cur:null,id:"0-0",bo:1},{a:1,b:2,w:null,games:[],cur:{g:"disco"},id:"0-1",bo:1}],[{a:0,b:null,w:null,games:[],cur:null,id:"1-0",bo:3}]]};S=migra(s);foco=null;irPara("tour");F.resultado(S.T,atual().id,"b");render();return [S.roundGame,S.T.ms.map(m=>[m.id,m.a,m.b,m.w,m.bo])]})()`,
  );
  if (mig[0].W1 !== "disco" || mig[1].length !== 3) falhas.push("save antigo " + JSON.stringify(mig));
  await js(
    `S={...fresh(),phase:"novo",notice:null,players:["Ana","Bia","Caio","Duda","Edu","Fabi"]};Object.assign(S.opts,{formato:"liga",bo:3});irPara("formato")`,
  );
  await sl(300);
  await shot("regras");
  await js('S.opts.formato="copa";S.opts.boFinal=5;render()');
  await sl(200);
  await shot("regras-copa");
  await js('S.opts.formato="liga";comecar()');
  for (let k = 0; k < 8; k++)
    await js(
      '(()=>{const m=atual(),w=Math.random()<.5?"a":"b";m.games.push({g:"festa1",w},{g:"disco",w});F.resultado(S.T,m.id,w)})()',
    );
  await js("render()");
  await sl(2400);
  await shot("liga");
  await js("trocaAba(1)");
  await sl(100);
  await shot("rodadas");
  await js('vindoDoTorneio=true;irPara("jogos")');
  resultado(erros[1], falhas);
});
