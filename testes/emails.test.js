const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');
const ultimo = p => p.abas['E-mails'].d.at(-1);
const cadastro = (p, token, d) => p.ok('mbSalvar', { token, nome: 'Zeca <b>Silva', email: 'z@x.br', senha: 'segredo9', papel: 'Membro', area: 'Marketing', enviarEmail: true, ...d });

test('cadastro: e-mail com os dados de acesso, link e texto protegido', () => {
  const p = criarPortal(), r = cadastro(p, p.entrar('Presidência')), e = p.emails[0];
  assert.equal(r.email.enviados, 1); assert.equal(e.to, 'z@x.br'); assert.equal(e.name, 'Nome da Instituição');
  for (const t of ['z@x.br', 'segredo9', 'Marketing', 'membros.html']) { assert.ok(e.body.includes(t), t); assert.ok(e.htmlBody.includes(t), t); }
  p.ok('mbSalvar', { token: p.entrar('Presidência'), nome: '<img src=x>', email: 'y@x.br', senha: '123456', papel: 'Membro', enviarEmail: true });
  assert.doesNotMatch(p.emails[1].htmlBody, /<img src=x>/);
});
test('todo envio fica registrado, sem senha nem link de redefinição', () => {
  const p = criarPortal(); cadastro(p, p.entrar('Presidência')); p.ok('esqueci', { email: 'z@x.br' });
  assert.deepEqual(p.abas['E-mails'].d.slice(1).map(l => l.slice(1)), [['Cadastro', 'z@x.br', 'Enviado'], ['Esqueci a senha', 'z@x.br', 'Enviado']]);
  assert.match(p.emails[1].htmlBody, /#redefinir=[a-f0-9]{64}/); assert.doesNotMatch(JSON.stringify(p.abas['E-mails'].d), /segredo9|redefinir=/);
});
test('sem permissão: o cadastro é salvo, e a tela e a planilha dizem o que fazer', () => {
  const p = criarPortal(), token = p.entrar('Presidência'); p.cota.erro = 'You do not have permission to call MailApp.getRemainingDailyQuota';
  const r = cadastro(p, token); assert.equal(r.email.enviados, 0); assert.match(r.email.erro, /testarEmail/); assert.match(ultimo(p)[3], /testarEmail/);
  assert.match(p.chamar('emailTeste', { token }).erro, /testarEmail/); assert.equal(p.ok('mbListar', { token }).membros.some(m => m.email === 'z@x.br'), true);
});
test('esqueci a senha avisa quando o envio está quebrado, igual para quem tem ou não cadastro', () => {
  const p = criarPortal(); p.entrar('Membro', 'Bia'); p.cota.n = 0;
  const a = p.chamar('esqueci', { email: 'bia@x.br' }), b = p.chamar('esqueci', { email: 'ninguem@x.br' });
  assert.equal(a.ok, false); assert.deepEqual(a, b);
});
test('uma falha de envio não gasta o limite de pedidos de senha', () => {
  const p = criarPortal(); p.entrar('Membro', 'Bia'); p.cota.recusa = 'Erro qualquer';
  for (let i = 0; i < 9; i++) p.ok('esqueci', { email: 'bia@x.br' });
  assert.match(ultimo(p)[3], /Erro qualquer/); p.cota.recusa = ''; p.ok('esqueci', { email: 'bia@x.br' }); assert.equal(p.emails.length, 1);
});
test('testar e-mails envia um exemplo de cada modelo para quem pediu', () => {
  const p = criarPortal(), r = p.ok('emailTeste', { token: p.entrar('Presidência', 'Ana') });
  assert.equal(r.enviados, 5); assert.equal(p.emails.filter(e => e.to === 'ana@x.br').length, 4); // 3 modelos e o do contato, que vai para as 2 pessoas da Presidência
  assert.ok(p.emails.every(e => e.subject.startsWith('[Teste]')));
  p.mundo.testarEmail(); assert.ok(p.logs.some(l => /Enviados 5 exemplos/.test(l)));
});
test('contato: vai para os e-mails da Config; sem nenhum válido, para a Presidência', () => {
  const p = criarPortal(), linha = p.abas.Config.d.find(l => /formulário de contato/.test(l[0])), enviar = email => { p.emails.length = 0; p.ok('contato', { nome: 'Zé', email, assunto: 'Oi', mensagem: 'Olá' }); return p.emails; };
  p.entrar('Presidência', 'Ana'); p.entrar('Membro', 'Bia');
  assert.deepEqual(enviar('v1@x.br').map(e => e.to), ['pres@ateco.br', 'ana@x.br']); // era aqui que a mensagem sumia
  linha[1] = 'contato@ateco.br; outro@ateco.br'; const e = enviar('v2@x.br');
  assert.deepEqual(e.map(x => x.to), ['contato@ateco.br', 'outro@ateco.br']); assert.equal(e[0].replyTo, 'v2@x.br'); assert.match(e[0].body, /Olá/);
  linha[1] = 'sem arroba'; assert.equal(enviar('v3@x.br').length, 2);
  assert.equal(p.abas.Contatos.getLastRow(), 4); assert.deepEqual(ultimo(p).slice(1), ['Contato', 'ana@x.br', 'Enviado']);
});
