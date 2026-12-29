const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');

function montar() {
  const p = criarPortal(), esp = p.entrar('Diretoria de Esportes', 'Edu'), nova = (nome, d) => p.ok('cmsSalvar', { token: esp, colecao: 'modalidades', item: { nome, ...d } }).id;
  const fut = nova('Futsal'), vol = nova('Vôlei'), fechada = nova('Xadrez', { inscricoes: 'Fechadas' }), oculta = nova('Rugby', { visivel: false });
  const dados = { nome: 'Bia Souza', telefone: '(48) 99999-1234', email: 'Bia@x.br', matricula: '01234567', modalidades: [fut, vol] };
  return { p, esp, fut, vol, fechada, oculta, dados, lista: () => p.ok('insListar', { token: esp }).inscricoes };
}

test('inscrição em várias modalidades cria uma linha para cada, com os dados completos', () => {
  const { p, dados, lista } = montar();
  assert.deepEqual(p.ok('inscrever', dados).modalidades, ['Futsal', 'Vôlei']);
  const l = lista(); assert.deepEqual(l.map(i => i.modalidade).sort(), ['Futsal', 'Vôlei']); assert.equal(new Set(l.map(i => i.id)).size, 2);
  const { nome, telefone, email, matricula, status } = l[0]; assert.deepEqual({ nome, telefone, email, matricula, status }, { nome: 'Bia Souza', telefone: '48999991234', email: 'bia@x.br', matricula: '01234567', status: 'Nova' });
});
test('repetir a inscrição não duplica e responde igual; quem desistiu pode voltar', () => {
  const { p, esp, fut, dados, lista } = montar(), d = { ...dados, modalidades: [fut] }, r = p.ok('inscrever', d);
  assert.deepEqual(p.ok('inscrever', { ...d, matricula: '0123.4567' }), r); assert.equal(lista().length, 1);
  p.ok('insStatus', { token: esp, id: lista()[0].id, status: 'Desistiu' }); p.ok('inscrever', d); assert.equal(lista().length, 2);
});
test('dados inválidos e modalidades fechadas, ocultas ou inexistentes são recusados', () => {
  const { p, dados, fechada, oculta, fut, lista } = montar();
  for (const e of [{ nome: 'A' }, { telefone: '99999' }, { email: 'bia' }, { email: '=a@x.br' }, { matricula: '=1+1' }, { matricula: '' }, { modalidades: [] }, { modalidades: [fechada] }, { modalidades: [fut, oculta] }, { modalidades: ['MD-0'] }]) assert.equal(p.chamar('inscrever', { ...dados, ...e }).ok, false, JSON.stringify(e));
  p.ok('inscrever', { ...dados, site: 'robô' }); assert.equal(lista().length, 0);
});
test('no máximo 5 envios por pessoa a cada hora', () => {
  const { p, dados } = montar(); for (let i = 0; i < 5; i++) p.ok('inscrever', dados);
  assert.match(p.chamar('inscrever', dados).erro, /mais tarde/); p.avancar(61); p.ok('inscrever', dados);
});
test('a lista de inscritos não vai para a área pública', () => {
  const { p, dados } = montar(); p.ok('inscrever', dados); assert.doesNotMatch(JSON.stringify(p.ok('publico')), /bia|01234567|99991234/i);
});
test('excluir apaga só a inscrição escolhida', () => {
  const { p, esp, dados, lista } = montar(); p.ok('inscrever', dados); const [a, b] = lista();
  p.ok('insExcluir', { token: esp, id: a.id }); assert.deepEqual(lista().map(i => i.id), [b.id]);
});
test('campeonato: guarda categoria, período e resultado, e recusa fim antes do começo', () => {
  const { p, esp } = montar(), salvar = item => p.chamar('cmsSalvar', { token: esp, colecao: 'campeonatos', item });
  assert.equal(salvar({ nome: 'TUSCA', data: '2026-10-10', fim: '2026-10-01' }).ok, false);
  assert.ok(salvar({ nome: 'TUSCA', categoria: 'Futsal', data: '2026-10-10', fim: '2026-10-12', resultado: 'Campeão' }).ok);
  const c = p.ok('publico').colecoes.campeonatos.itens[0]; assert.deepEqual([c.data, c.fim, c.categoria, c.resultado], ['2026-10-10', '2026-10-12', 'Futsal', 'Campeão']);
});
