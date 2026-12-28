// Formatos de arquivo da Steam: VDF em texto (.vdf, .acf) e binário (shortcuts.vdf, appinfo). Só leitura.
function vdf(s) {
  // texto
  const t = /"((?:[^"\\]|\\.)*)"|([{}])/g;
  let m;
  const st = [{}];
  let k = null;
  while ((m = t.exec(s))) {
    if (m[2] === "{") {
      const o = {};
      st.at(-1)[k] = o;
      st.push(o);
      k = null;
    } else if (m[2] === "}") {
      if (st.length > 1) st.pop();
      k = null;
    } else {
      const v = m[1].replace(/\\(.)/g, "$1");
      if (k === null) k = v.toLowerCase();
      else {
        st.at(-1)[k] = v;
        k = null;
      }
    }
  }
  return st[0];
}
function bin(b, p, keys) {
  // binário; keys = tabela de nomes (formatos novos)
  const str = () => {
    const e = b.indexOf(0, p);
    if (e < 0) throw Error("fim");
    const s = b.toString("utf8", p, e);
    p = e + 1;
    return s;
  };
  const obj = () => {
    const o = {};
    for (;;) {
      if (p >= b.length) throw Error("fim");
      const t = b[p++];
      if (t === 8) return o;
      let k;
      if (keys) {
        k = keys[b.readUInt32LE(p)];
        p += 4;
        if (k === undefined) throw Error("nome");
      } else k = str();
      k = k.toLowerCase();
      if (t === 0) o[k] = obj();
      else if (t === 1) o[k] = str();
      else if (t === 2) {
        o[k] = b.readUInt32LE(p);
        p += 4;
      } else if (t === 3 || t === 4 || t === 6) {
        p += 4;
      } else if (t === 7 || t === 10) {
        o[k] = b.readBigUInt64LE(p);
        p += 8;
      } else throw Error("tipo " + t);
    }
  };
  return obj();
}
module.exports = { vdf, bin };
