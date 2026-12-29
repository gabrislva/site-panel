const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');
const codigo = email => email.body.match(/#redefinir=([a-f0-9]{64})/)[1];

test('a senha inicial é sorteada e não está no código', () => {
  const p = criarPortal(), q = criarPortal(), senha = x => x.abas.Membros.ler(2, 3);
  assert.ok(senha(p).length >= 12); assert.notEqual(senha(p), senha(q));
  p.ok('login', { email: 'pres@ateco.br', senha: senha(p) });
});
test('esqueci a senha: o link troca a senha uma vez só e derruba os acessos antigos', () => {
  const p = criarPortal(), antigo = p.entrar('Membro');
  p.ok('esqueci', { email: ' MEMBRO@x.br ' });
  assert.equal(p.emails[0].to, 'membro@x.br');
  assert.match(p.emails[0].body, /https:\/\/gabrislva\.github\.io\/site-panel\/membros\.html#redefinir=/);
  const token = codigo(p.emails[0]);
  assert.equal(p.chamar('redefinir', { token, nova: '123' }).ok, false); // senha curta não gasta o link
  p.ok('redefinir', { token, nova: 'novasenha' });
  assert.equal(p.chamar('redefinir', { token, nova: 'outrasenha' }).ok, false);
  assert.equal(p.chamar('eu', { token: antigo }).sessao, 'expirada');
  assert.equal(p.chamar('login', { email: 'membro@x.br', senha: 'segredo1' }).ok, false);
  p.ok('login', { email: 'membro@x.br', senha: 'novasenha' });
});
test('o link vence em 30 minutos e um pedido novo cancela o anterior', () => {
  const p = criarPortal(); p.entrar('Membro');
  p.ok('esqueci', { email: 'membro@x.br' }); p.ok('esqueci', { email: 'membro@x.br' });
  assert.equal(p.chamar('redefinir', { token: codigo(p.emails[0]), nova: 'novasenha' }).ok, false);
  p.avancar(31);
  assert.equal(p.chamar('redefinir', { token: codigo(p.emails[1]), nova: 'novasenha' }).ok, false);
});
test('a resposta é igual para quem não tem cadastro ou está bloqueado, e ninguém recebe e-mail', () => {
  const p = criarPortal(); p.entrar('Membro'); p.entrar('Diretoria de Conselho');
  p.abas.Membros.d.find(l => l[1] === 'diretoriadeconselho@x.br')[4] = 'Não';
  const r = p.ok('esqueci', { email: 'membro@x.br' });
  assert.deepEqual(p.ok('esqueci', { email: 'ninguem@x.br' }), r); assert.deepEqual(p.ok('esqueci', { email: 'diretoriadeconselho@x.br' }), r);
  assert.equal(p.emails.length, 1);
});
test('no máximo 5 e-mails por pessoa a cada 6 horas', () => {
  const p = criarPortal(); p.entrar('Membro');
  for (let i = 0; i < 8; i++) p.ok('esqueci', { email: 'membro@x.br' });
  assert.equal(p.emails.length, 5);
  assert.match(p.abas['E-mails'].d.at(-1)[3], /muitos pedidos/); assert.equal(p.abas['E-mails'].d.length, 7); // cabeçalho, 5 envios e um aviso
});
test('trocar a senha em Minha conta mantém este acesso e derruba os outros', () => {
  const p = criarPortal(), a = p.entrar('Membro'), b = p.entrar('Membro');
  p.ok('trocarSenha', { token: a, atual: 'segredo1', nova: 'novasenha' });
  p.ok('eu', { token: a }); assert.equal(p.chamar('eu', { token: b }).sessao, 'expirada');
});
test('editar os próprios dados em Membros não derruba a própria sessão', () => {
  const p = criarPortal(), token = p.entrar('Presidência');
  p.ok('mbSalvar', { token, original: 'presidencia@x.br', nome: 'Ana', email: 'ana@x.br', senha: 'novasenha', papel: 'Presidência' });
  assert.equal(p.ok('eu', { token }).perfil.nome, 'Ana');
});
