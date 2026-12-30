// Um GitHub de mentira, só com a lista de versões e o arquivo. s.lista e s.modo mudam o que ele responde.
const http = require("http"),
  { createHash } = require("crypto");
module.exports = () => {
  const s = { lista: [], modo: "ok", arquivo: Buffer.alloc(0), pedidos: [] };
  const srv = http.createServer((q, r) => {
    s.pedidos.push({ url: q.url, cabecalhos: q.headers });
    if (s.modo === "503") return r.writeHead(503).end();
    if (q.url === "/lista") return r.end(JSON.stringify(s.lista));
    if (s.modo === "trocado") return r.end(Buffer.alloc(s.arquivo.length, 1));
    r.writeHead(200, { "content-length": s.arquivo.length });
    if (s.modo === "ok") return r.end(s.arquivo);
    r.write(s.arquivo.subarray(0, s.arquivo.length / 2)); // "lento": metade, e fica esperando
    if (s.modo === "cai") setTimeout(() => r.destroy(), 100);
  });
  s.lanca = (versao, nome, mais = {}) => ({
    tag_name: "v" + versao,
    draft: false,
    prerelease: true,
    body: "Texto.\n\n**Novidades**\n- Primeira <b>coisa</b>.\n- Segunda.\n\n**Windows**\n1. Abra.",
    assets: [
      {
        name: nome,
        state: "uploaded",
        size: s.arquivo.length,
        digest: "sha256:" + createHash("sha256").update(s.arquivo).digest("hex"),
        browser_download_url: s.url + "/arquivo",
      },
    ],
    ...mais,
  });
  s.abre = () =>
    new Promise(ok =>
      srv.listen(0, "127.0.0.1", () => ok((s.url = `http://127.0.0.1:${srv.address().port}`))),
    );
  s.fecha = () => {
    srv.close();
    srv.closeAllConnections();
  };
  return s;
};
