// Quadro de atividades: três colunas de status, cartões por área e designação de pessoas.

const ATV_STATUS = ['Pendente', 'Em andamento', 'Concluída'], ATV_CONCLUIDAS = 10;
let quadro = null, atvAberta = null, atvTodasConcluidas = false, atvMarcadas = new Set();

function avisoAtv(tipo, t) { const a = $('at-aviso'); a.className = 'aviso ' + tipo; a.textContent = t; a.hidden = !t; }

async function carregarAtividades() {
  const q = $('at-quadro');
  if (!quadro) { q.innerHTML = ''; q.appendChild(el('p', 'nota', 'Carregando…')); }
  try {
    quadro = await api('atvListar');
    const f = $('at-area'), antes = f.value; f.innerHTML = '';
    const opc = (v, t) => { const o = el('option', '', t); o.value = v; f.appendChild(o); };
    opc('', ehPres() ? 'Todas as áreas' : 'Todas as atividades'); opc('minhas', 'Designadas para mim');
    if (quadro.podeCriar) quadro.areas.filter(a => ehPres() || quadro.atividades.some(x => x.area === a)).forEach(a => opc(a, a));
    f.value = [...f.options].some(o => o.value === antes) ? antes : '';
    $('at-novo').hidden = !quadro.podeCriar;
    $('at-dica').textContent = ehPres() ? 'Crie atividades para qualquer área ou pessoa. Arraste o cartão ou mude o status nele.'
      : quadro.podeCriar ? 'Aqui estão as atividades da área ' + quadro.area + ' e as que você criou. Você pode criar para qualquer área ou pessoa.'
      : quadro.area ? 'Atividades da área ' + quadro.area + ' e as designadas para você. Mude o status conforme avançar.'
      : 'Você ainda não tem uma área no cadastro: aqui aparecem só as atividades designadas para você. Peça a área à Gestão de Pessoas.';
    renderQuadro();
  } catch (e) { if (!e.sessao) { if (!quadro) q.innerHTML = ''; avisoAtv('erro', servidorAntigo ? AVISO_SERVIDOR : e.message); } }
}

function atvFiltradas() {
  const area = $('at-area').value, q = $('at-busca').value.trim().toLowerCase();
  return quadro.atividades.filter(a =>
    (!area || (area === 'minhas' ? a.minha : a.area === area || (!a.area && a.responsaveis.some(r => r.area === area)))) &&
    (!q || [a.nome, a.descricao, a.area, a.id].concat(a.responsaveis.map(r => r.nome)).join(' ').toLowerCase().includes(q)));
}

function renderQuadro() {
  const box = $('at-quadro'), lista = atvFiltradas(); box.innerHTML = '';
  ATV_STATUS.forEach(st => {
    const col = el('section', 'coluna-atv'); col.setAttribute('aria-label', st);
    const itens = lista.filter(a => a.status === st)
      .sort(st === 'Concluída' ? (a, c) => c.concluidaEm.localeCompare(a.concluidaEm) : (a, c) => a.prazo.localeCompare(c.prazo));
    const h = el('header'); h.append(el('h3', '', st), el('span', 'nota mono', String(itens.length))); col.appendChild(h);
    if (!itens.length) col.appendChild(el('p', 'nota', 'Nenhuma atividade.'));
    const cortar = st === 'Concluída' && !atvTodasConcluidas && itens.length > ATV_CONCLUIDAS;
    (cortar ? itens.slice(0, ATV_CONCLUIDAS) : itens).forEach(a => col.appendChild(cartaoAtv(a)));
    if (cortar) { const m = el('button', 'linkbtn', 'Ver todas (' + itens.length + ')'); m.type = 'button'; m.addEventListener('click', () => { atvTodasConcluidas = true; renderQuadro(); }); col.appendChild(m); }
    // Soltar um cartão aqui muda o status
    col.addEventListener('dragover', e => { if (atvArrastada) { e.preventDefault(); col.classList.add('alvo'); } });
    col.addEventListener('dragleave', e => { if (!col.contains(e.relatedTarget)) col.classList.remove('alvo'); });
    col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('alvo'); if (atvArrastada) mudarStatusAtv(atvArrastada, st); });
    box.appendChild(col);
  });
}

let atvArrastada = null;
const atvVencida = a => a.status !== 'Concluída' && a.prazo < hojeLocal();
function textoPrazo(a) { return (atvVencida(a) ? 'Atrasada: ' : 'Prazo: ') + API.dataBR(a.prazo); }

