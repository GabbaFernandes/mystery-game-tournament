// Joga pedaços de torneio na versão em que está e guarda os saves, para as próximas versões provarem que abrem.
// Não se roda direto: ferramentas/guardar-saves.sh põe este arquivo dentro da versão pedida.
const RESUMO = require("./resumo-save.js");
require("../apoio/janela.js")(async ({ js, fs, resultado }) => {
  const saves =
    await js(`(async()=>{const R=[];SOM=false;ask=async()=>true;champion=()=>{};openSlot=(l,k,cb)=>cb();
   const guarda=nome=>{save();R.push({nome,save:mgt.load(),espera:${RESUMO}})};
   // a biblioteca de quem já mexeu em tudo: texto próprio, jogo criado, desligados, tirado, lista e pacote importado
   B.edit.luta1={nome:"Meu Punho",regras:["Regra que eu escrevi"]};B.manual.push({id:"mteste",nome:"Par ou Ímpar",genero:"festa",regras:["Melhor de 3"],emoji:"✌️",cor:"#aa3300",plat:"Jogo físico"});
   B.enabled.kart=false;B.fora.push("disco");B.pacotes=[{id:"p1",nome:"Regras de Teste",jogos:[{chaves:["id:luta2"],regras:["Regra do pacote"]},{fisico:true,nome:"Cara ou Coroa",emoji:"🪙",cor:"#6c5ce7",genero:"festa",regras:["Uma vez só"]}]}];
   indexa();B.listas.push({nome:"Só alguns",ids:["luta1","luta2","mteste"]});KNOWN.push("Ana","Bia","Caio");
   const joga=async n=>{for(let i=0;i<n&&S.T.camp==null;i++){const m=atual();if(!m.cur)draw(m);await setWinner(atual(),i%3===2?"b":"a",true)}};
   const comeca=(formato,n,o)=>{S={...fresh(),phase:"novo",players:Array.from({length:n},(_,i)=>["Ana","Bia","Caio"][i]||"Jogador "+(i+1))};Object.assign(S.opts,{formato,...o});comecar()};
   for(const [f,n,o,k] of [["elim",5,{bo:1,boFinal:3,mode:"match"},2],["dupla",6,{bo:1,mode:"round"},5],["suico",6,{bo:1,mode:"match",lim:{luta:2}},4],["liga",4,{bo:3,mode:"perd",turnos:2},4],["copa",7,{bo:1,boFinal:5,mode:"match",tempo:10},7]]){comeca(f,n,o);await joga(k);guarda(f+" no meio");draw(atual());guarda(f+" com jogo sorteado")}
   comeca("liga",4,{bo:3,mode:"conf",repete:true});await joga(1);guarda("confronto no meio");
   comeca("elim",3,{bo:1,boFinal:1});await joga(9);guarda("encerrado");
   comeca("elim",4,{bo:1});await joga(1);await novo();S.players.push("Zeca");guarda("montando outro");
   return R})()`);
  fs.writeFileSync(process.env.MGT_SAVES, "[\n" + saves.map(x => JSON.stringify(x)).join(",\n") + "\n]\n");
  resultado(saves.length, []);
});
