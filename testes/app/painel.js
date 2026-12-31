// As regras de todos os jogos cabem sem rolar, no painel da partida e depois do sorteio, e a máquina para no jogo sorteado.
require("../apoio/janela.js")(async ({ js, shot, sl, resultado }) => {
  const o = await js(
    `(()=>{const o=[];for(const tempo of [0,10]){S={...fresh(),phase:"novo",players:["Ana","Bia"]};Object.assign(S.opts,{formato:"elim",tempo});comecar();let n=0;const l=[];for(const g of GAMES){atual().cur={g:g.id};render();const c=q("#side .gcard").getBoundingClientRect(),p=q(".pe").getBoundingClientRect(),f=Math.round(c.bottom-p.top);if(f>14){n++;l.push(g.id+":"+f)}}o.push([tempo,GAMES.length,n,l])}return o})()`,
  );
  await js('atual().cur={g:"luta1"};render();0');
  await sl(2400);
  await shot("painel");
  const falhas = o.flatMap(x => x[3]);
  const r = await js(
    `(()=>{const l=[],g0=GAMES.find(g=>!g.emoji&&!g.logo),nome=g0.nome;g0.nome="Campeonato Mundial de Lutadores Extraordinários: Edição de Aniversário Turbo";slotPool=GAMES.map(g=>g.id);q("#slotOv").classList.remove("hidden");for(const g of GAMES){slotPick=g.id;showReveal();const r=q("#reveal");if(r.scrollHeight>r.clientHeight+1||r.scrollWidth>r.clientWidth+1)l.push("revelado "+g.id+": "+(r.scrollHeight-r.clientHeight))}g0.nome=nome;return [GAMES.length,l]})()`,
  );
  falhas.push(...r[1]);
  await js('openSlot(GAMES.map(g=>g.id),"luta1",null);pull();0');
  await sl(4100);
  const parou = await js(
    `[...document.querySelectorAll(".reel")].map(e=>{const b=e.getBoundingClientRect();const c=[...e.querySelectorAll(".cell")].find(c=>{const r=c.getBoundingClientRect(),y=b.y+b.height/2;return r.top<=y&&r.bottom>y});return c?.querySelector(".cn").textContent===G.luta1.nome})`,
  );
  if (!parou.every(Boolean)) falhas.push("a máquina parou em outro jogo: " + parou);
  await shot("parou");
  await sl(1800);
  await shot("revelou");
  resultado(
    o.reduce((s, x) => s + x[1] - x[2], 0) + r[0] - r[1].length + parou.filter(Boolean).length,
    falhas,
  );
});
