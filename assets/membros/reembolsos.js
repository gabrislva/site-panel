// Reembolsos: pedir, corrigir, acompanhar, aprovar e exportar.

/* ---------- Pedir reembolso ---------- */
function preencher(sel, itens) {
  sel.innerHTML = ''; const v = el('option', '', 'Selecione…'); v.value = ''; sel.appendChild(v);
  itens.forEach(i => { const o = el('option', '', i); o.value = i; sel.appendChild(o); });
}
// Carrega projetos e categorias uma vez só (chamadas simultâneas esperam a mesma resposta)
function carregarRbConfig() {
  if (!rbCfgCarregada) rbCfgCarregada = (async () => {
    $('rb-data').max = hojeLocal();
    try { const c = await api('rbConfig'); preencher($('rb-projeto'), c.projetos); preencher($('rb-categoria'), c.categorias); }
    catch (e) { rbCfgCarregada = false; $('rb-erro').textContent = e.message; $('rb-erro').hidden = false; }
  })();
  return rbCfgCarregada;
}

$('f-rb').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('rb-erro'), arq = $('rb-arq').files[0];
  const erro = m => { box.textContent = m; box.hidden = false; };
  box.hidden = true;
  if (!$('rb-projeto').value || !$('rb-categoria').value || !$('rb-data').value || !$('rb-desc').value.trim()) return erro('Preencha projeto, categoria, data e descrição.');
  if (!(lerValor($('rb-valor').value) > 0)) return erro('Informe o valor em reais, por exemplo 45,90.');
  if (!arq && !correcao) return erro('Anexe o comprovante da despesa.');
  if (arq && arq.size > 10 * 1048576) return erro('O arquivo tem mais de 10 MB. Envie uma foto menor ou um PDF comprimido.');
  if (!$('rb-pix').value.trim() && !$('rb-banco').value.trim()) return erro('Informe uma chave PIX ou os dados bancários para receber.');
  const b = $('rb-enviar'); b.disabled = true; b.textContent = 'Enviando…';
  try {
    const dados = {
      projeto: $('rb-projeto').value, categoria: $('rb-categoria').value, dataDespesa: $('rb-data').value,
      valor: lerValor($('rb-valor').value), descricao: $('rb-desc').value, pix: $('rb-pix').value, banco: $('rb-banco').value,
      arquivo: arq ? { nome: arq.name, tipo: arq.type || 'application/octet-stream', base64: await API.arquivoParaBase64(arq) } : null
    };
    let protocolo;
    if (correcao) { protocolo = correcao.protocolo; await api('rbReenviar', Object.assign({ protocolo }, dados)); }
    else protocolo = (await api('rbCriar', dados)).protocolo;
    $('rb-ok-txt').textContent = correcao ? 'Pedido corrigido e reenviado para aprovação!' : 'Pedido enviado! Seu protocolo:';
    $('rb-protocolo').textContent = protocolo;
    if (correcao) sairCorrecao();
    $('rb-form-wrap').hidden = true; $('rb-ok').hidden = false;
    if (podeAprovar()) carregarAprovacao(true);
  } catch (err) { if (!err.sessao) erro('O pedido não foi enviado: ' + err.message); }
  finally { b.disabled = false; b.textContent = correcao ? 'Reenviar pedido corrigido' : 'Enviar pedido'; }
});
// Modo correção: o mesmo formulário, preenchido com o pedido devolvido para revisão
function selecionar(sel, v) { if (v && ![...sel.options].some(o => o.value === v)) { const o = el('option', '', v); o.value = v; sel.appendChild(o); } sel.value = v || ''; }
async function abrirCorrecao(p) {
  correcao = p; manterCorrecao = true;
  $('rb-ok').hidden = true; $('rb-form-wrap').hidden = false; $('rb-erro').hidden = true;
  $('rb-titulo').textContent = 'Corrigir pedido ' + p.protocolo;
  $('rb-sub').textContent = 'Ajuste o que foi pedido e reenvie. O pedido volta para aprovação do financeiro.';
  $('rb-revisao').textContent = 'O que corrigir: ' + (p.comentario || '—'); $('rb-revisao').hidden = false;
  $('rb-arq-rot').textContent = 'Novo comprovante (opcional: deixe em branco para manter o atual)';
  $('rb-enviar').textContent = 'Reenviar pedido corrigido'; $('rb-cancelar').hidden = false;
  location.hash = 'novo';
  await carregarRbConfig();
  selecionar($('rb-projeto'), p.projeto); selecionar($('rb-categoria'), p.categoria);
  $('rb-data').value = String(p.dataDespesa || '').slice(0, 10);
  $('rb-valor').value = String(p.valor.toFixed(2)).replace('.', ',');
  $('rb-desc').value = p.descricao || ''; $('rb-pix').value = p.pix || ''; $('rb-banco').value = p.banco || ''; $('rb-arq').value = '';
}
function sairCorrecao() {
  correcao = null;
  $('rb-titulo').textContent = 'Pedir reembolso';
  $('rb-sub').textContent = 'Preencha os dados da despesa e anexe a nota ou recibo. Seu nome e e-mail já vão junto.';
  $('rb-revisao').hidden = true; $('rb-cancelar').hidden = true;
  $('rb-arq-rot').textContent = 'Comprovante (PDF, JPG ou PNG, até 10 MB)';
  $('rb-enviar').textContent = 'Enviar pedido';
  $('f-rb').reset();
}
$('rb-cancelar').addEventListener('click', () => { sairCorrecao(); location.hash = 'meus'; });

