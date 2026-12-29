const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');
const montar = () => { const p = criarPortal(), mkt = p.entrar('Diretoria de Marketing'); return { p, mkt, criar: (colecao, item) => p.ok('cmsSalvar', { token: mkt, colecao, item }).id }; };

test('Marketing cria números, seções, marcos e equipe, e tudo aparece no site', () => {
  const { p, criar } = montar();
  criar('numeros', { valor: '300+', rotulo: 'associados' }); criar('blocos', { titulo: 'Processo seletivo', pagina: 'Sobre nós', estilo: 'Faixa preta', link: 'javascript:alert(1)' });
  criar('marcos', { ano: '2020', titulo: 'B' }); criar('marcos', { ano: '2014', titulo: 'A' }); criar('equipe', { nome: 'Bia', cargo: 'Presidente' });
  const c = p.ok('publico').colecoes;
  assert.equal(String(c.numeros.itens[0].valor).replace(/^'/, ''), '300+');
  assert.match(c.blocos.itens[0].link, /^https:/);
  assert.deepEqual(c.marcos.itens.map(x => x.titulo), ['A', 'B']);
  assert.equal(c.equipe.itens[0].cargo, 'Presidente');
});
test('mudar a ordem dos itens vale no site e lista por data não aceita ordem', () => {
  const { p, mkt, criar } = montar(), ids = ['A', 'B', 'C'].map(nome => criar('equipe', { nome }));
  p.ok('cmsOrdenar', { token: mkt, colecao: 'equipe', ids: [ids[2], ids[0], ids[1]] });
  assert.deepEqual(p.ok('publico').colecoes.equipe.itens.map(x => x.nome), ['C', 'A', 'B']);
  assert.equal(p.chamar('cmsOrdenar', { token: mkt, colecao: 'noticias', ids: [] }).ok, false);
});
test('Marketing salva as três páginas, mas não mexe em textos de outra diretoria', () => {
  const { p, mkt } = montar();
  p.ok('cmsTextos', { token: mkt, pagina: 'inicio', valores: { 'inicio.grito': 'Coice', 'inicio.ordem': 'eventos,-grito', 'eventos.titulo': 'invadido' } });
  p.ok('cmsTextos', { token: mkt, pagina: 'sobre', valores: { 'sobre.fundo': 'Preto' } });
  p.ok('cmsTextos', { token: mkt, pagina: 'contato', valores: { 'contato.email': 'novo@ateco.br' } });
  const t = p.ok('publico').textos;
  assert.equal(t['inicio.ordem'], 'eventos,-grito'); assert.equal(t['sobre.fundo'], 'Preto'); assert.equal(t['contato.email'], 'novo@ateco.br'); assert.equal(t['eventos.titulo'], undefined);
});
