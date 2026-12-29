// Início: panorama financeiro, presença e rankings.

/* ---------- Dashboard financeiro (todos) ---------- */
const R$ = v => API.dinheiro(v);
const MESES_C = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const nomeMes = m => { const [a, b] = String(m).split('-'); return MESES_C[Number(b) - 1] + (a ? '/' + a.slice(2) : ''); };
function kpiDash(rot, valor, linhas, cls) {
  const d = el('div', 'dkpi ' + (cls || ''));
  d.append(el('span', 'rot', rot), el('span', 'val', valor));
  (linhas || []).forEach(t => d.appendChild(el('span', 'sub', t)));
  return d;
}
let dashPronto = null; // números que já vieram junto com o login
async function carregarDash() {
  $('dash-erro').hidden = true;
  try {
    const d = dashPronto || await api('dash'); dashPronto = null;
    ranking = d.ranking; presenca = d.presenca; renderRanking(); renderMinhasPresencas();
    $('dash').hidden = !d.financeiro;
    if (!d.financeiro) return;
    const [ano, mes] = d.mes.split('-');
    $('dash-mes').textContent = 'Mês atual: ' + MESES_C[Number(mes) - 1] + '/' + ano;
    const k = $('dash-kpis'); k.innerHTML = '';
    k.append(
      kpiDash('Lucro previsto com vendas', R$(d.lucroPrevisto), [R$(d.vendasMes.lucro) + ' já vendido este mês', '+ ' + R$(d.estoque.lucroPotencial) + ' se vender o estoque todo'], 'destaque'),
      kpiDash('Previsão de despesas', R$(d.despesas.total), [
        R$(d.despesas.reembolsos) + ' em reembolsos a pagar (' + d.despesas.reembolsosQtd + ')',
        R$(d.despesas.compras) + ' em compras previstas (' + d.despesas.comprasQtd + ')'], 'despesa'),
      kpiDash('Saldo previsto', R$(d.saldoPrevisto), ['lucro previsto − despesas previstas', 'estimativa: não é o dinheiro em caixa'], d.saldoPrevisto >= 0 ? 'positivo' : 'negativo'),
      kpiDash('Vendas do mês', R$(d.vendasMes.faturamento), [d.vendasMes.qtd + (d.vendasMes.qtd === 1 ? ' venda registrada' : ' vendas registradas')])
    );
    if (d.caixa) k.prepend(kpiDash('Dinheiro em caixa', R$(d.caixa.saldo), ['+ ' + R$(d.caixa.entradas) + ' e − ' + R$(d.caixa.saidas) + ' este mês'], d.caixa.saldo >= 0 ? 'positivo caixa' : 'negativo caixa'));
    if (!d.despesas.reembolsoLigado) k.appendChild(el('p', 'nota inteiro-dash', 'Os reembolsos não entraram na conta: rode a função configurar no Apps Script para criar a aba Reembolsos.'));
  } catch (e) { if (!e.sessao) { $('dash-erro').textContent = 'Não foi possível carregar os números do Início: ' + e.message; $('dash-erro').hidden = false; } }
}

/* ---------- Gamificação compacta: vendas do mês e presença ---------- */
let ranking = null, presenca = null;
function renderMinhasPresencas() {
  const box = $('minhas-presencas'); if (!presenca) return;
  const e = presenca.eu, total = e.presencas + e.faltas + e.justificadas;
  box.hidden = false; box.innerHTML = ''; box.className = 'minhas-presencas' + (e.faltas >= 3 ? ' alerta' : '');
  box.appendChild(el('b', '', 'Sua presença nos eventos internos'));
  const chips = el('div', 'mp-chips');
  [['Presenças', e.presencas, 'ok'], ['Faltas', e.faltas, 'falta'], ['Justificadas', e.justificadas, 'just']]
    .forEach(([r, v, c]) => { const d = el('span', 'mp ' + c); d.append(el('b', '', String(v)), document.createTextNode(' ' + (v === 1 ? r.slice(0, -1) : r).toLowerCase())); chips.appendChild(d); });
  box.appendChild(chips);
  box.appendChild(el('span', 'nota', !total ? 'Nenhum evento registrado para você ainda.'
    : e.faltas === 0 ? 'Nenhuma falta. Continue assim!' : e.faltas >= 3 ? 'Atenção: você já tem ' + e.faltas + ' faltas. Se não puder ir, avise a Gestão de Pessoas para justificar.' : 'Se não puder ir a um evento, avise a Gestão de Pessoas para justificar.'));
}
function renderRanking() {
  if (!ranking || !presenca) return;
  // meta da equipe (vendas)
  const meta = $('rk-meta'); meta.hidden = !(ranking.meta > 0); meta.innerHTML = '';
  if (!meta.hidden) {
    const pct = Math.min(100, ranking.totalMes / ranking.meta * 100);
    const t = el('div', 'rk-meta-txt'); t.append(el('span', '', 'Meta: ' + R$(ranking.totalMes) + ' de ' + R$(ranking.meta)), el('b', '', Math.round(pct) + '%'));
    const tr = el('div', 'rk-trilho'); const f = el('div', 'rk-fill' + (pct >= 100 ? ' batida' : '')); f.style.width = pct + '%'; tr.appendChild(f);
    meta.append(t, tr);
  }
  lista_(ranking.mes || [], 'vendas', g => R$(g.faturamento), g => g.vendas + (g.vendas === 1 ? ' venda' : ' vendas'),
    eu => eu.pos === 1 ? 'Você está em 1º lugar!' : 'Você está em ' + eu.pos + 'º lugar · faltam ' + R$((ranking.mes[eu.pos - 2].faturamento - eu.faturamento) + 0.01) + ' para subir',
    'Você ainda não vendeu este mês.', 'Nenhuma venda este mês ainda.');
  lista_(presenca.ranking || [], 'presenca', g => g.presencas + (g.presencas === 1 ? ' presença' : ' presenças'), g => g.taxa + '% de presença',
    eu => eu.pos === 1 ? 'Você está em 1º lugar!' : 'Você está em ' + eu.pos + 'º lugar',
    'Você ainda não tem presença registrada.', 'Nenhuma presença registrada ainda.');
}
function lista_(lista, qual, valor, detalhe, textoEu, semEu, vazio) {
  const eu = lista.find(x => x.voce), voce = $('rk-voce-' + qual);
  voce.classList.toggle('lider', !!(eu && eu.pos === 1));
  voce.textContent = eu ? textoEu(eu) : semEu;
  const ol = $('rk-lista-' + qual); ol.innerHTML = '';
  const mostrar = lista.slice(0, 5); if (eu && eu.pos > 5) mostrar.push(eu);
  if (!lista.length) ol.appendChild(el('li', 'vazio-li', vazio));
  mostrar.forEach(g => {
    const li = el('li', (g.voce ? 'eu ' : '') + (g.pos <= 3 ? 'top' + g.pos : ''));
    const esq = el('div', 'pessoa'); esq.append(el('span', 'rk-pos', g.pos + 'º'), avatar(g.nome, g.foto, 'sm'));
    const nm = el('div', 'rk-nome'); nm.append(el('b', '', g.nome.split(' ').slice(0, 2).join(' ') + (g.voce ? ' (você)' : '')), el('span', 'nota', detalhe(g)));
    esq.appendChild(nm);
    li.append(esq, el('b', 'rk-val', valor(g))); ol.appendChild(li);
  });
}