$('rb-novo').addEventListener('click', () => {
  const pix = $('rb-pix').value, banco = $('rb-banco').value;
  $('f-rb').reset(); $('rb-pix').value = pix; $('rb-banco').value = banco;
  $('rb-ok').hidden = true; $('rb-form-wrap').hidden = false;
});

/* ---------- Meus pedidos ---------- */
function pilula(st) { return el('span', 'pilula st-' + String(st).normalize('NFD').replace(/[^\w]/g, ''), st); }
async function carregarMeus() {
  const box = $('meus');
  if (!jaCarregou.meus) { box.innerHTML = ''; box.appendChild(el('p', 'nota', 'Carregando…')); }
  try {
    const r = await api('rbMeus'); jaCarregou.meus = true;
    box.innerHTML = '';
    if (!r.pedidos.length) { box.appendChild(el('div', 'vazio', 'Você ainda não fez nenhum pedido. Use "Pedir reembolso" quando precisar.')); return; }
    r.pedidos.forEach(p => {
      const d = el('article', 'pedido' + (p.status === 'Em revisão' ? ' revisar' : ''));
      const top = el('div', 'pedido-top'); top.append(el('b', '', p.protocolo), pilula(p.status));
      const v = el('span', 'valor', API.dinheiro(p.valor));
      const info = el('span', 'nota', p.categoria + ' · ' + p.projeto + ' · enviado em ' + API.dataBR(p.criadoEm));
      d.append(top, v, el('p', '', p.descricao), info);
      if (p.comentario) d.appendChild(el('div', 'coment', 'Comentário: ' + p.comentario));
      if (p.pagoEm) d.appendChild(el('span', 'nota', 'Pago em ' + API.dataBR(p.pagoEm)));
      if (p.status === 'Em revisão') { const c = el('button', 'btn peq', 'Corrigir e reenviar'); c.type = 'button'; c.style.justifySelf = 'start'; c.addEventListener('click', () => abrirCorrecao(p)); d.appendChild(c); }
      box.appendChild(d);
    });
  } catch (e) { box.innerHTML = ''; if (!e.sessao) box.appendChild(el('div', 'aviso erro', e.message)); }
}

