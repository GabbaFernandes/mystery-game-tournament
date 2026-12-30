// Os saves de todas as versões lançadas abrem nesta: a tela mostra o mesmo, o Desfazer volta e o torneio chega ao fim.
const path = require("path"),
  PASTA = path.join(__dirname, "../saves"),
  RESUMO = require("../apoio/resumo-save.js");
require("../apoio/janela.js")(async ({ js, w, fs, dados, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  const abre = async save => {
    fs.rmSync(dados + "/torneio.json.bak", { force: true });
    fs.writeFileSync(dados + "/torneio.json", JSON.stringify(save));
    const pronto = new Promise(r => w.webContents.once("did-finish-load", r));
    w.webContents.reload();
    await pronto;
    await js(
      'pads=()=>[];ask=async()=>true;champion=()=>{};openSlot=(l,k,cb)=>cb();window.ERROS=[];addEventListener("error",e=>ERROS.push(e.message));0',
    );
  };
  const versoes = fs.readdirSync(PASTA).filter(f => f.endsWith(".json"));
  ok(versoes.length >= 3, "saves guardados: " + versoes);
  for (const v of versoes)
    for (const { nome, save, espera } of JSON.parse(fs.readFileSync(path.join(PASTA, v)))) {
      const t = v.replace(".json", "") + ", " + nome + ": ";
      await abre(save);
      // montar um torneio não sobrevive ao fechar: o app reabre o anterior, inteiro
      if (nome === "montando outro") {
        ok(
          await js(`JSON.stringify(S.T)===${JSON.stringify(JSON.stringify(JSON.parse(save.ant.S).T))}`),
          t + "volta ao anterior",
        );
        continue;
      }
      const r = await js(RESUMO);
      for (const k in espera) {
        // opção nova pode aparecer; as que já existiam não mudam
        const a = k === "opcoes" ? Object.fromEntries(Object.keys(espera[k]).map(x => [x, r[k][x]])) : r[k];
        ok(
          JSON.stringify(a) === JSON.stringify(espera[k]),
          `${t}${k} era ${JSON.stringify(espera[k]).slice(0, 200)} e virou ${JSON.stringify(a)?.slice(0, 200)}`,
        );
      }
      const fim =
        await js(`(async()=>{const h=H.length;irPara("tour");if(h)await desfazer();const voltou=!h||H.length===h-1;
        let k=0;while(S.T.camp==null&&k++<300){const m=atual();if(!m.cur)draw(m);await setWinner(atual(),"a",true)}
        const x=mgt.load();return {voltou,fim:S.T.camp!=null,gravou:x?.S.T.camp===S.T.camp,ERROS}})()`);
      ok(
        fim.voltou && fim.fim && fim.gravou && !fim.ERROS.length,
        t + "seguir até o fim " + JSON.stringify(fim),
      );
    }
  resultado(n, falhas);
});
