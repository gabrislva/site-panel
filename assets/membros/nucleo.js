// Núcleo da Área do membro: estado, chamadas à API, login, avisos, cargos e navegação entre abas.

const $ = id => document.getElementById(id);
const { lerValor, hojeLocal } = UTIL;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

let token = '', perfil = null, pedidos = [], filtroStatus = 'Pendente', atual = null, rbCfgCarregada = false;
let correcao = null, manterCorrecao = false, membros = [], membroAtual = null;
// Áreas e cargos: os mesmos nomes de AREAS e PAPEIS no Code.gs
const AREAS = ['Financeiro', 'Gestão de Pessoas', 'Marketing', 'Comercial', 'Esportes', 'Conselho', 'Eventos'];
const diretoria = area => 'Diretoria de ' + area;
const PRES = 'Presidência', GP = diretoria('Gestão de Pessoas'), FIN = diretoria('Financeiro');
const PAPEIS = ['Membro', ...AREAS.map(diretoria), PRES];
const areaDoCargo = papel => AREAS.find(a => diretoria(a) === papel) || '';
// O Code.gs anterior não informa a área. Enquanto ele estiver publicado, os cargos novos não podem ser gravados.
let servidorAntigo = false;
const AVISO_SERVIDOR = 'O servidor está desatualizado. Cole o novo Code.gs no Apps Script, rode a função configurar e publique uma nova versão.';
try { token = localStorage.getItem('portal-token') || ''; } catch (e) {}
const guardar = t => { token = t; try { t ? localStorage.setItem('portal-token', t) : localStorage.removeItem('portal-token'); } catch (e) {} };

// Toda chamada do portal leva o token; sessão expirada volta para o login
let chamadas = 0;
async function api(acao, dados) {
  document.body.classList.toggle('ocupado', ++chamadas > 0); // faixa fina no topo enquanto atualiza
  try { return await API.post(Object.assign({ action: acao, token }, dados || {})); }
  catch (e) { if (e.sessao) { sairLocal(); mostrarErroLogin(e.message); } throw e; }
  finally { document.body.classList.toggle('ocupado', --chamadas > 0); }
}
// Ao voltar para uma aba, o que já foi carregado continua na tela e é atualizado por trás.
// Só a primeira vez mostra "Carregando…".
const jaCarregou = {};

/* ---------- Login ---------- */
// Mostra uma das telas de entrada: login, esqueci ou redefinir (senha.js)
function mostrarEntrada(qual) {
  $('tela-portal').hidden = true; $('tela-login').hidden = false;
  ['login', 'esqueci', 'redefinir'].forEach(n => { $('entrada-' + n).hidden = n !== qual; });
}
function avisoLogin(tipo, m) { $('l-erro').className = 'aviso inteiro ' + tipo; $('l-erro').textContent = m; $('l-erro').hidden = false; }
function mostrarErroLogin(m) { avisoLogin('erro', m); }
let ultimoEmail = ''; // quem estava usando esta página antes de a sessão expirar
$('f-login').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('l-email').value.trim(), senha = $('l-senha').value;
  $('l-erro').hidden = $('l-tentar').hidden = true;
  if (!email || !senha) { mostrarErroLogin('Preencha o e-mail e a senha.'); return; }
  if (!API.configurado()) { mostrarErroLogin('Sistema ainda não configurado: preencha API_URL em config.js.'); return; }
  const b = $('l-entrar'); b.disabled = true; b.textContent = 'Entrando…';
  try {
    const r = await API.post({ action: 'login', email, senha, inicio: querInicio() });
    guardar(r.token); $('l-senha').value = '';
    if (ultimoEmail && ultimoEmail !== r.perfil.email) { location.reload(); return; } // entrou outra pessoa: apaga o que a anterior carregou
    await abrirPortal(r);
  } catch (err) { mostrarErroLogin(err.message); }
  finally { b.disabled = false; b.textContent = 'Entrar'; }
});

// Sessão expirada: volta para o login. Fecha as janelas abertas, que ficariam por cima dele.
function sairLocal() {
  if (perfil) ultimoEmail = perfil.email;
  guardar(''); perfil = null;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  mostrarEntrada('login');
}
// Sair: recarrega a página para apagar da memória tudo que foi carregado (pedidos, PIX, membros…)
$('b-sair').addEventListener('click', async () => {
  const saida = API.post({ action: 'sair', token }).catch(() => {});
  sairLocal();
  await Promise.race([saida, new Promise(ok => setTimeout(ok, 3000))]);
  history.replaceState(null, '', location.pathname); location.reload();
});

