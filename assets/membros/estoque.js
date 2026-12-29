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
const ehProduto = i => !i.tipo || i.tipo === 'Produto';
const disponivel = i => i.estoque === null ? Infinity : i.estoque; // null = sem limite (associação)
const textoEstoque = i => i.estoque === null ? 'sem limite' : i.estoque > 0 ? i.estoque + (i.tipo === 'Kit' ? ' kits possíveis' : ' em estoque') : i.tipo === 'Kit' ? 'faltam produtos' : 'sem estoque';
const textoKit = i => (i.componentes || []).map(c => (c.qtd > 1 ? c.qtd + ' × ' : '') + c.nome).join(' + ');
function preencherSelectsItens() {
  const sv = $('vd-item'), vVal = sv.value; sv.innerHTML = '';
  const ativos = itens.filter(i => i.ativo);
  const op0 = el('option', '', ativos.length ? 'Escolha o item…' : 'Nenhum item cadastrado ainda'); op0.value = ''; sv.appendChild(op0);
  [['Kits', i => i.tipo === 'Kit'], ['Produtos', ehProduto], ['Associações', i => i.tipo === 'Associação']].forEach(([rot, eh]) => {
    const g = el('optgroup'); g.label = rot;
    ativos.filter(eh).forEach(i => { const o = el('option', '', i.nome + ' · ' + R$(i.preco) + ' · ' + textoEstoque(i)); o.value = i.id; o.disabled = disponivel(i) <= 0; g.appendChild(o); });
    if (g.children.length) sv.appendChild(g);
  });
  sv.value = ativos.some(i => i.id === vVal) ? vVal : '';
  const pg = $('vd-pag'); if (!pg.options.length) formasPag.forEach(f => { const o = el('option', '', f); o.value = f; pg.appendChild(o); });
  const sc = $('cp-item'), cVal = sc.value; sc.innerHTML = '';
  const oc = el('option', '', itens.some(ehProduto) ? 'Escolha o item…' : 'Cadastre o item no Estoque primeiro'); oc.value = ''; sc.appendChild(oc);
  itens.filter(ehProduto).forEach(i => { const o = el('option', '', i.nome + (i.ativo ? '' : ' (desativado)') + ' · ' + i.estoque + ' em estoque'); o.value = i.id; sc.appendChild(o); });
  sc.value = itens.some(i => i.id === cVal) ? cVal : '';
  atualizarVenda();
}

