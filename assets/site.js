/* Partes comuns do site: topo com menu, rodapé, fotos e páginas montadas a partir de conteudo.js */
(function () {
  const CFG = window.CONFIG || {};
  const C0 = window.CONTEUDO || {};
  const pagina = document.body.dataset.pagina || '';
  const { linkSeguro, fotoNoTamanho } = UTIL;

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  /* ---------- Topo ---------- */
  const LINKS = [
    ['inicio', 'index.html', 'Início'],
    ['sobre', 'sobre.html', 'Sobre nós'],
    ['esportes', 'esportes.html', 'Esportes', [['modalidades', 'modalidades.html', 'Modalidades'], ['campeonatos', 'campeonatos.html', 'Campeonatos']]],
    ['eventos', 'eventos.html', 'Eventos'],
    ['parcerias', 'parcerias.html', 'Parcerias'],
    ['contato', 'contato.html', 'Contato']
  ];
  const topo = document.getElementById('topo');
  if (topo) {
    topo.className = 'topo-wrap gutter';
    topo.innerHTML =
      '<header class="topo">' +
      '  <a class="marca" href="index.html"><img class="logo" data-logo alt="Logo" hidden><span class="selo" data-sigla></span>' +
      '    <span class="txt"><b data-org></b><small data-org-completo></small></span></a>' +
      '  <button class="btn-menu" type="button" aria-expanded="false" aria-controls="menu">☰ Menu</button>' +
      '  <nav class="menu" id="menu" aria-label="Principal"></nav>' +
      '</header>';
    const nav = topo.querySelector('nav');
    const item = ([id, href, rot]) => { const a = el('a', '', rot); a.href = href; if (id === pagina) a.setAttribute('aria-current', 'page'); return a; };
    LINKS.forEach(l => {
      const a = item(l), subs = l[3];
      if (!subs) return nav.appendChild(a);
      // Item com subpáginas: abre ao passar o mouse, pelo teclado ou na setinha
      const g = el('div', 'tem-sub'), bt = el('button', 'abre-sub', '▾'), sm = el('div', 'submenu');
      bt.type = 'button'; bt.setAttribute('aria-label', 'Mostrar páginas de ' + l[2]);
      if (subs.some(x => x[0] === pagina)) a.classList.add('ativa');
      subs.forEach(x => sm.appendChild(item(x)));
      const abrir = v => { g.classList.toggle('aberto', v); bt.setAttribute('aria-expanded', String(v)); }; abrir(false);
      bt.addEventListener('click', () => abrir(!g.classList.contains('aberto')));
      g.addEventListener('keydown', e => { if (e.key === 'Escape') { abrir(false); bt.focus(); } });
      document.addEventListener('click', e => { if (!g.contains(e.target)) abrir(false); });
      g.append(a, bt, sm); nav.appendChild(g);
    });
    const membro = el('a', 'btn-membro'); membro.href = 'membros.html';
    membro.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
    membro.appendChild(document.createTextNode('Área do membro'));
    if (pagina === 'membros') membro.setAttribute('aria-current', 'page');
    nav.appendChild(membro);
    const bt = topo.querySelector('.btn-menu');
    bt.addEventListener('click', () => { const ab = nav.classList.toggle('aberto'); bt.setAttribute('aria-expanded', String(ab)); });
    const sub = topo.querySelector('[data-org-completo]'); sub.textContent = CFG.NOME_COMPLETO || '';
  }

  /* ---------- Rodapé ---------- */
  const rod = document.getElementById('rodape');
  if (rod) {
    rod.className = 'rodape gutter';
    const inn = el('div', 'rodape-in');
    const esq = el('div'); esq.style.display = 'grid'; esq.style.gap = '4px';
    esq.append(el('b', '', CFG.NOME_ORGANIZACAO || ''), el('small', '', '© ' + new Date().getFullYear() + ' ' + (CFG.NOME_COMPLETO || CFG.NOME_ORGANIZACAO || '') + '. Todos os direitos reservados.'));
    const redes = el('div', 'redes');
    (C0.redes || []).forEach(r => { if (!r.link) return; const a = el('a', '', r.nome); a.href = r.link; if (/^https?:/.test(r.link)) { a.target = '_blank'; a.rel = 'noopener'; } redes.appendChild(a); });
    [['Privacidade', 'privacidade.html#privacidade'], ['Termos de uso', 'privacidade.html#termos']].forEach(([t, h]) => { const a = el('a', '', t); a.href = h; redes.appendChild(a); });
    const m = el('a', '', 'Área do membro'); m.href = 'membros.html'; redes.appendChild(m);
    inn.append(esq, redes); rod.appendChild(inn);
  }

  if (window.API) API.aplicarMarca();

  /* ---------- Utilidades ---------- */
  function foto(src, alt, cls) {
    const f = el('div', 'foto' + (cls ? ' ' + cls : ''));
    f.appendChild(el('span', 'vazio-foto', 'Sua foto aqui'));
    if (src) {
      const img = el('img'); img.alt = alt || '';
      const capa = cls === 'capa'; // a capa aparece primeiro: não espera a rolagem
      if (capa) img.fetchPriority = 'high'; else img.loading = 'lazy';
      img.onload = () => f.classList.add('com-img'); img.onerror = () => img.remove();
      if (fotoNoTamanho(src, 480) !== src) { // o navegador escolhe a menor que serve para a tela
        img.sizes = capa ? '(max-width: 860px) 94vw, 520px' : '(max-width: 700px) 94vw, 380px';
        img.srcset = [480, 800, 1200].map(l => fotoNoTamanho(src, l) + ' ' + l + 'w').join(', ');
      }
      img.src = fotoNoTamanho(src, 800); f.appendChild(img);
    }
    return f;
  }
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dataBonita(s) {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? Number(m[3]) + ' ' + MESES[Number(m[2]) - 1] + ' ' + m[1] : String(s || '');
  }
  function card(item, opts) {
    const link = linkSeguro(item.link), c = el(link ? 'a' : 'article', 'card');
    if (link) { c.href = link; if (/^https?:/.test(link)) { c.target = '_blank'; c.rel = 'noopener'; } }
    c.appendChild(foto(item.imagem, item.titulo || item.nome));
    const corpo = el('div', 'card-corpo');
    if (opts && opts.chip) corpo.appendChild(el('span', 'data-chip', opts.chip));
    corpo.appendChild(el('h3', '', item.titulo || item.nome || ''));
    if (opts && opts.sub) corpo.appendChild(el('span', 'eyebrow', opts.sub));
    const txt = item.resumo || item.descricao;
    if (txt) corpo.appendChild(el('p', '', txt));
    if (link) corpo.appendChild(el('span', 'mais', 'Saiba mais →'));
    c.appendChild(corpo);
    return c;
  }
  function emBreve(alvo, titulo, texto) {
    const b = el('div', 'em-breve');
    const ic = el('div', 'icone');
    ic.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>';
    b.append(ic, el('h2', '', titulo), el('p', '', texto));
    alvo.appendChild(b);
  }
  const $ = id => document.getElementById(id);
  const set = (id, t) => { const e = $(id); if (e) e.textContent = t || ''; };

  /* ---------- Conteúdo editado pelo painel (planilha) ----------
     O site mostra primeiro a cópia mais nova entre a guardada no navegador e a
     publicada em conteudo-painel.js, e depois atualiza com a planilha. Sem API ou se a planilha falhar, usa conteudo.js. */
  function mesclar(base, P) {
    const C = JSON.parse(JSON.stringify(base || {}));
    const T = (P && P.textos) || {}, L = (P && P.colecoes) || {};
    const ativo = n => L[n] && L[n].ativo, itens = n => (L[n] && L[n].itens) || [];
    const pg = n => (C[n] = C[n] || {});
    const txt = (n, campo, chave) => { if (T[chave]) pg(n)[campo] = T[chave]; };
    ['chamada', 'titulo', 'texto', 'imagem'].forEach(k => txt('inicio', k, 'inicio.' + k));
    if (T['inicio.botaoTexto']) pg('inicio').botao = { texto: T['inicio.botaoTexto'], link: T['inicio.botaoLink'] || (C.inicio.botao && C.inicio.botao.link) || 'sobre.html' };
    ['sobre', 'eventos', 'esportes', 'modalidades', 'campeonatos', 'parcerias'].forEach(n => { txt(n, 'titulo', n + '.titulo'); txt(n, 'texto', n + '.texto'); });
    if (ativo('noticias')) pg('inicio').noticias = itens('noticias');
    if (ativo('sobre')) {
      pg('sobre').artigos = itens('sobre').filter(i => i.tipo !== 'Foto').map(i => ({ titulo: i.titulo, paragrafos: String(i.texto || '').split(/\n\s*\n|\n/).filter(x => x.trim()), imagem: i.imagem, legenda: i.legenda }));
      C.sobre.galeria = itens('sobre').filter(i => i.tipo === 'Foto').map(i => ({ imagem: i.imagem, legenda: i.legenda }));
    }
    if (ativo('agenda')) pg('eventos').lista = itens('agenda');
    if (ativo('modalidades')) pg('modalidades').lista = itens('modalidades');
    if (ativo('campeonatos')) pg('campeonatos').lista = itens('campeonatos');
    if (ativo('parcerias')) pg('parcerias').lista = itens('parcerias');
    return C;
  }

  /* ---------- Modalidades: escolha e inscrição ---------- */
  const marcadas = new Set(); // sobrevive quando o conteúdo é atualizado por trás
  function renderModalidades(M) {
    set('p-titulo', M.titulo || 'Modalidades'); set('p-texto', M.texto || 'Escolha uma ou mais modalidades e faça sua inscrição.');
    const lista = M.lista || [], abertas = lista.filter(m => m.inscricoes !== 'Fechadas'), l = $('lista'); l.innerHTML = '';
    [...marcadas].forEach(id => { if (!abertas.some(m => m.id === id)) marcadas.delete(id); });
    $('inscricao').hidden = !abertas.length; $('mod-grade').classList.toggle('so-lista', !abertas.length);
    if (!lista.length) { l.className = ''; emBreve(l, 'Em breve', 'As modalidades vão aparecer aqui. Enquanto isso, fale com a gente pelo Contato.'); return; }
    l.className = 'modalidades';
    lista.forEach(m => {
      const aberta = m.inscricoes !== 'Fechadas', c = el(aberta ? 'label' : 'article', 'modalidade' + (aberta ? '' : ' fechada'));
      if (m.imagem) c.appendChild(foto(m.imagem, m.nome));
      const t = el('div', 'mod-txt'); t.appendChild(el('h3', '', m.nome));
      const quando = [m.horario, m.local].filter(Boolean).join(' · '); if (quando) t.appendChild(el('span', 'eyebrow', quando));
      if (m.descricao) t.appendChild(el('p', '', m.descricao));
      if (aberta) {
        const op = el('span', 'mod-op'), i = el('input'); i.type = 'checkbox'; i.name = 'modalidade'; i.value = m.id; i.checked = marcadas.has(m.id);
        const r = el('span', '', ''), pintar = () => { r.textContent = i.checked ? 'Escolhida' : 'Quero participar'; c.classList.toggle('escolhida', i.checked); }; pintar();
        i.setAttribute('aria-label', 'Quero participar de ' + m.nome);
        i.addEventListener('change', () => { i.checked ? marcadas.add(m.id) : marcadas.delete(m.id); pintar(); resumo(); $('i-aviso').hidden = true; });
        op.append(i, r); t.appendChild(op);
      } else t.appendChild(el('span', 'mod-op', 'Inscrições fechadas'));
      c.appendChild(t); l.appendChild(c);
    });
    const resumo = () => {
      const n = abertas.filter(m => marcadas.has(m.id)).map(m => m.nome);
      $('i-escolhas').textContent = n.length ? n.join(', ') : 'Nenhuma ainda. Marque ao lado ou acima as que você quer.';
      $('i-enviar').textContent = n.length > 1 ? 'Inscrever em ' + n.length + ' modalidades' : 'Fazer inscrição';
    };
    limparEscolhas = () => { marcadas.clear(); renderModalidades(M); };
    resumo();
  }
  let limparEscolhas = () => {};

  /* ---------- Campeonatos: categorias, próximos e já jogados ---------- */
  function jaJogado(c) { return !!c.resultado || String(c.fim || c.data || '9') < UTIL.hojeLocal(); }
  let categoria = '';
  function renderCampeonatos(P) {
    set('p-titulo', P.titulo || 'Campeonatos'); set('p-texto', P.texto || 'O que vem pela frente e o que a gente já conquistou.');
    const todos = P.lista || [], chave = c => String(c.categoria || '').trim().toLowerCase(), cats = new Map();
    todos.forEach(c => { if (chave(c) && !cats.has(chave(c))) cats.set(chave(c), c.categoria.trim()); });
    if (!cats.has(categoria)) categoria = '';
    const f = $('categorias'); f.innerHTML = ''; f.hidden = !cats.size;
    if (cats.size) [['', 'Todas']].concat([...cats].sort((a, b) => a[1].localeCompare(b[1]))).forEach(([k, nome]) => {
      const b = el('button', 'categoria', nome); b.type = 'button'; b.setAttribute('aria-pressed', String(k === categoria));
      b.addEventListener('click', () => { categoria = k; renderCampeonatos(P); const x = [...f.children].find(y => y.getAttribute('aria-pressed') === 'true'); if (x) x.focus(); }); f.appendChild(b);
    });
    const lista = todos.filter(c => !categoria || chave(c) === categoria), por = (a, b) => String(a.data).localeCompare(String(b.data));
    const prox = lista.filter(c => !jaJogado(c)).sort(por), fim = lista.filter(jaJogado).sort((a, b) => por(b, a));
    const l = $('proximos'); l.innerHTML = ''; l.className = 'parcerias';
    if (prox.length) prox.forEach(c => l.appendChild(cartaoCampeonato(c)));
    else { l.className = ''; l.appendChild(el('p', 'lead', 'Nenhum campeonato marcado por enquanto.')); }
    const j = $('jogados'); j.innerHTML = ''; $('sec-jogados').hidden = !fim.length; fim.forEach(c => j.appendChild(cartaoCampeonato(c)));
  }
  function cartaoCampeonato(x) {
    const link = linkSeguro(x.link), c = el(link ? 'a' : 'article', 'parceiro campeonato');
    if (link) { c.href = link; if (/^https?:/.test(link)) { c.target = '_blank'; c.rel = 'noopener'; } }
    const topo = el('div', 'parceiro-logo');
    if (x.imagem) { const im = el('img'); im.src = fotoNoTamanho(x.imagem, 800); im.alt = x.nome; im.loading = 'lazy'; topo.appendChild(im); }
    else topo.appendChild(el('span', '', String(x.nome || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()));
    if (x.resultado) topo.appendChild(el('b', 'camp-resultado' + (/campe|1º|1o|ouro/i.test(x.resultado) && !/vice/i.test(x.resultado) ? ' ouro' : /2º|2o|vice|prata/i.test(x.resultado) ? ' prata' : /3º|3o|bronze/i.test(x.resultado) ? ' bronze' : ''), x.resultado));
    const corpo = el('div', 'parceiro-corpo');
    corpo.append(el('span', 'data-chip', dataBonita(x.data) + (x.fim && x.fim !== x.data ? ' a ' + dataBonita(x.fim) : '')), el('h3', '', x.nome));
    const onde = [x.categoria, x.local].filter(Boolean).join(' · '); if (onde) corpo.appendChild(el('span', 'eyebrow', onde));
    if (x.descricao) corpo.appendChild(el('p', '', x.descricao));
    if (link) corpo.appendChild(el('span', 'mais', 'Saiba mais →'));
    c.append(topo, corpo); return c;
  }

  function render(C) {
    if (pagina === 'inicio' && C.inicio) {
      const I = C.inicio;
      set('h-chamada', I.chamada); set('h-titulo', I.titulo); set('h-texto', I.texto);
      const b = $('h-botao'); if (I.botao && I.botao.texto) { b.hidden = false; b.textContent = I.botao.texto; b.href = linkSeguro(I.botao.link) || '#'; } else b.hidden = true;
      const hf = $('h-foto'); hf.innerHTML = ''; hf.appendChild(foto(I.imagem, 'Foto de capa', 'capa'));
      const nums = $('numeros'); nums.innerHTML = '';
      if (I.numeros && I.numeros.length) { nums.hidden = false; I.numeros.forEach(n => { const d = el('div', 'numero'); d.append(el('b', '', n.valor), el('span', '', n.rotulo)); nums.appendChild(d); }); }
      else nums.hidden = true;
      const lista = $('noticias'); lista.innerHTML = '';
      const ns = (I.noticias || []).slice().sort((a, c) => String(c.data).localeCompare(String(a.data)));
      if (ns.length) ns.forEach(n => lista.appendChild(card(n, { chip: dataBonita(n.data) })));
      else emBreve(lista, 'Nenhuma novidade por enquanto', 'Volte em breve para ver as notícias.');
    }

    if (pagina === 'sobre' && C.sobre) {
      const S = C.sobre;
      set('s-titulo', S.titulo); set('s-texto', S.texto);
      const arts = $('artigos'); arts.innerHTML = '';
      (S.artigos || []).forEach(a => {
        const art = el('article', 'artigo');
        const fig = el('figure', 'artigo-foto'); fig.appendChild(foto(a.imagem, a.legenda || a.titulo));
        if (a.legenda) fig.appendChild(el('figcaption', '', a.legenda));
        const t = el('div', 'artigo-txt'); t.appendChild(el('h2', '', a.titulo || ''));
        (a.paragrafos || []).forEach(p => t.appendChild(el('p', '', p)));
        art.append(fig, t); arts.appendChild(art);
      });
      const gal = $('galeria'); gal.innerHTML = '';
      $('sec-galeria').hidden = !(S.galeria || []).length;
      (S.galeria || []).forEach(g => {
        const f = el('figure');
        const ft = foto(g.imagem, g.legenda);
        if (linkSeguro(g.imagem)) { const a = el('a'); a.href = linkSeguro(g.imagem); a.target = '_blank'; a.rel = 'noopener'; a.appendChild(ft); f.appendChild(a); } else f.appendChild(ft);
        if (g.legenda) f.appendChild(el('figcaption', '', g.legenda));
        gal.appendChild(f);
      });
    }

    if (pagina === 'esportes' && C.esportes) {
      set('p-titulo', C.esportes.titulo); set('p-texto', C.esportes.texto);
      const n = ((C.modalidades || {}).lista || []).length, prox = ((C.campeonatos || {}).lista || []).filter(c => !jaJogado(c)).length;
      set('e-modalidades', n ? n + (n === 1 ? ' modalidade' : ' modalidades') : 'Em breve');
      set('e-campeonatos', prox ? prox + (prox === 1 ? ' campeonato' : ' campeonatos') + ' pela frente' : 'Calendário e resultados');
    }

    if (pagina === 'modalidades') renderModalidades(C.modalidades || {});
    if (pagina === 'campeonatos') renderCampeonatos(C.campeonatos || {});

    if (pagina === 'eventos' && C.eventos) {
      const E = C.eventos;
      set('p-titulo', E.titulo); set('p-texto', E.texto);
      const hoje = UTIL.hojeLocal();
      const todos = (E.lista || []).slice().sort((a, c) => String(a.data).localeCompare(String(c.data)));
      const prox = todos.filter(e => !e.data || String(e.data) >= hoje), pass = todos.filter(e => e.data && String(e.data) < hoje).reverse();
      const l = $('lista'); l.innerHTML = ''; l.className = 'cards';
      if (prox.length) prox.forEach(e => l.appendChild(card(e, { chip: dataBonita(e.data), sub: e.local })));
      else { l.className = ''; emBreve(l, 'Em breve', 'A agenda de eventos vai aparecer aqui. Siga a gente nas redes para não perder nada.'); }
      const p = $('passados'); p.innerHTML = ''; $('sec-passados').hidden = !pass.length;
      pass.forEach(e => p.appendChild(card(e, { chip: dataBonita(e.data), sub: e.local })));
    }

    if (pagina === 'parcerias') {
      const P = C.parcerias || {};
      set('p-titulo', P.titulo || 'Parcerias');
      set('p-texto', P.texto || 'Empresas e marcas que apoiam a gente e oferecem vantagens para os nossos membros.');
      const l = $('lista'); l.innerHTML = ''; l.className = 'parcerias';
      const ps = P.lista || [];
      if (!ps.length) { l.className = ''; emBreve(l, 'Em breve', 'Nossas parcerias vão aparecer aqui. Quer ser parceiro? Fale com a gente pelo Contato.'); }
      ps.forEach(x => {
        const link = linkSeguro(x.link), c = el(link ? 'a' : 'article', 'parceiro');
        if (link) { c.href = link; if (/^https?:/.test(link)) { c.target = '_blank'; c.rel = 'noopener'; } }
        const logo = el('div', 'parceiro-logo');
        if (x.imagem) { const im = el('img'); im.src = fotoNoTamanho(x.imagem, 480); im.alt = x.nome; im.loading = 'lazy'; logo.appendChild(im); }
        else logo.appendChild(el('span', '', String(x.nome || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()));
        const corpo = el('div', 'parceiro-corpo');
        corpo.appendChild(el('h3', '', x.nome));
        if (x.beneficios) { const bf = el('div', 'beneficio'); bf.append(el('span', 'eyebrow', 'Benefício'), el('p', '', x.beneficios)); corpo.appendChild(bf); }
        if (link) corpo.appendChild(el('span', 'mais', 'Conhecer →'));
        c.append(logo, corpo); l.appendChild(c);
      });
    }
  }

  const DINAMICAS = ['inicio', 'sobre', 'esportes', 'modalidades', 'campeonatos', 'eventos', 'parcerias'];
  if (DINAMICAS.indexOf(pagina) >= 0) {
    const CHAVE = 'site-publico-v1';
    let guardado = null;
    try { guardado = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { }
    const publicado = window.CONTEUDO_PAINEL;
    if (publicado && publicado.textos && !(guardado && String(guardado.em || '') > publicado.em)) guardado = publicado;
    const usaApi = window.API && API.configurado();
    if (!usaApi) render(C0);
    else {
      if (guardado) render(mesclar(C0, guardado));
      else document.body.classList.add('carregando');
      API.post({ action: 'publico' }).then(P => {
        const novo = { textos: P.textos, colecoes: P.colecoes }, igual = guardado && JSON.stringify([novo.textos, novo.colecoes]) === JSON.stringify([guardado.textos, guardado.colecoes]);
        novo.em = new Date().toISOString();
        try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch (e) { }
        if (!igual) render(mesclar(C0, novo));
      }).catch(() => { if (!guardado) render(C0); })
        .finally(() => document.body.classList.remove('carregando'));
    }
  }

  if (pagina === 'modalidades') {
    const f = $('f-inscricao'), box = $('i-aviso'), btn = $('i-enviar'), msg = (c, t) => { box.className = 'aviso ' + c; box.textContent = t; box.hidden = false; };
    f.telefone.addEventListener('input', () => {
      const d = f.telefone.value.replace(/\D/g, '').slice(0, 11);
      if (f.telefone.selectionStart === f.telefone.value.length) f.telefone.value = d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length > 10 ? 7 : 6) + '-' + d.slice(d.length > 10 ? 7 : 6) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
    });
    f.addEventListener('submit', async e => {
      e.preventDefault(); box.hidden = true;
      if (f.nome.value.trim().length < 3) return msg('erro', 'Informe seu nome completo.');
      if (!/^\d{10,11}$/.test(f.telefone.value.replace(/\D/g, ''))) return msg('erro', 'Confira o celular: use o DDD, por exemplo (48) 99999-9999.');
      if (!f.email.value || !f.email.checkValidity()) return msg('erro', 'Confira o e-mail: ele parece incompleto.');
      if (!/^[a-z0-9.\s-]{4,24}$/i.test(f.matricula.value.trim())) return msg('erro', 'Confira a matrícula: use só letras e números.');
      if (!marcadas.size) return msg('erro', 'Escolha pelo menos uma modalidade.');
      btn.disabled = true; const rot = btn.textContent; btn.textContent = 'Enviando…';
      try {
        const r = await API.post({ action: 'inscrever', nome: f.nome.value, telefone: f.telefone.value, email: f.email.value, matricula: f.matricula.value, modalidades: [...marcadas], site: f.site.value });
        f.reset(); limparEscolhas(); msg('info', 'Inscrição recebida em ' + (r.modalidades || []).join(', ') + '! A Diretoria de Esportes vai falar com você.');
      } catch (err) { msg('erro', err.message); btn.textContent = rot; }
      finally { btn.disabled = false; box.scrollIntoView({ block: 'nearest' }); }
    });
  }

  if (pagina === 'contato' && C0.contato) {
    const K = C0.contato;
    set('c-titulo', K.titulo); set('c-texto', K.texto);
    const sel = $('assunto');
    (K.assuntos || []).forEach(a => { const o = el('option', '', a); o.value = a; sel.appendChild(o); });
    const info = $('info');
    [['E-mail', K.email, K.email ? 'mailto:' + K.email : ''], ['Instagram', K.instagram, K.instagram ? 'https://instagram.com/' + String(K.instagram).replace(/^@/, '') : ''], ['Onde estamos', K.endereco, '']]
      .forEach(([rot, val, link]) => {
        if (!val) return;
        const d = el('div', 'info-item'); d.appendChild(el('b', '', rot));
        if (link) { const a = el('a', '', val); a.href = link; if (/^https?:/.test(link)) { a.target = '_blank'; a.rel = 'noopener'; } d.appendChild(a); }
        else d.appendChild(el('span', '', val));
        info.appendChild(d);
      });

    $('f-contato').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, box = $('c-aviso'), btn = $('c-enviar');
      box.hidden = true;
      if (!f.nome.value.trim() || !f.mensagem.value.trim()) { box.className = 'aviso erro'; box.textContent = 'Preencha seu nome e a mensagem.'; box.hidden = false; return; }
      if (!f.email.checkValidity() || !f.email.value) { box.className = 'aviso erro'; box.textContent = 'Confira o e-mail: ele parece incompleto.'; box.hidden = false; return; }
      btn.disabled = true; btn.textContent = 'Enviando…';
      try {
        await API.post({ action: 'contato', nome: f.nome.value, email: f.email.value, assunto: f.assunto.value, mensagem: f.mensagem.value, site: f.site.value });
        f.reset();
        box.className = 'aviso info'; box.textContent = 'Mensagem enviada! Vamos responder no seu e-mail assim que possível.'; box.hidden = false;
      } catch (err) {
        box.className = 'aviso erro'; box.textContent = 'A mensagem não foi enviada: ' + err.message; box.hidden = false;
      } finally { btn.disabled = false; btn.textContent = 'Enviar mensagem'; }
    });
  }

  /* Privacidade e termos: textos em conteudo.js > legal */
  if (pagina === 'legal' && C0.legal) {
    set('g-atualizado', 'Última atualização: ' + dataBonita(C0.legal.atualizado));
    ['privacidade', 'termos'].forEach(k => {
      const doc = C0.legal[k], alvo = $(k); if (!doc) return;
      alvo.appendChild(el('h2', '', doc.titulo));
      if (doc.abertura) alvo.appendChild(el('p', '', doc.abertura));
      doc.secoes.forEach(s => {
        alvo.appendChild(el('h3', '', s.titulo));
        (s.texto || []).forEach(t => alvo.appendChild(el('p', '', t)));
        if (s.lista) { const ul = el('ul'); s.lista.forEach(t => ul.appendChild(el('li', '', t))); alvo.appendChild(ul); }
      });
    });
    // O texto entra depois de a página abrir: vai até a parte pedida no link
    if (location.hash === '#termos') $('termos').scrollIntoView();
  }

  window.SITE = { foto, el, dataBonita };
})();
