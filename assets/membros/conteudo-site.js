// Painel que edita as páginas públicas do site.

/* ---------- Conteúdo do site (Início/Sobre, Eventos, Esportes, Parcerias) ---------- */
const CMS_PAG = {
  // Marketing: três telas que dividem o mesmo item do menu
  inicio: { papeis: [PRES, diretoria('Marketing')], nome: 'Página Início', aba: 'Início', irmas: ['inicio', 'sobre', 'contato'], ver: [['Ver no site', 'index.html']], previa: 'index.html',
    grupos: [
      ['Topo da página', 'A primeira coisa que a pessoa vê.', [['inicio.imagem', 'Foto de capa', 'img'], ['inicio.fundo', 'Cor do topo', 'sel', ['Vermelho', 'Vinho', 'Preto']], ['inicio.fotoModo', 'Posição da foto', 'sel', ['Ao lado', 'Fundo inteiro']],
        ['inicio.chamada', 'Frase curta acima do título (opcional)'], ['inicio.titulo', 'Título'], ['inicio.texto', 'Apresentação. A primeira frase fica no topo e o resto aparece logo abaixo', 'area'],
        ['inicio.botaoTexto', 'Primeiro botão'], ['inicio.botaoLink', 'Para onde ele leva', 'link'], ['inicio.botao2Texto', 'Segundo botão (escreva - para tirar)'], ['inicio.botao2Link', 'Para onde ele leva', 'link']]],
      ['Títulos e grito', '', [['inicio.grito', 'Grito da torcida, em letras gigantes'], ['inicio.eventosTitulo', 'Título dos eventos'], ['inicio.noticiasTitulo', 'Título das notícias']]],
      ['Convite no fim da página', 'A última faixa, que chama a pessoa para participar.', [['inicio.conviteTitulo', 'Título'], ['inicio.conviteTexto', 'Texto', 'area'], ['inicio.conviteBotaoTexto', 'Botão'], ['inicio.conviteBotaoLink', 'Para onde ele leva', 'link']]]],
    ordem: ['inicio.ordem', { grito: 'Grito da torcida', apresentacao: 'Apresentação', numeros: 'Números', eventos: 'Eventos', noticias: 'Notícias', blocos: 'Seções livres', convite: 'Convite' }],
    colecoes: ['noticias', 'numeros', 'blocos'] },
  sobre: { papeis: [PRES, diretoria('Marketing')], nome: 'Página Sobre nós', aba: 'Sobre nós', irmas: ['inicio', 'sobre', 'contato'], ver: [['Ver no site', 'sobre.html']], previa: 'sobre.html',
    grupos: [
      ['Topo da página', '', [['sobre.imagem', 'Foto de capa', 'img'], ['sobre.fundo', 'Cor do topo', 'sel', ['Vermelho', 'Vinho', 'Preto']], ['sobre.titulo', 'Título (curto fica gigante)'], ['sobre.texto', 'Texto de abertura', 'area']]],
      ['Títulos das seções', '', [['sobre.marcosTitulo', 'Linha do tempo'], ['sobre.equipeTitulo', 'Equipe'], ['sobre.galeriaTitulo', 'Galeria']]],
      ['Convite no fim da página', '', [['sobre.conviteTitulo', 'Título'], ['sobre.conviteTexto', 'Texto', 'area'], ['sobre.conviteBotaoTexto', 'Botão'], ['sobre.conviteBotaoLink', 'Para onde ele leva', 'link']]]],
    ordem: ['sobre.ordem', { artigos: 'Artigos', marcos: 'Linha do tempo', blocos: 'Seções livres', equipe: 'Equipe', galeria: 'Galeria', convite: 'Convite' }],
    colecoes: ['sobre', 'marcos', 'equipe', 'blocos'] },
  contato: { papeis: [PRES, diretoria('Marketing')], nome: 'Contato e redes', aba: 'Contato e redes', irmas: ['inicio', 'sobre', 'contato'], ver: [['Ver no site', 'contato.html']],
    grupos: [['Página de contato', '', [['contato.titulo', 'Título'], ['contato.texto', 'Texto de abertura', 'area']]],
      ['Seus canais', 'Valem na página de contato e no rodapé de todas as páginas.', [['contato.email', 'E-mail público'], ['contato.instagram', 'Instagram (ex.: @suaatletica)'], ['contato.endereco', 'Endereço', 'area']]]],
    colecoes: [] },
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
  sobre: { nome: 'Artigos e galeria', um: 'artigo ou foto', varias: 1, ajuda: 'Artigos contam a história. Fotos vão para a galeria.', campos: [['tipo', 'Tipo', 'sel', 1, ['Artigo', 'Foto']], ['titulo', 'Título (artigo)', 'txt'], ['texto', 'Texto (artigo). Pule uma linha para criar outro parágrafo', 'area'], ['imagem', 'Foto', 'img'], ['legenda', 'Legenda da foto', 'txt']],
    linha: i => [i.tipo === 'Foto' ? (i.legenda || 'Foto da galeria') : i.titulo, i.tipo === 'Foto' ? 'Galeria' : 'Artigo'], ordenar: 1 },
  numeros: { nome: 'Números', um: 'número', ajuda: 'Conquistas em destaque. A seção só aparece quando houver algum.', campos: [['valor', 'Número (ex.: 12 ou 300+)', 'txt', 1], ['rotulo', 'O que é (ex.: modalidades)', 'txt', 1]], linha: i => [i.valor, i.rotulo], ordenar: 1 },
  blocos: { nome: 'Seções livres', um: 'seção', ajuda: 'Crie qualquer seção: campanha, venda de produto, processo seletivo, aviso…', campos: [['titulo', 'Título', 'txt', 1], ['pagina', 'Aparece em', 'sel', 1, ['Início', 'Sobre nós']], ['estilo', 'Estilo', 'sel', 1, ['Foto à direita', 'Foto à esquerda', 'Faixa vermelha', 'Faixa amarela', 'Faixa preta']], ['texto', 'Texto', 'area'], ['imagem', 'Foto (nas faixas coloridas não aparece)', 'img'], ['botaoTexto', 'Botão (opcional)', 'txt'], ['link', 'Para onde o botão leva', 'url']],
    linha: i => [i.titulo, i.estilo], ordenar: 1, filtro: (i, pg) => (i.pagina === 'Sobre nós') === (pg === 'sobre'), novo: pg => ({ pagina: pg === 'sobre' ? 'Sobre nós' : 'Início' }) },
  marcos: { nome: 'Linha do tempo', um: 'marco', ajuda: 'Os momentos importantes, em ordem de ano.', campos: [['ano', 'Ano', 'txt', 1], ['titulo', 'O que aconteceu', 'txt', 1], ['texto', 'Detalhes', 'area'], ['imagem', 'Foto', 'img']], linha: i => [i.ano, i.titulo] },
  equipe: { nome: 'Equipe', um: 'pessoa', ajuda: 'Quem aparece aqui fica público no site. Peça autorização antes de publicar nome e foto.', campos: [['nome', 'Nome', 'txt', 1], ['cargo', 'Cargo', 'txt'], ['imagem', 'Foto', 'img'], ['link', 'Instagram ou LinkedIn (opcional)', 'url']], linha: i => [i.nome, i.cargo], ordenar: 1 },
  agenda: { nome: 'Eventos', um: 'evento', campos: [['nome', 'Nome do evento', 'txt', 1], ['data', 'Data', 'data', 1], ['local', 'Local', 'txt'], ['descricao', 'Descrição', 'area'], ['imagem', 'Foto', 'img'], ['link', 'Link de inscrição ou ingressos (opcional)', 'url']],
    linha: i => [i.nome, API.dataBR(i.data) + (i.local ? ' · ' + i.local : '')] },
  modalidades: { nome: 'Modalidades', um: 'modalidade', campos: [['nome', 'Nome da modalidade', 'txt', 1], ['horario', 'Dias e horários (ex.: terças e quintas, 19h)', 'txt'], ['local', 'Local', 'txt'], ['descricao', 'Descrição', 'area'], ['imagem', 'Foto', 'img'], ['inscricoes', 'Inscrições pelo site', 'sel', 1, ['Abertas', 'Fechadas']]], ordenar: 1,
    linha: i => [i.nome, ['Inscrições ' + (i.inscricoes === 'Fechadas' ? 'fechadas' : 'abertas'), i.horario, i.local].filter(Boolean).join(' · ')] },
  campeonatos: { nome: 'Campeonatos', um: 'campeonato', campos: [['nome', 'Campeonato', 'txt', 1], ['categoria', 'Categoria (ex.: Futsal masculino)', 'txt'], ['local', 'Local', 'txt'], ['data', 'Começa em', 'data', 1], ['fim', 'Termina em (opcional)', 'data'], ['descricao', 'Detalhes (adversários, placar, destaques)', 'area'], ['resultado', 'Resultado, depois de jogado (ex.: Campeão, 2º lugar)', 'txt'], ['imagem', 'Foto', 'img'], ['link', 'Link (opcional)', 'url']],
    linha: i => [i.nome, [API.dataBR(i.data), i.categoria, i.resultado || ((i.fim || i.data) < hojeLocal() ? 'sem resultado' : 'a jogar')].filter(Boolean).join(' · ')] },
  parcerias: { nome: 'Parcerias', um: 'parceria', campos: [['nome', 'Nome do parceiro', 'txt', 1], ['beneficios', 'Benefícios para os membros', 'area'], ['imagem', 'Logo ou foto', 'img'], ['link', 'Site ou Instagram (opcional)', 'url']], ordenar: 1,
    linha: i => [i.nome, i.beneficios] }
};
const podeSite = pg => perfil && CMS_PAG[pg] && CMS_PAG[pg].papeis.indexOf(perfil.papel) >= 0;
const cmsDados = {};
const CMS_PAGINAS = [['sobre.html', 'Sobre nós'], ['esportes.html', 'Esportes'], ['modalidades.html', 'Modalidades'], ['campeonatos.html', 'Campeonatos'], ['eventos.html', 'Eventos'], ['parcerias.html', 'Parcerias'], ['contato.html', 'Contato']];
/** Texto que o site usa enquanto o campo estiver vazio (aparece em cinza no painel). */
function cmsPadrao(chave) {
  const [pg, k] = chave.split('.'), X = (window.CONTEUDO || {})[pg] || {};
  return k === 'botaoTexto' ? (X.botao || {}).texto : k === 'botaoLink' ? (X.botao || {}).link : X[k] || '';
}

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
    tt.append(el('span', 'eyebrow', 'Conteúdo do site'), el('h2', '', P.nome), el('p', 'nota', P.previa ? 'Mude à vontade e veja em “Pré-visualizar” antes de salvar. O que você salvar aparece para todo mundo.' : 'O que você salvar aqui aparece no site para todo mundo. Recarregue a página do site para ver.'));
    const vs = el('div', 'acoes'); P.ver.forEach(([r, h]) => { const a = el('a', 'btn sec peq', r); a.href = h; a.target = '_blank'; a.rel = 'noopener'; vs.appendChild(a); });
    head.append(tt, vs);
    if (P.irmas) {
      const nav = el('nav', 'cms-abas'); nav.setAttribute('aria-label', 'Páginas do site');
      P.irmas.forEach(x => { const b = el('button', '', CMS_PAG[x].aba); b.type = 'button'; b.dataset.ir = 'site-' + x; if (x === pg) b.setAttribute('aria-current', 'page'); nav.appendChild(b); });
      box.appendChild(nav);
    }
    const erro = el('div', 'aviso erro'); erro.hidden = true; erro.id = 'cms-erro-' + pg; erro.setAttribute('role', 'alert');
    const corpo = el('div', 'cms-corpo'); corpo.id = 'cms-corpo-' + pg;
    box.append(head, erro, corpo);
  }
  const corpo = $('cms-corpo-' + pg), rascunho = !voltando && corpo.dataset.digitou && corpo.lerRascunho ? corpo.lerRascunho() : null; // textos digitados e ainda não salvos
  if (!voltando || !cmsDados[pg]) { corpo.innerHTML = ''; corpo.appendChild(el('div', 'vazio', 'Carregando…')); delete cmsDados[pg]; }
  try {
    const novo = await api('cmsPagina', { pagina: pg }), mudou = JSON.stringify(novo) !== JSON.stringify(cmsDados[pg]);
    if (mudou && !(voltando && cmsDados[pg] && corpo.dataset.digitou)) { cmsDados[pg] = novo; renderCms(pg, rascunho); } // não apaga o que a pessoa está escrevendo
  }
  catch (e) { if (!e.sessao && !cmsDados[pg]) { corpo.innerHTML = ''; corpo.appendChild(el('div', 'aviso erro', e.message)); } }
}

