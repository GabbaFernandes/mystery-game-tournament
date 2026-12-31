// Receita dos instaladores: AppImage (Linux e Deck) e .exe (Windows). Quem chama é o montar.sh.
const fs = require("fs"),
  path = require("path");
// Aberto pela Steam, o app herda a sobreposição dela e as bibliotecas do ambiente dela, que atrapalham o Electron.
// Por isso, no Linux, quem abre o programa é este roteiro. É o mesmo cuidado do mgt.py.
const ABRE = `#!/bin/sh
unset LD_PRELOAD LD_LIBRARY_PATH ELECTRON_RUN_AS_NODE
exec "$(dirname "$(readlink -f "$0")")/mystery-game-tournament.bin" "$@"
`;
module.exports = {
  appId: "io.github.gabbafernandes.mystery-game-tournament",
  productName: "Mystery Game Tournament",
  electronVersion: require("../../package.json").devDependencies.electron,
  directories: { output: "dist", buildResources: "ferramentas/instaladores" },
  files: ["src/**/*", "package.json"],
  icon: "src/tela/icon.png",
  electronLanguages: ["pt-BR", "en-US"],
  npmRebuild: false,
  publish: null, // quem atualiza é o próprio app (src/principal/atualiza.js), não o electron-updater
  toolsets: { appimage: "1.0.3" }, // não depende do FUSE 2, que falta em muitos Linux
  afterPack: async c => {
    if (c.electronPlatformName !== "linux") return;
    const f = path.join(c.appOutDir, "mystery-game-tournament");
    fs.renameSync(f, f + ".bin");
    fs.writeFileSync(f, ABRE, { mode: 0o755 });
  },
  linux: {
    target: "AppImage",
    executableName: "mystery-game-tournament",
    category: "Game",
    synopsis: "Torneio de jogos sorteados da sua biblioteca da Steam",
  },
  // sem a versão no nome: atualizar é trocar o arquivo, e o atalho da Steam continua valendo
  appImage: { artifactName: "Mystery-Game-Tournament.AppImage" },
  win: { target: "nsis", verifyUpdateCodeSignature: false, signAndEditExecutable: true },
  nsis: {
    oneClick: true, // só para o usuário, sem pedir senha de administrador
    perMachine: false,
    artifactName: "Mystery-Game-Tournament-Instalador.exe",
    // o do Windows da pessoa; sem ele, o primeiro
    installerLanguages: ["en_US", "pt_BR", "es_ES", "ja_JP", "fr_FR"],
    language: "1046",
    include: "ferramentas/instaladores/desinstalar.nsh",
    differentialPackage: false,
  },
};
