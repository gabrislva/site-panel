// Eventos internos e lista de presença.

/* ---------- Eventos internos e chamada (Presidência e Gestão de Pessoas) ---------- */
let eventos = [], eventoAtual = null, chamada = [], chamadaOriginal = {};
async function carregarEventos() {
  if (!podeGerir()) return;
  if (!jaCarregou.eventos) { $('ev-vazio').hidden = false; $('ev-vazio').textContent = 'Carregando eventos…'; }
  try { eventos = (await api('evListar')).eventos; jaCarregou.eventos = true; renderEventos(); }
  catch (e) { erroAoAtualizar(e, jaCarregou.eventos, $('ev-vazio'), $('ev-erro')); }
}
$('ev-atualizar').addEventListener('click', carregarEventos);
function renderEventos() {
  const box = $('ev-lista'); box.innerHTML = '';
  eventos.forEach(ev => {
    const c = el('article', 'evento');
    const dt = el('div', 'ev-data'); const [a, m, d] = ev.data.split('-');
    dt.append(el('b', '', d), el('span', '', MESES_C[Number(m) - 1]), el('small', '', a));
    const info = el('div', 'ev-info');
    info.append(el('h3', '', ev.nome), el('span', 'nota', [ev.local, ev.descricao].filter(Boolean).join(' · ') || 'Sem local definido'));
    const cont = el('div', 'ev-cont');
    [['st-Aprovado', ev.presentes, 'presente', 'presentes'], ['st-Recusado', ev.faltas, 'falta', 'faltas'], ['st-Pendente', ev.justificadas, 'justificada', 'justificadas']]
      .forEach(([k, v, um, varios]) => cont.appendChild(el('span', 'pilula ' + k, v + ' ' + (v === 1 ? um : varios))));
    info.appendChild(cont);
    const ac = el('div', 'ev-acoes');
    const bch = el('button', 'btn peq', 'Lista de presença'); bch.type = 'button'; bch.addEventListener('click', () => abrirChamada(ev));
    const bed = el('button', 'btn sec peq', 'Editar'); bed.type = 'button'; bed.addEventListener('click', () => abrirEvento(ev));
    const bap = el('button', 'btn-excluir', 'Apagar'); bap.type = 'button';
    bap.addEventListener('click', () => confirmarEExecutar(bap, 'Apagar evento e presenças', async () => { await api('evApagar', { id: ev.id }); await carregarEventos(); carregarDash(); }, $('ev-erro')));
    ac.append(bch, bed, bap);
    c.append(dt, info, ac); box.appendChild(c);
  });
  $('ev-vazio').hidden = eventos.length > 0;
  $('ev-vazio').textContent = 'Nenhum evento interno ainda. Clique em "+ Novo evento" para criar o primeiro.';
}
function abrirEvento(ev) {
  eventoAtual = ev || null;
  $('ev-titulo').textContent = ev ? 'Editar evento' : 'Novo evento';
  $('ev-nome').value = ev ? ev.nome : ''; $('ev-data').value = ev ? ev.data : hojeLocal();
  $('ev-local').value = ev ? ev.local : ''; $('ev-desc').value = ev ? ev.descricao : '';
  $('ev-form-erro').hidden = true; $('dlg-evento').showModal(); $('ev-nome').focus();
}
$('ev-novo').addEventListener('click', () => abrirEvento(null));
$('ev-fechar').addEventListener('click', () => $('dlg-evento').close());
$('f-evento').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('ev-form-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  if (!$('ev-nome').value.trim()) return erro('Informe o nome do evento.');
  if (!$('ev-data').value) return erro('Informe a data do evento.');
  const b = $('ev-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try {
    await api('evSalvar', { id: eventoAtual ? eventoAtual.id : '', nome: $('ev-nome').value, data: $('ev-data').value, local: $('ev-local').value, descricao: $('ev-desc').value });
    $('dlg-evento').close(); await carregarEventos();
  } catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar evento'; }
});