/* ---------- Aprovar ---------- */
async function carregarAprovacao(silencioso) {
  if (!podeAprovar()) return;
  if (!silencioso && !jaCarregou.aprovar) { $('ap-vazio').hidden = false; $('ap-vazio').textContent = 'Carregando pedidos…'; $('ap-linhas').innerHTML = ''; }
  try {
    const r = await api('rbListar'); jaCarregou.aprovar = true;
    pedidos = r.pedidos;
    const meuStatus = ehPres() ? 'Aprovado' : 'Pendente';
    const pend = pedidos.filter(p => p.status === meuStatus).length;
    $('at-pend').textContent = pend ? pend + (ehPres() ? ' pedido(s) aprovado(s) esperando pagamento.' : ' pedido(s) esperando sua aprovação.') : 'Nada esperando você agora.';
    $('ap-dica').textContent = ehPres() ? 'Você é da Presidência: paga, recusa ou pede revisão dos pedidos aprovados pelo financeiro.' : 'Você é do Financeiro: aprove os pedidos pendentes. Depois, a Presidência faz o pagamento.';
    const sel = $('ap-projeto'), v = sel.value;
    const projs = [...new Set(pedidos.map(p => p.projeto).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">Todos os projetos</option>';
    projs.forEach(p => { const o = el('option', '', p); o.value = p; sel.appendChild(o); });
    sel.value = projs.includes(v) ? v : '';
    renderAprovacao();
  } catch (e) { if (!silencioso && !e.sessao) { $('ap-vazio').hidden = false; $('ap-vazio').textContent = 'Não foi possível atualizar: ' + e.message; } }
}
$('ap-atualizar').addEventListener('click', () => carregarAprovacao());
function filtrados(ignorarStatus) {
  const q = $('ap-busca').value.trim().toLowerCase(), pj = $('ap-projeto').value;
  return pedidos.filter(p => (ignorarStatus || !filtroStatus || p.status === filtroStatus) && (!pj || p.projeto === pj) &&
    (!q || [p.protocolo, p.nome, p.email, p.descricao].join(' ').toLowerCase().includes(q)));
}
function renderAprovacao() {
  const res = $('ap-resumo'); res.innerHTML = '';
  const base = filtrados(true);
  [['Pendente', 'Esperando aprovação'], ['Aprovado', 'A pagar'], ['Em revisão', 'Em revisão'], ['Pago', 'Pagos'], ['Recusado', 'Recusados']].forEach(([st, rot]) => {
    const it = base.filter(p => p.status === st);
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(filtroStatus === st));
    b.append(el('span', 'rot', rot), el('span', 'qtd', it.length), el('span', 'soma', API.dinheiro(it.reduce((a, p) => a + p.valor, 0))));
    b.addEventListener('click', () => { filtroStatus = filtroStatus === st ? '' : st; renderAprovacao(); });
    res.appendChild(b);
  });
  const tb = $('ap-linhas'); tb.innerHTML = '';
  const lista = filtrados(false);
  lista.forEach(p => {
    const tr = el('tr'); tr.tabIndex = 0;
    const td = (t, c) => { const d = el('td', c, t); tr.appendChild(d); return d; };
    td(p.protocolo, 'mono'); const n = td(p.nome); n.appendChild(el('div', 'nota', p.email));
    td(p.projeto); td(p.categoria); td(API.dataBR(p.dataDespesa)); td(API.dinheiro(p.valor), 'num');
    const s = el('td'); s.appendChild(pilula(p.status)); tr.appendChild(s);
    tr.addEventListener('click', () => abrirDetalhe(p));
    tr.addEventListener('keydown', e => { if (e.key === 'Enter') abrirDetalhe(p); });
    tb.appendChild(tr);
  });
  $('ap-vazio').hidden = lista.length > 0;
  $('ap-vazio').textContent = pedidos.length ? 'Nenhum pedido com esses filtros.' : 'Nenhum pedido ainda.';
}
['ap-busca', 'ap-projeto'].forEach(id => $(id).addEventListener('input', renderAprovacao));

function abrirDetalhe(p) {
  atual = p;
  $('d-titulo').textContent = p.protocolo;
  $('d-status').innerHTML = ''; $('d-status').appendChild(pilula(p.status));
  const dl = $('d-dados'); dl.innerHTML = '';
  const campos = [['Solicitante', p.nome], ['E-mail', p.email], ['Projeto / setor', p.projeto], ['Categoria', p.categoria],
    ['Data da despesa', API.dataBR(p.dataDespesa)], ['Valor', API.dinheiro(p.valor)], ['Descrição', p.descricao],
    ['Chave PIX', p.pix || '—'], ['Dados bancários', p.banco || '—'], ['Comprovante', p.comprovante], ['Enviado em', API.dataBR(p.criadoEm)]];
  if (p.decididoPor) campos.push(['Analisado por', p.decididoPor + ' em ' + API.dataBR(p.decididoEm)]);
  if (p.pagoEm) campos.push(['Pago em', API.dataBR(p.pagoEm)]);
  if (p.comentario) campos.push(['Último comentário', p.comentario]);
  campos.forEach(([k, v]) => {
    const dd = el('dd');
    if (k === 'Comprovante' && /^https:\/\//.test(v)) { const a = el('a', '', 'Abrir comprovante no Drive'); a.href = v; a.target = '_blank'; a.rel = 'noopener'; dd.appendChild(a); }
    else dd.textContent = v;
    dl.append(el('dt', '', k), dd);
  });
  $('d-hist').textContent = p.historico || '—';
  $('d-coment').value = ''; $('d-erro').hidden = true;
  const ac = $('d-acoes'); ac.innerHTML = '';
  const botao = (rot, st, cls) => { const b = el('button', 'btn ' + (cls || ''), rot); b.type = 'button'; b.addEventListener('click', () => mudar(st, b)); ac.appendChild(b); };
  const adm = ehPres(), nota = t => ac.appendChild(el('span', 'nota', t));
  if (p.status === 'Pendente') { botao('Aprovar', 'Aprovado'); if (adm) { botao('Pedir revisão', 'Em revisão', 'sec'); botao('Recusar', 'Recusado', 'sec'); } }
  if (p.status === 'Aprovado') { if (adm) { botao('Marcar como pago', 'Pago'); botao('Pedir revisão', 'Em revisão', 'sec'); botao('Recusar', 'Recusado', 'sec'); } else nota('Aprovado. Agora a Presidência faz o pagamento.'); }
  if (p.status === 'Em revisão') { if (adm) botao('Voltar para pendente', 'Pendente', 'sec'); nota('Aguardando o membro corrigir e reenviar.'); }
  if (p.status === 'Recusado') { if (adm) botao('Reabrir pedido', 'Pendente', 'sec'); else nota('Pedido recusado.'); }
  if (p.status === 'Pago') nota('Pedido concluído.');
  $('d-bloco-coment').hidden = !ac.querySelector('button');
  $('d-coment').placeholder = adm ? 'Obrigatório ao recusar ou pedir revisão. Ex.: comprovante ilegível, envie uma foto mais nítida.' : 'Opcional.';
  $('detalhe').showModal();
}
$('d-fechar').addEventListener('click', () => $('detalhe').close());
$('detalhe').addEventListener('click', e => { if (e.target === $('detalhe')) $('detalhe').close(); });
async function mudar(status, btn) {
  const coment = $('d-coment').value.trim(), box = $('d-erro');
  if ((status === 'Recusado' || status === 'Em revisão') && !coment) {
    box.textContent = status === 'Recusado' ? 'Escreva o motivo da recusa no comentário. O solicitante recebe essa mensagem.' : 'Escreva no comentário o que o membro precisa corrigir. Ele recebe essa mensagem.';
    box.hidden = false; $('d-coment').focus(); return;
  }
  $('d-acoes').querySelectorAll('button').forEach(b => b.disabled = true);
  const t = btn.textContent; btn.textContent = 'Salvando…'; box.hidden = true;
  try { await api('rbAtualizar', { protocolo: atual.protocolo, status, comentario: coment }); $('detalhe').close(); await carregarAprovacao(); }
  catch (err) { box.textContent = err.message; box.hidden = false; $('d-acoes').querySelectorAll('button').forEach(b => b.disabled = false); btn.textContent = t; }
}
$('ap-csv').addEventListener('click', () => {
  const cols = [['protocolo', 'Protocolo'], ['criadoEm', 'Enviado em'], ['nome', 'Nome'], ['email', 'E-mail'], ['projeto', 'Projeto'], ['categoria', 'Categoria'],
    ['dataDespesa', 'Data da despesa'], ['valor', 'Valor'], ['descricao', 'Descrição'], ['status', 'Status'], ['decididoPor', 'Analisado por'],
    ['decididoEm', 'Analisado em'], ['pagoEm', 'Pago em'], ['comentario', 'Comentário'], ['comprovante', 'Comprovante']];
  const esc = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const linhas = [cols.map(c => esc(c[1])).join(';')].concat(filtrados(false).map(p => cols.map(([k]) => k === 'valor' ? esc(p.valor.toFixed(2).replace('.', ',')) : esc(p[k])).join(';')));
  const url = URL.createObjectURL(new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = el('a'); a.href = url; a.download = 'reembolsos-' + hojeLocal() + '.csv';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
});