const querInicio = () => !location.hash || location.hash === '#inicio';
// O login já traz tudo que a primeira tela precisa; ao recarregar a página, vem na ação "eu"
async function abrirPortal(doLogin) {
  const r = doLogin && doLogin.avisos ? doLogin : await api('eu', { inicio: querInicio() });
  dashPronto = r.dash || null;
  perfil = r.perfil; servidorAntigo = perfil.area === undefined;
  if (AREAS.includes(perfil.papel)) perfil.papel = diretoria(perfil.papel);
  filtroStatus = perfil.papel === PRES ? 'Aprovado' : 'Pendente';
  $('tela-login').hidden = true; $('tela-portal').hidden = false;
  $('p-nome').textContent = perfil.nome || perfil.email; $('p-email').textContent = perfil.email; $('p-papel').textContent = perfil.papel + (perfil.papel === 'Membro' && perfil.area ? ' · ' + perfil.area : ''); mostrarMinhaFoto();
  $('ola').textContent = 'Olá, ' + (perfil.nome || '').split(' ')[0] + '!';
  document.querySelectorAll('[data-papeis]').forEach(x => { x.hidden = x.dataset.papeis.split(',').indexOf(perfil.papel) < 0; });
  // Mural
  avisos = r.avisos; avisosTodos = false; renderAvisos();
  $('p-erro').hidden = true;
  if (servidorAntigo) { $('p-erro').textContent = AVISO_SERVIDOR; $('p-erro').hidden = false; }
  if (!r.reembolsoAtivo) { $('p-erro').textContent = 'O reembolso não está disponível: rode a função configurar no Apps Script.'; $('p-erro').hidden = false; }
  if (podeAprovar()) carregarAprovacao(true);
  rota();
}
let avisos = [], avisosTodos = false;
function renderAvisos() {
  const av = $('avisos'); av.innerHTML = '';
  if (!avisos.length) av.appendChild(el('p', 'nota', 'Nenhum aviso no momento.'));
  (avisosTodos ? avisos : avisos.slice(0, 3)).forEach(a => { const d = el('article', 'aviso-item'); d.append(el('span', 'data-chip', SITE.dataBonita(a.data)), el('b', '', a.titulo), el('p', '', a.texto)); av.appendChild(d); });
  const mais = $('avisos-mais'); mais.hidden = avisos.length <= 3;
  mais.textContent = avisosTodos ? 'Mostrar só os mais recentes' : 'Ver todos os avisos (' + avisos.length + ')';
}
$('avisos-mais').addEventListener('click', () => { avisosTodos = !avisosTodos; renderAvisos(); });
$('lado-toggle').addEventListener('click', () => { const ab = $('lado').classList.toggle('aberto'); $('lado-toggle').setAttribute('aria-expanded', String(ab)); });
const podeAprovar = () => perfil && [FIN, PRES].indexOf(perfil.papel) >= 0;
const ehPres = () => perfil && perfil.papel === PRES;
const podeGerir = () => perfil && [PRES, GP].indexOf(perfil.papel) >= 0;

/* ---------- Navegação (#inicio, #novo, #meus, #aprovar, #conta) ---------- */
function rota() {
  if (!perfil) return;
  let aba = location.hash.slice(1) || 'inicio';
  if (!document.querySelector('[data-painel="' + aba + '"]') || (aba === 'aprovar' && !podeAprovar()) || (aba === 'membros' && !podeGerir()) || (['estoque', 'compras', 'caixa'].indexOf(aba) >= 0 && !podeAprovar()) || (aba === 'eventos' && !podeGerir()) || (aba.indexOf('site-') === 0 && !podeSite(aba.slice(5)))) aba = 'inicio';
  const noMenu = ['site-sobre', 'site-contato'].indexOf(aba) >= 0 ? 'site-inicio' : aba; // subabas do mesmo item do menu
  document.querySelectorAll('[data-painel]').forEach(s => s.hidden = s.dataset.painel !== aba);
  document.querySelectorAll('.lado [data-aba]').forEach(b => b.setAttribute('aria-current', String(b.dataset.aba === noMenu)));
  const atual = document.querySelector('.lado [data-aba="' + noMenu + '"]'); $('lado-atual').textContent = atual ? atual.textContent.trim() : '';
  $('lado').classList.remove('aberto'); $('lado-toggle').setAttribute('aria-expanded', 'false');
  if (aba === 'novo') { carregarRbConfig(); if (manterCorrecao) manterCorrecao = false; else if (correcao) sairCorrecao(); }
  else if (correcao) sairCorrecao();
  if (aba === 'membros') carregarMembros();
  if (aba === 'inicio') carregarDash();
  if (aba === 'vendas') { carregarItens(); carregarVendas(); }
  if (aba === 'estoque') carregarItens();
  if (aba === 'compras') { carregarItens(); carregarCompras(); }
  if (aba === 'caixa') carregarCaixa();
  if (aba === 'atividades') carregarAtividades();
  if (aba === 'inscricoes') carregarInscricoes();
  if (aba === 'eventos') carregarEventos();
  if (aba.indexOf('site-') === 0) carregarCms(aba.slice(5), true);
  if (aba === 'meus') carregarMeus();
  if (aba === 'aprovar') carregarAprovacao();
}
window.addEventListener('hashchange', rota);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-aba],[data-ir]');
  if (b && $('tela-portal').contains(b)) { location.hash = b.dataset.aba || b.dataset.ir; window.scrollTo({ top: 0 }); }
});

// Botões que pedem um segundo clique para confirmar. Se a ação falhar, o botão volta ao normal.
async function confirmarEExecutar(btn, textoConfirmar, acao, caixaErro, textoExecutando) {
  const normal = () => { delete btn.dataset.confirmar; btn.textContent = btn.dataset.rotulo; btn.classList.remove('confirmar'); btn.disabled = false; };
  if (!btn.dataset.confirmar) {
    const vez = String(Date.now());
    btn.dataset.rotulo = btn.textContent; btn.dataset.confirmar = vez; btn.textContent = textoConfirmar; btn.classList.add('confirmar');
    setTimeout(() => { if (btn.dataset.confirmar === vez && !btn.disabled) normal(); }, 5000);
    return;
  }
  btn.disabled = true; btn.textContent = textoExecutando || 'Salvando…'; caixaErro.hidden = true;
  try { await acao(); }
  catch (err) { if (!err.sessao) { caixaErro.textContent = err.message; caixaErro.hidden = false; } }
  finally { normal(); }
}

/** Falha ao carregar uma lista: na primeira vez, no lugar dela; depois, num aviso, mantendo o que já estava na tela. */
function erroAoAtualizar(e, haviaDados, vazio, caixaErro) {
  if (e.sessao) return;
  if (!haviaDados) { vazio.hidden = false; vazio.textContent = e.message; return; }
  caixaErro.textContent = 'Não foi possível atualizar. Os dados abaixo podem estar desatualizados. ' + e.message; caixaErro.hidden = false;
}
