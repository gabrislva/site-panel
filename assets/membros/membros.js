// Cadastro de membros (Presidência e Gestão de Pessoas).

/* ---------- Membros (Presidência e Gestão de Pessoas) ---------- */
async function carregarMembros() {
  if (!podeGerir()) return;
  if (!jaCarregou.membros) { $('mb-vazio').hidden = false; $('mb-vazio').textContent = 'Carregando membros…'; }
  try { membros = (await api('mbListar')).membros; jaCarregou.membros = true; renderMembros(); }
  catch (e) { erroAoAtualizar(e, jaCarregou.membros, $('mb-vazio'), $('mb-erro')); }
}
function avisoMembros(tipo, t) { const a = $('mb-aviso'); a.className = 'aviso ' + tipo; a.textContent = t; a.hidden = !t; }
$('mb-atualizar').addEventListener('click', carregarMembros);
$('mb-email').addEventListener('click', async () => {
  const b = $('mb-email'); b.disabled = true; b.textContent = 'Enviando…'; avisoMembros('', '');
  try { const r = await api('emailTeste'); avisoMembros('info', 'Enviamos ' + r.enviados + ' exemplos: ' + (r.enviados > 3 ? 'os modelos para ' + r.para + ' e o do formulário de contato para ' + r.contato : 'para ' + r.para) + '. Se não chegarem em alguns minutos, confira o spam. Restam ' + r.restam + ' envios hoje.'); }
  catch (e) { if (!e.sessao) avisoMembros('erro', e.message); }
  finally { b.disabled = false; b.textContent = 'Testar e-mails'; }
});
$('mb-busca').addEventListener('input', renderMembros);
// A Gestão de Pessoas não mexe em quem é da Presidência
const podeMexer = m => !m.voce && (ehPres() || m.papel !== PRES);

function renderMembros() {
  const q = $('mb-busca').value.trim().toLowerCase(), tb = $('mb-linhas'); tb.innerHTML = '';
  const lista = membros.filter(m => !q || (m.nome + ' ' + m.email + ' ' + m.papel + ' ' + (m.area || '')).toLowerCase().includes(q));
  lista.forEach(m => {
    const tr = el('tr'); tr.tabIndex = 0;
    const n = el('td'); const pessoa = el('div', 'pessoa');
    pessoa.appendChild(avatar(m.nome, m.foto, 'sm'));
    const nm = el('div'); nm.appendChild(el('b', '', m.nome || '—')); if (m.voce) nm.appendChild(el('span', 'nota', ' (você)'));
    pessoa.appendChild(nm); n.appendChild(pessoa); tr.appendChild(n);
    tr.appendChild(el('td', '', m.email));
    const pp = el('td'); pp.appendChild(el('span', 'pilula ' + classePapel(m.papel), m.papel)); tr.appendChild(pp);
    tr.appendChild(el('td', '', m.area || (m.papel === 'Membro' ? 'Sem área' : '—')));
    const at = el('td'); at.appendChild(el('span', 'pilula ' + (m.ativo ? 'st-Aprovado' : 'st-Recusado'), m.ativo ? 'Ativo' : 'Bloqueado')); tr.appendChild(at);
    tr.appendChild(el('td', 'nota', m.ultimoAcesso ? API.dataBR(m.ultimoAcesso) : 'Nunca entrou'));
    const ac = el('td', 'acoes-linha');
    if (podeMexer(m)) {
      const x = el('button', 'btn-excluir', 'Excluir'); x.type = 'button'; x.title = 'Excluir ' + m.nome;
      x.addEventListener('click', ev => { ev.stopPropagation(); excluir(m, x); });
      ac.appendChild(x);
    }
    tr.appendChild(ac);
    tr.addEventListener('click', () => { if (podeMexer(m) || m.voce) abrirMembro(m); });
    tr.addEventListener('keydown', e => { if (e.key === 'Enter' && (podeMexer(m) || m.voce)) abrirMembro(m); });
    if (!podeMexer(m) && !m.voce) tr.classList.add('travada');
    tb.appendChild(tr);
  });
  $('mb-vazio').hidden = lista.length > 0;
  $('mb-vazio').textContent = membros.length ? 'Ninguém encontrado com essa busca.' : 'Nenhum membro cadastrado.';
}

// Excluir pede um segundo clique para confirmar (na linha e no formulário)
function excluir(m, btn) {
  const noDialogo = $('dlg-membro').open;
  return confirmarEExecutar(btn, 'Confirmar exclusão', async () => {
    await api('mbRemover', { email: m.email });
    if (noDialogo) $('dlg-membro').close();
    await carregarMembros();
  }, $(noDialogo ? 'm-erro' : 'mb-erro'), 'Excluindo…');
}

const DICA_PAPEL = {
  'Membro': 'Pede reembolso, registra vendas e move as atividades da área dele.',
  [PRES]: 'Acesso total: paga, recusa, pede revisão e gerencia todos os membros.'
};
const DICA_AREA = {
  'Financeiro': 'aprova reembolsos e cuida de estoque, compras e caixa', 'Gestão de Pessoas': 'gerencia membros e eventos internos',
  'Marketing': 'edita as páginas Início e Sobre nós', 'Comercial': 'edita a página de parcerias', 'Esportes': 'edita as páginas de esportes e cuida das inscrições', 'Eventos': 'edita a página de eventos'
};
// A área acompanha o cargo: fixa na diretoria, escolhida para Membro e vazia na Presidência
function ajustarArea() {
  const papel = $('m-papel').value, area = areaDoCargo(papel), sel = $('m-area');
  $('m-papel-dica').textContent = area ? 'Cria atividades para qualquer área' + (DICA_AREA[area] ? ' e ' + DICA_AREA[area] : '') + '.' : DICA_PAPEL[papel] || '';
  sel.disabled = papel !== 'Membro';
  if (papel !== 'Membro') sel.value = area;
  $('m-area-dica').textContent = papel === PRES ? 'A Presidência não fica em uma área.' : area ? 'Definida pelo cargo.' : 'A pessoa recebe as atividades desta área.';
}
function montarPapeis(atual) {
  const sel = $('m-papel'); sel.innerHTML = '';
  PAPEIS.filter(p => ehPres() || p !== PRES || atual === PRES).forEach(p => { const o = el('option', '', p); o.value = p; sel.appendChild(o); });
  sel.value = atual || 'Membro';
}
$('m-papel').addEventListener('input', ajustarArea);

