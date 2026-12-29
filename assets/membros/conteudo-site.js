// Painel que edita as páginas públicas do site.

/* ---------- Conteúdo do site (Início/Sobre, Eventos, Esportes, Parcerias) ---------- */
const CMS_PAG = {
  inicio: { papeis: [PRES, diretoria('Marketing')], nome: 'Páginas Início e Sobre nós', ver: [['Ver Início', 'index.html'], ['Ver Sobre nós', 'sobre.html']],
    textos: [['inicio.imagem', 'Foto de capa do Início', 'img'], ['inicio.chamada', 'Chamada (texto pequeno acima do título)'], ['inicio.titulo', 'Título do Início'],
      ['inicio.texto', 'Texto de abertura do Início', 'area'], ['inicio.botaoTexto', 'Texto do botão'], ['inicio.botaoLink', 'Link do botão (ex.: sobre.html)'],
      ['sobre.titulo', 'Título do Sobre nós'], ['sobre.texto', 'Texto de abertura do Sobre nós', 'area']],
    colecoes: ['noticias', 'sobre'] },
  eventos: { papeis: [PRES, diretoria('Eventos')], nome: 'Página de eventos', ver: [['Ver página', 'eventos.html']],
    textos: [['eventos.titulo', 'Título'], ['eventos.texto', 'Texto de abertura', 'area']], colecoes: ['agenda'] },
  esportes: { papeis: [PRES, diretoria('Esportes')], nome: 'Páginas de esportes', ver: [['Ver Esportes', 'esportes.html'], ['Ver Modalidades', 'modalidades.html'], ['Ver Campeonatos', 'campeonatos.html']],
    textos: [['esportes.titulo', 'Título de Esportes'], ['esportes.texto', 'Texto de Esportes', 'area'], ['modalidades.titulo', 'Título de Modalidades'], ['modalidades.texto', 'Texto de Modalidades', 'area'],
      ['campeonatos.titulo', 'Título de Campeonatos'], ['campeonatos.texto', 'Texto de Campeonatos', 'area']], colecoes: ['modalidades', 'campeonatos'] },
  parcerias: { papeis: [PRES, diretoria('Comercial')], nome: 'Página de parcerias', ver: [['Ver página', 'parcerias.html']],
    textos: [['parcerias.titulo', 'Título'], ['parcerias.texto', 'Texto de abertura', 'area']], colecoes: ['parcerias'] }
};
// [chave, rótulo, tipo, obrigatório, opções]
const CMS_COL = {
  noticias: { nome: 'Notícias', um: 'notícia', campos: [['titulo', 'Título', 'txt', 1], ['data', 'Data', 'data'], ['resumo', 'Resumo', 'area'], ['imagem', 'Foto', 'img'], ['link', 'Link para saber mais (opcional)', 'url']],
    linha: i => [i.titulo, API.dataBR(i.data)] },
  sobre: { nome: 'Sobre nós: artigos e galeria', um: 'artigo ou foto', campos: [['tipo', 'Tipo', 'sel', 1, ['Artigo', 'Foto']], ['titulo', 'Título (artigo)', 'txt'], ['texto', 'Texto (artigo). Pule uma linha para criar outro parágrafo', 'area'], ['imagem', 'Foto', 'img'], ['legenda', 'Legenda da foto', 'txt'], ['ordem', 'Ordem (1 aparece primeiro)', 'num']],
    linha: i => [i.tipo === 'Foto' ? (i.legenda || 'Foto da galeria') : i.titulo, (i.tipo === 'Foto' ? 'Galeria' : 'Artigo') + (i.ordem ? ' · ordem ' + i.ordem : '')] },
  agenda: { nome: 'Eventos', um: 'evento', campos: [['nome', 'Nome do evento', 'txt', 1], ['data', 'Data', 'data', 1], ['local', 'Local', 'txt'], ['descricao', 'Descrição', 'area'], ['imagem', 'Foto', 'img'], ['link', 'Link de inscrição ou ingressos (opcional)', 'url']],
    linha: i => [i.nome, API.dataBR(i.data) + (i.local ? ' · ' + i.local : '')] },
  modalidades: { nome: 'Modalidades', um: 'modalidade', campos: [['nome', 'Nome da modalidade', 'txt', 1], ['horario', 'Dias e horários (ex.: terças e quintas, 19h)', 'txt'], ['local', 'Local', 'txt'], ['descricao', 'Descrição', 'area'], ['imagem', 'Foto', 'img'], ['inscricoes', 'Inscrições pelo site', 'sel', 1, ['Abertas', 'Fechadas']], ['ordem', 'Ordem (1 aparece primeiro)', 'num']],
    linha: i => [i.nome, ['Inscrições ' + (i.inscricoes === 'Fechadas' ? 'fechadas' : 'abertas'), i.horario, i.local].filter(Boolean).join(' · ')] },
  campeonatos: { nome: 'Campeonatos', um: 'campeonato', campos: [['nome', 'Campeonato', 'txt', 1], ['categoria', 'Categoria (ex.: Futsal masculino)', 'txt'], ['local', 'Local', 'txt'], ['data', 'Começa em', 'data', 1], ['fim', 'Termina em (opcional)', 'data'], ['descricao', 'Detalhes (adversários, placar, destaques)', 'area'], ['resultado', 'Resultado, depois de jogado (ex.: Campeão, 2º lugar)', 'txt'], ['imagem', 'Foto', 'img'], ['link', 'Link (opcional)', 'url']],
    linha: i => [i.nome, [API.dataBR(i.data), i.categoria, i.resultado || ((i.fim || i.data) < hojeLocal() ? 'sem resultado' : 'a jogar')].filter(Boolean).join(' · ')] },
  parcerias: { nome: 'Parcerias', um: 'parceria', campos: [['nome', 'Nome do parceiro', 'txt', 1], ['beneficios', 'Benefícios para os membros', 'area'], ['imagem', 'Logo ou foto', 'img'], ['link', 'Site ou Instagram (opcional)', 'url'], ['ordem', 'Ordem (1 aparece primeiro)', 'num']],
    linha: i => [i.nome, i.beneficios] }
};
const podeSite = pg => perfil && CMS_PAG[pg] && CMS_PAG[pg].papeis.indexOf(perfil.papel) >= 0;
const cmsDados = {};

