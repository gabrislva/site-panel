// Compras.

/* ---------- Compras ---------- */
function atualizarCompra() {
  const q = Math.max(0, Math.floor(Number($('cp-qtd').value) || 0));
  $('cp-total').textContent = R$((lerValor($('cp-custo').value) || 0) * q);
}
$('cp-item').addEventListener('change', () => { const it = itens.find(i => i.id === $('cp-item').value); if (it && it.custo != null) $('cp-custo').value = moeda(it.custo); atualizarCompra(); });
['cp-qtd', 'cp-custo'].forEach(id => $(id).addEventListener('input', atualizarCompra));
$('f-compra').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('cp-aviso'), msg = (c, t) => { box.className = 'aviso inteiro ' + c; box.textContent = t; box.hidden = false; };
  box.hidden = true;
  const itemId = $('cp-item').value, q = Math.floor(Number($('cp-qtd').value) || 0), custo = lerValor($('cp-custo').value);
  const status = (document.querySelector('input[name="cp-status"]:checked') || {}).value || 'Prevista';
  if (!itemId) return msg('erro', 'Escolha o item comprado.');
  if (!(q > 0)) return msg('erro', 'Informe a quantidade.');
  if (!(custo >= 0) || !$('cp-custo').value.trim()) return msg('erro', 'Informe o custo unitário, por exemplo 18,50.');
  const b = $('cp-enviar'); b.disabled = true; b.textContent = 'Registrando…';
  try {
    const r = await api('cpRegistrar', { itemId, qtd: q, custo, fornecedor: $('cp-forn').value, data: $('cp-data').value, status, obs: $('cp-obs').value });
    msg('info', 'Compra ' + r.id + (status === 'Recebida' ? ' registrada e somada ao estoque.' : ' registrada como prevista. Marque como recebida quando chegar.'));
    $('cp-qtd').value = 1; $('cp-obs').value = ''; $('cp-forn').value = '';
    await carregarItens(); carregarCompras();
  } catch (err) { if (!err.sessao) msg('erro', err.message); }
  finally { b.disabled = false; b.textContent = 'Registrar compra'; }
});
async function carregarCompras() {
  if (!podeAprovar()) return;
  $('cp-data').value = $('cp-data').value || hojeLocal();
  const tb = $('cp-linhas'); $('cp-vazio').hidden = false; $('cp-vazio').textContent = 'Carregando…'; tb.innerHTML = '';
  try {
    const r = await api('cpListar');
    r.compras.forEach(c => {
      const tr = el('tr', c.status === 'Cancelada' ? 'cancelada' : '');
      const td = (t, k) => { const d = el('td', k, t); tr.appendChild(d); return d; };
      td(c.id, 'mono'); td(API.dataBR(c.data)); td(c.item); td(String(c.qtd), 'num'); td(R$(c.total), 'num'); td(c.fornecedor || '—');
      const st = el('td'); st.appendChild(el('span', 'pilula ' + (c.status === 'Recebida' ? 'st-Aprovado' : c.status === 'Prevista' ? 'st-Pendente' : 'st-Recusado'), c.status)); tr.appendChild(st);
      const ac = el('td', 'acoes-linha');
      if (c.status === 'Prevista') {
        const ok = el('button', 'btn-acao', 'Chegou'); ok.type = 'button'; ok.title = 'Marcar como recebida e somar ao estoque';
        ok.addEventListener('click', () => confirmarEExecutar(ok, 'Confirmar entrada', async () => { await api('cpAtualizar', { id: c.id, status: 'Recebida' }); await carregarItens(); carregarCompras(); }, $('cp-erro')));
        const x = el('button', 'btn-excluir', 'Cancelar'); x.type = 'button';
        x.addEventListener('click', () => confirmarEExecutar(x, 'Confirmar', async () => { await api('cpAtualizar', { id: c.id, status: 'Cancelada' }); carregarCompras(); }, $('cp-erro')));
        ac.append(ok, x);
      }
      tr.appendChild(ac); tb.appendChild(tr);
    });
    $('cp-vazio').hidden = r.compras.length > 0; $('cp-vazio').textContent = 'Nenhuma compra registrada ainda.';
  } catch (e) { if (!e.sessao) $('cp-vazio').textContent = e.message; }
}
$('cp-atualizar').addEventListener('click', () => { carregarItens(); carregarCompras(); });
