process.env.TZ = 'America/Sao_Paulo';
const test = require('node:test'), assert = require('node:assert/strict');
const { lerValor, hojeLocal, linkSeguro, fotoNoTamanho } = require('../assets/util.js');

test('lerValor entende os formatos usados no Brasil', () => {
  const casos = { '1.500': 1500, '1.500,00': 1500, '12.345.678,90': 12345678.9, '1500': 1500, '45,90': 45.9, '45.90': 45.9, '45.9': 45.9, 'R$ 1.500': 1500, '0,5': 0.5, ',50': 0.5, '10,': 10, '0': 0 };
  for (const [texto, valor] of Object.entries(casos)) assert.equal(lerValor(texto), valor, texto);
});
test('lerValor recusa o que é ambíguo ou inválido, em vez de adivinhar', () => {
  for (const t of ['', 'abc', '1,500.00', '1,500', '1.50.0', '-5', '1.5000', ',']) assert.ok(!(lerValor(t) > 0), t);
});
test('hojeLocal não vira o dia às 21h', () => {
  const noite = new Date('2026-12-28T21:30:00-03:00');
  assert.equal(noite.toISOString().slice(0, 10), '2026-12-29'); // o erro antigo
  assert.equal(hojeLocal(noite), '2026-12-28');
  assert.equal(hojeLocal(new Date('2026-12-31T23:59:00-03:00')), '2026-12-31');
  assert.equal(hojeLocal(new Date('2027-01-01T00:00:00-03:00')), '2027-01-01');
});
test('linkSeguro bloqueia links que executam código', () => {
  for (const l of ['javascript:alert(1)', ' JavaScript:alert(1)', 'java\nscript:alert(1)', '\u0001javascript:x', 'data:text/html,x', 'vbscript:x']) assert.equal(linkSeguro(l), '', JSON.stringify(l));
  for (const l of ['https://x.br/a?b=c:d', 'http://x.br', 'mailto:a@b.br', 'sobre.html', 'eventos.html#a', '']) assert.equal(linkSeguro(l), l);
});
test('fotoNoTamanho só mexe em fotos do painel', () => {
  assert.equal(fotoNoTamanho('https://lh3.googleusercontent.com/d/a_B-1=w1600', 480), 'https://lh3.googleusercontent.com/d/a_B-1=w480-rw');
  for (const u of ['fotos/time.jpg', 'https://x.br/a=w1600', 'data:image/png;base64,AA==', '']) assert.equal(fotoNoTamanho(u, 480), u);
});