function renderCms(pg, rascunho) {
  const P = CMS_PAG[pg], D = cmsDados[pg], corpo = $('cms-corpo-' + pg), caixaErro = $('cms-erro-' + pg), V = rascunho ? rascunho.valores : D.textos;
  const erro = t => { caixaErro.textContent = t; caixaErro.hidden = false; };
  corpo.innerHTML = ''; caixaErro.hidden = true; delete corpo.dataset.digitou;
  // Textos da página, em grupos
  const campos = {}; let fotoCampo = null, fotoChave = '';
  const marcar = () => { corpo.dataset.digitou = '1'; barra.classList.add('pendente'); aviso.textContent = 'Há mudanças que ainda não foram salvas.'; };
  const aviso = el('span', 'nota'), barra = el('div', 'cms-barra');
  (P.grupos || [['Textos da página', '', P.textos]]).forEach(([nome, ajuda, lista]) => {
    const ct = el('section', 'cartao cms-textos'), hd = el('header'); hd.append(el('h3', '', nome)); if (ajuda) hd.appendChild(el('p', '', ajuda)); ct.appendChild(hd);
    const grade = el('div', 'grade');
    lista.forEach(([k, rot, tipo, ops]) => {
      if (tipo === 'img') { fotoCampo = (rascunho && rascunho.fotoCampo) || campoFoto(rot, D.textos[k], erro); fotoChave = k; grade.appendChild(fotoCampo.no); return; }
      const c = el('div', 'campo' + (tipo === 'area' ? ' inteiro' : '')), id = 'cmst-' + k.replace('.', '-'), lab = el('label', '', rot); lab.htmlFor = id;
      const inp = el(tipo === 'area' ? 'textarea' : tipo === 'sel' ? 'select' : 'input'); inp.id = id;
      if (tipo === 'sel') { ops.forEach(o => { const op = el('option', '', o); op.value = o; inp.appendChild(op); }); inp.value = V[k] || cmsPadrao(k) || ops[0]; }
      else { inp.value = V[k] || ''; const pad = cmsPadrao(k); if (pad) inp.placeholder = pad; }
      if (tipo === 'area') inp.style.minHeight = '90px'; if (tipo === 'link') { inp.setAttribute('list', 'cms-paginas'); inp.autocomplete = 'off'; }
      c.append(lab, inp); grade.appendChild(c); campos[k] = inp;
    });
    ct.appendChild(grade); corpo.appendChild(ct);
    grade.addEventListener('input', marcar); grade.addEventListener('change', marcar);
    grade.addEventListener('click', e => { if (e.target.closest('.btn-excluir')) marcar(); });
  });
  if (!$('cms-paginas')) { const dl = el('datalist'); dl.id = 'cms-paginas'; CMS_PAGINAS.forEach(([v, n]) => { const o = el('option', '', n); o.value = v; dl.appendChild(o); }); document.body.appendChild(dl); }

  // Ordem das seções
  let ordem = null;
  if (P.ordem) {
    const nomes = P.ordem[1], salvo = String(V[P.ordem[0]] || cmsPadrao(P.ordem[0])).replace(/^'/, '').split(',').map(x => x.trim()).filter(x => nomes[x.replace('-', '')]);
    ordem = salvo.concat(Object.keys(nomes).filter(x => !salvo.some(y => y.replace('-', '') === x)));
    const ct = el('section', 'cartao cms-textos'), hd = el('header'), ol = el('ol', 'cms-ordem');
    hd.append(el('h3', '', 'Seções da página'), el('p', '', 'Mude a ordem e esconda o que não quiser mostrar. Seção sem conteúdo não aparece para o visitante.'));
    const desenhar = foco => {
      ol.innerHTML = '';
      ordem.forEach((x, i) => {
        const id = x.replace('-', ''), li = el('li', x[0] === '-' ? 'oculta' : ''); li.appendChild(el('span', '', nomes[id]));
        const bt = (t, rot, f, off) => { const b = el('button', 'btn sec peq', t); b.type = 'button'; b.disabled = !!off; b.setAttribute('aria-label', rot + ' ' + nomes[id]); b.dataset.f = id + rot; b.addEventListener('click', () => { f(); marcar(); desenhar(id + rot); }); li.appendChild(b); };
        const trocar = d => { [ordem[i], ordem[i + d]] = [ordem[i + d], ordem[i]]; };
        bt('↑', 'Subir', () => trocar(-1), !i); bt('↓', 'Descer', () => trocar(1), i === ordem.length - 1); bt(x[0] === '-' ? 'Mostrar' : 'Esconder', 'Mostrar ou esconder', () => { ordem[i] = x[0] === '-' ? id : '-' + id; });
        ol.appendChild(li);
      });
      if (foco) { const b = ol.querySelector('[data-f="' + foco + '"]'); if (b) b.focus(); }
    };
    desenhar(); ct.append(hd, ol); corpo.appendChild(ct);
  }

  const lerValores = () => { const v = {}; Object.keys(campos).forEach(k => { v[k] = campos[k].value; }); if (ordem) v[P.ordem[0]] = ordem.join(','); return v; };
  corpo.lerRascunho = () => ({ valores: lerValores(), fotoCampo });
  const bs = el('button', 'btn', 'Salvar mudanças'); bs.type = 'button';
  bs.addEventListener('click', async () => {
    const corpoReq = { pagina: pg, valores: lerValores() };
    if (fotoCampo) { const st = fotoCampo.estado(); if (st.foto) corpoReq.foto = { campo: fotoChave, tipo: st.foto.tipo, base64: st.foto.base64 }; if (st.remover) corpoReq.remover = [fotoChave]; }
    bs.disabled = true; bs.textContent = 'Salvando…'; caixaErro.hidden = true;
    try { await api('cmsTextos', corpoReq); delete corpo.dataset.digitou; await carregarCms(pg); }
    catch (e) { if (!e.sessao) { erro(e.message); caixaErro.scrollIntoView({ block: 'center' }); } bs.disabled = false; bs.textContent = 'Salvar mudanças'; }
  });
  const acoes = el('div', 'acoes');
  if (P.previa) {
    const bp = el('button', 'btn sec', 'Pré-visualizar'); bp.type = 'button';
    bp.addEventListener('click', () => {
      const textos = lerValores(), colecoes = {}, st = fotoCampo ? fotoCampo.estado() : {};
      if (fotoCampo) textos[fotoChave] = st.foto ? st.foto.dataUrl : st.remover ? '' : D.textos[fotoChave];
      P.colecoes.forEach(c => { if ((D.colecoes[c] || []).length) colecoes[c] = { ativo: true, itens: D.colecoes[c] }; });
      const guardar = () => localStorage.setItem('site-previa', JSON.stringify({ textos, colecoes }));
      try { guardar(); } catch (e) { textos[fotoChave] = D.textos[fotoChave]; try { guardar(); erro('A foto nova é grande demais para a pré-visualização. O resto aparece normalmente.'); } catch (e2) { return erro('Este navegador não deixou abrir a pré-visualização.'); } }
      window.open(P.previa + '?previa', 'previa-site');
    });
    acoes.appendChild(bp);
  }
  acoes.appendChild(bs); barra.append(aviso, acoes); corpo.appendChild(barra);
  // Listas
  P.colecoes.forEach(c => {
    const C = CMS_COL[c], itens = (D.colecoes[c] || []).filter(i => !C.filtro || C.filtro(i, pg));
    const sec = el('section', 'cms-col');
    const h = el('div', 'cms-col-head'); h.appendChild(el('h3', '', C.nome + ' (' + itens.length + ')'));
    const bn = el('button', 'btn peq', '+ Adicionar ' + C.um); bn.type = 'button'; bn.addEventListener('click', () => abrirCms(pg, c, null));
    const hb = el('div', 'acoes'); hb.appendChild(bn); h.appendChild(hb); sec.appendChild(h);
    if (C.ajuda) sec.appendChild(el('p', 'nota', C.ajuda));
    if (C.varias) { // várias fotos de uma vez para a galeria
      const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true;
      const bv = el('button', 'btn sec peq', 'Enviar várias fotos'); bv.type = 'button'; bv.addEventListener('click', () => inp.click());
      inp.addEventListener('change', async () => {
        const fs = [...inp.files], falhas = []; bv.disabled = true;
        for (let n = 0; n < fs.length; n++) {
          bv.textContent = 'Enviando ' + (n + 1) + ' de ' + fs.length + '…';
          try { const f = await reduzirImagem(fs[n], 1600); await api('cmsSalvar', { colecao: c, item: { tipo: 'Foto' }, foto: { tipo: f.tipo, base64: f.base64 } }); }
          catch (e) { if (e.sessao) return; falhas.push(fs[n].name); }
        }
        await carregarCms(pg); bv.disabled = false; bv.textContent = 'Enviar várias fotos';
        if (falhas.length) erro('Estas fotos não foram enviadas: ' + falhas.join(', ') + '. Tente de novo.');
      });
      hb.append(bv, inp);
    }
    const lst = el('div', 'cms-lista');
    if (!itens.length) lst.appendChild(el('div', 'vazio', 'Nada aqui ainda. Clique em "+ Adicionar ' + C.um + '".'));
    itens.forEach((i, pos) => {
      const row = el('article', 'cms-item' + (i.visivel ? '' : ' oculto'));
      const th = el('div', 'cms-thumb'); if (i.imagem) { const im = el('img'); im.src = UTIL.fotoNoTamanho(i.imagem, 200); im.alt = ''; im.loading = 'lazy'; th.appendChild(im); } else th.appendChild(el('span', '', 'sem foto')); th.hidden = !C.campos.some(f => f[2] === 'img'); if (th.hidden) row.classList.add('sem-thumb');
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
      if (C.ordenar && itens.length > 1) [[-1, '↑', 'Subir'], [1, '↓', 'Descer']].forEach(([d, t, rot]) => {
        const b = el('button', 'btn sec peq', t); b.type = 'button'; b.setAttribute('aria-label', rot + ' ' + (tit || 'item')); b.disabled = !itens[pos + d];
        b.addEventListener('click', async () => {
          const ids = itens.map(x => x.id); [ids[pos], ids[pos + d]] = [ids[pos + d], ids[pos]];
          lst.querySelectorAll('button').forEach(x => { x.disabled = true; });
          try { await api('cmsOrdenar', { colecao: c, ids }); await carregarCms(pg); } catch (e) { if (!e.sessao) erro(e.message); b.disabled = false; }
        });
        acs.appendChild(b);
      });
      acs.append(be, bv, bx);
      row.append(th, inf, acs); lst.appendChild(row);
    });
    sec.appendChild(lst); corpo.insertBefore(sec, barra);
  });
  if (rascunho) marcar();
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
    else { inp = el('input'); inp.type = tipo === 'data' ? 'date' : tipo === 'num' ? 'number' : 'text'; if (tipo === 'url') { inp.placeholder = 'https://'; if (c === 'blocos') { inp.placeholder = 'contato.html ou https://…'; inp.setAttribute('list', 'cms-paginas'); } } }
    inp.id = id;
    inp.value = item ? (item[k] == null || (tipo === 'num' && !item[k]) ? '' : item[k]) : (k === 'data' ? hojeLocal() : ((C.novo ? C.novo(pg) : {})[k] || ''));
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
