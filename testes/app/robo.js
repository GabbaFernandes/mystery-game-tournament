// Um robô aperta botões ao acaso por 25 segundos procurando erro, tela sem saída e torneio travado. SEED=n repete.
require("../apoio/janela.js")(async ({ js, say, ipcMain, resultado }) => {
  const semente = String(process.env.SEED || Date.now() % 100000);
  ipcMain.removeAllListeners("quit");
  ipcMain.removeAllListeners("reload");
  ipcMain.removeAllListeners("info");
  const r = await js(
    `(async()=>{const E=[],V={},T={};let passo="";const err=m=>{const k=m+" @ "+passo;if(E.length<15&&!E.some(x=>x.startsWith(m)))E.push(k)};
   addEventListener("error",e=>err("erro "+e.message+" "+(e.filename||"").split("/").pop()+":"+e.lineno));addEventListener("unhandledrejection",e=>err("promessa "+(e.reason?.stack||e.reason).slice(0,160)));
   mgt.quit=()=>{V.sair=(V.sair||0)+1};mgt.reload=()=>{V.reload=(V.reload||0)+1};mgt.addPasta=async()=>null;mgt.rmPasta=async()=>{};SOM=false;
   const _t=setTimeout;pull=()=>{if(slotPick){spinning=false;showReveal()}};$("#lever").onclick=$("#bPull").onclick=pull;
   mgt.launch=async id=>{V.abriu=(V.abriu||0)+1;_t(()=>q("#lockB").click(),1);return true};
   let sd=SEED;const rnd=()=>(sd=(sd*1103515245+12345)&0x7fffffff)/0x7fffffff;usePad(true);
   const t0=performance.now();let n=0,semItem=0,parado=0,ant="";
   while(performance.now()-t0<TEMPO){n++;const x=rnd();const antes=layer().id+"|"+tela;
     let a;if(x<.5){a=["up","down","left","right"][rnd()*4|0];move(a)}else if(x<.8){fixCur();a="A:"+(cur?.id||curKey||cur?.textContent.slice(0,20));if(cur?.dataset.hold!==undefined)cur.dispatchEvent(new CustomEvent("click",{detail:"segurou",bubbles:true}));else act()}else if(x<.86){a="B";back()}else if(x<.92){a="LR";if(layer()===document.body)trocaAba(rnd()<.5?1:-1)}else if(x<.96){a="start";start()}else{a="X";editar()}
     passo=antes+" "+a;if(n%3===0)await new Promise(r=>_t(r,0));
     const on=layer().id+"|"+tela;V[on]=(V[on]||0)+1;fixCur();if(!cur&&layer().id!=="lock"){err("sem item focado")}
     if(on===ant)parado++;else{parado=0;ant=on}
     if(/undefined|NaN|\\[object/.test(document.body.innerText)){err("texto estranho: "+document.body.innerText.match(/.{0,30}(undefined|NaN|\\[object).{0,20}/)?.[0])}
     if(emJogo()&&S.T.camp==null&&!F.prox(S.T))err("torneio travado");if(roleta().some(id=>!existe(id)))err("roleta com jogo inexistente");if(new Set(roleta()).size!==roleta().length)err("roleta duplicada");
     const sai=q("#modal").getBoundingClientRect;if(document.scrollingElement.scrollTop)err("pagina rolou");if(S.phase==="novo"&&S.players.length<6&&rnd()<.3){S.players.push("J"+n);}
   }
   return [n,E,V,{camp:S.T?.camp,H:H.length,manual:B.manual.length,json:JSON.stringify({S,H,B}).length}]})()`
      .replace("SEED", semente)
      .replace("TEMPO", "25000"),
  );
  say("semente", semente, "estado final", r[3], "telas visitadas", r[2]);
  resultado(r[0], r[1]);
});
