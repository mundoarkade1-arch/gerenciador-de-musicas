/* Pasta do PC pelo ASC Downloader: o app (porta 6595) lista e entrega as músicas da pasta de downloads.
   O site monta uma "pasta virtual" que se parece com a pasta escolhida no Chrome, então o resto do site
   lê e sobe os arquivos do mesmo jeito de antes, sem pedir para escolher a pasta. */
(function () {
  'use strict';
  var NOME = 'Musicas do Toxic Player';
  var BASE = 'http://localhost:6595/api/external/';
  var TIPOS = { mp3: 'audio/mpeg', m4a: 'audio/mp4', m4b: 'audio/mp4', flac: 'audio/flac', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/ogg', aac: 'audio/aac', wma: 'audio/x-ms-wma' };

  function tipoDe(nome) {
    var i = nome.lastIndexOf('.');
    return (i >= 0 && TIPOS[nome.slice(i + 1).toLowerCase()]) || 'audio/mpeg';
  }

  async function chamar(rota, buscar) {
    var r = await (buscar || fetch)(BASE + rota);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r;
  }

  function arquivo(no, f, buscar) {
    var rel = (no.rel ? no.rel + '/' : '') + f.name;
    return {
      kind: 'file',
      name: f.name,
      // Tamanho e data já vêm na lista: o site não baixa o arquivo só para ler isso.
      info: { size: f.size, lastModified: f.mtime },
      getFile: async function () {
        var r = await chamar('file?path=' + encodeURIComponent(rel), buscar);
        var b = await r.blob();
        return new File([b], f.name, { lastModified: f.mtime, type: tipoDe(f.name) });
      }
    };
  }

  function pasta(no, buscar) {
    return {
      kind: 'directory',
      name: no.name,
      values: async function* () {
        var nomes = Object.keys(no.dirs).sort();
        for (var i = 0; i < nomes.length; i++) yield pasta(no.dirs[nomes[i]], buscar);
        for (var j = 0; j < no.files.length; j++) yield arquivo(no, no.files[j], buscar);
      }
    };
  }

  // Lista plana do app (pastas com caminho "A/B") -> pasta virtual.
  function arvore(folders, nomeRaiz, buscar) {
    var raiz = { name: nomeRaiz, rel: '', dirs: Object.create(null), files: [] };
    (folders || []).forEach(function (f) {
      var no = raiz;
      if (f.path) {
        f.path.split('/').forEach(function (parte) {
          if (!no.dirs[parte]) no.dirs[parte] = { name: parte, rel: (no.rel ? no.rel + '/' : '') + parte, dirs: Object.create(null), files: [] };
          no = no.dirs[parte];
        });
      }
      no.files = no.files.concat(f.files || []);
    });
    return pasta(raiz, buscar);
  }

  // Devolve o estado do app, ou lança erro se ele não estiver aberto.
  async function status(buscar) {
    return (await chamar('status', buscar)).json();
  }

  // Lê a lista de músicas do app e devolve { handle, total, truncado }.
  async function lerPasta(buscar) {
    var j = await (await chamar('library', buscar)).json();
    if (!j || !j.result) throw new Error((j && j.errid) || 'erro');
    var total = 0;
    (j.folders || []).forEach(function (f) { total += (f.files || []).length; });
    return { handle: arvore(j.folders, NOME, buscar), total: total, truncado: !!j.truncated };
  }

  // O nome que a pasta de uma playlist ganha no PC (o app troca os símbolos que o Windows não aceita).
  function nomeNoPc(n) {
    return String(n).replace(/[\\/:*?"<>|]/g, '_').replace(/^\.+/, '').trim().slice(0, 100).replace(/[. ]+$/, '');
  }

  // "Musicas do Toxic Player/Rock/a.mp3" (PC) -> "Rock/a.mp3" ou "Sunnify/Rock/a.mp3": a MESMA pasta da playlist no Drive.
  // destinos = pastas que já existem no Drive. Música solta na pasta principal fica como está.
  function destino(c, destinos) {
    if (c.indexOf(NOME + '/') !== 0) return c;
    var resto = c.slice(NOME.length + 1);
    var i = resto.lastIndexOf('/');
    if (i < 0) return c;
    var sub = resto.slice(0, i);
    // Pasta normal ganha de pasta de cantor, que ganha das que a versão antiga criou dentro de NOME.
    function peso(p) { return p.indexOf(NOME + '/') === 0 ? 2 : (/(^|\/)artistas\//i.test(p) ? 1 : 0); }
    var achadas = (destinos || []).filter(function (p) { return nomeNoPc(p.slice(p.lastIndexOf('/') + 1)) === sub; });
    achadas.sort(function (a, b) { return peso(a) - peso(b) || (a < b ? -1 : 1); });
    return (achadas[0] || sub) + resto.slice(i);
  }

  var api = { nomeNoPc: nomeNoPc, destino: destino, NOME: NOME, status: status, pasta: lerPasta, arvore: arvore, tipoDe: tipoDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.PCAPP = api;
})();
