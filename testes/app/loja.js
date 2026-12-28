// Procura de atalhos de PC na loja: só com permissão, para na hora ao desligar, e não atropela o download da base.
const http = require("http"),
  { baseZip } = require("../apoio/biblioteca.js"),
  pedidos = [];
const servidor = http
  .createServer((q, r) => {
    pedidos.push(q.url);
    if (/base/.test(q.url)) return r.end(baseZip());
    setTimeout(() => r.end('{"items":[]}'), 700);
  })
  .listen(0, "127.0.0.1");
servidor.on(
  "listening",
  () =>
    (process.env.MGT_BASE =
      (process.env.MGT_LOJA = `http://127.0.0.1:${servidor.address().port}`) + "/base.zip"),
);
require("../apoio/janela.js")(async ({ js, sl, ate, resultado }) => {
  const falhas = [];
  let n = 0;
  const ok = (c, t) => (c ? n++ : falhas.push(t)),
    loja = () => pedidos.filter(x => /storesearch/.test(x)).length;
  ok((await js("STEAM.pc.length")) === 3, "três atalhos de PC");
  await js('mgt.info("loja");0');
  await sl(1200);
  ok(loja() === 0, "desligado: nem a pedido");
  await js('irPara("ajustes");telaPastas();q("#bLoja").click();0');
  await sl(500);
  ok(loja() === 1, "ligou: começa a procurar");
  await js('q("#bLoja").click();0');
  await sl(2500);
  ok(loja() === 1, "desligou no meio: para (" + loja() + ")");
  await js('q("#bLoja").click();0');
  await sl(300);
  await js("baixaInfo();0");
  await ate('!q("#prog")', 30000);
  ok(
    pedidos.some(x => /base/.test(x)),
    "a base esperou a vez e veio",
  );
  ok(await js('/pronta/.test(q("#modalBox").textContent)'), "só diz pronta depois da base");
  await js('baixaInfo();q("#bMClose").click();0');
  await sl(2500);
  ok(await js("!shown(q('#modal'))"), "fechou a janela: o fim não abre outra por cima");
  resultado(n, falhas);
  servidor.close();
});