function reduzirImagem(file, max) {
  return new Promise((ok, falha) => {
    if (!/^image\//.test(file.type)) return falha(new Error('Escolha um arquivo de imagem (JPG, PNG ou WEBP).'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let q = 0.85, dataUrl = c.toDataURL('image/jpeg', q);
      while (dataUrl.length > 3000000 && q > 0.5) { q -= 0.1; dataUrl = c.toDataURL('image/jpeg', q); }
      ok({ tipo: 'image/jpeg', base64: dataUrl.split(',')[1], dataUrl });
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não foi possível abrir esta imagem. Tente uma foto JPG ou PNG.')); };
    img.src = url;
  });
}
// Campo de foto reutilizável: devolve {no, estado()} — estado: {foto, remover}
function campoFoto(rotulo, urlAtual, aoErro) {
  let foto = null, remover = false;
  const no = el('div', 'campo inteiro'); no.appendChild(el('label', '', rotulo));
  const linha = el('div', 'cms-foto');
  const prev = el('div', 'cms-prev'); const pi = el('img'); pi.alt = '';
  const sem = el('span', '', 'Sem foto');
  const mostrar = src => { prev.innerHTML = ''; if (src) { pi.src = src; prev.appendChild(pi); } else prev.appendChild(sem); bRem.hidden = !src; };
  const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
  const bEsc = el('button', 'btn sec peq', 'Escolher foto'); bEsc.type = 'button'; bEsc.addEventListener('click', () => inp.click());
  const bRem = el('button', 'btn-excluir', 'Remover foto'); bRem.type = 'button';
  bRem.addEventListener('click', () => { foto = null; remover = true; mostrar(''); });
  inp.addEventListener('change', async () => {
    if (!inp.files[0]) return;
    try { foto = await reduzirImagem(inp.files[0], 1600); remover = false; mostrar(foto.dataUrl); } catch (e) { aoErro(e.message); }
    inp.value = '';
  });
  const bts = el('div', 'acoes'); bts.append(bEsc, bRem);
  linha.append(prev, bts, inp); no.appendChild(linha);
  mostrar(urlAtual);
  return { no, estado: () => ({ foto, remover }) };
}

// voltando: abriu a aba de novo. Sem isso (depois de salvar), a tela é sempre refeita.
async function carregarCms(pg, voltando) {
  if (!podeSite(pg)) return;
  const box = $('cms-' + pg), P = CMS_PAG[pg];
  if (!box.dataset.montado) {
    box.dataset.montado = '1';
    const head = el('div', 'painel-head cms-head');
    const tt = el('div'); tt.style.cssText = 'display:grid;gap:6px';
    tt.append(el('span', 'eyebrow', 'Conteúdo do site'), el('h2', '', P.nome), el('p', 'nota', 'O que você salvar aqui aparece no site para todo mundo. Recarregue a página do site para ver.'));
    const vs = el('div', 'acoes'); P.ver.forEach(([r, h]) => { const a = el('a', 'btn sec peq', r + ' ↗'); a.href = h; a.target = '_blank'; a.rel = 'noopener'; vs.appendChild(a); });
    head.append(tt, vs);
    const erro = el('div', 'aviso erro'); erro.hidden = true; erro.id = 'cms-erro-' + pg; erro.setAttribute('role', 'alert');
    const corpo = el('div', 'cms-corpo'); corpo.id = 'cms-corpo-' + pg;
    box.append(head, erro, corpo);
  }
  const corpo = $('cms-corpo-' + pg);
  if (!voltando || !cmsDados[pg]) { corpo.innerHTML = ''; corpo.appendChild(el('div', 'vazio', 'Carregando…')); delete cmsDados[pg]; }
  try {
    const novo = await api('cmsPagina', { pagina: pg }), mudou = JSON.stringify(novo) !== JSON.stringify(cmsDados[pg]);
    if (mudou && !(cmsDados[pg] && corpo.dataset.digitou)) { cmsDados[pg] = novo; renderCms(pg); } // não apaga o que a pessoa está escrevendo
  }
  catch (e) { if (!e.sessao && !cmsDados[pg]) { corpo.innerHTML = ''; corpo.appendChild(el('div', 'aviso erro', e.message)); } }
}

function renderCms(pg) {
  const P = CMS_PAG[pg], D = cmsDados[pg], corpo = $('cms-corpo-' + pg), caixaErro = $('cms-erro-' + pg);
  const erro = t => { caixaErro.textContent = t; caixaErro.hidden = false; };
  corpo.innerHTML = ''; caixaErro.hidden = true; delete corpo.dataset.digitou;
  // Textos da página
  const ct = el('section', 'cartao cms-textos');
  const hd = el('header'); hd.append(el('h3', '', 'Textos e capa'), el('p', '', 'Deixe em branco para manter o texto padrão do site.'));
  ct.appendChild(hd);
  const grade = el('div', 'grade'), campos = {}; let fotoCampo = null, fotoChave = '';
  P.textos.forEach(([k, rot, tipo]) => {
    if (tipo === 'img') { fotoCampo = campoFoto(rot, D.textos[k], erro); fotoChave = k; grade.appendChild(fotoCampo.no); return; }
    const c = el('div', 'campo' + (tipo === 'area' ? ' inteiro' : ''));
    const id = 'cmst-' + k.replace('.', '-'); const lab = el('label', '', rot); lab.htmlFor = id;
    const inp = el(tipo === 'area' ? 'textarea' : 'input'); inp.id = id; inp.value = D.textos[k] || ''; if (tipo === 'area') inp.style.minHeight = '90px';
    c.append(lab, inp); grade.appendChild(c); campos[k] = inp;
  });
  const ok = el('span', 'nota'); const bs = el('button', 'btn', 'Salvar textos'); bs.type = 'button';
  bs.addEventListener('click', async () => {
    const valores = {}; Object.keys(campos).forEach(k => { valores[k] = campos[k].value; });
    const corpoReq = { pagina: pg, valores };
    if (fotoCampo) { const st = fotoCampo.estado(); if (st.foto) corpoReq.foto = { campo: fotoChave, tipo: st.foto.tipo, base64: st.foto.base64 }; if (st.remover) corpoReq.remover = [fotoChave]; }
    bs.disabled = true; bs.textContent = 'Salvando…'; caixaErro.hidden = true;
    try { await api('cmsTextos', corpoReq); await carregarCms(pg); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { if (!e.sessao) erro(e.message); bs.disabled = false; bs.textContent = 'Salvar textos'; }
  });
  const ac = el('div', 'acoes'); ac.style.justifyContent = 'flex-end'; ac.append(ok, bs);
  ct.append(grade, ac); corpo.appendChild(ct);
  grade.addEventListener('input', () => { corpo.dataset.digitou = '1'; });
  grade.addEventListener('change', () => { corpo.dataset.digitou = '1'; });
  grade.addEventListener('click', e => { if (e.target.closest('.btn-excluir')) corpo.dataset.digitou = '1'; });
  // Listas
  P.colecoes.forEach(c => {
    const C = CMS_COL[c], itens = D.colecoes[c] || [];
    const sec = el('section', 'cms-col');
    const h = el('div', 'cms-col-head'); h.appendChild(el('h3', '', C.nome + ' (' + itens.length + ')'));
    const bn = el('button', 'btn peq', '+ Adicionar ' + C.um); bn.type = 'button'; bn.addEventListener('click', () => abrirCms(pg, c, null));
    h.appendChild(bn); sec.appendChild(h);
    const lst = el('div', 'cms-lista');
    if (!itens.length) lst.appendChild(el('div', 'vazio', 'Nada aqui ainda. Clique em "+ Adicionar ' + C.um + '".'));
    itens.forEach(i => {
      const row = el('article', 'cms-item' + (i.visivel ? '' : ' oculto'));
      const th = el('div', 'cms-thumb'); if (i.imagem) { const im = el('img'); im.src = UTIL.fotoNoTamanho(i.imagem, 200); im.alt = ''; im.loading = 'lazy'; th.appendChild(im); } else th.appendChild(el('span', '', 'sem foto'));
      const [tit, sub] = C.linha(i);
      const inf = el('div', 'cms-info'); const tb = el('b', '', tit || '(sem título)'); inf.appendChild(tb);
      if (!i.visivel) tb.appendChild(el('span', 'pilula st-Recusado', 'Oculto'));
      if (sub) inf.appendChild(el('span', 'nota', sub));
      const acs = el('div', 'cms-acoes');
      const be = el('button', 'btn sec peq', 'Editar'); be.type = 'button'; be.addEventListener('click', () => abrirCms(pg, c, i));
      const bv = el('button', 'btn sec peq', i.visivel ? 'Ocultar' : 'Mostrar'); bv.type = 'button';
      bv.addEventListener('click', async () => {
        bv.disabled = true;
        try { await api('cmsSalvar', { colecao: c, item: { id: i.id, visivel: !i.visivel } }); await carregarCms(pg); }
        catch (e) { if (!e.sessao) erro(e.message); bv.disabled = false; }
      });
      const bx = el('button', 'btn-excluir', 'Excluir'); bx.type = 'button';
      bx.addEventListener('click', () => confirmarEExecutar(bx, 'Confirmar exclusão', async () => { await api('cmsExcluir', { colecao: c, id: i.id }); await carregarCms(pg); }, caixaErro));
      acs.append(be, bv, bx);
      row.append(th, inf, acs); lst.appendChild(row);
    });
    sec.appendChild(lst); corpo.appendChild(sec);
  });
}

let cmsAtual = null;
function abrirCms(pg, c, item) {
  const C = CMS_COL[c], box = $('cms-campos'), err = $('cms-erro');
  const erro = t => { err.textContent = t; err.hidden = false; };
  box.innerHTML = ''; err.hidden = true;
  $('cms-titulo').textContent = (item ? 'Editar ' : 'Adicionar ') + C.um;
  const ent = {}; let foto = null;
  C.campos.forEach(([k, rot, tipo, obr, ops]) => {
    if (tipo === 'img') { foto = campoFoto(rot, item ? item.imagem : '', erro); box.appendChild(foto.no); return; }
    const cp = el('div', 'campo' + (tipo === 'area' || tipo === 'url' || (tipo === 'txt' && obr) ? ' inteiro' : ''));
    const id = 'cmsf-' + k; const lab = el('label', '', rot + (obr ? '' : '')); lab.htmlFor = id;
    let inp;
    if (tipo === 'sel') { inp = el('select'); ops.forEach(o => { const op = el('option', '', o === 'Foto' ? 'Foto da galeria' : o); op.value = o; inp.appendChild(op); }); }
    else if (tipo === 'area') { inp = el('textarea'); inp.style.minHeight = '100px'; }
    else { inp = el('input'); inp.type = tipo === 'data' ? 'date' : tipo === 'num' ? 'number' : 'text'; if (tipo === 'url') inp.placeholder = 'https://'; }
    inp.id = id;
    inp.value = item ? (item[k] == null || (tipo === 'num' && !item[k]) ? '' : item[k]) : (k === 'data' ? hojeLocal() : '');
    if (tipo === 'sel' && !inp.value) inp.value = ops[0];
    cp.append(lab, inp); box.appendChild(cp); ent[k] = { inp, obr, rot };
  });
  cmsAtual = { pg, c, item, ent, foto, erro };
  $('dlg-cms').showModal();
}
$('cms-fechar').addEventListener('click', () => $('dlg-cms').close());
$('f-cms').addEventListener('submit', async e => {
  e.preventDefault();
  const { pg, c, item, ent, foto, erro } = cmsAtual;
  const novo = item ? { id: item.id } : {};
  for (const k of Object.keys(ent)) {
    const v = ent[k].inp.value.trim();
    if (ent[k].obr && !v) return erro('Preencha: ' + ent[k].rot + '.');
    novo[k] = v;
  }
  const req = { colecao: c, item: novo };
  if (foto) { const st = foto.estado(); if (st.foto) req.foto = { tipo: st.foto.tipo, base64: st.foto.base64 }; if (st.remover) req.removerImagem = true; }
  const b = $('cms-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try { await api('cmsSalvar', req); $('dlg-cms').close(); await carregarCms(pg); }
  catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar'; }
});