function seletorStatus(sel, a) {
  sel.innerHTML = ''; ATV_STATUS.forEach(s => { const o = el('option', '', s); o.value = s; sel.appendChild(o); });
  sel.value = a.status;
}
function cartaoAtv(a) {
  const c = el('article', 'cartao-atv');
  const nome = el('button', 'atv-nome', a.nome); nome.type = 'button'; nome.addEventListener('click', () => abrirAtv(a));
  const info = el('div', 'atv-info');
  info.appendChild(el('span', 'pilula ' + (a.area ? classePapel(a.area) : 'papel-Membro'), a.area || 'Pessoal'));
  info.appendChild(el('span', 'atv-prazo' + (atvVencida(a) ? ' vencido' : ''), textoPrazo(a)));
  c.append(nome, info);
  const gente = el('div', 'atv-pessoas');
  a.responsaveis.slice(0, 3).forEach(r => gente.appendChild(avatar(r.nome, r.foto, 'sm')));
  gente.appendChild(el('span', '', a.responsaveis.length ? a.responsaveis.slice(0, 2).map(r => r.nome.split(' ')[0]).join(', ') + (a.responsaveis.length > 2 ? ' e mais ' + (a.responsaveis.length - 2) : '') : 'Toda a área'));
  c.appendChild(gente);
  if (a.pode.mudar) {
    const s = el('select'); s.setAttribute('aria-label', 'Status de ' + a.nome); seletorStatus(s, a);
    s.addEventListener('change', () => mudarStatusAtv(a, s.value)); c.appendChild(s);
    c.draggable = true;
    c.addEventListener('dragstart', e => { atvArrastada = a; e.dataTransfer.setData('text/plain', a.id); e.dataTransfer.effectAllowed = 'move'; c.classList.add('arrastando'); });
    c.addEventListener('dragend', () => { atvArrastada = null; c.classList.remove('arrastando'); });
  }
  return c;
}

/** Move na tela na hora; se o servidor recusar, volta como estava. */
async function mudarStatusAtv(a, status) {
  if (a.status === status || a.salvando) return;
  const antes = a.status; a.status = status; a.salvando = true; avisoAtv('', ''); renderQuadro();
  try { await api('atvStatus', { id: a.id, status }); a.salvando = false; await carregarAtividades(); return true; }
  catch (e) { a.salvando = false; a.status = antes; renderQuadro(); if (!e.sessao) avisoAtv('erro', 'O status não mudou: ' + e.message); }
}
$('at-atualizar').addEventListener('click', () => { avisoAtv('', ''); carregarAtividades(); });
$('at-area').addEventListener('change', () => quadro && renderQuadro());
$('at-busca').addEventListener('input', () => quadro && renderQuadro());

/* ---------- Detalhe ---------- */
function abrirAtv(a) {
  atvAberta = a;
  $('av-id').textContent = a.id; $('av-titulo').textContent = a.nome;
  $('av-desc').textContent = a.descricao; $('av-desc').hidden = !a.descricao;
  const dl = $('av-dados'); dl.innerHTML = '';
  [['Prazo', API.dataBR(a.prazo) + (atvVencida(a) ? ' (atrasada)' : '')], ['Área', a.area || 'Só para as pessoas designadas'], ['Responsáveis', a.responsaveis.map(r => r.nome).join(', ') || 'Toda a área'],
    ['Criada por', a.por + ' em ' + API.dataBR(a.criadaEm)]].concat(a.status === 'Concluída' && a.concluidaEm ? [['Concluída em', API.dataBR(a.concluidaEm)]] : [])
    .forEach(([k, v]) => dl.append(el('dt', '', k), el('dd', '', v)));
  seletorStatus($('av-status'), a); $('av-status').disabled = !a.pode.mudar;
  $('av-hist').textContent = a.historico || '—'; $('av-erro').hidden = true;
  $('av-excluir').hidden = !a.pode.editar; $('av-excluir').disabled = false;
  $('av-editar').hidden = !a.pode.designar; $('av-editar').textContent = a.pode.editar ? 'Editar' : 'Designar pessoas da área';
  $('dlg-atv').showModal();
}
$('av-fechar').addEventListener('click', () => $('dlg-atv').close());
$('av-status').addEventListener('change', () => { $('dlg-atv').close(); mudarStatusAtv(atvAberta, $('av-status').value); });
$('av-excluir').addEventListener('click', () => confirmarEExecutar($('av-excluir'), 'Confirmar exclusão', async () => {
  await api('atvExcluir', { id: atvAberta.id }); $('dlg-atv').close(); avisoAtv('info', 'Atividade excluída.'); await carregarAtividades();
}, $('av-erro'), 'Excluindo…'));
$('av-editar').addEventListener('click', () => { $('dlg-atv').close(); abrirFormAtv(atvAberta); });

