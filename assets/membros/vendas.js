// Vendas.

/* ---------- Vendas ---------- */
// Associação sozinha ou dentro de um kit: a venda guarda de quem é
const vendeAssociacao = it => !!it && (it.tipo === 'Associação' || (it.componentes || []).some(c => c.tipo === 'Associação'));
UTIL.mascararCelular($('vd-celular'));
function atualizarVenda() {
  const it = itens.find(i => i.id === $('vd-item').value), q = Math.max(0, Math.floor(Number($('vd-qtd').value) || 0));
  $('vd-item-dica').textContent = !it ? '' : (it.tipo === 'Kit' ? 'Kit com ' + textoKit(it) + ' · ' : '') + textoEstoque(it) + ' · preço ' + R$(it.preco) + (it.separado > it.preco ? ' (separados: ' + R$(it.separado) + ')' : '');
  $('vd-associado').hidden = !vendeAssociacao(it); $('vd-qtd').disabled = vendeAssociacao(it); // uma por pessoa
  const preco = $('vd-preco').value.trim() ? lerValor($('vd-preco').value) : (it ? it.preco : 0);
  $('vd-total').textContent = R$((preco || 0) * q);
}
$('vd-item').addEventListener('change', () => { const it = itens.find(i => i.id === $('vd-item').value); $('vd-preco').value = it ? it.preco.toFixed(2).replace('.', ',') : ''; if (vendeAssociacao(it)) $('vd-qtd').value = 1; atualizarVenda(); });
['vd-qtd', 'vd-preco'].forEach(id => $(id).addEventListener('input', atualizarVenda));
$('f-venda').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('vd-aviso'), msg = (c, t) => { box.className = 'aviso inteiro ' + c; box.textContent = t; box.hidden = false; };
  const it = itens.find(i => i.id === $('vd-item').value), q = Math.floor(Number($('vd-qtd').value) || 0);
  box.hidden = true;
  if (!it) return msg('erro', 'Escolha o item vendido.');
  if (!(q > 0)) return msg('erro', 'Informe a quantidade.');
  if (q > disponivel(it)) return msg('erro', it.tipo === 'Kit' ? 'Os produtos em estoque dão para ' + it.estoque + ' unidade(s) de ' + it.nome + '.' : 'Só há ' + it.estoque + ' unidade(s) de ' + it.nome + ' em estoque.');
  const assoc = vendeAssociacao(it), associado = $('vd-nome').value.trim(), celular = $('vd-celular').value;
  if (assoc && associado.length < 3) return msg('erro', 'Informe o nome completo do associado.');
  if (assoc && !/^\d{10,11}$/.test(celular.replace(/\D/g, ''))) return msg('erro', 'Confira o celular do associado: use o DDD, por exemplo (48) 99999-9999.');
  const preco = $('vd-preco').value.trim() ? lerValor($('vd-preco').value) : it.preco;
  if (!(preco >= 0)) return msg('erro', 'Confira o preço: use números, por exemplo 25,00.');
  const b = $('vd-enviar'); b.disabled = true; b.textContent = 'Registrando…';
  try {
    const arq = $('vd-arq').files[0], arquivo = arq ? await prepararComprovante(arq) : undefined;
    const r = await api('vdRegistrar', { itemId: it.id, qtd: q, preco, pagamento: $('vd-pag').value, obs: $('vd-obs').value, arquivo, ...(assoc ? { associado, celular } : {}) });
    const falhou = arquivo && !r.comprovante;
    msg(falhou ? 'erro' : 'info', 'Venda ' + r.id + ' registrada: ' + R$(r.total) + '.' + (falhou ? ' Mas o comprovante não foi salvo. Não registre de novo: use Anexar na lista abaixo.' : arquivo ? ' Comprovante salvo.' : ''));
    $('vd-qtd').value = 1; $('vd-obs').value = ''; $('vd-arq').value = $('vd-nome').value = $('vd-celular').value = '';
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
      const quando = td(API.dataBR(v.data)); quando.style.whiteSpace = 'nowrap'; quando.appendChild(el('div', 'nota mono', v.id)); td(v.item);
      const as = td(v.associado || '—');
      if (v.celular) { const w = el('a', 'nota', UTIL.celularBonito(v.celular)); w.href = 'https://wa.me/55' + v.celular; w.target = '_blank'; w.rel = 'noopener'; w.title = 'Abrir no WhatsApp'; w.style.cssText = 'display:block;white-space:nowrap'; as.appendChild(w); }
      td(String(v.qtd), 'num'); td(R$(v.total), 'num');
      td(v.pagamento); if (r.podeGerir) td(v.por);
      const cp = el('td'); tr.appendChild(cp);
      if (v.comprovante) { const c = el('button', 'btn-acao', 'Ver'); c.type = 'button'; c.title = 'Ver o comprovante da venda ' + v.id; c.addEventListener('click', () => verComprovante(v, c)); cp.appendChild(c); }
      else if (v.status !== 'Cancelada' && v.comprovante === false) { const c = el('button', 'btn-acao', 'Anexar'); c.type = 'button'; c.title = 'Anexar o comprovante da venda ' + v.id; c.addEventListener('click', () => anexarComprovante(v, c)); cp.appendChild(c); }
      else cp.textContent = '—';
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

/* ---------- Comprovante de pagamento ---------- */
const TIPOS_COMPROVANTE = /^(application\/pdf|image\/(jpeg|png|webp|heic))$/;
/** Foto vai reduzida, para enviar rápido no celular; PDF vai como está. */
async function prepararComprovante(file) {
  if (/^image\//.test(file.type)) { try { const f = await reduzirImagem(file, 1600); return { tipo: f.tipo, base64: f.base64 }; } catch (e) { /* HEIC: o navegador não abre, vai o original */ } }
  if (!TIPOS_COMPROVANTE.test(file.type)) throw new Error('Envie o comprovante em PDF, JPG, PNG, WEBP ou HEIC.');
  if (file.size > 10 * 1048576) throw new Error('O comprovante tem mais de 10 MB.');
  return { tipo: file.type, base64: await API.arquivoParaBase64(file) };
}
function erroVendas(e) { if (!e.sessao) { $('vd-erro').textContent = e.message; $('vd-erro').hidden = false; } }
async function verComprovante(v, botao) {
  const aba = window.open('', '_blank'); // abre já no clique; depois da espera, o navegador bloquearia
  botao.disabled = true; $('vd-erro').hidden = true;
  try {
    const r = await api('vdComprovante', { id: v.id }), bin = atob(r.base64), bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: r.tipo }));
    if (aba) aba.location.href = url; else { const a = el('a'); a.href = url; a.download = v.id; a.click(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { if (aba) aba.close(); erroVendas(e); }
  finally { botao.disabled = false; }
}
function anexarComprovante(v, botao) {
  const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*,application/pdf';
  inp.addEventListener('change', async () => {
    if (!inp.files[0]) return;
    botao.disabled = true; botao.textContent = 'Enviando…'; $('vd-erro').hidden = true;
    try { await api('vdAnexar', { id: v.id, arquivo: await prepararComprovante(inp.files[0]) }); await carregarVendas(); }
    catch (e) { erroVendas(e); botao.disabled = false; botao.textContent = 'Anexar'; }
  });
  inp.click();
}
