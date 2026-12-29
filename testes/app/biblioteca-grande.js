// Biblioteca com milhares de jogos: abre rápido, e o controle continua leve em Meus jogos.
// Os limites de tempo têm muita folga: servem para pegar um travamento, não para comparar PCs. As medidas ficam no registro.
const path = require("path"),
  { montaGrande, jogos } = require("../apoio/biblioteca.js");
const N = 6000,
  dir = process.env.MGT_DADOS;
montaGrande(path.join(dir, "Steam Grande"), dir, N);
require("../apoio/janela.js")(async ({ js, ate, say, shot, resultado }) => {
  await ate('document.readyState==="complete"');
  const [n, falhas, medidas] = await js(`(async()=>{const E=[],P=[],T={};const ok=(c,t)=>{(c?P:E).push(t)};
    const mede=(k,f)=>{const t=performance.now();const r=f();T[k]=Math.round(performance.now()-t);return r};
    const abriu=performance.getEntriesByType("navigation")[0];T.abrir=Math.round(abriu.loadEventEnd);
    ok(STEAM.ids.length===${N + jogos.length + 1},"leu todos: "+STEAM.ids.length);ok(GAMES.length>${N / 2},"com versus: "+GAMES.length);
    ok(T.abrir<15000,"abriu em "+T.abrir+" ms");mede("reler",()=>mgt.scan());ok(T.reler<10000,"releu em "+T.reler+" ms");
    mede("grade",()=>{irPara("jogos");q("#gameGrid").offsetHeight});ok(document.querySelectorAll(".gpick").length===visiveis().length,"a grade tem todos");
    usePad(true);fixCur();const l=()=>items().length;ok(l()<250,"o cursor olha só os de perto: "+l());
    const grade=[...document.querySelectorAll(".gpick")];setCur(grade[0]);
    const cols=grade.findIndex(e=>e.offsetTop>grade[0].offsetTop);let c=0;mede("passos",()=>{for(;c<40;c++)move("down")});T.passo=Math.round(T.passos/40);
    ok(grade.indexOf(cur)===40*cols,"desceu 40 linhas: "+grade.indexOf(cur)+" de "+cols+" colunas");ok(T.passo<250,"cada passo em "+T.passo+" ms");
    const r=cur.getBoundingClientRect();ok(r.top>=0&&r.bottom<=innerHeight,"o cursor continua na tela");
    const k=cur.dataset.g,n0=ligados().length;mede("ligar",()=>cur.click());ok(ligados().length===n0-1&&!q('[data-g="'+k+'"]').classList.contains("on"),"desliga o jogo do cursor");
    ok(document.querySelectorAll(".gpick")[0]===grade[0],"sem redesenhar os outros");fixCur();ok(cur.dataset.g===k,"o cursor fica nele");cur.click();ok(ligados().length===n0&&q('[data-g="'+k+'"]').classList.contains("on"),"e liga de novo");
    fixCur();setCur(document.querySelectorAll(".gpick")[grade.length-1]);const cx=cur;move("down");ok(cur===cx,"no fim, não pula");for(let i=0;i<3;i++)move("up");ok([...document.querySelectorAll(".gpick")].indexOf(cur)>grade.length-5*cols,"sobe a partir do fim");
    setCur(document.querySelectorAll(".gpick")[0]);move("up");ok(!cur.matches(".gpick"),"da primeira linha sobe para os filtros");move("down");for(let i=0;i<4&&!cur.matches(".gpick");i++)move("down");ok(cur.matches(".gpick"),"e volta para a grade");
    S.players=["A","B"];S.opts.formato="elim";comecar();mede("sorteio",()=>draw(atual()));ok(shown(q("#slotOv")),"sorteia");
    return [P.length,E,T]})()`);
  say("medidas em ms:", medidas);
  await shot("sorteio");
  resultado(n, falhas);
});
