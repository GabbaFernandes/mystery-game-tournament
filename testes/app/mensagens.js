// O que o app diz quando algo falta: a Steam, os jogos, a internet ou o versus. Sempre com o que fazer.
const http = require("http"),
  { baseZip } = require("../apoio/biblioteca.js");
let modo = "503";
const servidor = http
  .createServer((q, r) => {
    if (modo === "503") return r.writeHead(503).end();
    if (modo === "outro") return r.end("isto não é um zip");
    const z = baseZip();
    r.writeHead(200, { "content-length": z.length });
    if (modo === "ok") return r.end(z);
    r.write(z.subarray(0, z.length / 2), () => setTimeout(() => r.destroy(), 100)); // a rede cai no meio
  })
  .listen(0, "127.0.0.1");
servidor.on(
  "listening",
  () => (process.env.MGT_BASE = `http://127.0.0.1:${servidor.address().port}/base.zip`),
);
require("../apoio/janela.js")(async ({ js, ate, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t));
  const diz = async (re, t) => {
    const s = await js('q("#modalBox").textContent');
    ok(re.test(s), t + ": " + s.slice(0, 160));
  };
  await js("window.GUARDA=STEAM;window.finge=x=>{STEAM={...GUARDA,...x};indexa()};0");

  await js('finge({pastas:[],ids:[],roleta:[],outros:[]});irPara("inicio");telaPrimeira();0');
  await diz(/Não achei a Steam.*instale.*aponte a pasta/s, "sem Steam");
  ok(await js("/Não achei a Steam/.test(statusSteam())"), "sem Steam: no início");
  await js('fechaModal();irPara("jogos");0');
  ok(
    await js('/Criar jogo/.test(q("#gameGrid").textContent)'),
    "sem Steam: Meus jogos diz o que dá para fazer",
  );
  await js('telaPrimeira();q("#bGo1").click();0');
  await diz(/Biblioteca pronta/, "procurar de novo acha");
  ok((await js("STEAM.ids.length")) > 50, "e volta com os jogos");

  await js("finge({ids:[],roleta:[],outros:[]});telaPrimeira();0");
  await diz(/sem jogos.*Instale um jogo/s, "Steam sem jogos");
  await js('finge({erro:"arquivo <b>x</b>",pastas:[],ids:[]});telaPrimeira();0');
  await diz(/Não consegui ler a Steam.*<b>x<\/b>/s, "erro de leitura, com o texto escapado");

  await js("finge({roleta:[]});telaPronta();0");
  await diz(/Nenhum jogo com versus.*não deu para ter certeza/s, "nenhum versus, com dúvidas");
  await js('finge({roleta:[],outros:GUARDA.outros.filter(g=>g.local==="solo")});telaPronta();0');
  await diz(/Nenhum jogo com versus.*Liguem em Meus jogos/s, "nenhum versus, sem dúvidas");
  await js('q("#bVerJogos").click();0');
  ok(
    await js('tela==="jogos"&&!shown(q("#modal"))&&visiveis().length>0'),
    "o botão mostra os jogos sem versus",
  );
  await js("for(const k in fil)fil[k]=[];render();0");
  ok(await js('/Nenhum jogo com versus/.test(q("#gameGrid").textContent)'), "grade vazia explica");
  await js("finge({});0");

  const baixa = async m => {
    modo = m;
    await js("baixaInfo();0");
    await ate('!q("#prog")', 30000);
  };
  await baixa("503");
  await diz(/não respondeu direito \(HTTP 503\).*continuam valendo/s, "site fora do ar");
  await baixa("cai");
  await diz(/sem internet, ou a conexão caiu no meio/, "conexão caiu no meio");
  await baixa("outro");
  await diz(/veio com problema/, "arquivo que não é a lista");
  servidor.close();
  servidor.closeAllConnections();
  await js('q("#bDeNovo").click();0');
  await ate('!q("#prog")', 30000);
  await diz(/sem internet/, "sem internet");
  ok((await js("GAMES.length")) > 50, "os jogos de antes continuam");
  ok(/cheio/.test(await js('porQueNaoBaixou("ENOSPC: no space left on device")')), "disco cheio");
  resultado(n, falhas);
});
