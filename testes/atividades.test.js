const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');

function montar() {
  const p = criarPortal();
  const t = {
    pres: p.entrar('Presidência', 'Paula'), mkt: p.entrar('Diretoria de Marketing', 'Dora'), esp: p.entrar('Diretoria de Esportes', 'Edu'),
    ana: p.entrar('Membro', 'Ana', 'Marketing'), bia: p.entrar('Membro', 'Bia', 'Marketing'), caio: p.entrar('Membro', 'Caio', 'Esportes'), leo: p.entrar('Membro', 'Leo')
  };
  p.abas.Membros.deleteRow(2); // tira a conta inicial: sobram só as pessoas acima
  const quadro = quem => p.ok('atvListar', { token: t[quem] });
  const ids = (...nomes) => quadro('pres').pessoas.filter(x => nomes.includes(x.nome)).map(x => x.id);
  const criar = (quem, d) => p.ok('atvSalvar', { token: t[quem], nome: 'Cartaz', descricao: 'Fazer a arte', prazo: '2027-01-10', ...d });
  const para = () => p.emails.splice(0).map(e => e.to.split('@')[0] + ': ' + e.subject.split(':')[0].replace('Nova atividade para ', '')).sort();
  return { p, t, quadro, ids, criar, para };
}

test('atividade cai no quadro da área, e cada membro dela recebe um e-mail só seu', () => {
  const { p, quadro, criar, para } = montar();
  const r = criar('pres', { areas: ['Marketing'] });
  assert.deepEqual(r.avisos, { total: 3, enviados: 3, erro: '' });
  assert.match(p.emails[0].body, /Prazo: 10\/01\/2027/); assert.match(p.emails[0].htmlBody, /10\/01\/2027/); assert.match(p.emails[0].body, /membros\.html#atividades/); assert.match(p.emails[0].body, /Fazer a arte/);
  assert.deepEqual(para(), ['ana: a área Marketing', 'bia: a área Marketing', 'dora: a área Marketing']);
  assert.equal(quadro('ana').atividades[0].status, 'Pendente');
  assert.equal(quadro('caio').atividades.length, 0); assert.equal(quadro('leo').atividades.length, 0);
});
test('qualquer diretoria designa para qualquer área; Membro não cria', () => {
  const { p, t, criar, para, quadro } = montar();
  criar('esp', { areas: ['Marketing', 'Esportes'] });
  assert.deepEqual(para(), ['ana: a área Marketing', 'bia: a área Marketing', 'caio: a área Esportes', 'dora: a área Marketing']); // Edu criou: não avisa a si mesmo
  assert.equal(quadro('pres').atividades.length, 2);
  assert.match(p.chamar('atvSalvar', { token: t.ana, nome: 'x', prazo: '2027-01-10', areas: ['Marketing'] }).erro, /Só a Presidência e as diretorias/);
});
test('quem é designado pelo nome recebe o aviso pessoal, sem e-mail repetido', () => {
  const { criar, ids, para, quadro } = montar();
  criar('pres', { areas: ['Marketing'], pessoas: ids('Ana', 'Leo') });
  assert.deepEqual(para(), ['ana: você', 'bia: a área Marketing', 'dora: a área Marketing', 'leo: você']);
  assert.equal(quadro('ana').atividades[0].minha, true); assert.equal(quadro('bia').atividades[0].minha, false);
  assert.equal(quadro('leo').atividades[0].area, ''); assert.equal(quadro('ana').atividades.length, 1);
});
test('cada área tem o próprio status; quem é de fora não muda', () => {
  const { p, t, criar, quadro } = montar();
  const [mkt, esp] = criar('pres', { areas: ['Marketing', 'Esportes'] }).ids;
  p.ok('atvStatus', { token: t.ana, id: mkt, status: 'Em andamento' }); p.ok('atvStatus', { token: t.bia, id: mkt, status: 'Concluída' });
  const v = id => quadro('pres').atividades.find(a => a.id === id);
  assert.equal(v(mkt).status, 'Concluída'); assert.ok(v(mkt).concluidaEm); assert.match(v(mkt).historico, /Em andamento por Ana\n.*Concluída por Bia/);
  assert.equal(v(esp).status, 'Pendente');
  p.ok('atvStatus', { token: t.ana, id: mkt, status: 'Pendente' }); assert.equal(v(mkt).concluidaEm, '');
  assert.equal(p.chamar('atvStatus', { token: t.caio, id: mkt, status: 'Concluída' }).ok, false);
  assert.equal(p.chamar('atvStatus', { token: t.esp, id: mkt, status: 'Concluída' }).ok, false); // outra diretoria só acompanha
  assert.equal(p.chamar('atvStatus', { token: t.ana, id: mkt, status: 'Outro' }).ok, false);
});
test('a diretoria que recebeu escolhe só pessoas da própria área e não muda o resto', () => {
  const { p, t, criar, ids, para, quadro } = montar();
  const id = criar('pres', { areas: ['Marketing'] }).ids[0]; para();
  p.ok('atvSalvar', { token: t.mkt, id, nome: 'Trocado', prazo: '2030-01-01', pessoas: ids('Bia', 'Caio') });
  const a = quadro('pres').atividades[0];
  assert.equal(a.nome, 'Cartaz'); assert.equal(a.prazo, '2027-01-10'); assert.deepEqual(a.responsaveis.map(r => r.nome), ['Bia']);
  assert.deepEqual(para(), ['bia: você']);
  for (const quem of ['ana', 'esp']) assert.equal(p.chamar('atvSalvar', { token: t[quem], id, pessoas: [] }).ok, false);
  for (const quem of ['ana', 'esp', 'mkt']) assert.equal(p.chamar('atvExcluir', { token: t[quem], id }).ok, false);
  p.ok('atvExcluir', { token: t.pres, id }); assert.equal(quadro('pres').atividades.length, 0);
});
test('cada diretoria vê só a própria área e o que criou; a Presidência vê tudo', () => {
  const { criar, quadro, p, t } = montar();
  const [mkt] = criar('pres', { areas: ['Marketing', 'Esportes'] }).ids; criar('esp', { nome: 'Do Edu', areas: ['Financeiro'] });
  const v = q => quadro(q).atividades.map(a => a.nome + '/' + a.area).sort();
  assert.deepEqual(v('mkt'), ['Cartaz/Marketing']); assert.deepEqual(v('esp'), ['Cartaz/Esportes', 'Do Edu/Financeiro']); assert.equal(v('pres').length, 3);
  assert.match(p.chamar('atvSalvar', { token: t.esp, id: mkt, pessoas: [] }).erro, /não encontrada/);
});
test('nome, prazo e destino são obrigatórios', () => {
  const { p, t } = montar(), base = { token: t.pres, nome: 'x', prazo: '2026-12-28', areas: ['Marketing'] };
  p.ok('atvSalvar', base); // prazo hoje, às 21h30, ainda vale
  for (const e of [{ nome: ' ' }, { prazo: '' }, { prazo: '2026-12-27' }, { areas: [] }, { areas: ['Inventada'] }]) assert.equal(p.chamar('atvSalvar', { ...base, ...e }).ok, false, JSON.stringify(e));
});
test('sem cota de e-mail a atividade é criada, e o quadro informa quantos avisos faltaram', () => {
  const { p, criar, ids, para } = montar(); p.cota.n = 1;
  const r = criar('pres', { areas: ['Marketing'], pessoas: ids('Bia') }).avisos;
  assert.equal(r.enviados, 1); assert.equal(r.total, 3); assert.match(r.erro, /limite diário/);
  assert.deepEqual(para(), ['bia: você']);
});
test('o quadro não mostra e-mails, e Membro não recebe a lista de pessoas', () => {
  const { criar, ids, quadro } = montar(); criar('pres', { areas: ['Marketing'], pessoas: ids('Ana') });
  assert.doesNotMatch(JSON.stringify([quadro('ana'), quadro('pres')]), /@/); assert.equal(quadro('ana').pessoas.length, 0);
});
test('trocar o e-mail de um membro mantém as atividades dele', () => {
  const { p, t, criar, ids, quadro } = montar(); criar('pres', { pessoas: ids('Leo') });
  p.ok('mbSalvar', { token: t.pres, original: 'leo@x.br', nome: 'Leo', email: 'novo@x.br', papel: 'Membro' });
  assert.equal(quadro('pres').atividades[0].responsaveis[0].nome, 'Leo');
});
test('configurar converte os cargos antigos e preenche a área', () => {
  const p = criarPortal(), aba = p.abas.Membros;
  [['a', 'Marketing'], ['b', 'Aprovador'], ['c', 'gestao de pessoas'], ['d', 'Membro'], ['e', 'Admin']].forEach(([n, papel]) => aba.appendRow([n, n + '@x.br', '123456', papel, 'Sim', '', '']));
  p.mundo.configurar();
  assert.deepEqual(aba.d.slice(2).map(l => [l[3], l[7] || '']), [['Diretoria de Marketing', 'Marketing'], ['Diretoria de Financeiro', 'Financeiro'], ['Diretoria de Gestão de Pessoas', 'Gestão de Pessoas'], ['Membro', ''], ['Presidência', '']]);
});
test('a área segue o cargo no cadastro', () => {
  const p = criarPortal(), token = p.entrar('Presidência');
  const salvar = (papel, area) => { p.ok('mbSalvar', { token, original: p.abas.Membros.d.some(l => l[1] === 'z@x.br') ? 'z@x.br' : '', nome: 'Z', email: 'z@x.br', senha: '123456', papel, area }); return p.ok('mbListar', { token }).membros.find(m => m.email === 'z@x.br').area; };
  assert.equal(salvar('Membro', 'Esportes'), 'Esportes'); assert.equal(salvar('Membro', 'Inventada'), '');
  assert.equal(salvar('Diretoria de Eventos', 'Esportes'), 'Eventos'); assert.equal(salvar('Presidência', 'Esportes'), '');
});
