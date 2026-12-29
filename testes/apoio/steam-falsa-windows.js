// O steam-falsa.sh do Windows: o testes/windows.js o registra como dono dos endereços steam://.
// "Abre" o jogo por alguns segundos, marcando no registro o mesmo que a Steam marca.
const { execFileSync } = require("child_process");
const n = BigInt(process.argv[2].split("/").pop());
const sl = s => new Promise(r => setTimeout(r, s * 1000));
const marca = id =>
  execFileSync(
    "reg",
    ["add", "HKCU\\Software\\Valve\\Steam", "/v", "RunningAppID", "/t", "REG_DWORD", "/d", String(id), "/f"],
    { stdio: "ignore", windowsHide: true },
  );
(async () => {
  await sl(+process.env.MGT_DEMORA || 1.5);
  marca(n > 0xffffffffn ? n >> 32n : n);
  await sl(+process.env.MGT_JOGO || 3.5);
  marca(0);
})();
