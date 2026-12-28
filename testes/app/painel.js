// As regras de todos os jogos cabem no painel da partida sem rolar.
require("../apoio/janela.js")(async ({ js, shot, sl, resultado }) => {
  const o = await js(
    `(()=>{const o=[];for(const tempo of [0,10]){S={...fresh(),phase:"novo",players:["Ana","Bia"]};Object.assign(S.opts,{formato:"elim",tempo});comecar();let n=0;const l=[];for(const g of GAMES){atual().cur={g:g.id};render();const c=q("#side .gcard").getBoundingClientRect(),p=q(".pe").getBoundingClientRect(),f=Math.round(c.bottom-p.top);if(f>14){n++;l.push(g.id+":"+f)}}o.push([tempo,GAMES.length,n,l])}return o})()`,
  );
  resultado(
    o.reduce((s, x) => s + x[1] - x[2], 0),
    o.flatMap(x => x[3]),
  );
  await js('atual().cur={g:"luta1"};render();0');
  await sl(2400);
  await shot("painel");
});
