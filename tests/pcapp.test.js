const test = require('node:test');
const assert = require('node:assert');
const P = require('../pcapp.js');
const R = P.NOME + '/';

test('música baixada vai para a mesma pasta da playlist no Drive', () => {
  assert.strictEqual(P.destino(R + 'Rock/a.mp3', ['Rock']), 'Rock/a.mp3');
  assert.strictEqual(P.destino(R + 'Rock/a.mp3', ['Artistas/Rock', R + 'Rock', 'Sunnify/Rock']), 'Sunnify/Rock/a.mp3');
  assert.strictEqual(P.destino(R + 'AC_DC mix/a.mp3', ['AC/DC mix', 'AC:DC mix']), 'AC:DC mix/a.mp3');
  assert.strictEqual(P.destino(R + 'Nova/a.mp3', []), 'Nova/a.mp3');
  assert.strictEqual(P.destino(R + 'solta.mp3', ['Rock']), R + 'solta.mp3');
  assert.strictEqual(P.destino('Sunnify/Rock/a.mp3', ['Rock']), 'Sunnify/Rock/a.mp3');
});
