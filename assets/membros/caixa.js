// Fluxo de caixa (Financeiro e Presidência): saldo real, movimentações do mês e lançamentos manuais.

let caixa = null;

async function carregarCaixa() {
  if (!podeAprovar()) return;
  if (!$('cx-mes').value) $('cx-mes').value = hojeLocal().slice(0, 7);
  const mes = $('cx-mes').value;
  $('cx-erro').hidden = true;
  if (!caixa || caixa.mes !== mes) { $('cx-linhas').innerHTML = ''; $('cx-vazio').hidden = false; $('cx-vazio').textContent = 'Carregando…'; }
  try {
    const r = await api('cxListar', { mes });
    if ($('cx-mes').value !== mes) return; // a pessoa já trocou de mês: vale a resposta mais nova
    caixa = r; renderCaixa();
  } catch (e) { if (!e.sessao) { $('cx-vazio').hidden = true; $('cx-erro').textContent = e.message; $('cx-erro').hidden = false; } }
}

function renderCaixa() {
  const c = caixa, k = $('cx-kpis'); k.innerHTML = '';
  $('cx-sem-inicio').hidden = !!c.inicio.data;
  k.append(
    kpiDash('Em caixa hoje', R$(c.saldoHoje), [c.inicio.data ? 'desde ' + API.dataBR(c.inicio.data) + ', com saldo inicial de ' + R$(c.inicio.saldo) : 'sem saldo inicial definido'], c.saldoHoje >= 0 ? 'positivo' : 'negativo'),
    kpiDash('Contas a pagar', R$(c.aPagar.total), [R$(c.aPagar.reembolsos) + ' em reembolsos', R$(c.aPagar.compras) + ' em compras previstas']),
    kpiDash('Sobra depois das contas', R$(c.aPagar.sobra), ['em caixa hoje − contas a pagar'], c.aPagar.sobra >= 0 ? 'positivo' : 'negativo')
  );
  $('cx-titulo-mes').textContent = 'Movimentações de ' + nomeMes(c.mes);
  const res = $('cx-resumo'); res.innerHTML = '';
  [['Começo do mês', c.saldoInicioMes], ['Entradas', c.entradas], ['Saídas', c.saidas], ['Fim do mês', c.saldoFimMes]]
    .forEach(([r, v]) => { const d = el('div', 'mini'); d.append(el('span', 'rot', r), el('span', 'qtd', R$(v))); res.appendChild(d); });
  const tb = $('cx-linhas'); tb.innerHTML = '';
  c.movimentos.forEach(m => {
    const tr = el('tr'), td = (t, cls) => { const d = el('td', cls, t); tr.appendChild(d); return d; };
    td(API.dataBR(m.data)); td(m.descricao || '—').appendChild(el('div', 'nota mono', m.ref)); td(m.categoria || '—'); td(m.origem);
    td((m.tipo === 'Entrada' ? '+ ' : '− ') + R$(m.valor), 'num ' + (m.tipo === 'Entrada' ? 'entra' : 'neg'));
    const ac = td('', 'acoes-linha');
    if (m.origem === 'Manual') {
      const x = el('button', 'btn-excluir', 'Cancelar'); x.type = 'button'; x.title = 'Cancelar o lançamento ' + m.ref;
      x.addEventListener('click', () => confirmarEExecutar(x, 'Confirmar', async () => { await api('cxCancelar', { id: m.ref }); await carregarCaixa(); }, $('cx-erro')));
      ac.appendChild(x);
    }
    tb.appendChild(tr);
  });
  $('cx-vazio').hidden = c.movimentos.length > 0; $('cx-vazio').textContent = 'Nenhuma movimentação neste mês.';
}
$('cx-atualizar').addEventListener('click', carregarCaixa);
$('cx-mes').addEventListener('change', carregarCaixa);

/* ---------- Lançamento manual ---------- */
function opcoes(sel, lista) { sel.innerHTML = ''; lista.forEach(t => { const o = el('option', '', t); o.value = t; sel.appendChild(o); }); }
const categoriasCaixa = () => opcoes($('cx-cat'), caixa.categorias[$('cx-tipo').value]);
$('cx-tipo').addEventListener('change', categoriasCaixa);
$('cx-novo').addEventListener('click', () => {
  if (!caixa) return;
  $('f-caixa').reset(); categoriasCaixa(); opcoes($('cx-forma'), caixa.formas);
  $('cx-data').value = $('cx-data').max = hojeLocal(); $('cx-data').min = caixa.inicio.data;
  $('cx-form-erro').hidden = true; $('dlg-caixa').showModal();
});
$('cx-fechar').addEventListener('click', () => $('dlg-caixa').close());
$('f-caixa').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('cx-form-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  box.hidden = true;
  const valor = lerValor($('cx-valor').value);
  if (!(valor > 0)) return erro('Informe o valor em reais, por exemplo 1.500,00.');
  if (!$('cx-data').value) return erro('Informe a data.');
  if (!$('cx-desc').value.trim()) return erro('Descreva o lançamento.');
  const b = $('cx-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try {
    await api('cxSalvar', { tipo: $('cx-tipo').value, categoria: $('cx-cat').value, valor, data: $('cx-data').value, descricao: $('cx-desc').value, forma: $('cx-forma').value });
    $('dlg-caixa').close(); $('cx-mes').value = $('cx-data').value.slice(0, 7); await carregarCaixa();
  } catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar lançamento'; }
});

/* ---------- Saldo inicial ---------- */
$('cx-inicio').addEventListener('click', () => {
  if (!caixa) return;
  $('ci-saldo').value = caixa.inicio.data ? moeda(caixa.inicio.saldo) : ''; $('ci-data').value = caixa.inicio.data || hojeLocal(); $('ci-data').max = hojeLocal();
  $('ci-erro').hidden = true; $('dlg-caixa-inicio').showModal();
});
$('ci-fechar').addEventListener('click', () => $('dlg-caixa-inicio').close());
$('f-caixa-inicio').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('ci-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  box.hidden = true;
  // Conta no vermelho: aceita o sinal de menos na frente
  const texto = $('ci-saldo').value.trim(), negativo = /^[-−]/.test(texto), saldo = lerValor(texto.replace(/^[-−]/, ''));
  if (!texto || !(saldo >= 0)) return erro('Informe o saldo em reais, por exemplo 1.500,00.');
  if (!$('ci-data').value) return erro('Informe a data.');
  const b = $('ci-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try { await api('cxInicio', { saldo: negativo ? -saldo : saldo, data: $('ci-data').value }); $('dlg-caixa-inicio').close(); await carregarCaixa(); }
  catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar saldo inicial'; }
});
