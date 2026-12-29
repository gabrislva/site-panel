const test = require('node:test'), assert = require('node:assert/strict');
const { criarPortal } = require('./planilha-falsa.js');

function montar() {
  const p = criarPortal(), fin = p.entrar('Diretoria de Financeiro', 'Fabio'), bia = p.entrar('Membro', 'Bia'), leo = p.entrar('Membro', 'Leo');
  const novo = d => p.ok('itSalvar', { token: fin, ...d }).id;
  const cam = novo({ nome: 'Camiseta', preco: 50, custo: 20, estoque: 10, minimo: 2 }), can = novo({ nome: 'Caneca', preco: 30, custo: 10, estoque: 5 });
  const assoc = novo({ nome: 'Associação atleta', tipo: 'Associação', preco: 60 });
  const kit = novo({ nome: 'Kit calouro', tipo: 'Kit', preco: 90, componentes: [{ id: cam, qtd: 1 }, { id: can, qtd: 2 }] });
  const item = id => p.ok('itListar', { token: fin }).itens.find(i => i.id === id), vender = (itemId, qtd, d) => p.ok('vdRegistrar', { token: bia, itemId, qtd, pagamento: 'Pix', ...d });
  return { p, fin, bia, leo, cam, can, assoc, kit, novo, item, vender, vendas: t => p.ok('vdListar', { token: t || fin }).vendas };
}
const BIA = { associado: 'Bia Souza', celular: '(48) 99999-1234' };
const PDF = { tipo: 'application/pdf', base64: Buffer.from('comprovante').toString('base64') };

