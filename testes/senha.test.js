const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');
const codigo = email => email.body.match(/#redefinir=([a-f0-9]{64})/)[1];

test('a senha inicial é sorteada e não está no código', () => {
  const p = criarPortal(), q = criarPortal(), senha = x => x.logs.join('\n').match(/senha: (\S+)/)[1];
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
test('o código da senha é igual ao PBKDF2 do Node', () => {
  const { mundo } = criarPortal(), ref = (s, sal, n) => require('node:crypto').pbkdf2Sync(s, sal, n, 32, 'sha256').toString('hex');
  for (const [s, sal, n] of [['password', 'salt', 1], ['password', 'salt', 4096], ['ação ção 🐴', 'a'.repeat(32), 77], ['x'.repeat(200), 'b'.repeat(120), 3], ['', 's', 2], ['y'.repeat(64), 'z'.repeat(51), 5], ['y'.repeat(65), 'z'.repeat(52), 5]]) assert.equal(mundo.pbkdf2_(s, sal, n), ref(s, sal, n), s.slice(0, 9) + n);
});
test('nenhuma senha fica em texto puro na planilha, venha de onde vier', () => {
  const p = criarPortal(), pres = p.entrar('Presidência'), guardada = e => p.abas.Membros.d.find(l => l[1] === e)[2], ok = /^pbkdf2\$\d+\$[a-f0-9]{32}\$[a-f0-9]{64}$/;
  assert.match(p.abas.Membros.ler(2, 3), ok); assert.match(guardada('presidencia@x.br'), ok); // inicial e antiga, cifrada no primeiro login
  p.ok('mbSalvar', { token: pres, nome: 'Z', email: 'z@x.br', senha: 'segredo2', papel: 'Membro' }); assert.match(guardada('z@x.br'), ok);
  const { token } = p.ok('login', { email: 'z@x.br', senha: 'segredo2' });
  p.ok('trocarSenha', { token, atual: 'segredo2', nova: '=segredo3' }); assert.match(guardada('z@x.br'), ok); p.ok('login', { email: 'z@x.br', senha: '=segredo3' });
  p.ok('esqueci', { email: 'z@x.br' }); p.ok('redefinir', { token: codigo(p.emails.at(-1)), nova: 'segredo4' }); assert.match(guardada('z@x.br'), ok);
  assert.equal(p.chamar('login', { email: 'z@x.br', senha: guardada('z@x.br') }).ok, false); // o código não serve de senha
  const antes = guardada('z@x.br'); p.ok('mbSalvar', { token: pres, original: 'z@x.br', nome: 'Zé', email: 'z@x.br', papel: 'Membro' }); assert.equal(guardada('z@x.br'), antes);
});
test('configurar protege as senhas antigas, e cada pessoa continua com a sua', () => {
  const p = criarPortal(); p.abas.Membros.appendRow(['A', 'a@x.br', 'antiga1', 'Membro', 'Sim', '', '', '']); p.abas.Membros.appendRow(['B', 'b@x.br', 123456, 'Membro', 'Sim', '', '', '']); p.abas.Membros.appendRow(['C', 'c@x.br', '', 'Membro', 'Sim', '', '', '']);
  p.mundo.configurar(); const v = p.abas.Membros.d.slice(2).map(l => l[2]); p.mundo.configurar(); assert.deepEqual(p.abas.Membros.d.slice(2).map(l => l[2]), v); // rodar de novo não muda
  assert.doesNotMatch(JSON.stringify(v), /antiga1|123456/); assert.equal(v[2], '');
  p.ok('login', { email: 'a@x.br', senha: 'antiga1' }); p.ok('login', { email: 'b@x.br', senha: '123456' }); assert.equal(p.chamar('login', { email: 'c@x.br', senha: '' }).ok, false);
});
test('10 erros bloqueiam o login por 15 minutos, com ou sem cadastro; redefinir a senha libera', () => {
  const p = criarPortal(); p.entrar('Membro', 'Bia'); const errar = email => { let r; for (let i = 0; i < 11; i++) r = p.chamar('login', { email, senha: 'errada' }); return r.erro; };
  assert.match(errar('bia@x.br'), /Muitas tentativas/); assert.equal(errar('ninguem@x.br'), errar('bia@x.br'));
  assert.equal(p.chamar('login', { email: 'bia@x.br', senha: 'segredo1' }).ok, false);
  p.ok('esqueci', { email: 'bia@x.br' }); p.ok('redefinir', { token: codigo(p.emails.at(-1)), nova: 'segredo5' }); p.ok('login', { email: 'bia@x.br', senha: 'segredo5' });
  errar('bia@x.br'); p.avancar(16); p.ok('login', { email: 'bia@x.br', senha: 'segredo5' });
});