// Lista de presença: um botão por situação; clicar de novo na mesma limpa a marcação
const SITS = [['Presente', 'presente'], ['Faltou', 'faltou'], ['Justificou', 'justificou']];
async function abrirChamada(ev) {
  eventoAtual = ev; chamada = []; $('ch-lista').innerHTML = ''; $('ch-erro').hidden = true; $('ch-busca').value = '';
  $('ch-titulo').textContent = ev.nome; $('ch-sub').textContent = API.dataBR(ev.data) + (ev.local ? ' · ' + ev.local : '');
  $('ch-contagem').textContent = 'Carregando membros…';
  $('dlg-chamada').showModal();
  try {
    const r = await api('evPresencas', { id: ev.id });
    chamada = r.membros; chamadaOriginal = {}; chamada.forEach(m => { chamadaOriginal[m.email] = m.situacao; });
    renderChamada();
  } catch (e) { if (!e.sessao) { $('ch-erro').textContent = e.message; $('ch-erro').hidden = false; } }
}
function renderChamada() {
  const q = $('ch-busca').value.trim().toLowerCase(), box = $('ch-lista'); box.innerHTML = '';
  chamada.filter(m => !q || (m.nome + ' ' + m.papel).toLowerCase().includes(q)).forEach(m => {
    const row = el('div', 'ch-linha');
    const p = el('div', 'pessoa'); p.appendChild(avatar(m.nome, m.foto, 'sm'));
    const nm = el('div'); nm.append(el('b', '', m.nome), el('span', 'nota', ' ' + m.papel)); p.appendChild(nm);
    const grupo = el('div', 'ch-sits'); grupo.setAttribute('role', 'group'); grupo.setAttribute('aria-label', 'Situação de ' + m.nome);
    SITS.forEach(([s, c]) => {
      const b = el('button', 'sit ' + c, s); b.type = 'button'; b.setAttribute('aria-pressed', String(m.situacao === s));
      b.addEventListener('click', () => { m.situacao = m.situacao === s ? '' : s; renderChamada(); });
      grupo.appendChild(b);
    });
    row.append(p, grupo); box.appendChild(row);
  });
  const n = s => chamada.filter(m => m.situacao === s).length, sem = chamada.filter(m => !m.situacao).length;
  const pl = (v, um, varios) => v + ' ' + (v === 1 ? um : varios);
  $('ch-contagem').textContent = pl(n('Presente'), 'presente', 'presentes') + ' · ' + pl(n('Faltou'), 'falta', 'faltas') + ' · ' + pl(n('Justificou'), 'justificada', 'justificadas') + ' · ' + sem + ' sem registro';
  const mudou = chamada.filter(m => (chamadaOriginal[m.email] || '') !== (m.situacao || '')).length;
  $('ch-pendente').textContent = mudou ? (mudou === 1 ? '1 alteração não salva' : mudou + ' alterações não salvas') : 'Tudo salvo';
}
$('ch-busca').addEventListener('input', renderChamada);
$('ch-todos').addEventListener('click', () => { chamada.forEach(m => { if (!m.situacao) m.situacao = 'Presente'; }); renderChamada(); });
$('ch-fechar').addEventListener('click', () => $('dlg-chamada').close());
$('ch-salvar').addEventListener('click', async () => {
  const marcacoes = chamada.filter(m => (chamadaOriginal[m.email] || '') !== (m.situacao || '')).map(m => ({ email: m.email, situacao: m.situacao || '' }));
  if (!marcacoes.length) { $('dlg-chamada').close(); return; }
  const b = $('ch-salvar'); b.disabled = true; b.textContent = 'Salvando…'; $('ch-erro').hidden = true;
  try {
    await api('evMarcar', { id: eventoAtual.id, marcacoes });
    $('dlg-chamada').close(); await carregarEventos(); carregarDash();
  } catch (err) { if (!err.sessao) { $('ch-erro').textContent = err.message; $('ch-erro').hidden = false; } }
  finally { b.disabled = false; b.textContent = 'Salvar presenças'; }
});
