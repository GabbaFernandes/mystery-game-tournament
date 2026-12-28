// Lê os controles direto do Linux (/dev/input/js*). O Chromium não entrega todos os controles virtuais da Steam.
const fs = require("fs"),
  path = require("path"),
  os = require("os");
const SYS = "/sys/class/input/";
const INFO = path.join(os.homedir(), ".local/share/Steam/config/virtualgamepadinfo.txt");
const NAMES = {
  ps3: "DualShock 3",
  ps4: "DualShock 4",
  ps5: "DualSense",
  ps5_edge: "DualSense Edge",
  xbox360: "Controle Xbox 360",
  xboxone: "Controle Xbox",
  xboxelite: "Controle Xbox Elite",
  switch_pro: "Switch Pro",
  steam: "Controle Steam",
};
const KEYS = [304, 305, 307, 308, 310, 311, 312, 313, 314, 315, 317, 318, null, null, null, null, 316]; // mesma ordem do "standard gamepad"
const rd = f => {
  try {
    return fs.readFileSync(f, "utf8").trim();
  } catch {
    return "";
  }
};
function bits(s) {
  const o = [];
  s.split(" ")
    .reverse()
    .forEach((w, i) => {
      let n = BigInt("0x" + (w || "0"));
      for (let b = 0; n; b++, n >>= 1n) if (n & 1n) o.push(i * 64 + b);
    });
  return o;
}
function slots() {
  const o = {};
  for (const m of rd(INFO).matchAll(/\[slot (\d+)\]([^\[]*)/g)) {
    const g = k => (new RegExp(k + "=(\\S+)").exec(m[2]) || [])[1] || "";
    const deck = /28de/i.test(g("VID")) && /1205/i.test(g("PID"));
    o[m[1]] = { name: deck ? "Steam Deck" : NAMES[g("type")] || "Controle" };
  }
  return o;
}

module.exports = function start(send) {
  const open = new Map();
  let last = "",
    info = {},
    on = true;
  function scan() {
    info = slots();
    const now = new Set();
    let list = [];
    try {
      list = fs.readdirSync(SYS).filter(n => /^js\d+$/.test(n));
    } catch {}
    for (const js of list) {
      let real;
      try {
        real = fs.realpathSync(SYS + js + "/device");
      } catch {
        continue;
      }
      now.add(real);
      if (open.has(real)) continue;
      const d = SYS + js + "/device/",
        key = bits(rd(d + "capabilities/key")).filter(c => c >= 0x120),
        abs = bits(rd(d + "capabilities/abs"));
      if (!key.includes(304)) continue; // teclado/mouse que se diz joystick
      let fd;
      try {
        fd = fs.openSync("/dev/input/" + js, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
      } catch {
        continue;
      }
      const name = rd(d + "name"),
        v = /^Microsoft X-Box 360 pad (\d+)$/.exec(name),
        virt = rd(d + "id/vendor") === "28de" && rd(d + "id/product") === "11ff";
      open.set(real, { fd, name, slot: virt && v ? +v[1] : null, virt, key, abs, b: {}, a: {} });
    }
    for (const [r, p] of open) if (!now.has(r)) drop(r, p);
  }
  function drop(r, p) {
    try {
      fs.closeSync(p.fd);
    } catch {}
    open.delete(r);
  }
  const buf = Buffer.alloc(8 * 64);
  function poll() {
    for (const [r, p] of open)
      for (;;) {
        let n;
        try {
          n = fs.readSync(p.fd, buf, 0, buf.length, null);
        } catch (e) {
          if (e.code !== "EAGAIN") drop(r, p);
          break;
        }
        for (let i = 0; i + 8 <= n; i += 8) {
          const val = buf.readInt16LE(i + 4),
            t = buf[i + 6] & 0x7f,
            k = buf[i + 7];
          if (t === 1) p.b[p.key[k]] = val;
          else if (t === 2) p.a[p.abs[k]] = val;
        }
        if (n < buf.length) break;
      }
    let l = [...open.values()];
    const v = l.filter(p => p.virt);
    if (v.length) l = v; // com a Steam, cada controle já tem o seu virtual
    l.sort((x, y) => (x.slot ?? 99) - (y.slot ?? 99)); // na ordem da Steam
    const st = l.map(p => {
      const h = c => p.a[c] || 0,
        ax = c => (Math.abs(h(c)) > 16000 ? Math.sign(h(c)) : 0);
      const b = KEYS.map(c => (c ? !!p.b[c] : false));
      b[12] = h(17) < 0;
      b[13] = h(17) > 0;
      b[14] = h(16) < 0;
      b[15] = h(16) > 0;
      if (!p.key.includes(312)) {
        b[6] = h(2) > 0;
        b[7] = h(5) > 0;
      }
      return {
        index: p.slot ?? 100 + p.fd,
        id: p.virt ? info[p.slot]?.name || "Controle" : p.name,
        b,
        axes: [ax(0), ax(1), ax(3), ax(4)],
      };
    });
    const s = JSON.stringify(st);
    if (s !== last) {
      last = s;
      send(st);
    }
  }
  scan();
  setInterval(() => on && scan(), 1000);
  setInterval(() => on && poll(), 8);
  return {
    pause() {
      on = false;
      for (const [r, p] of open) drop(r, p);
      last = "";
      send([]);
    },
    resume() {
      if (!on) {
        on = true;
        scan();
      }
    },
    again() {
      last = "";
    },
  };
};
