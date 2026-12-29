// Painel que edita as páginas públicas do site.

/* ---------- Conteúdo do site (Início/Sobre, Eventos, Esportes, Parcerias) ---------- */
const CMS_PAG = {
  // Marketing: três telas que dividem o mesmo item do menu. Cada parte da página é uma seção que abre e fecha.
  // Campo: [chave, rótulo, tipo, opções, dica]. Tipos: img, area, cor, escolha, link, liga (caixinha que mostra ou esconde)
  inicio: { papeis: [PRES, diretoria('Marketing')], nome: 'Página Início', aba: 'Início', irmas: ['inicio', 'sobre', 'contato'], ver: [], previa: 'index.html', ordem: 'inicio.ordem',
    secoes: [
      { id: 'topo', nome: 'Topo', ajuda: 'Título, foto e botões', fixa: 1, campos: [['', 'Textos', 'grupo'], ['inicio.titulo', 'Título'], ['inicio.chamada', 'Etiqueta acima do título (opcional)'], ['inicio.texto', 'Texto de apresentação', 'area', 0, 'A primeira frase fica no topo. O resto aparece no cartão amarelo logo abaixo.'],
        ['', 'Foto e cores', 'grupo'], ['inicio.imagem', 'Foto', 'img', 0, 'Fotos em pé ficam melhores aqui.'], ['inicio.fundo', 'Cor do fundo', 'cor', ['Claro', 'Vermelho', 'Vinho', 'Preto']], ['inicio.fotoModo', 'Posição da foto', 'escolha', ['Ao lado', 'Fundo inteiro']], ['inicio.grito', 'Adesivo amarelo na foto', 'liga'],
        ['', 'Botões', 'grupo'], ['inicio.botaoTexto', 'Primeiro botão'], ['inicio.botaoLink', 'Ele abre', 'link'], ['inicio.botao2Texto', 'Segundo botão', 'liga'], ['inicio.botao2Link', 'Ele abre', 'link']] },
      { id: 'apresentacao', nome: 'Cartão de apresentação', ajuda: 'Continuação do texto do topo', irPara: 'topo', aviso: 'Este cartão mostra o texto de apresentação a partir da segunda frase. Para mudar, edite o texto no Topo.' },
      { id: 'numeros', nome: 'Números', ajuda: 'Conquistas em destaque', colecao: 'numeros' },
      { id: 'eventos', nome: 'Eventos', ajuda: 'Próximo evento ou os últimos', campos: [['inicio.eventosTitulo', 'Título da seção', '', 0, 'Vazio: o site escreve “Próximo evento” ou “Nossos eventos” sozinho.']], aviso: 'Os eventos são cadastrados pela Diretoria de Eventos, em “Site: Eventos”.' },
      { id: 'noticias', nome: 'Notícias', ajuda: 'A mais recente fica em destaque', campos: [['inicio.noticiasTitulo', 'Título da seção']], colecao: 'noticias' },
      { id: 'blocos', nome: 'Seções extras', ajuda: 'Campanha, processo seletivo, produto…', colecao: 'blocos' },
      { id: 'convite', nome: 'Convite final', ajuda: 'Faixa vinho no fim da página', campos: [['inicio.conviteTitulo', 'Título'], ['inicio.conviteTexto', 'Texto', 'area'], ['inicio.conviteBotaoTexto', 'Texto do botão'], ['inicio.conviteBotaoLink', 'O botão abre', 'link']] }] },
  sobre: { papeis: [PRES, diretoria('Marketing')], nome: 'Página Sobre nós', aba: 'Sobre nós', irmas: ['inicio', 'sobre', 'contato'], ver: [], previa: 'sobre.html', ordem: 'sobre.ordem',
    secoes: [
      { id: 'topo', nome: 'Topo', ajuda: 'Título, texto e foto', fixa: 1, campos: [['sobre.titulo', 'Título'], ['sobre.texto', 'Texto de abertura', 'area'], ['sobre.imagem', 'Foto', 'img', 0, 'Opcional. Fotos em pé ficam melhores aqui.'], ['sobre.fundo', 'Cor do fundo', 'cor', ['Claro', 'Vermelho', 'Vinho', 'Preto']]] },
      { id: 'artigos', nome: 'Textos sobre a atlética', ajuda: 'Missão, valores, quem somos', colecao: 'artigos', padrao: 'Enquanto não houver nenhum, o site mostra um texto padrão.' },
      { id: 'marcos', nome: 'Linha do tempo', ajuda: 'Momentos importantes, por ano', campos: [['sobre.marcosTitulo', 'Título da seção']], colecao: 'marcos' },
      { id: 'blocos', nome: 'Seções extras', ajuda: 'Qualquer outro assunto', colecao: 'blocos' },
      { id: 'equipe', nome: 'Equipe', ajuda: 'Quem está na gestão', campos: [['sobre.equipeTitulo', 'Título da seção']], colecao: 'equipe' },
      { id: 'galeria', nome: 'Galeria de fotos', ajuda: 'Fotos da torcida, jogos e festas', campos: [['sobre.galeriaTitulo', 'Título da seção']], colecao: 'galeria', padrao: 'Enquanto não houver fotos, o site mostra os cartazes dos eventos.' },
      { id: 'convite', nome: 'Convite final', ajuda: 'Faixa vinho no fim da página', campos: [['sobre.conviteTitulo', 'Título'], ['sobre.conviteTexto', 'Texto', 'area'], ['sobre.conviteBotaoTexto', 'Texto do botão'], ['sobre.conviteBotaoLink', 'O botão abre', 'link']] }] },
  contato: { papeis: [PRES, diretoria('Marketing')], nome: 'Contato e redes', aba: 'Contato e redes', irmas: ['inicio', 'sobre', 'contato'], ver: [['Ver no site', 'contato.html']],
    secoes: [
      { id: 'canais', nome: 'Seus canais', fixa: 1, ajuda: 'Aparecem na página de contato e no rodapé de todas as páginas', campos: [['contato.email', 'E-mail público'], ['contato.instagram', 'Instagram'], ['contato.endereco', 'Endereço', 'area']] },
      { id: 'pagina', nome: 'Página de contato', fixa: 1, ajuda: 'Título e texto de abertura', campos: [['contato.titulo', 'Título'], ['contato.texto', 'Texto de abertura', 'area']] }] },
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
  // Textos e fotos do Sobre nós moram na mesma lista do servidor ("sobre"), separados pelo tipo
  artigos: { lista: 'sobre', nome: 'Textos', um: 'texto', campos: [['titulo', 'Título', 'txt', 1], ['texto', 'Texto. Pule uma linha para criar outro parágrafo', 'area'], ['imagem', 'Foto (opcional)', 'img'], ['legenda', 'Legenda da foto', 'txt']],
    linha: i => [i.titulo, ''], ordenar: 1, filtro: i => i.tipo !== 'Foto', fixo: { tipo: 'Artigo' } },
  galeria: { lista: 'sobre', nome: 'Fotos', um: 'foto', varias: 1, campos: [['imagem', 'Foto', 'img'], ['legenda', 'Legenda (opcional)', 'txt']], linha: i => [i.legenda || 'Foto sem legenda', ''], ordenar: 1, filtro: i => i.tipo === 'Foto', fixo: { tipo: 'Foto' } },
  numeros: { nome: 'Números', um: 'número', ajuda: 'Conquistas em destaque. A seção só aparece quando houver algum.', campos: [['valor', 'Número (ex.: 12 ou 300+)', 'txt', 1], ['rotulo', 'O que é (ex.: modalidades)', 'txt', 1]], linha: i => [i.valor, i.rotulo], ordenar: 1 },
  blocos: { nome: 'Seções extras', um: 'seção', ajuda: 'Use para o que quiser: campanha, venda de produto, processo seletivo, aviso.', campos: [['titulo', 'Título', 'txt', 1], ['estilo', 'Estilo', 'sel', 1, ['Foto à direita', 'Foto à esquerda', 'Faixa vermelha', 'Faixa amarela', 'Faixa preta']], ['texto', 'Texto', 'area'], ['imagem', 'Foto (nas faixas coloridas não aparece)', 'img'], ['botaoTexto', 'Botão (opcional)', 'txt'], ['link', 'O botão abre', 'link']],
    linha: i => [i.titulo, i.estilo], ordenar: 1, filtro: (i, pg) => (i.pagina === 'Sobre nós') === (pg === 'sobre'), fixo: pg => ({ pagina: pg === 'sobre' ? 'Sobre nós' : 'Início' }) },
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
const cmsDados = {}, cmsAberta = { inicio: 'topo', sobre: 'topo' }; // qual parte está aberta em cada tela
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
function campoFoto(rotulo, urlAtual, aoErro, aoMudar) {
  const avisar = () => { if (aoMudar) aoMudar(); };
  let foto = null, remover = false;
  const no = el('div', 'campo inteiro'); no.appendChild(el('label', '', rotulo));
  const linha = el('div', 'cms-foto');
  const prev = el('div', 'cms-prev'); const pi = el('img'); pi.alt = '';
  const sem = el('span', '', 'Sem foto');
  const mostrar = src => { prev.innerHTML = ''; if (src) { pi.src = src; prev.appendChild(pi); } else prev.appendChild(sem); bRem.hidden = !src; };
  const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
  const bEsc = el('button', 'btn sec peq', 'Escolher foto'); bEsc.type = 'button'; bEsc.addEventListener('click', () => inp.click());
  const bRem = el('button', 'btn-excluir', 'Remover foto'); bRem.type = 'button';
  bRem.addEventListener('click', () => { foto = null; remover = true; mostrar(''); avisar(); });
  inp.addEventListener('change', async () => {
    if (!inp.files[0]) return;
    try { foto = await reduzirImagem(inp.files[0], 1600); remover = false; mostrar(foto.dataUrl); avisar(); } catch (e) { aoErro(e.message); }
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
    tt.append(el('span', 'eyebrow', 'Conteúdo do site'), el('h2', '', P.nome), el('p', 'nota', P.previa ? 'As partes estão na mesma ordem em que aparecem no site.' : 'O que você salvar aqui aparece no site para todo mundo. Recarregue a página do site para ver.'));
    const vs = el('div', 'acoes'); P.ver.forEach(([r, h]) => { const a = el('a', 'btn sec peq', r); a.href = h; a.target = '_blank'; a.rel = 'noopener'; vs.appendChild(a); });
    head.append(tt, vs);
    if (P.irmas) {
      const nav = el('nav', 'cms-abas'); nav.setAttribute('aria-label', 'Páginas do site');
      P.irmas.forEach(x => { const b = el('button', '', CMS_PAG[x].aba); b.type = 'button'; b.dataset.ir = 'site-' + x; if (x === pg) b.setAttribute('aria-current', 'page'); nav.appendChild(b); });
      box.appendChild(nav);
    }
    const erro = el('div', 'aviso erro'); erro.hidden = true; erro.id = 'cms-erro-' + pg; erro.setAttribute('role', 'alert');
    const corpo = el('div', 'cms-corpo'); corpo.id = 'cms-corpo-' + pg;
    box.append(head, erro);
    if (P.previa) box.appendChild(cmsPassos());
    box.appendChild(corpo);
  }
  const corpo = $('cms-corpo-' + pg), rascunho = !voltando && corpo.dataset.digitou && corpo.lerRascunho ? corpo.lerRascunho() : null; // textos digitados e ainda não salvos
  if (!cmsDados[pg]) { corpo.innerHTML = ''; corpo.appendChild(el('div', 'vazio', 'Carregando…')); }
  try {
    const novo = await api('cmsPagina', { pagina: pg }), mudou = JSON.stringify(novo) !== JSON.stringify(cmsDados[pg]);
    // Ao voltar para a aba, não apaga o que a pessoa está escrevendo. Depois de salvar, refaz a tela no mesmo lugar.
    if (!voltando || (mudou && !(cmsDados[pg] && corpo.dataset.digitou))) { const y = window.scrollY; cmsDados[pg] = novo; renderCms(pg, rascunho); window.scrollTo(0, y); }
  }
  catch (e) {
    if (e.sessao) return;
    if (!cmsDados[pg]) { corpo.innerHTML = ''; corpo.appendChild(el('div', 'aviso erro', e.message)); }
    else if (!voltando) { $('cms-erro-' + pg).textContent = 'Foi salvo, mas a tela não atualizou. Recarregue a página.'; $('cms-erro-' + pg).hidden = false; }
  }
}

/** Três passos para quem está começando. Some quando a pessoa fecha, neste navegador. */
function cmsPassos() {
  const d = el('details', 'cms-passos'), ol = el('ol'); d.appendChild(el('summary', '', 'Como funciona'));
  [['Escolha a parte', 'Clique nela na lista ou, no computador, direto na prévia.'], ['Mude', 'A prévia acompanha o que você faz.'], ['Publique', 'Clique em “Publicar mudanças”. Notícias, fotos e outros itens entram quando você salva.']].forEach(([a, b]) => { const li = el('li'); li.append(el('b', '', a), el('span', '', b)); ol.appendChild(li); });
  d.appendChild(ol);
  try { d.open = localStorage.getItem('cms-passos') !== 'fechado'; } catch (e) { d.open = true; }
  d.addEventListener('toggle', () => { try { localStorage.setItem('cms-passos', d.open ? 'aberto' : 'fechado'); } catch (e) { } });
  return d;
}

/** Escolha de página do site ou endereço de fora. Devolve {no, value}. */
function campoLink(id, valor, padrao) {
  const no = el('div', 'cms-link'), sel = el('select'), out = el('input'); sel.id = id; out.placeholder = 'https://…'; out.setAttribute('aria-label', 'Endereço do link');
  const v = valor || padrao || '', daqui = CMS_PAGINAS.some(p => p[0] === v);
  if (!padrao) sel.appendChild(new Option('Nada (sem link)', ''));
  CMS_PAGINAS.forEach(([h, n]) => sel.appendChild(new Option('Página ' + n, h))); sel.appendChild(new Option('Outro endereço…', '*'));
  sel.value = daqui || (!v && !padrao) ? v : '*'; out.value = daqui ? '' : v; out.hidden = sel.value !== '*';
  sel.addEventListener('change', () => { out.hidden = sel.value !== '*'; if (!out.hidden) out.focus(); });
  no.append(sel, out);
  return { no, get value() { return sel.value === '*' ? out.value.trim() : sel.value; } };
}
/** Botões de escolha única; com bolinha de cor quando são cores. */
function campoEscolha(id, ops, valor, cores) {
  const no = el('div', 'cms-escolha'); no.id = id; no.setAttribute('role', 'radiogroup');
  ops.forEach(o => { const l = el('label'), i = el('input'); i.type = 'radio'; i.name = id; i.value = o; i.checked = o === valor; l.appendChild(i); if (cores) { const c = el('span', 'cor'); c.dataset.cor = o.toLowerCase(); l.appendChild(c); } l.appendChild(el('span', '', o)); no.appendChild(l); });
  return { no, get value() { const m = no.querySelector('input:checked'); return m ? m.value : ''; } };
}
/** Texto que pode ser desligado: desligado, guarda "-". */
function campoLiga(id, valor, padrao) {
  const no = el('div', 'cms-liga'), cx = el('label'), c = el('input'), t = el('input'), v = String(valor || '').replace(/^'/, '');
  c.type = 'checkbox'; c.checked = v !== '-'; cx.append(c, el('span', '', 'Mostrar')); t.id = id; t.value = v === '-' ? '' : v; t.placeholder = padrao; t.disabled = !c.checked;
  c.addEventListener('change', () => { t.disabled = !c.checked; }); no.append(t, cx);
  return { no, get value() { return c.checked ? t.value : '-'; } };
}

function renderCms(pg, rascunho) {
  const P = CMS_PAG[pg], D = cmsDados[pg], corpo = $('cms-corpo-' + pg), caixaErro = $('cms-erro-' + pg), V = rascunho ? rascunho.valores : D.textos;
  const erro = t => { caixaErro.textContent = t; caixaErro.hidden = false; caixaErro.scrollIntoView({ block: 'nearest' }); };
  corpo.innerHTML = ''; caixaErro.hidden = true; delete corpo.dataset.digitou;
  // Eventos, Esportes e Parcerias: um cartão de textos e as listas, tudo aberto
  const secoes = P.secoes || [{ id: 'textos', nome: 'Textos da página', campos: P.textos, simples: 1 }].concat(P.colecoes.map(c => ({ id: c, nome: CMS_COL[c].nome, colecao: c, simples: 1 })));
  const dupla = el('div', P.previa ? 'cms-dupla' : ''), editor = el('div', 'cms-editor'), campos = {}, itensDe = {}, nos = {};
  let fotoCampo = null, fotoChave = '', ordem = null, previa = null;
  const barra = el('div', 'cms-barra'), aviso = el('span', 'nota'); aviso.setAttribute('role', 'status');
  const lista = c => (D.colecoes[CMS_COL[c].lista || c] || []).filter(i => !CMS_COL[c].filtro || CMS_COL[c].filtro(i, pg));

  if (P.ordem) {
    const ids = secoes.filter(x => !x.fixa).map(x => x.id), salvo = String(V[P.ordem] || cmsPadrao(P.ordem)).replace(/^'/, '').split(',').map(x => x.trim()).filter(x => ids.indexOf(x.replace('-', '')) >= 0);
    ordem = salvo.concat(ids.filter(x => !salvo.some(y => y.replace('-', '') === x)));
  }
  const posicao = id => ordem ? ordem.findIndex(x => x.replace('-', '') === id) : -1;
  const lerValores = () => { const v = {}; Object.keys(campos).forEach(k => { v[k] = campos[k].value; }); if (ordem) v[P.ordem] = ordem.join(','); return v; };
  // O que o visitante veria com as mudanças de agora
  const montarPrevia = () => {
    const textos = lerValores(), colecoes = {}, st = fotoCampo ? fotoCampo.estado() : {};
    if (fotoCampo) textos[fotoChave] = st.foto ? st.foto.dataUrl : st.remover ? '' : D.textos[fotoChave];
    Object.keys(D.colecoes).forEach(c => { const x = D.colecoes[c].filter(i => i.visivel); if (D.colecoes[c].length) colecoes[c] = { ativo: true, itens: x }; });
    return { textos, colecoes };
  };
  let espera; const atualizarPrevia = () => { clearTimeout(espera); espera = setTimeout(() => { if (previa) previa.enviar(); }, 200); };
  const marcar = () => { corpo.dataset.digitou = '1'; barra.classList.add('pendente'); aviso.textContent = 'Mudanças ainda não publicadas'; bs.disabled = bd.disabled = false; atualizarPrevia(); };

  const abrir = (id, rolar) => {
    cmsAberta[pg] = id;
    secoes.forEach(x => { const n = nos[x.id]; if (n && n.bt) { const sim = x.id === id; n.dentro.hidden = !sim; n.bt.setAttribute('aria-expanded', String(sim)); n.sec.classList.toggle('aberta', sim); } });
    if (rolar && nos[id]) nos[id].sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  secoes.forEach(S => {
    const sec = el('section', 'cms-sec' + (S.simples ? ' simples' : '')), dentro = el('div', 'cms-dentro'), n = nos[S.id] = { sec, dentro }; dentro.id = 'cms-' + pg + '-' + S.id; sec.dataset.sec = S.id;
    if (S.simples) sec.appendChild(el('h3', '', S.nome));
    else {
      const topo = el('div', 'cms-sec-topo'), bt = n.bt = el('button', 'cms-abrir'); bt.type = 'button'; bt.setAttribute('aria-controls', dentro.id);
      const tx = el('span', 'cms-nome'); tx.append(el('b', '', S.nome), el('small', '', S.ajuda || '')); n.estado = el('span', 'cms-estado'); bt.append(tx, n.estado);
      bt.addEventListener('click', () => { const ja = cmsAberta[pg] === S.id; abrir(ja ? '' : S.id); if (!ja && previa) previa.ir(S.id); }); topo.appendChild(bt);
      if (!S.fixa) {
        n.acoes = el('div', 'cms-mover');
        const b = (rot, f) => { const x = el('button', 'btn sec peq'); x.type = 'button'; x.addEventListener('click', () => { f(); marcar(); arrumar(); if (previa) previa.ir(S.id); x.focus(); }); x.dataset.f = rot; n.acoes.appendChild(x); return x; };
        const trocar = d => { const i = posicao(S.id); [ordem[i], ordem[i + d]] = [ordem[i + d], ordem[i]]; };
        n.sobe = b('sobe', () => trocar(-1)); n.sobe.textContent = '↑'; n.sobe.setAttribute('aria-label', 'Subir ' + S.nome); n.desce = b('desce', () => trocar(1)); n.desce.textContent = '↓'; n.desce.setAttribute('aria-label', 'Descer ' + S.nome);
        n.olho = b('olho', () => { const i = posicao(S.id); ordem[i] = ordem[i][0] === '-' ? S.id : '-' + S.id; }); topo.appendChild(n.acoes);
      }
      sec.appendChild(topo);
    }
    if (S.aviso) dentro.appendChild(el('p', 'nota', S.aviso));
    if (S.irPara) { const b = el('button', 'btn sec peq', 'Abrir o Topo'); b.type = 'button'; b.addEventListener('click', () => abrir(S.irPara, true)); dentro.appendChild(b); }
    if (S.campos) {
      const grade = el('div', 'grade');
      S.campos.forEach(([k, rot, tipo, ops, dica]) => {
        if (tipo === 'grupo') { grade.appendChild(el('h4', 'cms-grupo', rot)); return; }
        if (tipo === 'img') { fotoCampo = (rascunho && rascunho.fotoCampo) || campoFoto(rot, D.textos[k], erro, () => { if (corpo.aoMudarFoto) corpo.aoMudarFoto(); }); fotoChave = k; if (dica && !fotoCampo.no.querySelector('.dica')) fotoCampo.no.appendChild(el('span', 'dica', dica)); grade.appendChild(fotoCampo.no); return; }
        const c = el('div', 'campo' + (['area', 'cor'].indexOf(tipo) >= 0 ? ' inteiro' : '')), id = 'cmst-' + k.replace('.', '-'), pad = cmsPadrao(k); let inp;
        const lab = el(tipo === 'cor' || tipo === 'escolha' ? 'span' : 'label', 'cms-rot', rot); if (lab.tagName === 'LABEL') lab.htmlFor = id;
        if (tipo === 'link') inp = campoLink(id, V[k], pad);
        else if (tipo === 'cor' || tipo === 'escolha') { inp = campoEscolha(id, ops, V[k] || pad || ops[0], tipo === 'cor'); inp.no.setAttribute('aria-label', rot); }
        else if (tipo === 'liga') inp = campoLiga(id, V[k], pad);
        else { inp = el(tipo === 'area' ? 'textarea' : 'input'); inp.id = id; inp.value = V[k] || ''; if (pad) inp.placeholder = pad; if (tipo === 'area') inp.style.minHeight = '96px'; }
        c.append(lab, inp.no || inp); if (dica) c.appendChild(el('span', 'dica', dica)); grade.appendChild(c); campos[k] = inp;
      });
      dentro.appendChild(grade); grade.addEventListener('input', marcar); grade.addEventListener('change', marcar);
    }
    if (S.colecao) { if (S.padrao && !lista(S.colecao).length) dentro.appendChild(el('p', 'nota', S.padrao)); dentro.appendChild(cmsLista(pg, S.colecao, lista(S.colecao), erro, caixaErro, S.simples)); itensDe[S.id] = lista(S.colecao); }
    sec.appendChild(dentro); editor.appendChild(sec);
  });
  corpo.aoMudarFoto = marcar;

  // Põe as partes na ordem escolhida e diz como cada uma está no site
  function arrumar() {
    if (!ordem) return;
    ordem.forEach((x, i) => {
      const id = x.replace('-', ''), n = nos[id], S = secoes.find(y => y.id === id), oculta = x[0] === '-', vazia = S.colecao && !S.padrao && !itensDe[id].some(y => y.visivel);
      editor.insertBefore(n.sec, barra); n.sobe.disabled = !i; n.desce.disabled = i === ordem.length - 1; n.olho.textContent = oculta ? 'Mostrar' : 'Esconder'; n.olho.setAttribute('aria-label', (oculta ? 'Mostrar ' : 'Esconder ') + S.nome);
      n.sec.classList.toggle('oculta', oculta); n.estado.className = 'cms-estado ' + (oculta ? 'fora' : vazia ? 'vazia' : 'ok'); n.estado.textContent = oculta ? 'Escondida' : vazia ? 'Vazia' : 'No site'; n.estado.title = vazia && !oculta ? 'Só aparece no site quando você adicionar algo.' : '';
    });
  }

  const bs = el('button', 'btn peq', 'Publicar mudanças'), bd = el('button', 'btn sec peq cms-desfazer', 'Desfazer'); bs.type = bd.type = 'button'; bs.disabled = bd.disabled = true;
  bd.addEventListener('click', () => { fotoCampo = null; renderCms(pg); });
  bs.addEventListener('click', async () => {
    const corpoReq = { pagina: pg, valores: lerValores() };
    if (fotoCampo) { const st = fotoCampo.estado(); if (st.foto) corpoReq.foto = { campo: fotoChave, tipo: st.foto.tipo, base64: st.foto.base64 }; if (st.remover) corpoReq.remover = [fotoChave]; }
    bs.disabled = bd.disabled = true; bs.textContent = 'Publicando…'; caixaErro.hidden = true;
    try { await api('cmsTextos', corpoReq); delete corpo.dataset.digitou; await carregarCms(pg); const a = corpo.querySelector('.cms-barra .nota'); if (a) a.textContent = 'Publicado. Os visitantes já podem ver.'; }
    catch (e) { if (!e.sessao) erro(e.message); bs.disabled = bd.disabled = false; bs.textContent = 'Publicar mudanças'; }
  });
  const acoes = el('div', 'acoes');
  if (P.previa) {
    const bp = el('button', 'btn sec peq cms-tela', 'Ver em tela inteira'); bp.type = 'button';
    bp.addEventListener('click', () => {
      const X = montarPrevia(), guardar = () => localStorage.setItem('site-previa', JSON.stringify(X));
      try { guardar(); } catch (e) { X.textos[fotoChave] = D.textos[fotoChave]; try { guardar(); erro('A foto nova é grande demais para a tela inteira. O resto aparece normalmente.'); } catch (e2) { return erro('Este navegador não deixou abrir a prévia.'); } }
      window.open(P.previa + '?previa', 'previa-site');
    });
    acoes.appendChild(bp);
  }
  acoes.append(bd, bs); aviso.textContent = 'Tudo publicado'; barra.append(aviso, acoes); editor.appendChild(barra); dupla.appendChild(editor); corpo.appendChild(dupla);
  corpo.lerRascunho = () => ({ valores: lerValores(), fotoCampo });
  arrumar(); if (P.secoes) abrir(P.previa ? cmsAberta[pg] : 'canais');
  if (P.previa) { previa = cmsPrevia(P.previa, montarPrevia, id => abrir(id, true)); dupla.appendChild(previa.no); }
  if (rascunho) marcar();
}

/** Prévia ao vivo: a própria página do site numa moldura, recebendo o rascunho sem publicar nada. */
function cmsPrevia(url, montar, aoClicar) {
  const no = el('aside', 'cms-previa'), topo = el('div', 'cms-previa-topo'), caixa = el('div', 'cms-moldura'), q = el('iframe'); no.setAttribute('aria-label', 'Prévia da página');
  let pronta = false, tam = 390; q.title = 'Prévia da página'; q.name = 'previa-viva'; q.src = url + '?previa=viva';
  const caber = () => { const k = caixa.clientWidth / tam; if (!k) return; q.style.width = tam + 'px'; q.style.height = caixa.clientHeight / k + 'px'; q.style.transform = 'scale(' + k + ')'; };
  const mandar = m => { if (pronta && q.contentWindow) q.contentWindow.postMessage(m, location.origin === 'null' ? '*' : location.origin); };
  const ouvir = e => {
    if (!q.isConnected) { window.removeEventListener('message', ouvir); return; }
    if (e.source !== q.contentWindow || !e.data) return;
    if (e.data.previa === 'pronta') { pronta = true; mandar({ rascunho: montar() }); }
    if (typeof e.data.editar === 'string') aoClicar(e.data.editar);
  };
  window.addEventListener('message', ouvir);
  const tipos = el('div', 'cms-tamanho'); tipos.setAttribute('role', 'group'); tipos.setAttribute('aria-label', 'Tamanho da prévia');
  [['Celular', 390], ['Computador', 1200]].forEach(([t, l]) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(l === tam)); b.addEventListener('click', () => { tam = l; tipos.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); caber(); }); tipos.appendChild(b); });
  topo.append(el('b', '', 'Prévia'), tipos); caixa.appendChild(q); no.append(topo, caixa, el('p', 'nota', 'Clique em uma parte da prévia para editar.'));
  new ResizeObserver(caber).observe(caixa);
  return { no, enviar: () => mandar({ rascunho: montar() }), ir: id => mandar({ ir: id }) };
}

/** Lista de itens (notícias, fotos, equipe…) com adicionar, editar, ordenar, ocultar e excluir. */
function cmsLista(pg, c, itens, erro, caixaErro, simples) {
  const C = CMS_COL[c], real = C.lista || c, sec = el('div', 'cms-col'), h = el('div', 'cms-col-head'), hb = el('div', 'acoes');
  h.appendChild(el(simples ? 'span' : 'h4', '', itens.length ? itens.length + (itens.length === 1 ? ' item' : ' itens') : 'Nenhum item ainda'));
  const bn = el('button', 'btn peq', '+ Adicionar ' + C.um); bn.type = 'button'; bn.addEventListener('click', () => abrirCms(pg, c, null)); hb.appendChild(bn); h.appendChild(hb); sec.appendChild(h);
  if (C.ajuda) sec.appendChild(el('p', 'nota', C.ajuda));
  if (C.varias) { // várias fotos de uma vez para a galeria
    const inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true;
    const bv = el('button', 'btn sec peq', 'Enviar várias fotos'); bv.type = 'button'; bv.addEventListener('click', () => inp.click());
    inp.addEventListener('change', async () => {
      const fs = [...inp.files], falhas = []; bv.disabled = true;
      for (let n = 0; n < fs.length; n++) {
        bv.textContent = 'Enviando ' + (n + 1) + ' de ' + fs.length + '…';
        try { const f = await reduzirImagem(fs[n], 1600); await api('cmsSalvar', { colecao: real, item: { tipo: 'Foto' }, foto: { tipo: f.tipo, base64: f.base64 } }); }
        catch (e) { if (e.sessao) return; falhas.push(fs[n].name); }
      }
      await carregarCms(pg); if (falhas.length) erro('Estas fotos não foram enviadas: ' + falhas.join(', ') + '. Tente de novo.');
    });
    hb.append(bv, inp);
  }
  const lst = el('div', 'cms-lista'), temFoto = C.campos.some(f => f[2] === 'img');
  itens.forEach((i, pos) => {
    const row = el('article', 'cms-item' + (i.visivel ? '' : ' oculto') + (temFoto ? '' : ' sem-thumb')), [tit, sub] = C.linha(i);
    if (temFoto) { const th = el('div', 'cms-thumb'); if (i.imagem) { const im = el('img'); im.src = UTIL.fotoNoTamanho(i.imagem, 200); im.alt = ''; im.loading = 'lazy'; th.appendChild(im); } else th.appendChild(el('span', '', 'sem foto')); row.appendChild(th); }
    const inf = el('div', 'cms-info'), tb = el('b', '', tit || '(sem título)'); inf.appendChild(tb);
    if (!i.visivel) tb.appendChild(el('span', 'pilula st-Recusado', 'Oculto'));
    if (sub) inf.appendChild(el('span', 'nota', sub));
    const acs = el('div', 'cms-acoes'), bt = (t, cls, f, rot) => { const b = el('button', cls, t); b.type = 'button'; if (rot) b.setAttribute('aria-label', rot); b.addEventListener('click', () => f(b)); acs.appendChild(b); return b; };
    const fazer = async (b, acao, dados) => { b.disabled = true; try { await api(acao, dados); await carregarCms(pg); } catch (e) { if (!e.sessao) erro(e.message); b.disabled = false; } };
    if (C.ordenar && itens.length > 1) [[-1, '↑', 'Subir'], [1, '↓', 'Descer']].forEach(([d, t, rot]) => {
      bt(t, 'btn sec peq', b => { const ids = itens.map(x => x.id); [ids[pos], ids[pos + d]] = [ids[pos + d], ids[pos]]; fazer(b, 'cmsOrdenar', { colecao: real, ids }); }, rot + ' ' + (tit || 'item')).disabled = !itens[pos + d];
    });
    bt('Editar', 'btn sec peq', () => abrirCms(pg, c, i));
    bt(i.visivel ? 'Ocultar' : 'Mostrar', 'btn sec peq', b => fazer(b, 'cmsSalvar', { colecao: real, item: { id: i.id, visivel: !i.visivel } }));
    bt('Excluir', 'btn-excluir', b => confirmarEExecutar(b, 'Confirmar exclusão', async () => { await api('cmsExcluir', { colecao: real, id: i.id }); await carregarCms(pg); }, caixaErro));
    row.append(inf, acs); lst.appendChild(row);
  });
  sec.appendChild(lst); return sec;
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
    else if (tipo === 'link') { inp = campoLink(id, item && item[k], ''); cp.append(lab, inp.no); box.appendChild(cp); ent[k] = { inp, obr, rot }; return; }
    else { inp = el('input'); inp.type = tipo === 'data' ? 'date' : tipo === 'num' ? 'number' : 'text'; if (tipo === 'url') inp.placeholder = 'https://'; }
    inp.id = id;
    inp.value = item ? (item[k] == null || (tipo === 'num' && !item[k]) ? '' : item[k]) : (k === 'data' ? hojeLocal() : '');
    if (tipo === 'sel' && !inp.value) inp.value = ops[0];
    cp.append(lab, inp); box.appendChild(cp); ent[k] = { inp, obr, rot };
  });
  let visivel = null;
  if (!item) { const l = el('label', 'cms-visivel inteiro'); visivel = el('input'); visivel.type = 'checkbox'; visivel.checked = true; l.append(visivel, el('span', '', 'Publicar agora. Desmarque para guardar oculto e publicar depois.')); box.appendChild(l); }
  cmsAtual = { pg, c, item, ent, foto, erro, visivel };
  $('dlg-cms').showModal();
}
$('cms-fechar').addEventListener('click', () => $('dlg-cms').close());
$('f-cms').addEventListener('submit', async e => {
  e.preventDefault();
  const { pg, c, item, ent, foto, erro, visivel } = cmsAtual, C = CMS_COL[c];
  const novo = Object.assign(item ? { id: item.id } : { visivel: visivel.checked }, typeof C.fixo === 'function' ? C.fixo(pg) : C.fixo);
  for (const k of Object.keys(ent)) {
    const v = ent[k].inp.value.trim();
    if (ent[k].obr && !v) return erro('Preencha: ' + ent[k].rot + '.');
    novo[k] = v;
  }
  const req = { colecao: C.lista || c, item: novo };
  if (foto) { const st = foto.estado(); if (st.foto) req.foto = { tipo: st.foto.tipo, base64: st.foto.base64 }; if (st.remover) req.removerImagem = true; if (c === 'galeria' && (st.remover || (!st.foto && !(item && item.imagem)))) return erro('Escolha uma foto.'); }
  const b = $('cms-salvar'); b.disabled = true; b.textContent = 'Salvando…';
  try { await api('cmsSalvar', req); $('dlg-cms').close(); await carregarCms(pg); }
  catch (err) { if (!err.sessao) erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar'; }
});
