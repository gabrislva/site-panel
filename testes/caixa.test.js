const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');

function montar() {
  const p = criarPortal(), fin = p.entrar('Diretoria de Financeiro'), pres = p.entrar('Presidência');
  const { id } = p.ok('itSalvar', { token: fin, nome: 'Caneca', preco: 30, custo: 10, estoque: 10 });
  return { p, fin, pres, id, ver: mes => p.ok('cxListar', { token: fin, mes }) };
}
const pedir = (p, token, valor) => p.ok('rbCriar', { token, projeto: 'Geral', categoria: 'Outros', dataDespesa: '2026-12-01', valor, descricao: 'x', pix: 'p', arquivo: { nome: 'a.pdf', tipo: 'application/pdf', base64: 'eA==' } }).protocolo;

test('só conta dinheiro que entrou ou saiu; o resto fica em contas a pagar', () => {
  const { p, fin, pres, id, ver } = montar();
  p.ok('vdRegistrar', { token: fin, itemId: id, qtd: 2, pagamento: 'Pix' });                                   // +60
  const cancelada = p.ok('vdRegistrar', { token: fin, itemId: id, qtd: 1, pagamento: 'Pix' }).id;
  p.ok('vdCancelar', { token: fin, id: cancelada });                                                            // não conta
  p.ok('cpRegistrar', { token: fin, itemId: id, qtd: 2, custo: 12.5, status: 'Recebida', data: '2026-12-20' }); // −25
  const prevista = p.ok('cpRegistrar', { token: fin, itemId: id, qtd: 4, custo: 10, status: 'Prevista', data: '2026-12-10' }).id;
  const pago = pedir(p, fin, 15.1); pedir(p, fin, 7);
  p.ok('rbAtualizar', { token: fin, protocolo: pago, status: 'Aprovado' }); p.ok('rbAtualizar', { token: pres, protocolo: pago, status: 'Pago' }); // −15,10
  p.ok('cxSalvar', { token: fin, tipo: 'Entrada', categoria: 'Patrocínio', valor: 1500, data: '2026-12-28', descricao: 'Gráfica' });              // +1500
  let c = ver('2026-12');
  assert.equal(c.entradas, 1560); assert.equal(c.saidas, 40.1); assert.equal(c.saldoHoje, 1519.9); assert.equal(c.saldoFimMes, 1519.9);
  assert.deepEqual(c.aPagar, { reembolsos: 7, compras: 40, total: 47, sobra: 1472.9 });
  p.ok('cpAtualizar', { token: fin, id: prevista, status: 'Recebida' });
  c = ver('2026-12');
  assert.equal(c.saldoHoje, 1479.9); assert.equal(c.aPagar.compras, 0);
  assert.equal(c.movimentos.find(m => m.ref === prevista).data, '2026-12-28'); // sai no dia em que chegou, não no da previsão
});
test('saldo inicial ignora o que veio antes, e o mês seguinte começa com o saldo do anterior', () => {
  const { p, fin, ver } = montar();
  p.ok('cxSalvar', { token: fin, tipo: 'Entrada', valor: 999, data: '2026-10-31', descricao: 'antes' });
  p.ok('cxSalvar', { token: fin, tipo: 'Entrada', valor: 100, data: '2026-11-01', descricao: 'no dia' });
  p.ok('cxSalvar', { token: fin, tipo: 'Saída', valor: 30, data: '2026-12-05', descricao: 'taxa' });
  p.ok('cxInicio', { token: fin, saldo: 1234.5, data: '2026-11-01' });
  assert.equal(ver('2026-11').saldoFimMes, 1334.5);
  const dez = ver('2026-12'); assert.equal(dez.saldoInicioMes, 1334.5); assert.equal(dez.saldoFimMes, 1304.5); assert.equal(dez.saldoHoje, 1304.5);
  assert.match(p.chamar('cxSalvar', { token: fin, tipo: 'Saída', valor: 1, data: '2026-10-01', descricao: 'x' }).erro, /01\/11\/2026/);
});
test('às 21h30 o dia de hoje ainda é hoje; data futura e valores inválidos são recusados', () => {
  const { p, fin } = montar(), base = { token: fin, tipo: 'Saída', valor: 1, data: '2026-12-28', descricao: 'x' };
  p.ok('cxSalvar', base);
  for (const erro of [{ data: '2026-12-29' }, { data: '2026-02-30' }, { data: '' }, { valor: 0 }, { valor: -5 }, { valor: 'abc' }, { tipo: 'Outro' }, { descricao: ' ' }]) assert.equal(p.chamar('cxSalvar', { ...base, ...erro }).ok, false, JSON.stringify(erro));
});
test('lançamento cancelado sai da conta, mas fica na planilha', () => {
  const { p, fin, ver } = montar();
  const { id } = p.ok('cxSalvar', { token: fin, tipo: 'Entrada', valor: 50, data: '2026-12-01', descricao: 'x' });
  p.ok('cxCancelar', { token: fin, id });
  assert.equal(ver('2026-12').saldoHoje, 0); assert.equal(p.abas.Caixa.getLastRow(), 2);
  assert.equal(p.chamar('cxCancelar', { token: fin, id }).ok, false);
});
test('rodar configurar de novo não apaga nada', () => {
  const { p, fin, ver } = montar();
  p.ok('cxInicio', { token: fin, saldo: 200, data: '2026-12-01' });
  const senha = p.abas.Membros.ler(2, 3);
  p.mundo.configurar();
  assert.equal(ver('2026-12').saldoHoje, 200); assert.equal(p.abas.Membros.ler(2, 3), senha);
});
