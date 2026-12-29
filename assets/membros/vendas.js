// Vendas.

/* ---------- Vendas ---------- */
function atualizarVenda() {
  const it = itens.find(i => i.id === $('vd-item').value), q = Math.max(0, Math.floor(Number($('vd-qtd').value) || 0));
  $('vd-item-dica').textContent = it ? (it.estoque + ' em estoque · preço sugerido ' + R$(it.preco)) : '';
  const preco = $('vd-preco').value.trim() ? lerValor($('vd-preco').value) : (it ? it.preco : 0);
  $('vd-total').textContent = R$((preco || 0) * q);
}
$('vd-item').addEventListener('change', () => { const it = itens.find(i => i.id === $('vd-item').value); $('vd-preco').value = it ? it.preco.toFixed(2).replace('.', ',') : ''; atualizarVenda(); });
['vd-qtd', 'vd-preco'].forEach(id => $(id).addEventListener('input', atualizarVenda));
$('f-venda').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('vd-aviso'), msg = (c, t) => { box.className = 'aviso inteiro ' + c; box.textContent = t; box.hidden = false; };
  const it = itens.find(i => i.id === $('vd-item').value), q = Math.floor(Number($('vd-qtd').value) || 0);
  box.hidden = true;
  if (!it) return msg('erro', 'Escolha o item vendido.');
  if (!(q > 0)) return msg('erro', 'Informe a quantidade.');
  if (q > it.estoque) return msg('erro', 'Só há ' + it.estoque + ' unidade(s) de ' + it.nome + ' em estoque.');
  const preco = $('vd-preco').value.trim() ? lerValor($('vd-preco').value) : it.preco;
  if (!(preco >= 0)) return msg('erro', 'Confira o preço: use números, por exemplo 25,00.');
  const b = $('vd-enviar'); b.disabled = true; b.textContent = 'Registrando…';
  try {
    const r = await api('vdRegistrar', { itemId: it.id, qtd: q, preco, pagamento: $('vd-pag').value, obs: $('vd-obs').value });
    msg('info', 'Venda ' + r.id + ' registrada: ' + R$(r.total) + '.');
    $('vd-qtd').value = 1; $('vd-obs').value = '';
    await carregarItens(); carregarVendas(); carregarDash();
  } catch (err) { if (!err.sessao) msg('erro', err.message); }
  finally { b.disabled = false; b.textContent = 'Registrar venda'; }
});
async function carregarVendas() {
  const tb = $('vd-linhas'); if (!jaCarregou.vendas) { $('vd-vazio').hidden = false; $('vd-vazio').textContent = 'Carregando…'; }
  try {
    const r = await api('vdListar'); jaCarregou.vendas = true; tb.innerHTML = '';
    document.querySelectorAll('#painel-vendas-th, [data-painel="vendas"] .so-gestor').forEach(x => x.hidden = !r.podeGerir);
    $('vd-lista-titulo').textContent = r.podeGerir ? 'Todas as vendas' : 'Minhas vendas';
    r.vendas.forEach(v => {
      const tr = el('tr', v.status === 'Cancelada' ? 'cancelada' : '');
      const td = (t, c) => { const d = el('td', c, t); tr.appendChild(d); return d; };
      td(v.id, 'mono'); td(API.dataBR(v.data)); td(v.item); td(String(v.qtd), 'num'); td(R$(v.total), 'num');
      if (r.podeGerir) td(R$(v.lucro), 'num');
      td(v.pagamento); if (r.podeGerir) td(v.por);
      const ac = el('td', 'acoes-linha');
      if (v.status === 'Cancelada') ac.appendChild(el('span', 'pilula st-Recusado', 'Cancelada'));
      else if (r.podeGerir) {
        const x = el('button', 'btn-excluir', 'Cancelar'); x.type = 'button'; x.title = 'Cancelar a venda e devolver ao estoque';
        x.addEventListener('click', () => confirmarEExecutar(x, 'Confirmar cancelamento', async () => { await api('vdCancelar', { id: v.id }); await carregarItens(); carregarVendas(); }, $('vd-erro')));
        ac.appendChild(x);
      }
      tr.appendChild(ac); tb.appendChild(tr);
    });
    $('vd-vazio').hidden = r.vendas.length > 0; $('vd-vazio').textContent = 'Nenhuma venda registrada ainda.';
  } catch (e) { erroAoAtualizar(e, jaCarregou.vendas, $('vd-vazio'), $('vd-erro')); }
}
$('vd-atualizar').addEventListener('click', () => { carregarItens(); carregarVendas(); });
