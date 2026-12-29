const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');
const { montar } = require('../ferramentas/atualizar-conteudo.js');

test('o login já traz avisos e números do Início, iguais aos das chamadas separadas', () => {
  const p = criarPortal(); p.entrar('Diretoria de Financeiro', 'Fabio');
  const r = p.ok('login', { email: 'fabio@x.br', senha: 'segredo1', inicio: true });
  assert.deepEqual(r.dash, p.ok('dash', { token: r.token })); assert.deepEqual(r.avisos, p.ok('eu', { token: r.token }).avisos);
  assert.equal(p.ok('eu', { token: r.token }).dash, undefined); assert.ok(p.ok('eu', { token: r.token, inicio: true }).dash);
});
test('mudança de cargo, bloqueio e exclusão pelo painel valem na hora, mesmo com o cache', () => {
  const p = criarPortal(), pres = p.entrar('Presidência'), t = p.entrar('Diretoria de Financeiro', 'Fabio');
  const salvar = d => p.ok('mbSalvar', { token: pres, original: 'fabio@x.br', nome: 'Fabio', email: 'fabio@x.br', papel: 'Membro', ...d });
  p.ok('cxListar', { token: t }); salvar({}); assert.equal(p.chamar('cxListar', { token: t }).ok, false);
  salvar({ ativo: false }); assert.equal(p.chamar('eu', { token: t }).sessao, 'expirada');
  salvar({}); p.ok('eu', { token: t }); p.ok('mbRemover', { token: pres, email: 'fabio@x.br' });
  assert.equal(p.chamar('eu', { token: t }).sessao, 'expirada');
});
test('bloqueio feito direto na planilha vale em até 5 minutos', () => {
  const p = criarPortal(), t = p.entrar('Membro', 'Bia'); p.ok('eu', { token: t });
  p.abas.Membros.d.find(l => l[1] === 'bia@x.br')[4] = 'Não';
  p.avancar(5.1); assert.equal(p.chamar('eu', { token: t }).sessao, 'expirada');
});
test('a senha não vai para o cache', () => {
  const p = criarPortal(), t = p.entrar('Membro', 'Bia'); p.ok('eu', { token: t });
  assert.doesNotMatch(JSON.stringify([...p.cache.values()]), /segredo1/);
});
test('a aba Membros não é lida a cada clique', () => {
  const p = criarPortal(), t = p.entrar('Membro', 'Bia'), aba = p.abas.Membros, ler = aba.getDataRange.bind(aba); let n = 0;
  aba.getDataRange = () => { n++; return ler(); };
  for (let i = 0; i < 5; i++) p.ok('itListar', { token: t });
  assert.ok(n <= 1, 'leituras: ' + n);
  n = 0; p.ok('dash', { token: t }); assert.equal(n, 1); // antes, lia várias vezes na mesma chamada
});
test('a cópia publicada guarda só o conteúdo público e recusa resposta com erro', () => {
  const w = { window: {} }, P = criarPortal().ok('publico');
  require('node:vm').runInNewContext(montar(P, 'x'), w);
  assert.deepEqual(Object.keys(w.window.CONTEUDO_PAINEL), ['em', 'textos', 'colecoes']);
  assert.throws(() => montar({ ok: false, erro: 'x' }, 'x'));
});