let fotoNova = null, removerFoto = false;
function mostrarPreviaFoto(nome, foto) {
  const prev = $('m-foto-prev'); prev.innerHTML = ''; prev.appendChild(avatar(nome || $('m-nome').value, foto, 'lg'));
  $('m-foto-rem').hidden = !foto;
}
function abrirMembro(m) {
  membroAtual = m || null; fotoNova = null; removerFoto = false;
  $('m-titulo').textContent = m ? 'Editar membro' : 'Adicionar membro';
  $('m-nome').value = m ? m.nome : ''; $('m-email').value = m ? m.email : '';
  montarPapeis(m ? m.papel : 'Membro');
  $('m-ativo').value = !m || m.ativo ? 'sim' : 'nao';
  preencher($('m-area'), AREAS); $('m-area').options[0].textContent = 'Sem área'; $('m-area').value = m && m.area || ''; ajustarArea();
  $('m-senha').value = ''; $('m-foto').value = '';
  $('m-senha-rot').textContent = m ? 'Nova senha (opcional)' : 'Senha';
  $('m-senha-dica').textContent = m ? 'Deixe em branco para manter a senha atual.' : 'A pessoa pode trocar depois em "Minha conta".';
  $('m-enviar').checked = !m;
  mostrarPreviaFoto(m ? m.nome : '', m ? m.foto : '');
  const rm = $('m-remover'); rm.hidden = !m || !podeMexer(m); rm.textContent = 'Excluir membro'; rm.disabled = false; delete rm.dataset.confirmar; rm.classList.remove('confirmar');
  $('m-papel').disabled = $('m-ativo').disabled = !!(m && m.voce);
  $('m-erro').hidden = true;
  $('dlg-membro').showModal(); $('m-nome').focus();
}
$('m-nome').addEventListener('input', () => { if (!fotoNova && !(membroAtual && membroAtual.foto && !removerFoto)) mostrarPreviaFoto($('m-nome').value, ''); });
$('m-foto').addEventListener('change', async () => {
  const f = $('m-foto').files[0]; if (!f) return;
  try { fotoNova = await reduzirFoto(f); removerFoto = false; mostrarPreviaFoto($('m-nome').value, fotoNova.dataUrl); $('m-erro').hidden = true; }
  catch (err) { $('m-erro').textContent = err.message; $('m-erro').hidden = false; }
});
$('m-foto-rem').addEventListener('click', () => { fotoNova = null; removerFoto = !!(membroAtual && membroAtual.foto); $('m-foto').value = ''; mostrarPreviaFoto($('m-nome').value, ''); });
$('mb-novo').addEventListener('click', () => abrirMembro(null));
$('m-fechar').addEventListener('click', () => $('dlg-membro').close());
$('m-gerar').addEventListener('click', () => {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  for (let i = 0; i < 8; i++) s += abc[Math.floor(Math.random() * abc.length)];
  $('m-senha').value = s; if (!membroAtual) $('m-enviar').checked = true;
});
$('f-membro').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('m-erro'), erro = t => { box.textContent = t; box.hidden = false; };
  box.hidden = true;
  const nome = $('m-nome').value.trim(), email = $('m-email').value.trim(), senha = $('m-senha').value;
  if (servidorAntigo) return erro(AVISO_SERVIDOR);
  if (!nome) return erro('Informe o nome.');
  if (!$('m-email').checkValidity() || !email) return erro('Confira o e-mail: ele parece incompleto.');
  if (!membroAtual && !senha) return erro('Defina uma senha (ou clique em "Gerar senha").');
  if (senha && senha.length < 6) return erro('A senha precisa ter pelo menos 6 caracteres.');
  if ($('m-enviar').checked && !senha) return erro('Para enviar o e-mail com o acesso, defina uma nova senha.');
  const b = $('m-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try {
    const r = await api('mbSalvar', { original: membroAtual ? membroAtual.email : '', nome, email, senha,
      papel: $('m-papel').value, area: $('m-area').value, ativo: $('m-ativo').value === 'sim', enviarEmail: $('m-enviar').checked,
      foto: fotoNova ? { tipo: fotoNova.tipo, base64: fotoNova.base64 } : null, removerFoto });
    if (membroAtual && membroAtual.voce) await atualizarMeuPerfil();
    $('dlg-membro').close();
    if (r.email) avisoMembros(r.email.enviados ? 'info' : 'erro', r.email.enviados ? 'Cadastro salvo e e-mail enviado para ' + email + '.' : 'O cadastro foi salvo, mas o e-mail não foi enviado. ' + r.email.erro);
    else avisoMembros('', '');
    await carregarMembros();
  } catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar'; }
});
$('m-remover').addEventListener('click', () => excluir(membroAtual, $('m-remover')));
