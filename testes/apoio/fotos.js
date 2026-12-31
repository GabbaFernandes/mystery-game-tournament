// Compara as fotos das telas com as aprovadas, em testes/fotos. Mudou o visual de propósito? Olhe as fotos novas e aprove:
// MGT_APROVAR=1 testes/rodar.sh telas
const fs = require("fs"),
  path = require("path"),
  { nativeImage } = require("electron");
const PASTA = path.join(__dirname, "../fotos"),
  L = 640,
  A = 400;
const COR = 24, // diferença de cor que o olho nota, de 0 a 255
  LIMITE = 0.002; // parte da foto que pode mudar: desenho de emoji e serrilhado variam entre PCs
const aprovar = !!process.env.MGT_APROVAR;
// Só no Linux: lá o gamescope garante sempre a mesma janela.
const ligado = process.platform === "linux";

// Devolve "" quando a tela está como a aprovada, ou o que há de errado.
function confere(nome, png) {
  if (!ligado) return "";
  const foto = nativeImage.createFromBuffer(png).resize({ width: L, height: A, quality: "best" }),
    arq = path.join(PASTA, nome + ".png");
  if (aprovar) {
    fs.mkdirSync(PASTA, { recursive: true });
    fs.writeFileSync(arq, foto.toPNG());
    return "";
  }
  if (!fs.existsSync(arq)) return "não tem foto aprovada";
  const a = nativeImage.createFromPath(arq).toBitmap(),
    b = foto.toBitmap();
  if (a.length !== b.length) return "a foto tem outro tamanho";
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some(k => Math.abs(a[i + k] - b[i + k]) > COR)) n++;
  const parte = n / (L * A);
  if (process.env.MGT_SAIDA)
    fs.appendFileSync(path.join(process.env.MGT_SAIDA, "diferencas.txt"), `${nome} ${parte}\n`);
  return parte > LIMITE ? `mudou ${(parte * 100).toFixed(1)}% em relação à foto aprovada` : "";
}
module.exports = { confere, ligado, aprovar, PASTA };
