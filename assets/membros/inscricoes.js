// Inscrições nas modalidades (Presidência e Diretoria de Esportes).

let inscricoes = null;

async function carregarInscricoes() {
  $('in-erro').hidden = true;
  if (!inscricoes) { $('in-vazio').hidden = false; $('in-vazio').textContent = 'Carregando inscrições…'; }
  try {
    inscricoes = await api('insListar');
    const montar = (sel, todas, lista) => { const antes = sel.value; sel.innerHTML = ''; [['', todas]].concat(lista).forEach(([v, t]) => { const o = el('option', '', t); o.value = v; sel.appendChild(o); }); sel.value = lista.some(x => x[0] === antes) ? antes : ''; };
    const quantas = id => inscricoes.inscricoes.filter(i => i.modId === id && i.status !== 'Desistiu').length;
    // Inclui modalidades já excluídas do site que ainda têm inscritos
    const mods = new Map(inscricoes.modalidades.map(m => [m.id, m.nome])); inscricoes.inscricoes.forEach(i => { if (!mods.has(i.modId)) mods.set(i.modId, i.modalidade); });
    montar($('in-modalidade'), 'Todas as modalidades', [...mods].map(([id, nome]) => [id, nome + ' (' + quantas(id) + ')']));
    montar($('in-status'), 'Todos os status', inscricoes.status.map(s => [s, s]));
    renderInscricoes();
  } catch (e) { erroAoAtualizar(e, !!inscricoes, $('in-vazio'), $('in-erro')); }
}
function inscricoesFiltradas() {
  const m = $('in-modalidade').value, s = $('in-status').value, q = $('in-busca').value.trim().toLowerCase();
  return inscricoes.inscricoes.filter(i => (!m || i.modId === m) && (!s || i.status === s) && (!q || (i.nome + ' ' + i.matricula + ' ' + i.email).toLowerCase().includes(q)));
}
function foneBonito(f) { return f.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3'); }

function renderInscricoes() {
  const lista = inscricoesFiltradas(), tb = $('in-linhas'); tb.innerHTML = '';
  const pessoas = new Set(lista.map(i => i.matricula + i.email)).size;
  $('in-total').textContent = lista.length + (lista.length === 1 ? ' inscrição' : ' inscrições') + ' de ' + pessoas + (pessoas === 1 ? ' pessoa.' : ' pessoas.');
  lista.forEach(i => {
    const tr = el('tr'), td = (t, c) => { const d = el('td', c, t); tr.appendChild(d); return d; };
    td().appendChild(el('b', '', i.nome)); td(i.modalidade);
    const c = td(), w = el('a', '', foneBonito(i.telefone)); w.href = 'https://wa.me/55' + i.telefone; w.target = '_blank'; w.rel = 'noopener'; w.title = 'Abrir no WhatsApp';
    const m = el('a', 'nota', i.email); m.href = 'mailto:' + encodeURIComponent(i.email).replace('%40', '@'); m.style.display = 'block'; c.append(w, m);
    td(i.matricula, 'mono'); td(API.dataBR(i.data));
    const s = el('select'); s.setAttribute('aria-label', 'Status de ' + i.nome); inscricoes.status.forEach(x => { const o = el('option', '', x); o.value = x; s.appendChild(o); }); s.value = i.status;
    s.addEventListener('change', async () => {
      s.disabled = true; $('in-erro').hidden = true;
      try { await api('insStatus', { id: i.id, status: s.value }); i.status = s.value; await carregarInscricoes(); }
      catch (e) { s.value = i.status; s.disabled = false; if (!e.sessao) { $('in-erro').textContent = 'O status não mudou: ' + e.message; $('in-erro').hidden = false; } }
    });
    td().appendChild(s);
    const x = el('button', 'btn-excluir', 'Excluir'); x.type = 'button';
    x.addEventListener('click', () => confirmarEExecutar(x, 'Confirmar', async () => { await api('insExcluir', { id: i.id }); await carregarInscricoes(); }, $('in-erro'), 'Excluindo…'));
    td('', 'acoes-linha').appendChild(x); tb.appendChild(tr);
  });
  $('in-vazio').hidden = lista.length > 0; $('in-vazio').textContent = inscricoes.inscricoes.length ? 'Nenhuma inscrição com este filtro.' : 'Ninguém se inscreveu ainda. Cadastre as modalidades em Site: Esportes.';
}
$('in-atualizar').addEventListener('click', carregarInscricoes);
['in-modalidade', 'in-status', 'in-busca'].forEach(id => $(id).addEventListener('input', () => inscricoes && renderInscricoes()));
$('in-csv').addEventListener('click', () => {
  if (!inscricoes) return;
  // Apóstrofo na frente impede que o Excel leia o texto como fórmula
  const cel = v => '"' + String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""') + '"';
  const linhas = [['Nome', 'Celular', 'E-mail', 'Matrícula', 'Modalidade', 'Status', 'Data']].concat(inscricoesFiltradas().map(i => [i.nome, foneBonito(i.telefone), i.email, i.matricula, i.modalidade, i.status, API.dataBR(i.data)]));
  const a = el('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.map(l => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = 'inscricoes-' + hojeLocal() + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
