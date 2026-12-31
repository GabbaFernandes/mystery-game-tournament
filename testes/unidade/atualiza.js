// Qual versão o app escolhe, e se só aceita o arquivo que foi publicado. Sem internet.
const fs = require("fs"),
  { ok, fim, pasta } = require("../apoio/conta.js"),
  A = require("../../src/principal/atualiza.js"),
  s = require("../apoio/lancamentos.js")();
(async () => {
  await s.abre();
  s.arquivo = Buffer.from("programa novo ".repeat(20000));
  const N = "App.AppImage",
    e = (lista, atual = "0.4.0") => A.escolhe(lista, atual, N, s.url + "/")?.versao,
    v = (x, mais) => s.lanca(x, N, mais);
  ok(A.maisNova("0.10.0", "0.9.9") && !A.maisNova("0.9.9", "0.10.0"), "compara por número");
  ok(!A.maisNova("0.4.0", "0.4.0") && !A.maisNova("lixo", "0.4.0"), "igual ou estranha não é nova");
  ok(e([v("0.4.1"), v("0.10.0"), v("0.9.0")]) === "0.10.0", "a mais nova, em qualquer ordem");
  ok(e([v("0.4.0"), v("0.3.0")]) === undefined, "nunca volta para trás");
  ok(e([v("0.5.0", { draft: true })]) === undefined, "rascunho não");
  ok(e([v("1.1.0")], "1.0.0") === undefined, "de teste não, depois da 1.0");
  ok(e([v("1.1.0", { prerelease: false })], "1.0.0") === "1.1.0", "estável sim");
  ok(
    e([v("0.6.0", { assets: [] }), v("0.5.0")]) === "0.5.0",
    "sem arquivo para este sistema, fica a anterior",
  );
  ok(e([v("0.5.0", { tag_name: "v0.5.0-windows-teste" })]) === undefined, "marcação antiga de teste não");
  const muda = (k, x) => {
    const l = v("0.5.0");
    l.assets[0][k] = x;
    return e([l]);
  };
  ok(muda("digest", null) === undefined, "sem código de conferência não");
  ok(muda("browser_download_url", "https://outro.lugar/arquivo") === undefined, "de outro endereço não");
  ok(muda("state", "starter") === undefined, "envio pela metade não");
  ok(e({ message: "Not Found" }) === undefined && e(null) === undefined, "resposta estranha");
  ok(A.novidades(v("1.0.0").body).join("|") === "Primeira <b>coisa</b>.|Segunda.", "novidades do texto");
  const linguas = "Texto\n\n**Novidades**\n- Um\n\n**What’s new**\n- One\n\n**新機能**\n- 一\n";
  ok(
    A.novidades(linguas, "新機能")[0] === "一" && A.novidades(linguas)[0] === "Um",
    "novidades no idioma do app",
  );
  ok(A.novidades(linguas, "Novedades")[0] === "One", "sem as do idioma, em inglês");
  ok(A.novidades("**Novidades**\n- Um", "Nouveautés")[0] === "Um", "só em português, em português");
  ok(!A.novidades(null).length && !A.novidades("nada").length, "sem novidades");

  const d = pasta(),
    destino = d + "/novo",
    alvo = A.escolhe([v("0.5.0")], "0.4.0", N, s.url + "/"),
    baixa = async modo => {
      s.modo = modo;
      return A.baixa(alvo, destino, () => {}).then(
        () => "ok",
        x => x.message,
      );
    };
  ok((await baixa("ok")) === "ok" && fs.readFileSync(destino).equals(s.arquivo), "baixou igual");
  for (const [m, r] of [
    ["trocado", /diferente/],
    ["cai", /./],
    ["503", /HTTP 503/],
  ]) {
    const x = await baixa(m);
    ok(x !== "ok" && r.test(x) && !fs.existsSync(destino), m + ": recusa e não deixa sobra: " + x);
  }
  ok(
    /aqui não/.test(await A.baixa(alvo, d + "/nao/existe", () => {}).catch(() => "aqui não")),
    "pasta que não existe",
  );
  fs.rmSync(d, { recursive: true });
  s.fecha();
  fim();
})();