/* ---------- Estoque ---------- */
function renderEstoque() {
  if (!podeAprovar()) return;
  const res = $('it-resumo'); res.innerHTML = '';
  const todos = itens.filter(i => i.ativo), ativos = todos.filter(ehProduto), baixos = ativos.filter(i => i.estoque <= i.minimo);
  [['Itens à venda', todos.length, ''], ['Unidades em estoque', ativos.reduce((a, i) => a + i.estoque, 0), ''],
   ['Valor de venda do estoque', R$(ativos.reduce((a, i) => a + i.estoque * i.preco, 0)), ''], ['Precisam repor', baixos.length, baixos.length ? 'alerta' : '']]
    .forEach(([r, v, c]) => { const d = el('div', 'mini ' + c); d.append(el('span', 'rot', r), el('span', 'qtd', String(v))); res.appendChild(d); });
  const q = $('it-busca').value.trim().toLowerCase(), tb = $('it-linhas'); tb.innerHTML = '';
  const lista = itens.filter(i => !q || (i.nome + ' ' + i.categoria + ' ' + (i.tipo || '')).toLowerCase().includes(q));
  lista.forEach(i => {
    const tr = el('tr', i.ativo ? '' : 'cancelada'); tr.tabIndex = 0;
    const td = (t, c) => { const d = el('td', c, t); tr.appendChild(d); return d; };
    const n = td(''); n.appendChild(el('b', '', i.nome)); n.appendChild(el('div', 'nota mono', i.id + (ehProduto(i) ? '' : ' · ' + i.tipo))); if (i.tipo === 'Kit') n.appendChild(el('div', 'nota', textoKit(i)));
    td(i.categoria || '—'); td(R$(i.preco), 'num'); td(R$(i.custo), 'num');
    const m = td(R$(i.preco - i.custo), 'num'); if (i.preco - i.custo < 0) m.classList.add('neg');
    td(i.estoque === null ? '—' : String(i.estoque), 'num');
    const st = el('td');
    st.appendChild(!i.ativo ? el('span', 'pilula papel-Membro', 'Desativado') : ehProduto(i) && i.estoque <= i.minimo ? el('span', 'pilula st-Recusado', 'Repor') : disponivel(i) <= 0 ? el('span', 'pilula st-Recusado', 'Faltam produtos') : el('span', 'pilula st-Aprovado', 'OK'));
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
/* Composição do kit: uma linha por item, com quantidade */
let kitLinhas = [];
const tipoNoForm = () => $('it-tipo').value;
function renderKit() {
  const box = $('it-kit-linhas'); box.innerHTML = '';
  const opcoes = itens.filter(i => i.tipo !== 'Kit' && (i.ativo || kitLinhas.some(l => l.id === i.id)));
  kitLinhas.forEach((l, n) => {
    const d = el('div', 'kit-linha'), s = el('select'), q = el('input'), x = el('button', 'btn-excluir', 'Tirar');
    s.setAttribute('aria-label', 'Item ' + (n + 1) + ' do kit'); const v = el('option', '', 'Escolha o item…'); v.value = ''; s.appendChild(v);
    opcoes.forEach(i => { const o = el('option', '', i.nome + ' · ' + R$(i.preco)); o.value = i.id; s.appendChild(o); }); s.value = l.id;
    s.addEventListener('change', () => { l.id = s.value; margemItem(); });
    q.type = 'number'; q.min = '1'; q.max = '99'; q.step = '1'; q.inputMode = 'numeric'; q.value = l.qtd; q.setAttribute('aria-label', 'Quantidade do item ' + (n + 1));
    q.addEventListener('input', () => { l.qtd = Math.floor(Number(q.value) || 0); margemItem(); });
    x.type = 'button'; x.addEventListener('click', () => { kitLinhas.splice(n, 1); renderKit(); });
    d.append(s, q, x); box.appendChild(d);
  });
  margemItem();
}
$('it-kit-mais').addEventListener('click', () => { kitLinhas.push({ id: '', qtd: 1 }); renderKit(); const s = $('it-kit-linhas').querySelectorAll('select'); s[s.length - 1].focus(); });
function mudarTipoItem() {
  const t = tipoNoForm(), kit = t === 'Kit', assoc = t === 'Associação';
  $('it-kit').hidden = !kit; $('it-campo-custo').hidden = kit; $('it-campo-estoque').hidden = $('it-campo-min').hidden = kit || assoc;
  $('it-tipo-dica').textContent = kit ? 'Junta itens por um preço menor. O estoque sai dos produtos do kit.' : assoc ? 'Não tem estoque: pode ser vendida sem limite.' : 'Tem estoque próprio, que baixa a cada venda.';
  $('it-nome').placeholder = kit ? 'Ex.: Kit calouro' : assoc ? 'Ex.: Associação atleta 2027' : 'Ex.: Camiseta oficial 2026';
  $('it-custo-dica').textContent = assoc ? 'Quanto custa para a atlética, se houver. Pode ficar em branco.' : 'Quanto a instituição paga por unidade.';
  if (kit && !kitLinhas.length) { kitLinhas = [{ id: '', qtd: 1 }, { id: '', qtd: 1 }]; renderKit(); }
  margemItem();
}
$('it-tipo').addEventListener('change', mudarTipoItem);
function margemItem() {
  const preco = lerValor($('it-preco').value) || 0; let custo = lerValor($('it-custo').value) || 0;
  if (tipoNoForm() === 'Kit') {
    const partes = kitLinhas.map(l => ({ i: itens.find(x => x.id === l.id), q: l.qtd })).filter(p => p.i);
    custo = partes.reduce((a, p) => a + (p.i.custo || 0) * p.q, 0);
    const separado = partes.reduce((a, p) => a + p.i.preco * p.q, 0), dif = separado - preco, d = $('it-kit-conta');
    d.className = 'nota' + (preco && separado && dif <= 0 ? ' neg' : '');
    d.textContent = !separado ? 'Escolha os itens para ver quanto custariam separados.' : 'Separados: ' + R$(separado) + '.' + (!preco ? '' : dif > 0 ? ' Quem leva o kit economiza ' + R$(dif) + '.' : ' O kit não está mais barato que os itens separados.');
  }
  $('it-margem').textContent = R$(preco - custo);
}
['it-preco', 'it-custo'].forEach(id => $(id).addEventListener('input', margemItem));
function abrirItem(i) {
  itemAtual = i || null;
  $('it-titulo').textContent = i ? 'Editar item' : 'Novo item';
  $('it-tipo').value = i && i.tipo || 'Produto'; $('it-tipo').disabled = !!i;
  kitLinhas = i && i.componentes ? i.componentes.map(c => ({ id: c.id, qtd: c.qtd })) : [];
  $('it-nome').value = i ? i.nome : ''; $('it-cat').value = i ? i.categoria : '';
  $('it-preco').value = i ? moeda(i.preco) : ''; $('it-custo').value = i ? moeda(i.custo) : '';
  $('it-estoque').value = i ? '' : '0'; $('it-estoque').placeholder = i ? String(i.estoque) : '0';
  $('it-estoque-rot').textContent = i ? 'Corrigir estoque' : 'Estoque inicial';
  $('it-estoque-dica').textContent = i ? 'Hoje: ' + i.estoque + '. Só preencha para corrigir uma contagem. Entradas normais vêm de Compras.' : 'Quantas unidades vocês já têm.';
  $('it-min').value = i ? i.minimo : 0; $('it-ativo').value = !i || i.ativo ? 'sim' : 'nao';
  $('it-erro').hidden = true; renderKit(); mudarTipoItem();
  $('dlg-item').showModal(); $('it-nome').focus();
}
$('it-novo').addEventListener('click', () => abrirItem(null));
$('it-fechar').addEventListener('click', () => $('dlg-item').close());
$('f-item').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('it-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  box.hidden = true;
  // O Code.gs anterior gravaria um kit como produto comum
  if (tipoNoForm() !== 'Produto' && itens.some(i => i.tipo === undefined)) return erro(AVISO_SERVIDOR);
  const nome = $('it-nome').value.trim(), preco = lerValor($('it-preco').value), custo = lerValor($('it-custo').value || '0');
  if (!nome) return erro('Informe o nome do item.');
  if (!(preco >= 0) || $('it-preco').value.trim() === '') return erro('Informe o preço de venda, por exemplo 50,00.');
  if (!(custo >= 0)) return erro('Confira o custo: use números, por exemplo 20,00.');
  const kit = tipoNoForm() === 'Kit', componentes = kitLinhas.filter(l => l.id);
  if (kit && (componentes.some(l => !(l.qtd > 0)) || componentes.reduce((a, l) => a + l.qtd, 0) < 2)) return erro('Escolha pelo menos dois itens para o kit, com a quantidade de cada um.');
  const est = $('it-estoque').value.trim();
  if (est !== '' && !(Number(est) >= 0)) return erro('O estoque precisa ser um número inteiro, 0 ou mais.');
  const b = $('it-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try {
    await api('itSalvar', { id: itemAtual ? itemAtual.id : '', tipo: tipoNoForm(), componentes: kit ? componentes : [], nome, categoria: $('it-cat').value.trim(), preco, custo,
      estoque: est === '' ? null : Number(est), minimo: Number($('it-min').value) || 0, ativo: $('it-ativo').value === 'sim' });
    $('dlg-item').close(); await carregarItens();
  } catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar item'; }
});