/* ---------- Criar, editar e designar ---------- */
function opcaoAtv(tipo, valor, titulo, sub, marcada, aoMudar) {
  const l = el('label', 'check'), i = el('input'); i.type = 'checkbox'; i.value = valor; i.name = tipo; i.checked = marcada;
  if (aoMudar) i.addEventListener('change', () => aoMudar(i.checked));
  const t = el('span', '', titulo); if (sub) t.appendChild(el('small', '', sub));
  l.append(i, t); return l;
}
function abrirFormAtv(a) {
  atvAberta = a || null;
  const soDesignar = !!a && !a.pode.editar;
  $('f-atv').reset(); $('af-erro').hidden = true;
  $('af-titulo').textContent = !a ? 'Nova atividade' : soDesignar ? 'Designar pessoas: ' + a.nome : 'Editar atividade';
  $('af-campos').hidden = soDesignar; $('af-bloco-areas').hidden = !!a;
  $('af-nome').value = a ? a.nome : ''; $('af-desc').value = a ? a.descricao : ''; $('af-prazo').value = a ? a.prazo : ''; $('af-prazo').min = a ? '' : hojeLocal();
  $('af-pessoas-rot').textContent = a && !a.area ? 'Pessoas responsáveis' : 'Pessoas responsáveis (opcional)';
  $('af-pessoas-dica').textContent = soDesignar ? 'Escolha quem da área ' + a.area + ' cuida desta atividade.'
    : a ? 'Quem for incluído agora recebe um e-mail.' : 'Quem não é das áreas escolhidas recebe um cartão à parte.';
  const ar = $('af-areas'); ar.innerHTML = ''; quadro.areas.forEach(x => ar.appendChild(opcaoAtv('af-area', x, x, '', false)));
  atvMarcadas = new Set(a ? a.responsaveis.map(r => r.id) : []);
  renderPessoasAtv();
  $('af-salvar').textContent = a ? 'Salvar' : 'Criar atividade';
  $('dlg-atv-form').showModal(); if (!soDesignar) $('af-nome').focus();
}
function renderPessoasAtv() {
  const box = $('af-pessoas'), q = $('af-busca').value.trim().toLowerCase(), a = atvAberta; box.innerHTML = '';
  const soArea = a && !a.pode.editar ? a.area : '';
  const lista = quadro.pessoas.filter(p => (!soArea || p.area === soArea) && (!q || (p.nome + ' ' + p.papel + ' ' + p.area).toLowerCase().includes(q)));
  lista.forEach(p => box.appendChild(opcaoAtv('af-pessoa', p.id, p.nome, p.papel === 'Membro' ? p.area || 'Sem área' : p.papel, atvMarcadas.has(p.id), v => { v ? atvMarcadas.add(p.id) : atvMarcadas.delete(p.id); })));
  if (!lista.length) box.appendChild(el('p', 'nota', q ? 'Ninguém encontrado.' : 'Nenhuma pessoa cadastrada nesta área.'));
}
$('af-busca').addEventListener('input', renderPessoasAtv);
$('at-novo').addEventListener('click', () => quadro && abrirFormAtv(null));
$('af-fechar').addEventListener('click', () => $('dlg-atv-form').close());
$('f-atv').addEventListener('submit', async e => {
  e.preventDefault();
  const a = atvAberta, box = $('af-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  box.hidden = true;
  const areas = [...document.querySelectorAll('[name="af-area"]:checked')].map(i => i.value), pessoas = [...atvMarcadas];
  if (!a || a.pode.editar) {
    if (!$('af-nome').value.trim()) return erro('Informe o nome da atividade.');
    if (!$('af-prazo').value) return erro('Informe o prazo.');
  }
  if (a ? !a.area && !pessoas.length : !areas.length && !pessoas.length) return erro(a ? 'Escolha pelo menos uma pessoa.' : 'Escolha pelo menos uma área ou pessoa.');
  const b = $('af-salvar'), rot = b.textContent; b.disabled = true; b.textContent = 'Salvando e avisando…';
  try {
    const r = await api('atvSalvar', { id: a ? a.id : '', nome: $('af-nome').value, descricao: $('af-desc').value, prazo: $('af-prazo').value, areas, pessoas });
    $('dlg-atv-form').close();
    const { total, enviados, erro: motivo } = r.avisos, feito = a ? 'Atividade salva.' : r.ids.length > 1 ? r.ids.length + ' cartões criados.' : 'Atividade criada.';
    if (enviados < total) avisoAtv('erro', feito + ' Só ' + enviados + ' de ' + total + ' avisos por e-mail foram enviados. ' + (motivo || '') + ' Avise as outras pessoas.');
    else avisoAtv('info', feito + (total ? ' E-mails enviados: ' + total + '.' : a ? '' : ' Não havia outras pessoas para avisar por e-mail.'));
    await carregarAtividades();
  } catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = rot; }
});
