// Defeitos que já aconteceram uma vez. Cada verificação leva o nome do que quebrava.
require("../apoio/janela.js")(async ({ js, dados, fs, resultado }) => {
  // cada defeito da revisao, repetido
  const r =
    await js(`(async()=>{const E=[],P=[];const ok=(c,t)=>{(c?P:E).push(t)},$c=s=>{const e=document.querySelector(s);if(!e)throw Error("sem "+s);e.click()},tk=()=>new Promise(r=>setTimeout(r,20));SOM=false;let perg="";ask=async t=>{perg=t;return true};
   const abre=openSlot;openSlot=(a,k,cb)=>cb();const joga=async s=>{const m=atual();if(!m.cur)draw(m);await setWinner(atual(),s||"a",true)};
   ok(B.enabled.puzzle1&&existe("puzzle1"),"puzzle league ligado");
   S.players=["A","B","C","D","E","F"];Object.assign(S.opts,{formato:"liga",bo:1,repete:false,mode:"match"});comecar();const n0=roleta().length;await joga();ok(roleta().length===n0-1,"gasta 1");const g0=S.saiu[0];
   // 7,8,10 biblioteca x desfazer
   const h=H.length,o=ligados().find(g=>g.id!==g0).id;for(let i=0;i<50;i++)ligar([o],i%2===1);ok(H.length===h,"8 historico intacto");ligar([o],false);ok(!roleta().includes(o),"desligado sai");await desfazer();ok(!roleta().includes(o),"7 desfazer nao religa");ligar([o],true);ok(roleta().includes(o),"religado volta");
   await desfazer();ok(S.saiu.length===0,"desfaz sorteio");await joga();const g1=S.saiu[0];ligar([g1],false);ligar([g1],true);ok(!roleta().includes(g1),"10 ja saiu continua fora");
   // 2 cartao SD ausente
   const guarda=STEAM;STEAM={...STEAM,roleta:STEAM.roleta.filter(g=>!g.steam),outros:[]};indexa();const pq=roleta().length;save();S=migra(JSON.parse(JSON.stringify(mgt.load().S)));STEAM=guarda;indexa();ok(pq<6&&roleta().length===n0-1,"2 cartao volta "+pq+" "+roleta().length);
   // 9 jogo novo no meio
   STEAM={...STEAM,roleta:[...STEAM.roleta,{id:"s999",nome:"Novo",plat:"PC",regras:["x"],genero:"luta",steam:"999"}]};indexa();ok(roleta().includes("s999"),"9 novo entra");
   // 12 deixou de ser versus
   STEAM={...STEAM,roleta:STEAM.roleta.filter(g=>g.id!=="s999"),outros:[...STEAM.outros,{id:"s999",nome:"Novo",plat:"PC",regras:["x"],genero:"luta",steam:"999"}]};indexa();ok(!roleta().includes("s999"),"12 sem versus sai");
   // 4 e 11 troca de id
   const st=G.luta3.steam;for(const [k,v] of [["desligado",()=>{B.enabled["s"+st]=false}],["editado",()=>{B.edit["s"+st]={nome:"Meu"}}],["tirado",()=>{B.fora.push("s"+st)}],["nao",()=>{B.nao.push("s"+st)}]]){delete B.enabled.luta3;v();indexa();ok(k==="editado"?G.luta3.nome==="Meu":!ligados().some(g=>g.id==="luta3"),"4 "+k);delete B.edit.luta3;B.fora=[];B.nao=[];delete B.enabled.luta3;indexa()}
   S.saiu.push("s"+st);ok(!roleta().includes("luta3"),"11 id antigo");S.saiu.pop();
   // save antigo com pool
   const vel=migra({phase:"tour",players:S.players,opts:S.opts,T:S.T,pool:ligados().map(g=>g.id).filter(x=>x!==g1)});ok(vel.saiu.join()===g1&&!("pool" in vel),"migra pool "+vel.saiu);
   // 3 falha ao salvar
   const ms=mgt;const real=save;$c;
   // 17 som
   SOM=false;await desfazer();ok(SOM===false,"17 som");
   // 16 novo torneio nao apaga
   comecar();await joga();const antes=JSON.stringify([S.T,S.players]),hh=H.length;await novo();ok(tela==="jogadores"&&/quando o novo/.test(perg),"16 pergunta");S.players.push("Z");save();const cr=mgt.load();ok(cr.ant&&cr.S.phase==="novo","16 guardado em disco");voltar();ok(tela==="inicio"&&JSON.stringify([S.T,S.players])===antes&&H.length===hh,"16 volta inteiro");
   await novo();comecar();ok(ANT===null&&S.phase==="tour","16 comecar troca");
   // 18 e 21 formato
   await novo();Object.assign(S.opts,{formato:"liga",mode:"conf",bo:1});irPara("formato");$c("#oMode");ok(S.opts.mode==="round","18 clique muda "+S.opts.mode);S.opts.boFinal=3;S.opts.formato="elim";render();ok(/confronto/.test(q('[data-fm="elim"]').textContent)&&/partidas/.test(q('[data-fm="liga"]').textContent),"21 confrontos");
   // textos fase x rodada
   for(const [f,p] of [["liga","rodada"],["elim","fase"]]){Object.assign(S.opts,{formato:f,mode:"round",bo:1});S.phase="novo";S.players=["A","B","C","D"];comecar();await joga();ok(q("#bDraw").textContent.includes(p),"texto "+p+" "+q("#bDraw").textContent)}
   // roleta esvazia e mostra aviso; cancelar a maquina nao gasta
   S.opts.mode="match";S.saiu=ligados().map(g=>g.id);draw(atual());ok(S.notice&&S.saiu.length===1,"reabastece");await redo(atual());ok(S.saiu.length===1&&atual().cur.g===S.saiu[0],"sortear outro");
   openSlot=()=>{};noT(atual()).cur=null;const s0=S.saiu.length;draw(atual());ok(S.saiu.length===s0,"cancelar nao gasta");openSlot=abre;
   // 5 teclado fisico
   irPara("inicio");const tec=k=>dispatchEvent(new KeyboardEvent("keydown",{key:k,code:k,bubbles:true,cancelable:true}));let foi=null;usePad(true);openKb({rotulo:"x",max:9,ok:v=>{foi=v}});tec("a");tec("b");tec("Enter");ok(foi==="Ab","5 enter conclui "+foi);kbClose();foi=null;openKb({rotulo:"x",max:9,ok:v=>{foi=v}});tec("ArrowRight");tec("Enter");ok(kbV==="W"&&foi===null,"5 enter aperta tecla "+kbV);kbClose();
   // 15 aparelho com eixo preso nao trava o outro
   irPara("ajustes");const mk=(i,b,ax)=>({index:i,mapping:"standard",axes:[ax||0,0,0,0],buttons:Array.from({length:17},(_,k)=>({pressed:k===b}))});const pp=pads;let ps=[mk(0,-1,-1),mk(1,-1)];pads=()=>ps;const quad=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));document.hasFocus=()=>true;wait=true;await quad();const c1=curKey;ps=[mk(0,-1,-1),mk(1,13)];await quad();ps=[mk(0,-1,-1),mk(1,-1)];await quad();ok(curKey!==c1,"15 outro controle anda "+c1+" "+curKey);
   ps=[mk(0,0),mk(1,-1)];wait=true;await quad();ok(layer()===document.body,"botao preso na volta nao aperta");pads=pp;
   // nome do jogo fisico legivel sobre qualquer cor da paleta, em toda a carta
   const lum=c=>{const v=c.match(/\\d+/g).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};for(const cor of [...CORES,"ruim"]){const fundo=tile({emoji:"x",nome:"x",cor}).match(/rgb\\([^)]*\\)/)[0],c=1.05/(lum(fundo)+.05);ok(c>=4.5,"contraste "+cor+" "+c.toFixed(1))}
   return [P.length,E]})()`);
  // 3: disco que nao grava
  const f3 = dados + "/torneio.json.tmp";
  fs.mkdirSync(f3, { recursive: true });
  await js("save();0");
  const av = await js('!q("#naoSalvou").classList.contains("hidden")');
  fs.rmSync(f3, { recursive: true });
  await js("save();0");
  if (!av) r[1].push("3 aviso de disco");
  if (!(await js('q("#naoSalvou").classList.contains("hidden")'))) r[1].push("3 aviso some depois");
  resultado(r[0] + 2 - (av ? 0 : 1), r[1]);
});