test('kit: estoque, custo e preço separado vêm dos itens dele', () => {
  const { kit, item } = montar(), k = item(kit);
  assert.equal(k.estoque, 2); assert.equal(k.custo, 40); assert.equal(k.separado, 110); assert.deepEqual(k.componentes.map(c => c.nome), ['Camiseta', 'Caneca']);
});
test('vender um kit baixa os produtos dele, e cancelar devolve o que saiu na época', () => {
  const { p, fin, kit, cam, can, item, vender, vendas } = montar(), v = vender(kit, 2);
  assert.equal(v.total, 180); assert.equal(item(cam).estoque, 8); assert.equal(item(can).estoque, 1); assert.equal(p.ok('dash', { token: fin }).vendasMes.lucro, 100); assert.equal(item(kit).estoque, 0);
  p.ok('itSalvar', { token: fin, id: kit, nome: 'Kit calouro', preco: 90, componentes: [{ id: cam, qtd: 3 }] }); // o kit mudou depois da venda
  p.ok('vdCancelar', { token: fin, id: v.id }); assert.equal(item(cam).estoque, 10); assert.equal(item(can).estoque, 5);
});
test('faltando um produto do kit, nada sai do estoque', () => {
  const { p, bia, kit, cam, can, item, vendas } = montar();
  assert.match(p.chamar('vdRegistrar', { token: bia, itemId: kit, qtd: 3 }).erro, /Caneca.*usa 6.*só há 5/);
  assert.equal(item(cam).estoque, 10); assert.equal(item(can).estoque, 5); assert.equal(vendas().length, 0);
});
test('associação vende sem estoque, sozinha ou em um kit', () => {
  const { p, fin, assoc, cam, novo, item, vender } = montar();
  assert.equal(item(assoc).estoque, null); const v = vender(assoc, 1, BIA); p.ok('vdCancelar', { token: fin, id: v.id }); assert.equal(item(assoc).estoque, null);
  const k = novo({ nome: 'Kit sócio', tipo: 'Kit', preco: 100, componentes: [{ id: assoc, qtd: 1 }, { id: cam, qtd: 1 }] });
  assert.equal(item(k).estoque, 10); vender(k, 1, BIA); assert.equal(item(cam).estoque, 9);
});
test('kit inválido é recusado; o tipo não muda depois de criado; só produto entra em Compras', () => {
  const { p, fin, kit, cam, assoc, item } = montar(), t = componentes => p.chamar('itSalvar', { token: fin, nome: 'K' + Math.random(), tipo: 'Kit', preco: 1, componentes }).ok;
  assert.equal(t([]), false); assert.equal(t([{ id: cam, qtd: 1 }]), false); assert.equal(t([{ id: kit, qtd: 2 }]), false); assert.equal(t([{ id: 'IT-999', qtd: 2 }]), false); assert.equal(t([{ id: cam, qtd: 2 }]), true);
  p.ok('itSalvar', { token: fin, id: cam, nome: 'Camiseta', tipo: 'Associação', preco: 50, custo: 20, minimo: 2 }); assert.equal(item(cam).tipo, 'Produto'); assert.equal(item(cam).estoque, 10);
  for (const itemId of [kit, assoc]) assert.match(p.chamar('cpRegistrar', { token: fin, itemId, qtd: 1, custo: 1, status: 'Recebida' }).erro, /Só produtos/);
});
test('kits e associações não contam duas vezes no panorama; a venda entra no caixa pelo preço do kit', () => {
  const { p, fin, kit, vender } = montar(); assert.equal(p.ok('dash', { token: fin }).estoque.valorVenda, 650); vender(kit, 1);
  assert.equal(p.ok('dash', { token: fin }).estoque.valorVenda, 540); assert.equal(p.ok('cxListar', { token: fin }).entradas, 90);
});
test('itens e vendas de antes dos kits continuam funcionando', () => {
  const { p, fin, item, vender } = montar();
  p.abas.Itens.appendRow(['IT-050', 'Antigo', '', 10, 4, 7, 1, 'Sim', '']); assert.equal(item('IT-050').tipo, 'Produto'); vender('IT-050', 2); assert.equal(item('IT-050').estoque, 5);
  p.abas.Vendas.appendRow(['VD-2026-9000', new Date(), 'IT-050', 'Antigo', 3, 10, 30, 12, 18, 'Pix', 'Bia', 'bia@x.br', '', 'Ativa']);
  p.ok('vdCancelar', { token: fin, id: 'VD-2026-9000' }); assert.equal(item('IT-050').estoque, 8);
});
test('comprovante: quem vendeu e o Financeiro veem; os outros, não', () => {
  const { p, fin, bia, leo, cam, vender, vendas } = montar(), v = vender(cam, 1, { arquivo: PDF });
  assert.equal(v.comprovante, true); assert.equal(vendas()[0].comprovante, true);
  for (const token of [bia, fin]) assert.deepEqual(p.ok('vdComprovante', { token, id: v.id }), { ok: true, tipo: PDF.tipo, base64: PDF.base64 });
  assert.equal(p.chamar('vdComprovante', { token: leo, id: v.id }).ok, false); assert.equal(p.chamar('vdAnexar', { token: leo, id: v.id, arquivo: PDF }).ok, false);
});
test('comprovante depois da venda: uma vez só, e não em venda cancelada', () => {
  const { p, fin, bia, cam, vender } = montar(), a = vender(cam, 1), b = vender(cam, 1);
  p.ok('vdAnexar', { token: bia, id: a.id, arquivo: PDF }); assert.match(p.chamar('vdAnexar', { token: bia, id: a.id, arquivo: PDF }).erro, /já tem/);
  p.ok('vdCancelar', { token: fin, id: b.id }); assert.match(p.chamar('vdAnexar', { token: bia, id: b.id, arquivo: PDF }).erro, /cancelada/);
});
test('arquivo inválido barra a venda antes; falha do Drive não desfaz nem duplica', () => {
  const { p, bia, cam, item, vender, vendas } = montar();
  assert.equal(p.chamar('vdRegistrar', { token: bia, itemId: cam, qtd: 1, arquivo: { tipo: 'text/html', base64: 'eA==' } }).ok, false); assert.equal(vendas().length, 0);
  p.cota.drive = true; assert.equal(vender(cam, 1, { arquivo: PDF }).comprovante, false); assert.equal(vendas().length, 1); assert.equal(item(cam).estoque, 9);
});
test('associação exige nome e celular, uma por venda, e os dados aparecem na lista', () => {
  const { p, bia, assoc, cam, novo, vender, vendas } = montar(), k = novo({ nome: 'Kit sócio', tipo: 'Kit', preco: 100, componentes: [{ id: assoc, qtd: 1 }, { id: cam, qtd: 1 }] });
  for (const itemId of [assoc, k]) for (const d of [{}, { ...BIA, associado: ' ' }, { ...BIA, celular: '9999' }, { ...BIA, qtd: 2 }]) assert.equal(p.chamar('vdRegistrar', { token: bia, itemId, qtd: 1, ...d }).ok, false);
  assert.equal(vendas().length, 0); vender(k, 1, BIA); vender(cam, 2, BIA);
  const [comum, socio] = vendas(); assert.deepEqual([socio.associado, socio.celular], ['Bia Souza', '48999991234']); assert.deepEqual([comum.associado, comum.celular], ['', '']);
  assert.equal(socio.lucro, undefined);
});
