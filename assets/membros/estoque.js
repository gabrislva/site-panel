// Itens e estoque.

/* ---------- Itens (lista usada por vendas, compras e estoque) ---------- */
let itens = [], formasPag = ['Pix', 'Dinheiro', 'Cartão', 'Outro'], itemAtual = null, carregandoItens = null;
function carregarItens() {
  if (carregandoItens) return carregandoItens;
  carregandoItens = (async () => {
    try {
      const r = await api('itListar'); itens = r.itens; formasPag = r.formas || formasPag;
      preencherSelectsItens(); renderEstoque();
    } catch (e) { if (!e.sessao) { $('it-vazio').hidden = false; $('it-vazio').textContent = e.message; } }
    finally { carregandoItens = null; }
  })();
  return carregandoItens;
}
function preencherSelectsItens() {
  const sv = $('vd-item'), vVal = sv.value; sv.innerHTML = '';
  const ativos = itens.filter(i => i.ativo);
  const op0 = el('option', '', ativos.length ? 'Escolha o item…' : 'Nenhum item cadastrado ainda'); op0.value = ''; sv.appendChild(op0);
  ativos.forEach(i => { const o = el('option', '', i.nome + ' · ' + R$(i.preco) + (i.estoque > 0 ? ' · ' + i.estoque + ' em estoque' : ' · sem estoque')); o.value = i.id; o.disabled = i.estoque <= 0; sv.appendChild(o); });
  sv.value = ativos.some(i => i.id === vVal) ? vVal : '';
  const pg = $('vd-pag'); if (!pg.options.length) formasPag.forEach(f => { const o = el('option', '', f); o.value = f; pg.appendChild(o); });
  const sc = $('cp-item'), cVal = sc.value; sc.innerHTML = '';
  const oc = el('option', '', itens.length ? 'Escolha o item…' : 'Cadastre o item no Estoque primeiro'); oc.value = ''; sc.appendChild(oc);
  itens.forEach(i => { const o = el('option', '', i.nome + (i.ativo ? '' : ' (desativado)') + ' · ' + i.estoque + ' em estoque'); o.value = i.id; sc.appendChild(o); });
  sc.value = itens.some(i => i.id === cVal) ? cVal : '';
  atualizarVenda();
}

/* ---------- Estoque ---------- */
function renderEstoque() {
  if (!podeAprovar()) return;
  const res = $('it-resumo'); res.innerHTML = '';
  const ativos = itens.filter(i => i.ativo), baixos = ativos.filter(i => i.estoque <= i.minimo);
  [['Itens à venda', ativos.length, ''], ['Unidades em estoque', ativos.reduce((a, i) => a + i.estoque, 0), ''],
   ['Valor de venda do estoque', R$(ativos.reduce((a, i) => a + i.estoque * i.preco, 0)), ''], ['Precisam repor', baixos.length, baixos.length ? 'alerta' : '']]
    .forEach(([r, v, c]) => { const d = el('div', 'mini ' + c); d.append(el('span', 'rot', r), el('span', 'qtd', String(v))); res.appendChild(d); });
  const q = $('it-busca').value.trim().toLowerCase(), tb = $('it-linhas'); tb.innerHTML = '';
  const lista = itens.filter(i => !q || (i.nome + ' ' + i.categoria).toLowerCase().includes(q));
  lista.forEach(i => {
    const tr = el('tr', i.ativo ? '' : 'cancelada'); tr.tabIndex = 0;
    const td = (t, c) => { const d = el('td', c, t); tr.appendChild(d); return d; };
    const n = td(''); n.appendChild(el('b', '', i.nome)); n.appendChild(el('div', 'nota mono', i.id));
    td(i.categoria || '—'); td(R$(i.preco), 'num'); td(R$(i.custo), 'num');
    const m = td(R$(i.preco - i.custo), 'num'); if (i.preco - i.custo < 0) m.classList.add('neg');
    td(String(i.estoque), 'num');
    const st = el('td');
    st.appendChild(!i.ativo ? el('span', 'pilula papel-Membro', 'Desativado') : i.estoque <= i.minimo ? el('span', 'pilula st-Recusado', 'Repor') : el('span', 'pilula st-Aprovado', 'OK'));
    tr.appendChild(st);
    tr.addEventListener('click', () => abrirItem(i)); tr.addEventListener('keydown', e => { if (e.key === 'Enter') abrirItem(i); });
    tb.appendChild(tr);
  });
  $('it-vazio').hidden = lista.length > 0;
  $('it-vazio').textContent = itens.length ? 'Nenhum item com essa busca.' : 'Nenhum item cadastrado. Clique em "+ Novo item" para começar.';
  const dl = $('it-cats'); dl.innerHTML = '';
  [...new Set(itens.map(i => i.categoria).filter(Boolean))].forEach(c => { const o = el('option'); o.value = c; dl.appendChild(o); });
}
$('it-busca').addEventListener('input', renderEstoque);
$('it-atualizar').addEventListener('click', carregarItens);
const moeda = v => (Number(v) || 0).toFixed(2).replace('.', ',');
function margemItem() { $('it-margem').textContent = R$((lerValor($('it-preco').value) || 0) - (lerValor($('it-custo').value) || 0)); }
['it-preco', 'it-custo'].forEach(id => $(id).addEventListener('input', margemItem));
function abrirItem(i) {
  itemAtual = i || null;
  $('it-titulo').textContent = i ? 'Editar item' : 'Novo item';
  $('it-nome').value = i ? i.nome : ''; $('it-cat').value = i ? i.categoria : '';
  $('it-preco').value = i ? moeda(i.preco) : ''; $('it-custo').value = i ? moeda(i.custo) : '';
  $('it-estoque').value = i ? '' : '0'; $('it-estoque').placeholder = i ? String(i.estoque) : '0';
  $('it-estoque-rot').textContent = i ? 'Corrigir estoque' : 'Estoque inicial';
  $('it-estoque-dica').textContent = i ? 'Hoje: ' + i.estoque + '. Só preencha para corrigir uma contagem. Entradas normais vêm de Compras.' : 'Quantas unidades vocês já têm.';
  $('it-min').value = i ? i.minimo : 0; $('it-ativo').value = !i || i.ativo ? 'sim' : 'nao';
  $('it-erro').hidden = true; margemItem();
  $('dlg-item').showModal(); $('it-nome').focus();
}
$('it-novo').addEventListener('click', () => abrirItem(null));
$('it-fechar').addEventListener('click', () => $('dlg-item').close());
$('f-item').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('it-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  box.hidden = true;
  const nome = $('it-nome').value.trim(), preco = lerValor($('it-preco').value), custo = lerValor($('it-custo').value || '0');
  if (!nome) return erro('Informe o nome do item.');
  if (!(preco >= 0) || $('it-preco').value.trim() === '') return erro('Informe o preço de venda, por exemplo 50,00.');
  if (!(custo >= 0)) return erro('Confira o custo: use números, por exemplo 20,00.');
  const est = $('it-estoque').value.trim();
  if (est !== '' && !(Number(est) >= 0)) return erro('O estoque precisa ser um número inteiro, 0 ou mais.');
  const b = $('it-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try {
    await api('itSalvar', { id: itemAtual ? itemAtual.id : '', nome, categoria: $('it-cat').value.trim(), preco, custo,
      estoque: est === '' ? null : Number(est), minimo: Number($('it-min').value) || 0, ativo: $('it-ativo').value === 'sim' });
    $('dlg-item').close(); await carregarItens();
  } catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar item'; }
});
