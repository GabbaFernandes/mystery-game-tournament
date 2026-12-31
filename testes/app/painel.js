// As regras de todos os jogos cabem sem rolar, no painel da partida e depois do sorteio, em todos os idiomas, e a máquina
// para no jogo sorteado.
require("../apoio/janela.js")(async ({ js, shot, sl, ate, resultado }) => {
  const falhas = [];
  let certos = 0;
  for (const idioma of ["en", "es", "ja", "fr", "pt-BR"]) {
    await js(`document.body.id="velha";mgt.trocaIdioma("${idioma}");0`);
    await ate(`document.body.id!=="velha"&&typeof procuraAoAbrir==="function"&&TX.idioma==="${idioma}"`);
    await js("pads=()=>[];fechaModal();document.fonts.ready.then(()=>0)");
    const o = await js(
      `(()=>{const o=[];for(const tempo of [0,10]){S={...fresh(),phase:"novo",players:["Ana","Bia"]};Object.assign(S.opts,{formato:"elim",tempo});comecar();let n=0;const l=[];for(const g of GAMES){atual().cur={g:g.id};render();const c=q("#side .gcard").getBoundingClientRect(),p=q(".pe").getBoundingClientRect(),f=Math.round(c.bottom-p.top);if(f>14){n++;l.push(g.id+":"+f)}}o.push([tempo,GAMES.length,n,l])}return o})()`,
    );
    await js('atual().cur={g:"luta1"};render();0');
    await sl(400);
    await shot("painel-" + idioma);
    falhas.push(...o.flatMap(x => x[3]).map(x => idioma + " " + x));
    const r = await js(
      `(()=>{const l=[],g0=GAMES.find(g=>!g.emoji&&!g.logo),nome=g0.nome;g0.nome="Campeonato Mundial de Lutadores Extraordinários: Edição de Aniversário Turbo";slotPool=GAMES.map(g=>g.id);q("#slotOv").classList.remove("hidden");for(const g of GAMES){slotPick=g.id;showReveal();const r=q("#reveal");if(r.scrollHeight>r.clientHeight+1||r.scrollWidth>r.clientWidth+1)l.push("revelado "+g.id+": "+(r.scrollHeight-r.clientHeight))}g0.nome=nome;return [GAMES.length,l]})()`,
    );
    await shot("revelado-" + idioma);
    falhas.push(...r[1].map(x => idioma + " " + x));
    certos += o.reduce((s, x) => s + x[1] - x[2], 0) + r[0] - r[1].length;
    await js('q("#slotOv").classList.add("hidden");0');
  }
  await js('openSlot(GAMES.map(g=>g.id),"luta1",null);pull();0');
  await sl(4100);
  const parou = await js(
    `[...document.querySelectorAll(".reel")].map(e=>{const b=e.getBoundingClientRect();const c=[...e.querySelectorAll(".cell")].find(c=>{const r=c.getBoundingClientRect(),y=b.y+b.height/2;return r.top<=y&&r.bottom>y});return c?.querySelector(".cn").textContent===G.luta1.nome})`,
  );
  if (!parou.every(Boolean)) falhas.push("a máquina parou em outro jogo: " + parou);
  await shot("parou");
  await sl(1800);
  await shot("revelou");
  resultado(certos + parou.filter(Boolean).length, falhas);
});
