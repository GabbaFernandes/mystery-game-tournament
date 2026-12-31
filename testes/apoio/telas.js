// Todas as telas em um idioma: o direcional alcança tudo, o contraste e a letra bastam e nenhum texto sai da tela ou é
// cortado. Em português, tudo está também como nas fotos aprovadas (fotos.js).
const fotos = require("./fotos.js");
// mostram coisas do PC de quem testa: sistema e pastas
const SEM_FOTO = ["diagnostico", "escolher-pasta"];
module.exports = idioma => {
  process.env.MGT_IDIOMA = idioma;
  require("./janela.js")(async ({ js, shot, sl, resultado, w }) => {
    const AUDSRC =
      '\nwindow.AUD=(nome)=>{usePad(true);fixCur();const R={nome,itens:0,sem:[],baixo:[],peq:{},corta:[],fora:[]};\n const it=items();R.itens=it.length;const key=e=>(e.id||curioso(e))+"";function curioso(e){return Object.entries(e.dataset).map(x=>x.join("=")).join(",")||e.textContent.trim().slice(0,24)}\n // alcance pelo direcional: busca em largura a partir do item inicial\n const ini=cur,seen=new Set([ini]),fila=[ini];while(fila.length){const e=fila.shift();for(const d of ["up","down","left","right"]){setCur(e);const b=window.beep;move(d);if(!seen.has(cur)){seen.add(cur);fila.push(cur)}}}\n R.sem=it.filter(e=>!seen.has(e)).map(key).slice(0,12);setCur(ini);\n // contraste, tamanho e corte de texto\n const lum=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},rgb=s=>{const m=s.match(/[\\d.]+/g)?.map(Number)||[0,0,0,0];return m.length<4?[...m,1]:m};\n const L=layer(),z=innerWidth/1280;for(const e of L.querySelectorAll("*")){if(!e.getClientRects().length||e.closest("svg"))continue;if(L===document.body&&e.closest(".modal,#slotOv,#champ"))continue;if(e.id==="jackpot"&&!e.classList.contains("show"))continue;const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(" ");if(!t)continue;\n  const cs=getComputedStyle(e),fs=parseFloat(cs.fontSize);if(cs.backgroundClip==="text"||cs.webkitTextFillColor==="rgba(0, 0, 0, 0)")continue;let bg=[13,10,26,1],img=false,op=1;for(let p=e,st=[];p;p=p.parentElement){const c=getComputedStyle(p);op*=+c.opacity;if(c.backgroundImage!=="none"&&p!==document.body&&p!==document.documentElement&&!img){const m=c.backgroundImage.match(/rgba?\\([^)]+\\)/g);if(m){bg=rgb(m[0]);img=true;break}}const b=rgb(c.backgroundColor);if(b[3]>.9){bg=b;break}}\n  const f=rgb(cs.color),a=f[3]*op,fg=[0,1,2].map(k=>f[k]*a+bg[k]*(1-a)),l1=lum(fg),l2=lum(bg),r=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);const dis=e.closest(":disabled");\n  if(r<(fs>=24||fs>=18.7&&+cs.fontWeight>=700?3:4.5)&&!dis)R.baixo.push(t.slice(0,26)+" "+r.toFixed(1)+" "+Math.round(fs)+"px");\n  if(fs<16)(R.peq[Math.round(fs)]=R.peq[Math.round(fs)]||new Set()).add((e.className||e.tagName)+":"+t.slice(0,16));\n  if(cs.overflow!=="visible"&&e.scrollWidth>e.clientWidth+1)!S.players.includes(t)&&R.corta.push(t.slice(0,40));\n  const b=e.getBoundingClientRect();if((b.left<0||b.right>innerWidth+1)&&!e.closest("#bracketWrap,#slotOv"))R.fora.push(t.slice(0,30))}\n for(const k in R.peq)R.peq[k]=[...R.peq[k]].slice(0,6);R.baixo=[...new Set(R.baixo)].slice(0,12);R.corta=[...new Set(R.corta)].slice(0,8);for(const k in R)if(Array.isArray(R[k])&&!R[k].length)delete R[k];return R};0';

    // Espera a tela parar: duas fotos seguidas iguais. O caminho da pasta de testes e a data de hoje mudam sempre.
    const assenta = async () => {
      for (let i = 0, antes = null; i < 12; i++) {
        await js(
          `(()=>{const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const d=w.currentNode.data,v=d.replace(/[^\\s：]*mgt-testes\\S*/g,"/casa/Steam").replace(/\\d\\d\\/\\d\\d\\/\\d{4}/g,"01/01/2026").replace(/\\d{4}\\/\\d\\d?\\/\\d\\d?(?!\\d)/g,"2026/1/1");if(v!==d)w.currentNode.data=v}return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0))))})()`,
        );
        await sl(90);
        const foto = (await w.webContents.capturePage()).toBitmap();
        if (antes && foto.equals(antes)) return;
        antes = foto;
      }
    };
    const falhas = [];
    let telas = 0;
    const A = async (n, c) => {
      if (c) await js(c + ";0");
      await sl(120);
      const r = await js(`AUD(${JSON.stringify(n)})`);
      telas++;
      for (const k of ["sem", "baixo", "fora", "corta"])
        if (r[k])
          falhas.push(
            `${n}: ${{ sem: "o controle não alcança", baixo: "contraste baixo", fora: "saiu da tela", corta: "texto cortado" }[k]} ${r[k].join(", ")}`,
          );
      for (const k in r.peq)
        falhas.push(`${n}: letra de ${k}px, pequena para o sofá, em ${r.peq[k].join(", ")}`);
      await assenta();
      const png = await shot(n),
        mudou = idioma !== "pt-BR" || SEM_FOTO.includes(n) ? "" : fotos.confere(n, png);
      if (mudou) falhas.push(`${n}: ${mudou}`);
    };
    await js(AUDSRC);
    // o mesmo acaso e nada em movimento, para as fotos saírem sempre iguais
    await js(
      `(()=>{let a=7;Math.random=()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};confetti=()=>{};flash=()=>{};vitrine=null;const s=document.createElement("style");s.textContent="*,*::before,*::after{transition:none!important;animation:none!important}";document.head.append(s)})()`,
    );
    await js('S={...fresh(),phase:"setup",notice:null};irPara("inicio")');
    await A("inicio");
    await A("jogadores-vazio", 'S.phase="novo";KNOWN=["Leo","Mari","Nina"];irPara("jogadores")');
    await A(
      "jogadores-16",
      'S.players=["Ana","Bia","Maximiliano Albuquerque","Duda","Edu","Fabi","Gil","Hugo","Iara","João","Kaká","Lia","Malu","Nico","Otto","Pri"];render()',
    );
    await A("teclado", "tecladoNomes()");
    await js("kbClose()");
    await A("formato", 'S.opts.formato="copa";irPara("formato")');
    await A("jogos", 'irPara("jogos")');
    await A("filtro", 'telaFiltro("plat")');
    await A("listas", 'B.listas=[{nome:"Festa",ids:["disco"]}];telaListas()');
    await A("editar", 'telaEditar("disco")');
    await A("editar-fisico", 'telaEditar("torre")');
    await A("confirmar", "telaConf()");
    await js("fechaModal()");
    for (const [f, k] of [
      ["elim", 5],
      ["dupla", 14],
      ["copa", 26],
      ["suico", 9],
      ["liga", 20],
    ]) {
      await js(
        `S.phase="novo";S.opts.formato="${f}";comecar();for(let i=0;i<${k};i++)F.resultado(S.T,atual().id,"a");noT(atual()).cur={g:"festa1"};abaFixa=false;render()`,
      );
      await A(f + "-jogo");
    }
    await A("liga-sorteio", "noT(atual()).cur=null;render()");
    await A("roleta", 'vindoDoTorneio=true;irPara("jogos")');
    await js('irPara("tour");draw(atual())');
    await A("alavanca");
    await js("spinning=false;showReveal()");
    await A("revelado");
    // o sorteio é ao acaso: o físico tem outra cor e precisa ser visto sempre
    await A("revelado-fisico", 'slotPick="torre";showReveal()');
    await js('q("#slotOv").classList.add("hidden");onDone=null;slotPick=null');
    await A("pergunta", 'ask("Desfazer a última ação (sorteio ou resultado)?","Desfazer");0');
    await js('q("#askN").click()');
    await A("ajustes", 'irPara("ajustes")');
    await A("diagnostico", "telaDiagnostico()");
    await A("pastas", "telaPastas()");
    await A("primeira", "telaPrimeira()");
    await A("sem-steam", "GUARDA=STEAM;STEAM={...STEAM,pastas:[],ids:[]};telaPrimeira()");
    await A("steam-vazia", "STEAM={...GUARDA,ids:[]};telaPrimeira()");
    await A("sem-versus", "STEAM={...GUARDA,roleta:[],outros:GUARDA.outros};indexa();telaPronta()");
    await A("sem-internet", 'STEAM=GUARDA;indexa();telaPronta("fetch failed")');
    await A("pacotes", "telaPacotes()");
    await A("limites", "telaLimites()");
    await A("escolher-pasta", 'telaEscolher("/")');
    await js("fechaModal()");
    await A("ajuda", 'q("#bHelp").click()');
    await js("fechaModal()");
    await A("campeao", 'S.T.camp=2;irPara("tour");champion()');
    await js('q("#champ").classList.add("hidden")');
    await A("fim");
    resultado(telas, falhas);
  });
};
