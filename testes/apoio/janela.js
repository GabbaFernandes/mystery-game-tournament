// Abre o app de verdade numa janela e dá aos testes as ferramentas para mexer nele.
// janela(async t => { ... t.resultado(passaram, falhas) }). Sem resultado, ou com falhas, o teste sai com erro.
const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("fs"),
  path = require("path");
const SAIDA = process.env.MGT_SAIDA;
require("../../src/principal/main.js");
const sl = ms => new Promise(r => setTimeout(r, ms));
const say = (...a) => console.log(...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));

/* controle virtual: escreve no dispositivo que o rodar.sh achou (só nos testes de controle) */
const BOT = { A: 304, B: 305, start: 315, X: 307, L1: 310, R1: 311 },
  DIR = { left: [16, -1], right: [16, 1], up: [17, -1], down: [17, 1] };
let fd = null;
const evento = (t, c, v) => {
  const b = Buffer.alloc(24);
  b.writeUInt16LE(t, 16);
  b.writeUInt16LE(c, 18);
  b.writeInt32LE(v, 20);
  fs.writeSync((fd ??= fs.openSync(process.env.EV, "w")), b);
};
const dn = (k, on) => {
  if (BOT[k]) evento(1, BOT[k], on);
  else evento(3, DIR[k][0], on ? DIR[k][1] : 0);
  evento(0, 0, 0);
};
const press = async (k, ms = 55) => {
  dn(k, 1);
  await sl(ms);
  dn(k, 0);
  await sl(75);
};

module.exports = (teste, { controle = false } = {}) =>
  app.whenReady().then(async () => {
    let feito = false,
      ruim = 0,
      n = 0;
    try {
      await sl(1500);
      const w = BrowserWindow.getAllWindows()[0];
      w.webContents.on("console-message", e => say("console:", e.message));
      const js = c => w.webContents.executeJavaScript(c);
      const shot = async nome => {
        const png = (await w.webContents.capturePage()).toPNG();
        fs.writeFileSync(path.join(SAIDA, `${String(++n).padStart(2, "0")}-${nome}.png`), png);
        return png;
      };
      const st = () =>
        js(
          `({camada:layer().id,cursor:cur&&(cur.id||curKey||cur.textContent.trim().slice(0,30)),corpo:document.body.className})`,
        );
      // anda até o alvo só com o direcional, como uma pessoa
      const go = async sel => {
        for (let i = 0; i < 45; i++) {
          const r = await js(
            `(()=>{fixCur();const t=layer().querySelector(${JSON.stringify(sel)});if(!t)return "sem alvo";if(t===cur)return "ok";const a=cur.getBoundingClientRect(),b=t.getBoundingClientRect(),dx=b.x+b.width/2-a.x-a.width/2,dy=b.y+b.height/2-a.y-a.height/2,h=dx<0?"left":"right",v=dy<0?"up":"down";return Math.abs(dy)>a.height/2?[v,h]:[h,v]})()`,
          );
          if (r === "ok") return true;
          if (r === "sem alvo") break;
          const onde = () => js("curKey+cur.getBoundingClientRect().x"),
            c0 = await onde();
          await press(r[0]);
          if ((await onde()) === c0) await press(r[1]);
        }
        ruim++;
        say("não alcancei", sel, await st());
        return false;
      };
      // espera uma condição da página, em vez de contar segundos: não falha em PC lento
      const ate = async (cond, ms = 20000) => {
        for (const t0 = Date.now(); Date.now() - t0 < ms; await sl(80))
          if (await js(`!!(${cond})`)) return true;
        ruim++;
        say("não aconteceu:", cond);
        return false;
      };
      const resultado = (ok, falhas) => {
        feito = true;
        ruim += falhas.length;
        say(`${ok} passaram, ${falhas.length} falharam`);
        falhas.forEach(f => say("  ✗", f));
      };
      if (!controle) await js("pads=()=>[];mgt.info;0");
      else await press("up");
      await teste({
        js,
        shot,
        say,
        st,
        sl,
        press,
        dn,
        go,
        ate,
        resultado,
        w,
        ipcMain,
        fs,
        dados: process.env.MGT_DADOS,
      });
    } catch (e) {
      ruim++;
      say("ERRO", e.stack);
    }
    app.exit(feito && !ruim ? 0 : 1);
  });
