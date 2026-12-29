const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');

const TODOS = ['Membro', 'Diretoria de Financeiro', 'Diretoria de Gestão de Pessoas', 'Diretoria de Marketing', 'Diretoria de Comercial', 'Diretoria de Esportes', 'Diretoria de Conselho', 'Diretoria de Eventos', 'Presidência'];
const FIN = ['Diretoria de Financeiro', 'Presidência'], GP = ['Diretoria de Gestão de Pessoas', 'Presidência'];
// Quem o servidor deixa passar em cada ação, mesmo que alguém chame a API por fora do site
const REGRAS = {
  rbListar: FIN, rbAtualizar: FIN, itSalvar: FIN, vdCancelar: FIN, cpRegistrar: FIN, cpListar: FIN, cpAtualizar: FIN,
  cxListar: FIN, cxSalvar: FIN, cxCancelar: FIN, cxInicio: FIN,
  emailTeste: ['Presidência'],
  insListar: ['Diretoria de Esportes', 'Presidência'], insStatus: ['Diretoria de Esportes', 'Presidência'], insExcluir: ['Diretoria de Esportes', 'Presidência'],
  mbListar: GP, mbSalvar: GP, mbRemover: GP, evListar: GP, evSalvar: GP, evApagar: GP, evPresencas: GP, evMarcar: GP,
  eu: TODOS, rbConfig: TODOS, rbCriar: TODOS, rbMeus: TODOS, rbReenviar: TODOS, dash: TODOS, itListar: TODOS, vdListar: TODOS, vdRegistrar: TODOS, vdAnexar: TODOS, vdComprovante: TODOS, trocarSenha: TODOS, contaFoto: TODOS,
  atvListar: TODOS, atvSalvar: TODOS, atvStatus: TODOS, atvExcluir: TODOS // o que cada um pode em cada atividade está em atividades.test.js
};
const CMS = { inicio: ['noticias', ['Diretoria de Marketing', 'Presidência']], sobre: ['equipe', ['Diretoria de Marketing', 'Presidência']], eventos: ['agenda', ['Diretoria de Eventos', 'Presidência']], esportes: ['modalidades', ['Diretoria de Esportes', 'Presidência']], parcerias: ['parcerias', ['Diretoria de Comercial', 'Presidência']] };
const PUBLICAS = ['contato', 'login', 'sair', 'esqueci', 'redefinir', 'publico', 'inscrever'];
const negado = r => !r.ok && /não tem acesso/.test(r.erro);

test('toda ação do servidor tem uma regra testada aqui', () => {
  const fonte = require('node:fs').readFileSync(require('node:path').join(__dirname, '../apps-script/Code.gs'), 'utf8');
  const acoes = [...fonte.match(/const acoes = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): \w+_/g)].map(m => m[1]);
  assert.deepEqual(acoes.sort(), [...Object.keys(REGRAS), ...PUBLICAS, 'cmsPagina', 'cmsSalvar', 'cmsExcluir', 'cmsOrdenar', 'cmsTextos'].sort());
});
test('sem login, só as ações públicas funcionam', () => {
  const p = criarPortal();
  for (const a of Object.keys(REGRAS)) assert.equal(p.chamar(a, { token: 'inventado' }).sessao, 'expirada', a);
  for (const a of ['cmsPagina', 'cmsTextos']) assert.equal(p.chamar(a, { pagina: 'inicio' }).sessao, 'expirada', a);
  for (const a of ['cmsSalvar', 'cmsExcluir', 'cmsOrdenar']) assert.equal(p.chamar(a, { colecao: 'noticias' }).sessao, 'expirada', a);
});
test('cada cargo só acessa o que é dele', () => {
  const p = criarPortal();
  for (const papel of TODOS) {
    const token = p.entrar(papel);
    for (const [a, quem] of Object.entries(REGRAS)) assert.equal(negado(p.chamar(a, { token })), !quem.includes(papel), papel + ' → ' + a);
    for (const [pagina, [colecao, quem]] of Object.entries(CMS)) {
      for (const [a, d] of [['cmsPagina', { pagina }], ['cmsTextos', { pagina }], ['cmsSalvar', { colecao }], ['cmsExcluir', { colecao }], ['cmsOrdenar', { colecao }]]) assert.equal(negado(p.chamar(a, { token, ...d })), !quem.includes(papel), papel + ' → ' + a + ' ' + pagina);
    }
  }
});
test('Gestão de Pessoas não mexe na Presidência nem cria presidente', () => {
  const p = criarPortal(), token = p.entrar('Diretoria de Gestão de Pessoas');
  assert.match(p.chamar('mbSalvar', { token, nome: 'X', email: 'x@x.br', senha: '123456', papel: 'Presidência' }).erro, /Só a Presidência/);
  assert.match(p.chamar('mbSalvar', { token, original: 'pres@ateco.br', nome: 'X', email: 'pres@ateco.br', papel: 'Membro' }).erro, /Só a Presidência/);
  assert.match(p.chamar('mbRemover', { token, email: 'pres@ateco.br' }).erro, /Só a Presidência/);
});
test('reembolso: Financeiro aprova, só a Presidência paga, e membro só vê o próprio pedido', () => {
  const p = criarPortal(), membro = p.entrar('Membro'), outro = p.entrar('Diretoria de Conselho'), fin = p.entrar('Diretoria de Financeiro'), pres = p.entrar('Presidência');
  const { protocolo } = p.ok('rbCriar', { token: membro, projeto: 'Geral', categoria: 'Outros', dataDespesa: '2026-12-01', valor: 1500, descricao: 'x', pix: 'p', arquivo: { nome: 'a.pdf', tipo: 'application/pdf', base64: 'eA==' } });
  assert.equal(p.ok('rbMeus', { token: membro }).pedidos.length, 1);
  assert.equal(p.ok('rbMeus', { token: outro }).pedidos.length, 0);
  assert.equal(p.chamar('rbAtualizar', { token: pres, protocolo, status: 'Pago' }).ok, false); // não pula a aprovação
  p.ok('rbAtualizar', { token: fin, protocolo, status: 'Aprovado' });
  assert.match(p.chamar('rbAtualizar', { token: fin, protocolo, status: 'Pago' }).erro, /Presidência/);
  p.ok('rbAtualizar', { token: pres, protocolo, status: 'Pago' });
});
test('custo dos itens, lucro e caixa só aparecem para quem cuida das finanças', () => {
  const p = criarPortal(), fin = p.entrar('Diretoria de Financeiro'), membro = p.entrar('Membro'), mkt = p.entrar('Diretoria de Marketing');
  p.ok('itSalvar', { token: fin, nome: 'Caneca', preco: 30, custo: 10, estoque: 5 });
  assert.equal(p.ok('itListar', { token: membro }).itens[0].custo, undefined);
  assert.equal(p.ok('dash', { token: membro }).financeiro, false);
  assert.equal(p.ok('dash', { token: mkt }).caixa, undefined);
  assert.equal(p.ok('dash', { token: fin }).caixa.saldo, 0);
});
test('o servidor não guarda link javascript:', () => {
  const p = criarPortal(), token = p.entrar('Presidência');
  p.ok('cmsSalvar', { token, colecao: 'noticias', item: { titulo: 'T', link: 'javascript:alert(1)' } });
  p.ok('cmsTextos', { token, pagina: 'inicio', valores: { 'inicio.botaoLink': 'javascript:alert(1)' } });
  const r = p.ok('publico');
  assert.match(r.colecoes.noticias.itens[0].link, /^https:/); assert.match(r.textos['inicio.botaoLink'], /^https:/);
});
