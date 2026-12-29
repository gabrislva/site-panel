/**
 * © ATECO UFSC e gabrislva. Todos os direitos reservados. Veja o arquivo LICENSE.
 *
 * Portal da Instituição — backend em Google Apps Script
 * ------------------------------------------------------
 * TUDO em uma planilha só:
 *   Config | Membros | Avisos | Contatos | Reembolsos | Categorias e projetos |
 *   Itens | Vendas | Compras | Caixa | Eventos | Presenças | Atividades | Inscrições | E-mails |
 *   Site · Textos | Site · Notícias | Site · Sobre | Site · Eventos | Site · Números | Site · Seções livres | Site · História | Site · Equipe | Site · Modalidades | Site · Campeonatos | Site · Parcerias
 *
 * 1) Crie uma planilha nova, abra Extensões > Apps Script e cole este arquivo.
 * 2) Rode `configurar` (autorize). Pode rodar de novo sempre que atualizar o
 *    script: só cria o que falta, não apaga nada.
 * 3) (Opcional) Para trazer os pedidos da planilha de reembolsos antiga, cole o
 *    ID dela em PLANILHA_REEMBOLSOS_ANTIGA (logo abaixo) e rode `importarReembolsosAntigos`.
 * 4) Implantar > Nova implantação > App da Web
 *    (Executar como: Eu | Quem pode acessar: Qualquer pessoa).
 *
 * Cargos (coluna Papel da aba Membros) e áreas (coluna Área)
 * - Membro: participa de uma área. Pede reembolso, vende e move as atividades da área.
 * - Diretoria de <área>: + cria atividades para qualquer área, e ainda:
 *     Financeiro aprova reembolsos e cuida de estoque, compras e caixa;
 *     Gestão de Pessoas cuida de membros e eventos internos;
 *     Marketing, Comercial, Esportes e Eventos editam as próprias páginas do site.
 * - Presidência: tudo.
 *
 * Fluxo do reembolso
 *   Pendente --(Financeiro aprova)--> Aprovado --(Presidência)--> Pago
 *                                          |--(Presidência)--> Recusado
 *                                          '--(Presidência)--> Em revisão --(membro corrige)--> Pendente
 */

const ABAS = { config: 'Config', membros: 'Membros', avisos: 'Avisos', contatos: 'Contatos' };
const COL_MEMBROS = ['Nome', 'E-mail', 'Senha', 'Papel', 'Ativo', 'Último acesso', 'Foto', 'Área'];
const M = { nome: 0, email: 1, senha: 2, papel: 3, ativo: 4, acesso: 5, foto: 6, area: 7 };
const AREAS = ['Financeiro', 'Gestão de Pessoas', 'Marketing', 'Comercial', 'Esportes', 'Conselho', 'Eventos'];
const diretoria_ = area => 'Diretoria de ' + area;
const PRES = 'Presidência', GP = diretoria_('Gestão de Pessoas'), FIN = diretoria_('Financeiro');
const PAPEIS = ['Membro'].concat(AREAS.map(diretoria_), [PRES]);
const APROVA = [FIN, PRES];          // aprovam reembolsos pendentes
const GERE_MEMBROS = [PRES, GP];     // adicionam, editam e excluem membros
const FOTO_MAX_KB = 600;
const COL_AVISOS = ['Data', 'Título', 'Texto', 'Publicado'];
const COL_CONTATOS = ['Recebido em', 'Nome', 'E-mail', 'Assunto', 'Mensagem'];

const P = { nome: 'Nome da instituição', emailContato: 'E-mail que recebe o formulário de contato', link: 'Link da Área do membro', meta: 'Meta de vendas do mês (R$)',
  caixaSaldo: 'Saldo inicial do caixa (R$)', caixaData: 'Data do saldo inicial do caixa' };
const PARAMETROS = [
  [P.nome, 'Nome da Instituição', 'Aparece nos e-mails enviados pelo sistema'],
  [P.emailContato, '', 'As mensagens do formulário "Contato" chegam aqui. Para mais de um, separe por vírgula. Vazio = vão para a Presidência'],
  [P.link, 'https://gabrislva.github.io/site-panel/membros.html', 'Vai no e-mail de boas-vindas e no de "Esqueci minha senha". Precisa ser o endereço real da página'],
  [P.meta, 0, 'Meta de vendas da equipe no mês. Se for maior que 0, aparece uma barra de progresso no ranking'],
  [P.caixaSaldo, 0, 'Dinheiro que existia no começo do dia abaixo. Dá para mudar no painel, em Fluxo de caixa'],
  [P.caixaData, '', 'O caixa ignora tudo que aconteceu antes deste dia. Vazio = conta desde o primeiro registro']
];

const SESSAO_HORAS = 6;
const TAMANHO_MAX_MB = 10;

/* Só para importar a planilha de reembolsos antiga (opcional). O ID é a parte da URL entre /d/ e /edit. */
const PLANILHA_REEMBOLSOS_ANTIGA = '';

/* Reembolsos: abas na própria planilha do portal */
const RB_ABA = 'Reembolsos', RB_CFG = 'Categorias e projetos';
const RB_CATEGORIAS = ['Transporte', 'Alimentação', 'Material', 'Hospedagem', 'Inscrições', 'Outros'];
const RB_PROJETOS = ['Geral', 'Eventos', 'Esportes', 'Marketing', 'Comercial'];
const RB_COLS = ['Protocolo', 'Criado em', 'Nome', 'E-mail', 'Projeto / Setor', 'Categoria',
  'Data da despesa', 'Valor (R$)', 'Descrição', 'Chave PIX', 'Dados bancários',
  'Comprovante', 'Status', 'Decidido por', 'Decidido em', 'Comentário', 'Pago em', 'Histórico'];
const R = Object.fromEntries(RB_COLS.map((n, i) => [n, i]));
const RB_STATUS = ['Pendente', 'Aprovado', 'Recusado', 'Pago', 'Em revisão'];

/* ---------------------------------------------------------------- setup */

/** Planilha do portal: a planilha onde o script foi aberto (Extensões > Apps Script).
 *  Se o script foi criado solto em script.google.com, usa/cria uma planilha e guarda o ID em PLANILHA_ID. */
let PLANILHA = null; // aberta uma vez só por chamada: abrir de novo a cada aba deixava tudo mais lento
function ss_() { return PLANILHA || (PLANILHA = abrirPlanilha_()); }
function abrirPlanilha_() {
  const props = PropertiesService.getScriptProperties();
  const id = (props.getProperty('PLANILHA_ID') || '').trim();
  if (id) return SpreadsheetApp.openById(id);
  const ativa = SpreadsheetApp.getActiveSpreadsheet();
  if (ativa) { props.setProperty('PLANILHA_ID', ativa.getId()); return ativa; }
  throw new Error('Planilha do portal não encontrada: rode a função configurar no Apps Script.');
}

function configurar() {
  const props0 = PropertiesService.getScriptProperties();
  let ss;
  try { ss = ss_(); } catch (e) {
    ss = SpreadsheetApp.create('Portal ATECO');
    props0.setProperty('PLANILHA_ID', ss.getId());
    Logger.log('Planilha criada: ' + ss.getUrl());
  }
  const cab = (aba, cols) => aba.getRange(1, 1, 1, cols.length).setValues([cols])
    .setFontWeight('bold').setBackground('#ffe3e6');
  const lista = (rng, itens) => rng.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(itens).setAllowInvalid(false).build());

  let cfg = ss.getSheetByName(ABAS.config);
  if (!cfg) { cfg = ss.insertSheet(ABAS.config, 0); cfg.setColumnWidth(1, 340); cfg.setColumnWidth(2, 260); cfg.setColumnWidth(3, 480); }
  cfg.getRange('A1:C1').setValues([['Parâmetro', 'Valor', 'O que faz']]).setFontWeight('bold').setBackground('#ffe3e6');
  PARAMETROS.forEach(([nome, padrao, ajuda]) => {
    const nomes = cfg.getRange(1, 1, Math.max(cfg.getLastRow(), 1), 1).getDisplayValues().map(r => r[0].trim());
    let linha = nomes.indexOf(nome) + 1;
    if (!linha) { linha = cfg.getLastRow() + 1; cfg.getRange(linha, 1, 1, 2).setValues([[nome, padrao]]); }
    cfg.getRange(linha, 3).setValue(ajuda).setFontColor('#666');
  });

  let mem = ss.getSheetByName(ABAS.membros), senhaInicial = '';
  if (!mem) {
    mem = ss.insertSheet(ABAS.membros);
    const eu = Session.getEffectiveUser().getEmail();
    senhaInicial = Utilities.getUuid().replace(/-/g, '').slice(0, 12); // sorteada: nenhuma senha fica escrita no código
    mem.getRange(2, 1, 1, 5).setValues([['Presidência', eu, cifrarSenha_(senhaInicial), PRES, 'Sim']]);
  }
  cab(mem, COL_MEMBROS); mem.setFrozenRows(1);
  lista(mem.getRange('D2:D'), PAPEIS);
  lista(mem.getRange('E2:E'), ['Sim', 'Não']);
  mem.getRange('C2:C').setNumberFormat('@');
  lista(mem.getRange('H2:H'), AREAS);
  mem.getRange('I1').setValue('Papel: Membro participa de uma área; Diretoria cuida da área dela; Presidência faz tudo. Área: escolha para quem é Membro; para as diretorias, o portal preenche. Ativo = Não bloqueia o acesso. Foto: preenchida pelo portal. Senha: guardada em código, não dá para ler; para trocar, use o painel.').setFontColor('#666').setFontWeight('normal').setBackground(null);
  // Nomes antigos de papel: Admin → Presidência, Aprovador e Financeiro → Diretoria de Financeiro, Marketing → Diretoria de Marketing…
  const papeis = mem.getRange(2, M.papel + 1, Math.max(mem.getLastRow() - 1, 1), 1);
  papeis.setValues(papeis.getValues().map(r => [r[0] ? papelNome_(r[0]) : r[0]]));
  // Senhas escritas em texto puro (antigas ou digitadas na planilha) viram código irreversível
  let cifradas = 0;
  LIDAS = {}; membros_().forEach(x => {
    if (x.r[M.senha] === '' || senhaCifrada_(x.r[M.senha])) return;
    mem.getRange(x.linha, M.senha + 1).setValue(cifrarSenha_(x.r[M.senha])); esquecerMembro_(perfil_(x.r).email); cifradas++;
  });
  if (cifradas) Logger.log(cifradas + ' senha(s) protegida(s). As pessoas continuam entrando com a mesma senha.');
  LIDAS = {}; // os papéis acabaram de mudar
  membros_().forEach(x => { const a = area_(x.r); if (String(x.r[M.area] || '') !== a) mem.getRange(x.linha, M.area + 1).setValue(a); });

  let av = ss.getSheetByName(ABAS.avisos);
  if (!av) {
    av = ss.insertSheet(ABAS.avisos);
    av.getRange(2, 1, 1, 4).setValues([[new Date(), 'Bem-vindo ao portal!', 'Este é o mural de avisos. Escreva os avisos nesta aba; só aparecem os que estiverem com Publicado = Sim.', 'Sim']]);
  }
  cab(av, COL_AVISOS); av.setFrozenRows(1);
  lista(av.getRange('D2:D'), ['Sim', 'Não']);

  let ct = ss.getSheetByName(ABAS.contatos);
  if (!ct) ct = ss.insertSheet(ABAS.contatos);
  cab(ct, COL_CONTATOS); ct.setFrozenRows(1);

  // Reembolsos
  let rb = ss.getSheetByName(RB_ABA);
  if (!rb) rb = ss.insertSheet(RB_ABA);
  cab(rb, RB_COLS); rb.setFrozenRows(1);
  lista(rb.getRange(2, R['Status'] + 1, 999, 1), RB_STATUS);
  let rbc = ss.getSheetByName(RB_CFG);
  if (!rbc) {
    rbc = ss.insertSheet(RB_CFG);
    const n = Math.max(RB_CATEGORIAS.length, RB_PROJETOS.length);
    rbc.getRange(2, 1, n, 2).setValues(Array.from({ length: n }, (_, i) => [RB_CATEGORIAS[i] || '', RB_PROJETOS[i] || '']));
  }
  cab(rbc, ['Categoria', 'Projeto / Setor']); rbc.setFrozenRows(1);
  rbc.getRange('D1').setValue('Escreva uma categoria por linha na coluna A e um projeto/setor por linha na coluna B. Elas aparecem no formulário de reembolso.').setFontColor('#666');

  configurarEstoque_(ss, cab);
  configurarCaixa_(ss, cab, lista);
  configurarEventos_(ss, cab);
  configurarAtividades_(ss, cab, lista);
  configurarSite_(ss, cab, lista);
  insAba_();

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PASTA_COMPROVANTES_ID')) {
    props.setProperty('PASTA_COMPROVANTES_ID', DriveApp.createFolder('Portal — Comprovantes de reembolso').getId());
  }
  if (!props.getProperty('PASTA_FOTOS_ID')) {
    props.setProperty('PASTA_FOTOS_ID', DriveApp.createFolder('Portal — Fotos dos membros').getId());
  }
  Logger.log('Pronto! Todas as abas estão na planilha: ' + ss.getUrl());
  if (senhaInicial) Logger.log('Login inicial: ' + Session.getEffectiveUser().getEmail() + ' / senha: ' + senhaInicial + ' (troque em Minha conta).');
}

/* ------------------------------------------------------------- roteador */

function doGet() { return json_({ ok: true, servico: 'portal', versao: 'vitrine-1' }); }

function doPost(e) {
  LIDAS = {}; PLANILHA = null;
  try {
    const b = JSON.parse(e.postData.contents || '{}');
    const acoes = {
      contato: contato_,
      login: login_, sair: sair_, eu: eu_, trocarSenha: trocarSenha_, esqueci: esqueci_, redefinir: redefinir_,
      rbConfig: rbConfig_, rbCriar: rbCriar_, rbMeus: rbMeus_, rbListar: rbListar_, rbAtualizar: rbAtualizar_, rbReenviar: rbReenviar_,
      mbListar: mbListar_, mbSalvar: mbSalvar_, mbRemover: mbRemover_, contaFoto: contaFoto_,
      dash: dash_, itListar: itListar_, itSalvar: itSalvar_, vdRegistrar: vdRegistrar_, vdListar: vdListar_, vdCancelar: vdCancelar_, vdAnexar: vdAnexar_, vdComprovante: vdComprovante_,
      cpRegistrar: cpRegistrar_, cpListar: cpListar_, cpAtualizar: cpAtualizar_,
      cxListar: cxListar_, cxSalvar: cxSalvar_, cxCancelar: cxCancelar_, cxInicio: cxInicio_,
      atvListar: atvListar_, atvSalvar: atvSalvar_, atvStatus: atvStatus_, atvExcluir: atvExcluir_,
      emailTeste: emailTeste_,
      inscrever: inscrever_, insListar: insListar_, insStatus: insStatus_, insExcluir: insExcluir_,
      evListar: evListar_, evSalvar: evSalvar_, evApagar: evApagar_, evPresencas: evPresencas_, evMarcar: evMarcar_,
      publico: publico_, cmsPagina: cmsPagina_, cmsSalvar: cmsSalvar_, cmsExcluir: cmsExcluir_, cmsOrdenar: cmsOrdenar_, cmsTextos: cmsTextos_
    };
    if (!acoes[b.action]) throw new Error('Ação desconhecida.');
    return json_(acoes[b.action](b));
  } catch (err) {
    return json_({ ok: false, erro: String(err.message || err), sessao: err.sessao || undefined });
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* -------------------------------------------------------------- helpers */

function aba_(nome) { return ss_().getSheetByName(nome); }
/** Linhas de uma aba, sem o cabeçalho, lidas uma vez só por chamada. Só para consultar: quem vai gravar lê de novo. */
let LIDAS = {};
function linhas_(nome) {
  if (!LIDAS[nome]) {
    const a = aba_(nome); if (!a) throw new Error('A aba "' + nome + '" não existe. Rode a função configurar no Apps Script.');
    LIDAS[nome] = a.getDataRange().getValues().slice(1);
  }
  return LIDAS[nome];
}
/** Trava de gravação. Depois de esperar a vez, o que foi lido antes pode ter mudado. */
function travar_(ms) { const lock = LockService.getScriptLock(); lock.waitLock(ms || 20000); LIDAS = {}; return lock; }
function txt_(v, max) { const s = String(v == null ? '' : v).trim().slice(0, max || 2000); return /^[=+\-@]/.test(s) ? "'" + s : s; }
/** Celular ou fixo brasileiro com DDD, só os números. Vazio se não for válido. */
function celular_(v) { const f = String(v || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return /^[1-9]\d{9,10}$/.test(f) ? f : ''; }
function emailOk_(s) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s || '')); }
function agora_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'); }
function hoje_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
/** Dia no formato 2026-12-05, a partir de data da planilha, 2026-12-05… ou 05/12/2026. Vazio se não for data. */
function dia_(v) {
  const s = fmt_(v, 'yyyy-MM-dd').trim(), br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const d = br ? br[3] + '-' + br[2] + '-' + br[1] : s.slice(0, 10);
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const x = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  return x.getUTCMonth() === m[2] - 1 && x.getUTCDate() === +m[3] ? d : '';
}
function fmt_(d, f) { return d instanceof Date ? Utilities.formatDate(d, Session.getScriptTimeZone(), f || 'yyyy-MM-dd HH:mm') : String(d || ''); }

function lerConfig_() {
  const cfg = aba_(ABAS.config);
  const m = {}; cfg.getRange(1, 1, Math.max(cfg.getLastRow(), 1), 2).getDisplayValues().forEach(r => { m[r[0].trim()] = r[1].trim(); });
  return { nome: m[P.nome] || 'Instituição', emailContato: m[P.emailContato] || '', link: m[P.link] || '', meta: num_(String(m[P.meta] || '0').replace(/[R$\s.]/g, '').replace(',', '.')) };
}

function membros_() {
  return linhas_(ABAS.membros)
    .map((r, i) => ({ linha: i + 2, r }))
    .filter(x => x.r[M.email]);
}
function acharMembro_(email) {
  const alvo = String(email || '').trim().toLowerCase();
  return membros_().find(x => String(x.r[M.email]).trim().toLowerCase() === alvo) || null;
}
function ativo_(r) { return String(r[M.ativo] || 'Sim').trim().toLowerCase() !== 'não' && String(r[M.ativo]).trim().toLowerCase() !== 'nao'; }
function chave_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''); }
/** Nome oficial do papel; aceita nomes antigos (Admin, Aprovador, Marketing…) e variações de acento/maiúscula. */
function papelNome_(v) {
  const k = chave_(v);
  if (k === 'admin' || k === 'presidente') return PRES;
  if (k === 'aprovador') return FIN;
  const antiga = AREAS.find(a => chave_(a) === k);
  if (antiga) return diretoria_(antiga);
  return PAPEIS.find(p => chave_(p) === k) || 'Membro';
}
function papel_(r) { return papelNome_(r[M.papel] || 'Membro'); }
function ehDiretoria_(papel) { return AREAS.some(a => diretoria_(a) === papel); }
function areaNome_(v) { return AREAS.find(a => chave_(a) === chave_(v)) || ''; }
/** Área da pessoa: a da diretoria, a escolhida no cadastro (Membro) ou nenhuma (Presidência). */
function areaDe_(papel, area) { return papel === PRES ? '' : AREAS.find(a => diretoria_(a) === papel) || areaNome_(area); }
function area_(r) { return areaDe_(papel_(r), r[M.area]); }
function emailsPorPapel_(papeis) {
  return membros_().filter(x => ativo_(x.r) && papeis.indexOf(papel_(x.r)) >= 0).map(x => String(x.r[M.email]).trim());
}
/** Aviso simples (reembolsos): cada linha vira um parágrafo do modelo padrão. */
function avisar_(para, assunto, corpo) {
  enviarEmails_((Array.isArray(para) ? para : [para]).filter(Boolean).map(e => ({
    tipo: 'Aviso', para: e, assunto, titulo: assunto, textos: corpo.split(/\n+/).filter(Boolean), botao: { rotulo: 'Abrir a Área do membro', hash: '' }
  })));
}

/* ---------- E-mails: envio, modelo visual e registro ---------- */

const ABA_EMAILS = 'E-mails';
const COL_EMAILS = ['Data', 'Tipo', 'Para', 'Resultado'];

/** Explica o erro do Google em português e diz o que fazer. */
function erroEmail_(e) {
  const t = String((e && e.message) || e);
  if (/permi|authori[sz]|autoriza/i.test(t)) return 'O script não tem permissão para enviar e-mails. No Apps Script, rode a função testarEmail e marque todas as permissões.';
  if (/too many times|limit|quota|cota|muitas vezes/i.test(t)) return 'O limite diário de e-mails do Google acabou. Ele volta em até 24 horas.';
  return 'O Google recusou o envio: ' + t.slice(0, 200);
}
/** Quantos destinatários ainda cabem hoje, ou o motivo de não dar para enviar. */
function cotaEmail_() {
  try { const n = MailApp.getRemainingDailyQuota(); return n > 0 ? { n } : { n: 0, erro: erroEmail_('quota') }; }
  catch (e) { return { n: 0, erro: erroEmail_(e) }; }
}
/** Guarda o resultado de cada envio na aba E-mails (nunca a senha nem o link). */
function registrarEmails_(linhas) {
  try {
    const ss = ss_(); let a = ss.getSheetByName(ABA_EMAILS);
    if (!a) { a = ss.insertSheet(ABA_EMAILS); a.getRange(1, 1, 1, COL_EMAILS.length).setValues([COL_EMAILS]).setFontWeight('bold').setBackground('#ffe3e6'); a.setFrozenRows(1); }
    if (a.getLastRow() > 600) a.deleteRows(2, 200);
    a.getRange(a.getLastRow() + 1, 1, linhas.length, COL_EMAILS.length).setValues(linhas);
  } catch (e) { console.error('Registro de e-mails: ' + e.message); }
}

/**
 * Envia um e-mail por pessoa. Nunca interrompe a ação que pediu o envio: devolve { total, enviados, erro }.
 * m = { tipo, para, assunto, titulo, saudacao, textos: [], dados: [[rótulo, valor]], botao: { rotulo, hash }, rodape, responderPara }
 */
function enviarEmails_(lista) {
  if (!lista.length) return { total: 0, enviados: 0 };
  const cfg = lerConfig_(), cota = cotaEmail_(), linhas = [];
  let enviados = 0, erro = '';
  lista.forEach(m => {
    let falha = cota.erro || (enviados >= cota.n ? erroEmail_('quota') : '');
    if (!falha) {
      try {
        const msg = { to: m.para, subject: m.assunto.replace(/\s+/g, ' ').slice(0, 200), body: emailTexto_(m, cfg), htmlBody: emailHtml_(m, cfg), name: cfg.nome };
        if (m.responderPara) msg.replyTo = m.responderPara;
        MailApp.sendEmail(msg); enviados++;
      } catch (e) { falha = erroEmail_(e); }
    }
    if (falha) erro = falha;
    linhas.push([new Date(), m.tipo, m.para, falha ? 'Não enviado: ' + falha : 'Enviado']);
  });
  registrarEmails_(linhas);
  return { total: lista.length, enviados, erro };
}

function linkPortal_(cfg, hash) { const base = cfg.link.split('#')[0].trim(); return base ? (/^https?:\/\//i.test(base) ? base : 'https://' + base) + (hash || '') : ''; }
/** Versão sem visual, para programas de e-mail que não mostram HTML. */
function emailTexto_(m, cfg) {
  const url = m.botao ? linkPortal_(cfg, m.botao.hash) : '';
  return [m.saudacao].concat(m.textos || [], [(m.dados || []).map(d => d[0] + ': ' + d[1]).join('\n'), url ? m.botao.rotulo + ':\n' + url : '', m.rodape, cfg.nome]).filter(Boolean).join('\n\n');
}
function html_(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '<br>'); }
/** Modelo visual de todos os e-mails, com a identidade do site. Estilos direto nas tags: é o que os programas de e-mail entendem. */
function emailHtml_(m, cfg) {
  const url = m.botao ? linkPortal_(cfg, m.botao.hash) : '', logo = linkPortal_(cfg).replace(/[^\/]*$/, '') + 'fotos/logo.png';
  const fonte = 'font-family:Helvetica,Arial,sans-serif;', p = 'margin:0 0 16px;' + fonte + 'font-size:16px;line-height:1.5;color:#160a0c;';
  const dados = (m.dados || []).map(d => '<tr><td style="padding:10px 16px;border-bottom:1px solid #f1e7e4;' + fonte + 'font-size:14px;color:#5d4f52;white-space:nowrap;vertical-align:top;">' + html_(d[0]) +
    '</td><td style="padding:10px 16px;border-bottom:1px solid #f1e7e4;' + fonte + 'font-size:15px;font-weight:bold;color:#160a0c;">' + html_(d[1]) + '</td></tr>').join('');
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#fbf7f2;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf7f2;"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #160a0c;border-radius:18px;border-collapse:separate;overflow:hidden;">' +
    '<tr><td style="background:#a9262b;padding:18px 24px;border-bottom:2px solid #160a0c;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
    (linkPortal_(cfg) ? '<td style="padding-right:12px;"><img src="' + html_(logo) + '" width="44" height="44" alt="" style="display:block;background:#ffffff;border:2px solid #160a0c;border-radius:10px;"></td>' : '') +
    '<td style="' + fonte + 'font-size:18px;font-weight:bold;color:#ffffff;">' + html_(cfg.nome) + '</td></tr></table></td></tr>' +
    '<tr><td style="padding:28px 24px 24px;"><h1 style="margin:0 0 18px;' + fonte + 'font-size:25px;line-height:1.2;color:#160a0c;">' + html_(m.titulo) + '</h1>' +
    (m.saudacao ? '<p style="' + p + '">' + html_(m.saudacao) + '</p>' : '') + (m.textos || []).map(t => '<p style="' + p + '">' + html_(t) + '</p>').join('') +
    (dados ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background:#fbf7f2;border:1px solid #f1e7e4;border-radius:12px;border-collapse:separate;">' + dados + '</table>' : '') +
    (url ? '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="background:#a9262b;border:2px solid #160a0c;border-radius:999px;"><a href="' + html_(url) + '" style="display:inline-block;padding:13px 26px;' + fonte +
      'font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">' + html_(m.botao.rotulo) + '</a></td></tr></table>' : '') +
    (m.rodape ? '<p style="margin:0;' + fonte + 'font-size:14px;line-height:1.5;color:#5d4f52;">' + html_(m.rodape) + '</p>' : '') + '</td></tr></table>' +
    '<p style="margin:16px 0 0;' + fonte + 'font-size:12px;color:#5d4f52;">Mensagem automática de ' + html_(cfg.nome) + '.</p></td></tr></table></body></html>';
}

/* Textos de cada e-mail. Para mudar as palavras, edite aqui. */
const primeiroNome_ = nome => String(nome || '').trim().split(/\s+/)[0] || 'tudo bem';
function modeloCadastro_(d, cfg) {
  return {
    tipo: d.novo ? 'Cadastro' : 'Acesso atualizado', para: d.email, assunto: (d.novo ? 'Seu acesso chegou: ' : 'Seu acesso foi atualizado: ') + cfg.nome,
    titulo: d.novo ? 'Boas-vindas à equipe!' : 'Seu acesso foi atualizado', saudacao: 'Olá, ' + primeiroNome_(d.nome) + '!',
    textos: [d.novo ? 'Sua conta na Área do membro está pronta. Use os dados abaixo para entrar.' : 'Os dados do seu acesso à Área do membro mudaram. Use estes a partir de agora.'],
    dados: [['E-mail', d.email], ['Senha', d.senha], ['Cargo', d.papel]].concat(d.area ? [['Área', d.area]] : []),
    botao: { rotulo: 'Entrar na Área do membro', hash: '' }, rodape: 'Depois de entrar, troque a senha em "Minha conta". Não compartilhe este e-mail.'
  };
}
function modeloSenha_(d, cfg) {
  return {
    tipo: 'Esqueci a senha', para: d.email, assunto: 'Crie sua nova senha: ' + cfg.nome, titulo: 'Vamos criar uma nova senha?', saudacao: 'Olá, ' + primeiroNome_(d.nome) + '!',
    textos: ['Recebemos um pedido para trocar a senha da sua conta. Clique no botão para escolher a nova.'],
    botao: { rotulo: 'Criar nova senha', hash: '#redefinir=' + d.token }, rodape: 'O link vale por ' + RESET_MINUTOS + ' minutos e funciona uma vez só. Se não foi você, ignore este e-mail: sua senha continua a mesma.'
  };
}
function modeloAtividade_(d) {
  return {
    tipo: 'Atividade', para: d.email, assunto: (d.area ? 'Nova atividade para a área ' + d.area : 'Nova atividade para você') + ': ' + d.atividade,
    titulo: d.area ? 'Nova atividade para a sua área' : 'Você tem uma nova atividade', saudacao: 'Olá, ' + primeiroNome_(d.nome) + '!',
    textos: [d.autor + (d.area ? ' designou uma atividade para a área ' + d.area + '.' : ' designou uma atividade para você.')],
    dados: [['Atividade', d.atividade], ['Prazo', d.prazo.split('-').reverse().join('/')]].concat(d.descricao ? [['Descrição', d.descricao]] : []),
    botao: { rotulo: 'Abrir o quadro de atividades', hash: '#atividades' }, rodape: 'Mude o status no quadro conforme a atividade avançar.'
  };
}

/** Rode no editor do Apps Script se os e-mails não chegarem: pede as permissões que faltam e envia exemplos para você. */
function testarEmail() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const eu = Session.getEffectiveUser().getEmail(), r = enviarExemplos_(eu, 'Teste');
  Logger.log('Conta que envia: ' + eu);
  Logger.log('Link da Área do membro: ' + (lerConfig_().link || 'VAZIO: preencha na aba Config'));
  Logger.log('Formulário de contato chega em: ' + destinoContato_(lerConfig_()).join(', '));
  Logger.log(r.erro ? 'NÃO ENVIADO: ' + r.erro : 'Enviados ' + r.enviados + ' exemplos. Restam ' + cotaEmail_().n + ' envios hoje. Confira também o spam.');
}
function enviarExemplos_(email, nome) {
  const cfg = lerConfig_(), base = { email, nome };
  const contato = destinoContato_(cfg).map(para => ({ para, assunto: 'Nova mensagem pelo site', titulo: 'Nova mensagem pelo site', textos: ['Este é um teste. As mensagens do formulário de contato chegam neste endereço.'] }));
  return enviarEmails_([
    modeloCadastro_(Object.assign({ novo: true, senha: '(exemplo)', papel: 'Membro', area: 'Marketing' }, base), cfg),
    modeloSenha_(Object.assign({ token: 'exemplo' }, base), cfg),
    modeloAtividade_(Object.assign({ area: '', autor: cfg.nome, atividade: 'Exemplo de atividade', prazo: hoje_(), descricao: 'Este é um teste do sistema.' }, base))
  ].concat(contato).map(m => Object.assign(m, { tipo: 'Teste', assunto: '[Teste] ' + m.assunto })));
}
/** Botão "Testar e-mails" do painel (Presidência). */
function emailTeste_(b) {
  const p = sessao_(b.token, [PRES]), r = enviarExemplos_(p.email, p.nome);
  if (r.erro) throw new Error(r.erro);
  return { ok: true, para: p.email, enviados: r.enviados, contato: destinoContato_(lerConfig_()).join(', '), restam: cotaEmail_().n };
}
function perfil_(r) { return { nome: String(r[M.nome] || ''), email: String(r[M.email]).trim().toLowerCase(), papel: papel_(r), area: area_(r), foto: String(r[M.foto] || '') }; }

function erroSessao_() { const e = new Error('Sua sessão expirou. Entre de novo.'); e.sessao = 'expirada'; return e; }

/** Impressão da senha atual: guardada na sessão para que trocar a senha derrube os outros acessos. */
function marcaSenha_(r) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(r[M.senha]), Utilities.Charset.UTF_8)).slice(0, 16);
}
function guardarSessao_(token, r) {
  CacheService.getScriptCache().put('s_' + token, perfil_(r).email + '|' + marcaSenha_(r), SESSAO_HORAS * 3600);
}

/* Quem é a pessoa da sessão fica guardado por alguns minutos, para não ler a aba Membros a cada clique.
 * Mudanças pelo painel valem na hora; edições feitas direto na planilha, em até MEMBRO_CACHE_MIN minutos. */
const MEMBRO_CACHE_MIN = 5;
function esquecerMembro_(email) { CacheService.getScriptCache().remove('m_' + email); }
function membroDaSessao_(email) {
  const cache = CacheService.getScriptCache(), g = cache.get('m_' + email);
  if (g) return JSON.parse(g);
  const m = acharMembro_(email); if (!m) return null;
  const x = { perfil: perfil_(m.r), ativo: ativo_(m.r), marca: marcaSenha_(m.r) }; // a senha em si não é guardada
  try { cache.put('m_' + email, JSON.stringify(x), MEMBRO_CACHE_MIN * 60); } catch (e) { /* foto grande demais para o cache */ }
  return x;
}

/** Confere o token e devolve o perfil de quem está usando. */
function sessao_(token, papeisPermitidos) {
  if (!token) throw erroSessao_();
  const cache = CacheService.getScriptCache(), guardado = cache.get('s_' + token);
  if (!guardado) throw erroSessao_();
  const corte = guardado.lastIndexOf('|'), x = membroDaSessao_(guardado.slice(0, corte));
  if (!x || !x.ativo || guardado.slice(corte + 1) !== x.marca) throw erroSessao_();
  cache.put('s_' + token, guardado, SESSAO_HORAS * 3600); // renova
  const p = x.perfil;
  if (papeisPermitidos && papeisPermitidos.indexOf(p.papel) < 0) throw new Error('Seu papel (' + p.papel + ') não tem acesso a esta função.');
  return p;
}

/* ------------------------------------------------------------- contato (público) */

/** Quem recebe o formulário de contato: os e-mails da aba Config ou, sem nenhum válido, a Presidência. */
function destinoContato_(cfg) {
  const lista = cfg.emailContato.split(/[,;\s]+/).filter(emailOk_);
  return lista.length ? lista : emailsPorPapel_([PRES]);
}

function contato_(b) {
  if (b.site) return { ok: true }; // campo-isca contra robôs
  const nome = txt_(b.nome, 120), email = txt_(b.email, 200), assunto = txt_(b.assunto, 160), msg = txt_(b.mensagem, 4000);
  if (!nome || !msg) throw new Error('Preencha seu nome e a mensagem.');
  if (!emailOk_(email)) throw new Error('Confira o e-mail: ele parece incompleto.');

  const cache = CacheService.getScriptCache(), k = 'ct_' + email.toLowerCase();
  if (cache.get(k)) throw new Error('Recebemos sua mensagem há pouco. Aguarde alguns minutos para enviar outra.');
  cache.put(k, '1', 180);

  aba_(ABAS.contatos).appendRow([new Date(), nome, email, assunto, msg]);
  const cfg = lerConfig_();
  // Se falhar, a mensagem continua registrada na aba Contatos, e o motivo aparece na aba E-mails
  enviarEmails_(destinoContato_(cfg).map(para => ({ tipo: 'Contato', para, responderPara: email, assunto: '[Site] ' + (assunto || 'Nova mensagem de contato') + ' — ' + nome, titulo: 'Nova mensagem pelo site',
      textos: [msg], dados: [['Nome', nome], ['E-mail', email], ['Assunto', assunto || '—']], rodape: 'Responda este e-mail para falar direto com a pessoa.' })));
  return { ok: true };
}

/* ------------------------------------------------------------- login / conta */

/* ---------- Senhas ----------
 * A planilha guarda "pbkdf2$voltas$sal$código" (PBKDF2 com HMAC-SHA-256), de onde não dá para voltar à senha.
 * O Apps Script não tem PBKDF2 pronto, então ele está aqui; os testes comparam com o do Node. */
const SENHA_VOLTAS = 50000;       // mais voltas = mais difícil adivinhar e login mais lento
const LOGIN_TENTATIVAS = 10;      // erros por e-mail...
const LOGIN_ESPERA_MIN = 15;      // ...antes de bloquear por estes minutos

const SHA_K = (() => { // raízes cúbicas dos 64 primeiros primos, como manda o padrão SHA-256
  const k = []; for (let n = 2; k.length < 64; n++) { let primo = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { primo = false; break; } if (primo) k.push((Math.cbrt(n) % 1) * 4294967296 | 0); }
  return k;
})();
const SHA_INICIO = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
/** Mistura um bloco de 16 palavras no estado e devolve o novo estado. */
function shaBloco_(estado, bloco, w) {
  for (let i = 0; i < 16; i++) w[i] = bloco[i];
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15], y = w[i - 2];
    w[i] = (w[i - 16] + w[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10)) | 0;
  }
  let a = estado[0], b = estado[1], c = estado[2], d = estado[3], e = estado[4], f = estado[5], g = estado[6], h = estado[7];
  for (let i = 0; i < 64; i++) {
    const t1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + SHA_K[i] + w[i]) | 0;
    const t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c)) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  return [estado[0] + a | 0, estado[1] + b | 0, estado[2] + c | 0, estado[3] + d | 0, estado[4] + e | 0, estado[5] + f | 0, estado[6] + g | 0, estado[7] + h | 0];
}
/** SHA-256 de uma lista de bytes, a partir de um estado que já consumiu "antes" bytes. */
function shaBytes_(estado, bytes, antes, w) {
  const b = bytes.concat([128]); while (b.length % 64 !== 56) b.push(0);
  const bits = (antes + bytes.length) * 8; b.push(0, 0, 0, 0, bits >>> 24 & 255, bits >>> 16 & 255, bits >>> 8 & 255, bits & 255);
  for (let i = 0; i < b.length; i += 64) estado = shaBloco_(estado, shaPalavras_(b.slice(i, i + 64)), w);
  return estado;
}
function shaPalavras_(b) { const p = []; for (let i = 0; i < b.length; i += 4) p.push(b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]); return p; }
function shaDesfazer_(p) { const b = []; p.forEach(x => b.push(x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255)); return b; }
function utf8_(t) { return unescape(encodeURIComponent(t)).split('').map(c => c.charCodeAt(0)); }
function pbkdf2_(senha, sal, voltas) {
  const w = new Int32Array(64); let chave = utf8_(senha);
  if (chave.length > 64) chave = shaDesfazer_(shaBytes_(SHA_INICIO, chave, 0, w));
  while (chave.length < 64) chave.push(0);
  const dentro = shaBloco_(SHA_INICIO, shaPalavras_(chave.map(x => x ^ 0x36)), w), fora = shaBloco_(SHA_INICIO, shaPalavras_(chave.map(x => x ^ 0x5c)), w);
  // Um código de 32 bytes depois da chave cabe em um bloco só: 8 palavras, o fim e o tamanho (96 bytes = 768 bits)
  const fim = h => [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 0x80000000 | 0, 0, 0, 0, 0, 0, 0, 768];
  let u = shaBloco_(fora, fim(shaBytes_(dentro, utf8_(sal).concat([0, 0, 0, 1]), 64, w)), w); const res = u.slice();
  for (let i = 1; i < voltas; i++) { u = shaBloco_(fora, fim(shaBloco_(dentro, fim(u), w)), w); for (let j = 0; j < 8; j++) res[j] ^= u[j]; }
  return shaDesfazer_(res).map(x => ('0' + x.toString(16)).slice(-2)).join('');
}
function senhaCifrada_(v) { return /^pbkdf2\$\d+\$\w+\$[a-f0-9]{64}$/.test(String(v)); }
function cifrarSenha_(senha) {
  const sal = Utilities.getUuid().replace(/-/g, '');
  return ['pbkdf2', SENHA_VOLTAS, sal, pbkdf2_(String(senha), sal, SENHA_VOLTAS)].join('$');
}
function senhaConfere_(senha, guardada) {
  const g = String(guardada == null ? '' : guardada);
  if (!g) return false;
  if (!senhaCifrada_(g)) return g === String(senha); // digitada direto na planilha
  const p = g.split('$'), c = pbkdf2_(String(senha), p[2], Number(p[1]));
  let dif = 0; for (let i = 0; i < 64; i++) dif |= c.charCodeAt(i) ^ p[3].charCodeAt(i);
  return dif === 0;
}

function login_(b) {
  const cache = CacheService.getScriptCache(), senha = String(b.senha || '').slice(0, 500), kErros = 'lg_' + String(b.email || '').trim().toLowerCase().slice(0, 200);
  const erros = Number(cache.get(kErros)) || 0;
  // Vale também para e-mail sem cadastro, para não revelar quem é membro
  if (erros >= LOGIN_TENTATIVAS) throw new Error('Muitas tentativas. Espere ' + LOGIN_ESPERA_MIN + ' minutos ou use "Esqueci minha senha".');
  let m = acharMembro_(b.email);
  const certa = m ? senhaConfere_(senha, m.r[M.senha]) : (pbkdf2_(senha, 'x', SENHA_VOLTAS), false); // mesmo tempo com ou sem cadastro
  if (!certa || !ativo_(m.r)) {
    cache.put(kErros, String(erros + 1), LOGIN_ESPERA_MIN * 60);
    Utilities.sleep(800);
    throw new Error('E-mail ou senha incorretos.');
  }
  cache.remove(kErros);
  if (!senhaCifrada_(m.r[M.senha])) m = protegerSenha_(m, senha);
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  esquecerMembro_(perfil_(m.r).email); // a senha conferida é a da planilha: a sessão nasce com os dados atuais
  guardarSessao_(token, m.r);
  aba_(ABAS.membros).getRange(m.linha, M.acesso + 1).setValue(new Date());
  // Já devolve o que a primeira tela precisa, em vez de o site fazer mais duas chamadas
  return Object.assign({ token }, eu_({ token, inicio: b.inicio }));
}

/** Senha que ainda estava em texto puro: cifra no primeiro login. */
function protegerSenha_(m, senha) {
  const nova = cifrarSenha_(senha), lock = travar_();
  try {
    const x = acharMembro_(m.r[M.email]); // a linha pode ter mudado enquanto esperava
    if (!x || String(x.r[M.senha]) !== senha) throw new Error('Seu cadastro acabou de mudar. Tente entrar de novo.');
    aba_(ABAS.membros).getRange(x.linha, M.senha + 1).setNumberFormat('@').setValue(nova);
    x.r[M.senha] = nova; return x;
  } finally { lock.releaseLock(); }
}

function sair_(b) { if (b.token) CacheService.getScriptCache().remove('s_' + b.token); return { ok: true }; }

function eu_(b) {
  const p = sessao_(b.token);
  const avisos = aba_(ABAS.avisos).getDataRange().getValues().slice(1)
    .filter(r => r[1] && String(r[3]).trim().toLowerCase() === 'sim')
    .map(r => ({ data: fmt_(r[0], 'yyyy-MM-dd'), titulo: String(r[1]), texto: String(r[2] || '') }))
    .sort((a, c) => c.data.localeCompare(a.data)).slice(0, 20);
  const res = { ok: true, perfil: p, avisos, reembolsoAtivo: true };
  if (b.inicio) { try { res.dash = dash_(b); } catch (e) { /* o site pede de novo e mostra o erro */ } }
  return res;
}

function trocarSenha_(b) {
  const p = sessao_(b.token);
  const nova = String(b.nova || '');
  validarSenha_(nova);
  const m = acharMembro_(p.email);
  if (!senhaConfere_(String(b.atual || '').slice(0, 500), m.r[M.senha])) throw new Error('A senha atual não confere.');
  const cifrada = cifrarSenha_(nova);
  aba_(ABAS.membros).getRange(m.linha, M.senha + 1).setNumberFormat('@').setValue(cifrada);
  esquecerMembro_(p.email); m.r[M.senha] = cifrada; guardarSessao_(b.token, m.r); // este acesso continua; os outros caem
  return { ok: true };
}

function validarSenha_(s) {
  if (s.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
  if (s.length > 500) throw new Error('A senha é grande demais.');
}

/* ---------- Esqueci minha senha ---------- */

const RESET_MINUTOS = 30;       // validade do link
const RESET_POR_EMAIL = 5;      // pedidos por pessoa a cada 6 horas
const RESET_TOTAL = 30;         // pedidos no total a cada 6 horas (protege a cota diária de e-mails)

/** Envia um link temporário. A resposta é sempre a mesma, para não revelar quem tem cadastro. */
function esqueci_(b) {
  const email = String(b.email || '').trim().toLowerCase();
  if (!emailOk_(email) || email.length > 200) throw new Error('Confira o e-mail: ele parece incompleto.');
  // Problemas do sistema aparecem para qualquer e-mail, antes de procurar o cadastro: assim não revelam quem é membro
  const cfg = lerConfig_(), cota = cotaEmail_();
  if (cota.erro || !linkPortal_(cfg)) {
    registrarEmails_([[new Date(), 'Esqueci a senha', email, 'Não enviado: ' + (cota.erro || 'preencha "' + P.link + '" na aba Config.')]]);
    throw new Error('O envio de e-mails está com problema. Peça uma nova senha à diretoria.');
  }
  const resposta = { ok: true, minutos: RESET_MINUTOS };
  const m = acharMembro_(email);
  if (!m || !ativo_(m.r)) { Utilities.sleep(800); return resposta; }

  const cache = CacheService.getScriptCache(), kEmail = 'esq_' + email, kTotal = 'esq_total';
  const nEmail = Number(cache.get(kEmail)) || 0, nTotal = Number(cache.get(kTotal)) || 0;
  if (nEmail >= RESET_POR_EMAIL || nTotal >= RESET_TOTAL) {
    if (!cache.get('esq_log_' + email)) { // uma linha só por período
      cache.put('esq_log_' + email, '1', 21600);
      registrarEmails_([[new Date(), 'Esqueci a senha', email, 'Não enviado: muitos pedidos em 6 horas. Espere ou defina uma senha em Membros.']]);
    }
    return resposta;
  }
  const anterior = cache.get('rse_' + email);
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('rs_' + token, email, RESET_MINUTOS * 60);
  if (!enviarEmails_([modeloSenha_({ email, nome: m.r[M.nome], token }, cfg)]).enviados) { cache.remove('rs_' + token); return resposta; } // falhou: não gasta o limite
  if (anterior) cache.remove('rs_' + anterior); // só o último link vale
  cache.put('rse_' + email, token, RESET_MINUTOS * 60);
  cache.put(kEmail, String(nEmail + 1), 21600); cache.put(kTotal, String(nTotal + 1), 21600);
  return resposta;
}

/** Troca a senha usando o link do e-mail. O link vale uma vez só. */
function redefinir_(b) {
  const token = String(b.token || ''), nova = String(b.nova || '');
  validarSenha_(nova);
  const invalido = 'Este link venceu ou já foi usado. Peça outro em "Esqueci minha senha".';
  if (!/^[a-f0-9]{64}$/.test(token) || !CacheService.getScriptCache().get('rs_' + token)) throw new Error(invalido);
  const cifrada = cifrarSenha_(nova);
  const lock = travar_();
  try {
    const cache = CacheService.getScriptCache(), email = cache.get('rs_' + token);
    const m = email ? acharMembro_(email) : null;
    if (!m || !ativo_(m.r)) throw new Error(invalido);
    cache.remove('rs_' + token); cache.remove('rse_' + email);
    aba_(ABAS.membros).getRange(m.linha, M.senha + 1).setNumberFormat('@').setValue(cifrada);
    esquecerMembro_(email); cache.remove('lg_' + email);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ------------------------------------------------------------- reembolsos */

function rbAba_() {
  const aba = aba_(RB_ABA);
  if (!aba) throw new Error('Falta a aba "' + RB_ABA + '": rode a função configurar no Apps Script.');
  return aba;
}
function rbObj_(r) {
  return {
    protocolo: r[R['Protocolo']], criadoEm: fmt_(r[R['Criado em']]), nome: r[R['Nome']], email: r[R['E-mail']],
    projeto: r[R['Projeto / Setor']], categoria: r[R['Categoria']],
    dataDespesa: fmt_(r[R['Data da despesa']], 'yyyy-MM-dd'), valor: Number(r[R['Valor (R$)']]) || 0,
    descricao: r[R['Descrição']], pix: r[R['Chave PIX']], banco: r[R['Dados bancários']], comprovante: r[R['Comprovante']],
    status: r[R['Status']], decididoPor: r[R['Decidido por']], decididoEm: fmt_(r[R['Decidido em']]),
    comentario: r[R['Comentário']], pagoEm: fmt_(r[R['Pago em']]), historico: r[R['Histórico']]
  };
}

function rbConfig_(b) {
  sessao_(b.token);
  const cfg = aba_(RB_CFG);
  const vals = cfg ? cfg.getDataRange().getDisplayValues().slice(1) : [];
  return { ok: true, categorias: vals.map(r => r[0]).filter(String), projetos: vals.map(r => r[1]).filter(String), tamanhoMaxMB: TAMANHO_MAX_MB };
}

function rbCriar_(b) {
  const p = sessao_(b.token);
  ['projeto', 'categoria', 'dataDespesa', 'valor', 'descricao'].forEach(k => { if (!b[k]) throw new Error('Preencha todos os campos da despesa.'); });
  const valor = Number(String(b.valor).replace(',', '.'));
  if (!(valor > 0)) throw new Error('Valor inválido.');
  if (!b.pix && !b.banco) throw new Error('Informe uma chave PIX ou dados bancários.');
  if (!b.arquivo || !b.arquivo.base64) throw new Error('Anexe o comprovante.');
  const bytes = Utilities.base64Decode(b.arquivo.base64);
  if (bytes.length > TAMANHO_MAX_MB * 1048576) throw new Error('Arquivo maior que ' + TAMANHO_MAX_MB + ' MB.');
  if (['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'].indexOf(b.arquivo.tipo) < 0) throw new Error('Envie PDF, JPG, PNG, WEBP ou HEIC.');

  const lock = travar_();
  try {
    const aba = rbAba_();
    const ano = new Date().getFullYear(), pref = 'RB-' + ano + '-';
    // Próximo número = maior protocolo do ano na planilha + 1 (convive com pedidos antigos)
    const n = aba.getLastRow() > 1 ? aba.getRange(2, 1, aba.getLastRow() - 1, 1).getValues()
      .map(r => String(r[0])).filter(s => s.indexOf(pref) === 0).map(s => Number(s.slice(pref.length)) || 0)
      .reduce((a, c) => Math.max(a, c), 0) : 0;
    const protocolo = pref + String(n + 1).padStart(4, '0');

    const pasta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PASTA_COMPROVANTES_ID'));
    const ext = String(b.arquivo.nome || '').split('.').pop().slice(0, 5);
    const arq = pasta.createFile(Utilities.newBlob(bytes, b.arquivo.tipo, protocolo + '.' + ext));

    const linha = new Array(RB_COLS.length).fill('');
    linha[R['Protocolo']] = protocolo; linha[R['Criado em']] = new Date();
    linha[R['Nome']] = txt_(p.nome); linha[R['E-mail']] = p.email;
    linha[R['Projeto / Setor']] = txt_(b.projeto); linha[R['Categoria']] = txt_(b.categoria);
    linha[R['Data da despesa']] = txt_(b.dataDespesa); linha[R['Valor (R$)']] = Math.round(valor * 100) / 100;
    linha[R['Descrição']] = txt_(b.descricao); linha[R['Chave PIX']] = txt_(b.pix); linha[R['Dados bancários']] = txt_(b.banco);
    linha[R['Comprovante']] = arq.getUrl(); linha[R['Status']] = 'Pendente';
    linha[R['Histórico']] = agora_() + ' — Pedido criado pelo portal';
    aba.appendRow(linha);

    avisar_(emailsPorPapel_([FIN]), 'Novo pedido de reembolso ' + protocolo,
      p.nome + ' pediu R$ ' + valor.toFixed(2).replace('.', ',') + ' (' + b.categoria + ' — ' + b.projeto + ').\n\n' +
      'Descrição: ' + b.descricao + '\n\nAbra a Área do membro > Gerenciar reembolsos para aprovar.');
    return { ok: true, protocolo };
  } finally { lock.releaseLock(); }
}

/** Membro corrige um pedido que a Presidência devolveu para revisão; volta para Pendente. */
function rbReenviar_(b) {
  const p = sessao_(b.token);
  ['projeto', 'categoria', 'dataDespesa', 'valor', 'descricao'].forEach(k => { if (!b[k]) throw new Error('Preencha todos os campos da despesa.'); });
  const valor = Number(String(b.valor).replace(',', '.'));
  if (!(valor > 0)) throw new Error('Valor inválido.');
  if (!b.pix && !b.banco) throw new Error('Informe uma chave PIX ou dados bancários.');

  const lock = travar_();
  try {
    const aba = rbAba_(), dados = aba.getDataRange().getValues();
    const idx = dados.findIndex((r, i) => i > 0 && r[R['Protocolo']] === b.protocolo);
    if (idx < 0) throw new Error('Pedido não encontrado.');
    const r = dados[idx], linha = idx + 1;
    if (String(r[R['E-mail']]).trim().toLowerCase() !== p.email) throw new Error('Este pedido não é seu.');
    if (r[R['Status']] !== 'Em revisão') throw new Error('Só é possível corrigir pedidos que estão "Em revisão".');

    let url = r[R['Comprovante']];
    if (b.arquivo && b.arquivo.base64) {
      const bytes = Utilities.base64Decode(b.arquivo.base64);
      if (bytes.length > TAMANHO_MAX_MB * 1048576) throw new Error('Arquivo maior que ' + TAMANHO_MAX_MB + ' MB.');
      if (['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'].indexOf(b.arquivo.tipo) < 0) throw new Error('Envie PDF, JPG, PNG, WEBP ou HEIC.');
      const pasta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PASTA_COMPROVANTES_ID'));
      const ext = String(b.arquivo.nome || '').split('.').pop().slice(0, 5);
      url = pasta.createFile(Utilities.newBlob(bytes, b.arquivo.tipo, b.protocolo + '-revisao-' + Date.now() + '.' + ext)).getUrl();
    }
    const novo = r.slice();
    novo[R['Projeto / Setor']] = txt_(b.projeto); novo[R['Categoria']] = txt_(b.categoria);
    novo[R['Data da despesa']] = txt_(b.dataDespesa); novo[R['Valor (R$)']] = Math.round(valor * 100) / 100;
    novo[R['Descrição']] = txt_(b.descricao); novo[R['Chave PIX']] = txt_(b.pix); novo[R['Dados bancários']] = txt_(b.banco);
    novo[R['Comprovante']] = url; novo[R['Status']] = 'Pendente';
    novo[R['Decidido por']] = ''; novo[R['Decidido em']] = '';
    novo[R['Histórico']] = (String(r[R['Histórico']] || '') + '\n' + agora_() + ' — Corrigido e reenviado por ' + p.nome +
      (b.arquivo && b.arquivo.base64 ? ' (novo comprovante)' : '')).trim();
    aba.getRange(linha, 1, 1, RB_COLS.length).setValues([novo]);

    avisar_(emailsPorPapel_([FIN]), 'Pedido corrigido: ' + b.protocolo,
      p.nome + ' corrigiu o pedido ' + b.protocolo + ' e ele voltou para aprovação.\n\nAbra a Área do membro > Gerenciar reembolsos.');
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function rbMeus_(b) {
  const p = sessao_(b.token);
  const pedidos = rbAba_().getDataRange().getValues().slice(1)
    .filter(r => r[0] && String(r[R['E-mail']]).trim().toLowerCase() === p.email)
    .map(rbObj_).reverse()
    .map(o => ({ protocolo: o.protocolo, criadoEm: o.criadoEm, categoria: o.categoria, projeto: o.projeto, valor: o.valor,
      dataDespesa: o.dataDespesa, descricao: o.descricao, pix: o.pix, banco: o.banco,
      status: o.status, comentario: o.comentario, decididoEm: o.decididoEm, pagoEm: o.pagoEm }));
  return { ok: true, pedidos };
}

function rbListar_(b) {
  const p = sessao_(b.token, APROVA);
  const pedidos = rbAba_().getDataRange().getValues().slice(1).filter(r => r[0]).map(rbObj_).reverse();
  return { ok: true, papel: p.papel, pedidos };
}

/**
 * Quem pode fazer cada mudança de status:
 *   Pendente   → Aprovado                          Financeiro ou Presidência
 *   Aprovado   → Pago / Recusado / Em revisão      só Presidência
 *   Pendente   → Recusado / Em revisão             só Presidência
 *   Recusado   → Pendente (reabrir)                só Presidência
 *   Em revisão → Pendente                          Presidência (ou o próprio membro, ao corrigir)
 */
const TRANSICOES = {
  Pendente: { Aprovado: APROVA, Recusado: [PRES], 'Em revisão': [PRES] },
  Aprovado: { Pago: [PRES], Recusado: [PRES], 'Em revisão': [PRES] },
  Recusado: { Pendente: [PRES] },
  'Em revisão': { Pendente: [PRES] },
  Pago: {}
};

function rbAtualizar_(b) {
  const p = sessao_(b.token, APROVA);
  const novo = b.status;
  if (RB_STATUS.indexOf(novo) < 0) throw new Error('Status inválido.');
  if ((novo === 'Recusado' || novo === 'Em revisão') && !String(b.comentario || '').trim())
    throw new Error(novo === 'Recusado' ? 'Explique o motivo da recusa.' : 'Explique o que o membro precisa corrigir.');

  const lock = travar_();
  try {
    const aba = rbAba_(), dados = aba.getDataRange().getValues();
    const idx = dados.findIndex((r, i) => i > 0 && r[R['Protocolo']] === b.protocolo);
    if (idx < 0) throw new Error('Pedido não encontrado.');
    const r = dados[idx], atual = r[R['Status']], linha = idx + 1;
    const quem = (TRANSICOES[atual] || {})[novo];
    if (!quem) throw new Error('Não é possível mudar de "' + atual + '" para "' + novo + '".');
    if (quem.indexOf(p.papel) < 0) throw new Error('Só ' + quem.join(' ou ') + ' pode fazer isso.');

    const agora = new Date(), coment = txt_(b.comentario);
    aba.getRange(linha, R['Status'] + 1).setValue(novo);
    if (novo === 'Aprovado' || novo === 'Recusado') {
      aba.getRange(linha, R['Decidido por'] + 1).setValue(p.nome);
      aba.getRange(linha, R['Decidido em'] + 1).setValue(agora);
    }
    if (novo === 'Pago') aba.getRange(linha, R['Pago em'] + 1).setValue(agora);
    if (coment) aba.getRange(linha, R['Comentário'] + 1).setValue(coment);
    aba.getRange(linha, R['Histórico'] + 1).setValue((String(r[R['Histórico']] || '') + '\n' + agora_() + ' — ' + novo + ' por ' + p.nome + (coment ? ' ("' + coment + '")' : '')).trim());

    const msgs = {
      Aprovado: 'foi aprovado pelo financeiro e está aguardando pagamento.',
      Recusado: 'foi recusado.',
      Pago: 'foi pago.',
      Pendente: 'voltou para análise.',
      'Em revisão': 'precisa de uma correção. Abra a Área do membro > Meus pedidos, clique em "Corrigir e reenviar" e ajuste o que foi pedido.'
    };
    avisar_(String(r[R['E-mail']] || ''), 'Reembolso ' + b.protocolo + ': ' + novo,
      'Olá! Seu pedido de reembolso ' + b.protocolo + ' ' + msgs[novo] + (coment ? '\n\nComentário: ' + coment : '') + '\n\nAcompanhe na Área do membro do site.');
    if (novo === 'Aprovado') {
      avisar_(emailsPorPapel_([PRES]), 'Reembolso aprovado para pagamento: ' + b.protocolo,
        p.nome + ' aprovou o pedido ' + b.protocolo + ' de ' + r[R['Nome']] + ' (R$ ' + Number(r[R['Valor (R$)']]).toFixed(2).replace('.', ',') + ').\n\nAbra a Área do membro > Gerenciar reembolsos para pagar.');
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ------------------------------------------------------------- membros (Presidência e Gestão de Pessoas) */

function mbListar_(b) {
  const p = sessao_(b.token, GERE_MEMBROS);
  const lista = membros_().map(x => ({
    nome: String(x.r[M.nome] || ''), email: String(x.r[M.email]).trim().toLowerCase(), papel: papel_(x.r), area: area_(x.r),
    ativo: ativo_(x.r), ultimoAcesso: fmt_(x.r[M.acesso]), foto: String(x.r[M.foto] || ''),
    voce: String(x.r[M.email]).trim().toLowerCase() === p.email
  })).sort((a, c) => a.nome.localeCompare(c.nome));
  return { ok: true, membros: lista, papeis: PAPEIS, areas: AREAS };
}

/** Garante que sempre sobra pelo menos uma pessoa ativa na Presidência. */
function restaPresidencia_(ignorarEmail, novoPapel, novoAtivo) {
  return membros_().some(x => {
    const e = String(x.r[M.email]).trim().toLowerCase();
    if (e === ignorarEmail) return novoPapel === PRES && novoAtivo;
    return ativo_(x.r) && papel_(x.r) === PRES;
  });
}

/**
 * Guarda a foto (já reduzida pelo site) na pasta do Drive e devolve o endereço para exibir.
 * Se a organização não permitir compartilhar por link, guarda a imagem na própria célula.
 */
function salvarFoto_(foto, email, anterior) {
  if (!foto || !foto.base64) return anterior || '';
  if (['image/jpeg', 'image/png', 'image/webp'].indexOf(foto.tipo) < 0) throw new Error('A foto precisa ser JPG, PNG ou WEBP.');
  const bytes = Utilities.base64Decode(foto.base64);
  if (bytes.length > FOTO_MAX_KB * 1024) throw new Error('A foto ficou grande demais. Tente outra imagem.');
  apagarFoto_(anterior);
  try {
    const pasta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PASTA_FOTOS_ID'));
    const arq = pasta.createFile(Utilities.newBlob(bytes, foto.tipo, email.replace(/[^\w.-]/g, '_') + '-' + Date.now() + '.jpg'));
    try {
      arq.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return 'https://lh3.googleusercontent.com/d/' + arq.getId() + '=w240';
    } catch (e) { arq.setTrashed(true); }
  } catch (e) { /* pasta indisponível: usa a célula */ }
  if (foto.base64.length > 45000) throw new Error('Não foi possível guardar a foto no Drive. Tente uma imagem menor.');
  return 'data:' + foto.tipo + ';base64,' + foto.base64;
}
function apagarFoto_(url) {
  const m = String(url || '').match(/googleusercontent\.com\/d\/([\w-]+)/);
  if (m) { try { DriveApp.getFileById(m[1]).setTrashed(true); } catch (e) { } }
}

function mbSalvar_(b) {
  const p = sessao_(b.token, GERE_MEMBROS);
  const ehPres = p.papel === PRES;
  const original = String(b.original || '').trim().toLowerCase();
  const nome = txt_(b.nome, 120), email = String(b.email || '').trim().toLowerCase();
  const papel = papelNome_(b.papel);
  const ativo = b.ativo !== false;
  const senha = String(b.senha || '');
  if (!nome) throw new Error('Informe o nome.');
  if (!emailOk_(email)) throw new Error('Confira o e-mail: ele parece incompleto.');
  if (senha) validarSenha_(senha);
  const cifrada = senha ? cifrarSenha_(senha) : ''; // antes da trava, porque demora um pouco
  if (!ehPres && papel === PRES) throw new Error('Só a Presidência pode dar o cargo de Presidência.');

  const lock = travar_();
  try {
    const aba = aba_(ABAS.membros);
    const existente = original ? acharMembro_(original) : null;
    if (original && !existente) throw new Error('Membro não encontrado. Atualize a lista.');
    if (existente && !ehPres && papel_(existente.r) === PRES) throw new Error('Só a Presidência pode alterar um membro da Presidência.');
    const dono = acharMembro_(email);
    if (dono && (!existente || dono.linha !== existente.linha)) throw new Error('Já existe um membro com este e-mail.');
    if (!existente && !senha) throw new Error('Defina uma senha para o novo membro.');
    if (existente && !restaPresidencia_(original, papel, ativo)) throw new Error('Precisa sobrar pelo menos uma pessoa ativa na Presidência.');
    if (existente && original === p.email && (papel !== p.papel || !ativo)) throw new Error('Você não pode mudar o seu próprio cargo nem bloquear a si mesmo.');

    const linha = existente ? existente.linha : aba.getLastRow() + 1;
    const atual = existente ? existente.r.slice(0, COL_MEMBROS.length) : new Array(COL_MEMBROS.length).fill('');
    while (atual.length < COL_MEMBROS.length) atual.push('');
    atual[M.nome] = nome; atual[M.email] = email; atual[M.papel] = papel; atual[M.area] = areaDe_(papel, b.area); atual[M.ativo] = ativo ? 'Sim' : 'Não';
    if (senha) { atual[M.senha] = cifrada; CacheService.getScriptCache().remove('lg_' + email); }
    if (b.removerFoto) { apagarFoto_(atual[M.foto]); atual[M.foto] = ''; }
    else if (b.foto) atual[M.foto] = salvarFoto_(b.foto, email, atual[M.foto]);
    aba.getRange(linha, M.senha + 1).setNumberFormat('@');
    aba.getRange(linha, 1, 1, COL_MEMBROS.length).setValues([atual]);
    esquecerMembro_(email); if (original) esquecerMembro_(original);
    if (existente && original !== email) atvTrocarEmail_(original, email); // as atividades seguem com a pessoa
    if (existente && original === p.email) guardarSessao_(b.token, atual); // mudou os próprios dados: continua conectado

    let aviso;
    if (b.enviarEmail && senha) {
      aviso = enviarEmails_([modeloCadastro_({ novo: !existente, email, nome, senha, papel, area: ehDiretoria_(papel) ? '' : atual[M.area] }, lerConfig_())]);
    }
    return { ok: true, email: aviso };
  } finally { lock.releaseLock(); }
}

function mbRemover_(b) {
  const p = sessao_(b.token, GERE_MEMBROS);
  const email = String(b.email || '').trim().toLowerCase();
  if (email === p.email) throw new Error('Você não pode excluir a si mesmo.');
  const lock = travar_();
  try {
    const m = acharMembro_(email);
    if (!m) throw new Error('Membro não encontrado. Atualize a lista.');
    if (p.papel !== PRES && papel_(m.r) === PRES) throw new Error('Só a Presidência pode excluir um membro da Presidência.');
    if (!restaPresidencia_(email, '', false)) throw new Error('Precisa sobrar pelo menos uma pessoa ativa na Presidência.');
    apagarFoto_(m.r[M.foto]);
    aba_(ABAS.membros).deleteRow(m.linha);
    esquecerMembro_(email);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Qualquer membro troca a própria foto em "Minha conta". */
function contaFoto_(b) {
  const p = sessao_(b.token);
  const lock = travar_();
  try {
    const m = acharMembro_(p.email);
    let url;
    if (b.remover) { apagarFoto_(m.r[M.foto]); url = ''; }
    else url = salvarFoto_(b.foto, p.email, m.r[M.foto]);
    aba_(ABAS.membros).getRange(m.linha, M.foto + 1).setValue(url);
    esquecerMembro_(p.email);
    return { ok: true, foto: url };
  } finally { lock.releaseLock(); }
}

/* =====================================================================
   ESTOQUE, VENDAS, COMPRAS E DASHBOARD
   ===================================================================== */

const COL_ITENS = ['ID', 'Nome', 'Categoria', 'Preço de venda', 'Custo unitário', 'Estoque', 'Estoque mínimo', 'Ativo', 'Atualizado em', 'Tipo', 'Composição'];
const I = { id: 0, nome: 1, cat: 2, preco: 3, custo: 4, estoque: 5, minimo: 6, ativo: 7, atualizado: 8, tipo: 9, comp: 10 };
const COL_VENDAS = ['ID', 'Data', 'Item ID', 'Item', 'Quantidade', 'Preço unitário', 'Total', 'Custo total', 'Lucro', 'Pagamento', 'Vendido por', 'E-mail', 'Observação', 'Status', 'Saiu do estoque', 'Comprovante', 'Associado', 'Celular'];
const V = { id: 0, data: 1, itemId: 2, item: 3, qtd: 4, preco: 5, total: 6, custo: 7, lucro: 8, pag: 9, por: 10, email: 11, obs: 12, status: 13, saiu: 14, arq: 15, assoc: 16, fone: 17 };
const COL_COMPRAS = ['ID', 'Data', 'Item ID', 'Item', 'Quantidade', 'Custo unitário', 'Total', 'Fornecedor', 'Status', 'Registrado por', 'Observação', 'Atualizado em', 'Recebida em'];
const C = { id: 0, data: 1, itemId: 2, item: 3, qtd: 4, custo: 5, total: 6, forn: 7, status: 8, por: 9, obs: 10, atualizado: 11, recebida: 12 };
/* Tipos de item. Produto tem estoque; Kit junta outros itens por um preço próprio e usa o estoque deles;
 * Associação não tem estoque nem limite de venda. Item sem tipo é Produto (cadastrado antes de existirem os outros). */
const PRODUTO = 'Produto', KIT = 'Kit', ASSOC = 'Associação';
const FORMAS_PAGAMENTO = ['Pix', 'Dinheiro', 'Cartão', 'Outro'];
const GERE_ESTOQUE = [FIN, PRES];   // cadastram itens, registram compras e cancelam vendas

/** Cria as abas de estoque (chamada pelo configurar). */
function configurarEstoque_(ss, cab) {
  [[ABAS_EST.itens, COL_ITENS], [ABAS_EST.vendas, COL_VENDAS], [ABAS_EST.compras, COL_COMPRAS]].forEach(([nome, cols]) => {
    let a = ss.getSheetByName(nome);
    if (!a) a = ss.insertSheet(nome);
    cab(a, cols); a.setFrozenRows(1);
  });
  ss.getSheetByName(ABAS_EST.itens).getRange('D:E').setNumberFormat('R$ #,##0.00');
  ss.getSheetByName(ABAS_EST.vendas).getRange('F:I').setNumberFormat('R$ #,##0.00');
  ss.getSheetByName(ABAS_EST.compras).getRange('F:G').setNumberFormat('R$ #,##0.00');
}
const ABAS_EST = { itens: 'Itens', vendas: 'Vendas', compras: 'Compras' };

function num_(v) { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
function din_(v) { return Math.round(num_(v) * 100) / 100; }
function abaEst_(nome) {
  const a = aba_(nome);
  if (!a) throw new Error('A aba "' + nome + '" não existe. Rode a função configurar no Apps Script.');
  return a;
}
/** Próximo código sequencial: IT-001, VD-2026-0001, CP-2026-0001. */
function proximoId_(aba, prefixo, digitos) {
  const n = aba.getLastRow() > 1 ? aba.getRange(2, 1, aba.getLastRow() - 1, 1).getValues()
    .map(r => String(r[0])).filter(s => s.indexOf(prefixo) === 0).map(s => Number(s.slice(prefixo.length)) || 0)
    .reduce((a, c) => Math.max(a, c), 0) : 0;
  return prefixo + String(n + 1).padStart(digitos, '0');
}
function itensLinhas_() {
  return abaEst_(ABAS_EST.itens).getDataRange().getValues().slice(1).map((r, i) => ({ linha: i + 2, r })).filter(x => x.r[I.id]);
}
function tipoItem_(r) { const k = chave_(r[I.tipo]); return k === 'kit' ? KIT : k === 'associacao' ? ASSOC : PRODUTO; }
/** Composição guardada como "IT-001x2, IT-004x1" → [{ id, qtd }] */
function lerComposicao_(v) { return (String(v || '').match(/IT-\d+x\d+/g) || []).map(t => { const p = t.split('x'); return { id: p[0], qtd: Number(p[1]) }; }); }
function escreverComposicao_(lista) { return lista.map(c => c.id + 'x' + c.qtd).join(', '); }

/** linhas: todas as de Itens, para calcular o estoque e o custo dos kits. estoque null = sem limite. */
function itemObj_(r, comCusto, linhas) {
  const o = {
    id: String(r[I.id]), nome: String(r[I.nome] || ''), categoria: String(r[I.cat] || ''), tipo: tipoItem_(r),
    preco: din_(r[I.preco]), estoque: num_(r[I.estoque]), minimo: num_(r[I.minimo]),
    ativo: String(r[I.ativo] || 'Sim').trim().toLowerCase() !== 'não'
  };
  let custo = din_(r[I.custo]);
  if (o.tipo === ASSOC) { o.estoque = null; o.minimo = 0; }
  if (o.tipo === KIT) {
    o.minimo = 0; o.estoque = null; o.separado = 0; custo = 0;
    o.componentes = lerComposicao_(r[I.comp]).map(c => {
      const x = linhas.find(y => String(y.r[I.id]) === c.id), p = x ? itemObj_(x.r, true, linhas) : { nome: '(item removido)', tipo: PRODUTO, preco: 0, custo: 0, estoque: 0 };
      if (p.estoque !== null) { const da = Math.floor(p.estoque / c.qtd); o.estoque = o.estoque === null ? da : Math.min(o.estoque, da); }
      o.separado = din_(o.separado + p.preco * c.qtd); custo += p.custo * c.qtd;
      return { id: c.id, qtd: c.qtd, nome: p.nome, tipo: p.tipo };
    });
  }
  if (comCusto) o.custo = din_(custo);
  return o;
}
/** Associação vendida sozinha ou dentro de um kit: a venda precisa dizer de quem é. */
function temAssociacao_(o) { return o.tipo === ASSOC || (o.componentes || []).some(c => c.tipo === ASSOC); }
/** O que sai do estoque ao vender uma unidade: o próprio produto, os produtos do kit ou nada. */
function saidaEstoque_(o) {
  if (o.tipo === PRODUTO) return [{ id: o.id, qtd: 1 }];
  return (o.componentes || []).filter(c => c.tipo === PRODUTO).map(c => ({ id: c.id, qtd: c.qtd }));
}

/* ---------- Itens ---------- */

function itListar_(b) {
  const p = sessao_(b.token);
  const gere = GERE_ESTOQUE.indexOf(p.papel) >= 0;
  const linhas = itensLinhas_();
  const itens = linhas.map(x => itemObj_(x.r, gere, linhas)).filter(o => gere || o.ativo)
    .sort((a, c) => a.nome.localeCompare(c.nome));
  return { ok: true, itens, podeGerir: gere, formas: FORMAS_PAGAMENTO };
}

function itSalvar_(b) {
  const p = sessao_(b.token, GERE_ESTOQUE);
  const nome = txt_(b.nome, 120);
  if (!nome) throw new Error('Informe o nome do item.');
  const preco = din_(b.preco), custo = din_(b.custo), minimo = Math.max(0, Math.floor(num_(b.minimo)));
  if (preco < 0 || custo < 0) throw new Error('Preço e custo não podem ser negativos.');
  const lock = travar_();
  try {
    const aba = abaEst_(ABAS_EST.itens);
    const lista = itensLinhas_();
    const existente = b.id ? lista.find(x => String(x.r[I.id]) === b.id) : null;
    if (b.id && !existente) throw new Error('Item não encontrado. Atualize a lista.');
    if (lista.some(x => x !== existente && chave_(x.r[I.nome]) === chave_(nome))) throw new Error('Já existe um item com este nome.');
    const r = existente ? existente.r.slice(0, COL_ITENS.length) : new Array(COL_ITENS.length).fill('');
    while (r.length < COL_ITENS.length) r.push('');
    if (!existente) r[I.tipo] = tipoItem_({ [I.tipo]: b.tipo }); // depois de criado, o tipo não muda: o estoque perderia o sentido
    const tipo = tipoItem_(r);
    if (tipo === KIT) {
      const soma = {};
      (Array.isArray(b.componentes) ? b.componentes : []).forEach(c => { const q = Math.floor(num_(c.qtd)); if (q > 0) soma[String(c.id)] = (soma[String(c.id)] || 0) + q; });
      const comp = Object.keys(soma).map(id => ({ id, qtd: soma[id] }));
      if (comp.reduce((a, c) => a + c.qtd, 0) < 2) throw new Error('Um kit precisa ter pelo menos dois itens.');
      comp.forEach(c => {
        const x = lista.find(y => String(y.r[I.id]) === c.id);
        if (!x) throw new Error('Um dos itens do kit não foi encontrado. Atualize a lista.');
        if (tipoItem_(x.r) === KIT) throw new Error('Um kit não pode ter outro kit dentro.');
        if (c.qtd > 99) throw new Error('Quantidade grande demais em "' + x.r[I.nome] + '".');
      });
      r[I.comp] = escreverComposicao_(comp);
    }
    if (!existente) r[I.id] = proximoId_(aba, 'IT-', 3);
    r[I.nome] = nome; r[I.cat] = txt_(b.categoria, 80); r[I.preco] = preco; r[I.custo] = tipo === KIT ? '' : custo; r[I.minimo] = tipo === PRODUTO ? minimo : '';
    r[I.ativo] = b.ativo === false ? 'Não' : 'Sim'; r[I.atualizado] = new Date();
    if (tipo !== PRODUTO) r[I.estoque] = '';
    else if (!existente) r[I.estoque] = Math.max(0, Math.floor(num_(b.estoque)));
    else if (b.estoque !== undefined && b.estoque !== null && b.estoque !== '') r[I.estoque] = Math.max(0, Math.floor(num_(b.estoque))); // correção de inventário
    aba.getRange(existente ? existente.linha : aba.getLastRow() + 1, 1, 1, COL_ITENS.length).setValues([r]);
    return { ok: true, id: r[I.id] };
  } finally { lock.releaseLock(); }
}

/** Soma (ou subtrai) do estoque de um item; opcionalmente recalcula o custo médio. */
function moverEstoque_(itemId, delta, novoCustoUnit) {
  const x = itensLinhas_().find(y => String(y.r[I.id]) === itemId);
  if (!x) throw new Error('Item não encontrado.');
  const atual = num_(x.r[I.estoque]), aba = abaEst_(ABAS_EST.itens);
  if (atual + delta < 0) throw new Error('Estoque insuficiente de "' + x.r[I.nome] + '": só há ' + atual + '.');
  aba.getRange(x.linha, I.estoque + 1).setValue(atual + delta);
  if (novoCustoUnit != null && delta > 0) {
    const medio = atual > 0 ? (atual * num_(x.r[I.custo]) + delta * novoCustoUnit) / (atual + delta) : novoCustoUnit;
    aba.getRange(x.linha, I.custo + 1).setValue(din_(medio));
  }
  aba.getRange(x.linha, I.atualizado + 1).setValue(new Date());
  return x;
}

/* ---------- Vendas (todos registram) ---------- */

function vdRegistrar_(b) {
  const p = sessao_(b.token);
  const qtd = Math.floor(num_(b.qtd));
  if (!(qtd > 0)) throw new Error('Informe a quantidade vendida.');
  const pag = FORMAS_PAGAMENTO.indexOf(b.pagamento) >= 0 ? b.pagamento : 'Outro';
  const arquivo = lerComprovante_(b.arquivo); let res;
  const lock = travar_();
  try {
    const linhas = itensLinhas_(), x = linhas.find(y => String(y.r[I.id]) === b.itemId), item = x && itemObj_(x.r, true, linhas);
    if (!item || !item.ativo) throw new Error('Item não encontrado ou desativado.');
    const preco = b.preco === undefined || b.preco === '' ? din_(x.r[I.preco]) : din_(b.preco);
    if (preco < 0) throw new Error('Preço inválido.');
    let assoc = '', fone = '';
    if (temAssociacao_(item)) {
      assoc = txt_(b.associado, 120); fone = celular_(b.celular);
      if (assoc.length < 3) throw new Error('Informe o nome completo do associado.');
      if (!fone) throw new Error('Confira o celular do associado: use o DDD, por exemplo (48) 99999-9999.');
      if (qtd !== 1) throw new Error('Registre uma associação por vez, com os dados de cada pessoa.');
    }
    // Confere tudo antes de baixar: um kit não pode sair pela metade
    const saida = saidaEstoque_(item);
    saida.forEach(c => {
      const y = linhas.find(z => String(z.r[I.id]) === c.id), ha = y ? num_(y.r[I.estoque]) : 0;
      if (ha < c.qtd * qtd) throw new Error('Estoque insuficiente de "' + (y ? y.r[I.nome] : c.id) + '": ' + (item.tipo === KIT ? 'o pedido usa ' + c.qtd * qtd + ' e ' : '') + 'só há ' + ha + '.');
    });
    saida.forEach(c => moverEstoque_(c.id, -c.qtd * qtd));
    const aba = abaEst_(ABAS_EST.vendas);
    const id = proximoId_(aba, 'VD-' + new Date().getFullYear() + '-', 4);
    const total = din_(preco * qtd), custo = din_(item.custo * qtd);
    const r = new Array(COL_VENDAS.length).fill('');
    r[V.id] = id; r[V.data] = new Date(); r[V.itemId] = b.itemId; r[V.item] = String(x.r[I.nome]); r[V.qtd] = qtd;
    r[V.preco] = preco; r[V.total] = total; r[V.custo] = custo; r[V.lucro] = din_(total - custo);
    r[V.pag] = pag; r[V.por] = p.nome; r[V.email] = p.email; r[V.obs] = txt_(b.obs, 300); r[V.status] = 'Ativa';
    r[V.saiu] = escreverComposicao_(saida) || 'nada'; // por unidade vendida; o cancelamento devolve exatamente isto
    r[V.assoc] = assoc; r[V.fone] = fone ? "'" + fone : '';
    aba.appendRow(r);
    res = { ok: true, id, total };
  } finally { lock.releaseLock(); }
  // A venda já está registrada: se o arquivo falhar, ela continua valendo e dá para anexar depois
  if (arquivo) { try { anexarNaVenda_(res.id, arquivo); res.comprovante = true; } catch (e) { res.comprovante = false; } }
  return res;
}

/* ---------- Comprovante de pagamento da venda ---------- */

const COMPROVANTE_TIPOS = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' };
function lerComprovante_(arq) {
  if (!arq || !arq.base64) return null;
  if (!COMPROVANTE_TIPOS[arq.tipo]) throw new Error('Envie o comprovante em PDF, JPG, PNG, WEBP ou HEIC.');
  const bytes = Utilities.base64Decode(arq.base64);
  if (bytes.length > TAMANHO_MAX_MB * 1048576) throw new Error('Comprovante maior que ' + TAMANHO_MAX_MB + ' MB.');
  return { bytes, tipo: arq.tipo };
}
function acharVenda_(id) {
  const dados = abaEst_(ABAS_EST.vendas).getDataRange().getValues(), idx = dados.findIndex((r, i) => i > 0 && String(r[V.id]) === String(id));
  if (idx < 0) throw new Error('Venda não encontrada.');
  return { linha: idx + 1, r: dados[idx] };
}
/** Arquivo privado no Drive; a planilha guarda só o código dele. */
function anexarNaVenda_(id, arquivo) {
  const props = PropertiesService.getScriptProperties(); let pasta = props.getProperty('PASTA_VENDAS_ID');
  if (!pasta) { pasta = DriveApp.createFolder('Portal — Comprovantes de venda').getId(); props.setProperty('PASTA_VENDAS_ID', pasta); }
  const arq = DriveApp.getFolderById(pasta).createFile(Utilities.newBlob(arquivo.bytes, arquivo.tipo, id + '.' + COMPROVANTE_TIPOS[arquivo.tipo]));
  const lock = travar_();
  try {
    const v = acharVenda_(id);
    if (v.r[V.arq]) { arq.setTrashed(true); throw new Error('Esta venda já tem comprovante.'); }
    abaEst_(ABAS_EST.vendas).getRange(v.linha, V.arq + 1).setValue(arq.getId());
  } finally { lock.releaseLock(); }
}
/** Só quem vendeu, o Financeiro e a Presidência. */
function vendaPermitida_(p, id) {
  const v = acharVenda_(id);
  if (GERE_ESTOQUE.indexOf(p.papel) < 0 && String(v.r[V.email]).trim().toLowerCase() !== p.email) throw new Error('Venda não encontrada.');
  return v;
}
function vdAnexar_(b) {
  const p = sessao_(b.token), v = vendaPermitida_(p, b.id), arquivo = lerComprovante_(b.arquivo);
  if (!arquivo) throw new Error('Escolha o arquivo do comprovante.');
  if (v.r[V.status] === 'Cancelada') throw new Error('Esta venda foi cancelada.');
  if (v.r[V.arq]) throw new Error('Esta venda já tem comprovante.');
  anexarNaVenda_(b.id, arquivo);
  return { ok: true };
}
function vdComprovante_(b) {
  const p = sessao_(b.token), v = vendaPermitida_(p, b.id);
  if (!v.r[V.arq]) throw new Error('Esta venda não tem comprovante.');
  let blob; try { blob = DriveApp.getFileById(String(v.r[V.arq])).getBlob(); } catch (e) { throw new Error('O arquivo não foi encontrado no Drive.'); }
  const tipo = blob.getContentType();
  return { ok: true, tipo: COMPROVANTE_TIPOS[tipo] ? tipo : 'application/octet-stream', base64: Utilities.base64Encode(blob.getBytes()) };
}

function vdListar_(b) {
  const p = sessao_(b.token);
  const gere = GERE_ESTOQUE.indexOf(p.papel) >= 0;
  const vendas = abaEst_(ABAS_EST.vendas).getDataRange().getValues().slice(1)
    .filter(r => r[V.id] && (gere || String(r[V.email]).trim().toLowerCase() === p.email))
    .map(r => {
      const o = { id: r[V.id], data: fmt_(r[V.data]), item: r[V.item], qtd: num_(r[V.qtd]), preco: din_(r[V.preco]), total: din_(r[V.total]),
        pagamento: r[V.pag], por: r[V.por], obs: r[V.obs], status: r[V.status] || 'Ativa', comprovante: !!r[V.arq], associado: String(r[V.assoc] || ''), celular: String(r[V.fone] || '') };
      return o;
    }).reverse().slice(0, 300);
  return { ok: true, vendas, podeGerir: gere };
}

function vdCancelar_(b) {
  const p = sessao_(b.token, GERE_ESTOQUE);
  const lock = travar_();
  try {
    const aba = abaEst_(ABAS_EST.vendas), dados = aba.getDataRange().getValues();
    const idx = dados.findIndex((r, i) => i > 0 && r[V.id] === b.id);
    if (idx < 0) throw new Error('Venda não encontrada.');
    if (dados[idx][V.status] === 'Cancelada') throw new Error('Esta venda já foi cancelada.');
    // Vendas antigas não têm a coluna "Saiu do estoque": era sempre o próprio item
    const saiu = dados[idx][V.saiu] ? lerComposicao_(dados[idx][V.saiu]) : [{ id: String(dados[idx][V.itemId]), qtd: 1 }];
    saiu.forEach(c => { try { moverEstoque_(c.id, c.qtd * num_(dados[idx][V.qtd])); } catch (e) { /* item removido: só cancela */ } });
    aba.getRange(idx + 1, V.status + 1).setValue('Cancelada');
    aba.getRange(idx + 1, V.obs + 1).setValue((String(dados[idx][V.obs] || '') + ' [cancelada por ' + p.nome + ' em ' + agora_() + ']').trim());
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- Compras (Financeiro e Presidência) ---------- */

function cpRegistrar_(b) {
  const p = sessao_(b.token, GERE_ESTOQUE);
  const qtd = Math.floor(num_(b.qtd)), custo = din_(b.custo);
  if (!(qtd > 0)) throw new Error('Informe a quantidade comprada.');
  if (!(custo >= 0)) throw new Error('Informe o custo unitário.');
  const status = b.status === 'Recebida' ? 'Recebida' : 'Prevista';
  const dia = b.data ? dia_(b.data) : hoje_();
  if (!dia) throw new Error('Data inválida.');
  if (status === 'Recebida' && dia > hoje_()) throw new Error('Uma compra recebida não pode ter data futura.');
  const lock = travar_();
  try {
    const x = itensLinhas_().find(y => String(y.r[I.id]) === b.itemId);
    if (!x) throw new Error('Item não encontrado.');
    if (tipoItem_(x.r) !== PRODUTO) throw new Error('Só produtos têm estoque. Para um kit, registre a compra de cada produto dele.');
    if (status === 'Recebida') moverEstoque_(b.itemId, qtd, custo);
    const aba = abaEst_(ABAS_EST.compras);
    const id = proximoId_(aba, 'CP-' + new Date().getFullYear() + '-', 4);
    const r = new Array(COL_COMPRAS.length).fill('');
    r[C.id] = id; r[C.data] = dia; r[C.itemId] = b.itemId; r[C.item] = String(x.r[I.nome]);
    r[C.qtd] = qtd; r[C.custo] = custo; r[C.total] = din_(qtd * custo); r[C.forn] = txt_(b.fornecedor, 120);
    r[C.status] = status; r[C.por] = p.nome; r[C.obs] = txt_(b.obs, 300); r[C.atualizado] = new Date();
    if (status === 'Recebida') r[C.recebida] = dia;
    aba.appendRow(r);
    return { ok: true, id };
  } finally { lock.releaseLock(); }
}

function cpListar_(b) {
  sessao_(b.token, GERE_ESTOQUE);
  const compras = abaEst_(ABAS_EST.compras).getDataRange().getValues().slice(1).filter(r => r[C.id])
    .map(r => ({ id: r[C.id], data: fmt_(r[C.data], 'yyyy-MM-dd'), item: r[C.item], qtd: num_(r[C.qtd]), custo: din_(r[C.custo]),
      total: din_(r[C.total]), fornecedor: r[C.forn], status: r[C.status], por: r[C.por], obs: r[C.obs] }))
    .reverse().slice(0, 300);
  return { ok: true, compras };
}

/** Prevista → Recebida (entra no estoque) ou Prevista → Cancelada. */
function cpAtualizar_(b) {
  const p = sessao_(b.token, GERE_ESTOQUE);
  if (['Recebida', 'Cancelada'].indexOf(b.status) < 0) throw new Error('Status inválido.');
  const lock = travar_();
  try {
    const aba = abaEst_(ABAS_EST.compras), dados = aba.getDataRange().getValues();
    const idx = dados.findIndex((r, i) => i > 0 && r[C.id] === b.id);
    if (idx < 0) throw new Error('Compra não encontrada.');
    const r = dados[idx];
    if (r[C.status] !== 'Prevista') throw new Error('Só compras previstas podem mudar (esta está "' + r[C.status] + '").');
    if (b.status === 'Recebida') moverEstoque_(String(r[C.itemId]), num_(r[C.qtd]), num_(r[C.custo]));
    aba.getRange(idx + 1, C.status + 1).setValue(b.status);
    aba.getRange(idx + 1, C.atualizado + 1).setValue(new Date());
    if (b.status === 'Recebida') aba.getRange(idx + 1, C.recebida + 1).setValue(hoje_()); // dia em que sai do caixa
    aba.getRange(idx + 1, C.obs + 1).setValue((String(r[C.obs] || '') + ' [' + b.status.toLowerCase() + ' por ' + p.nome + ' em ' + agora_() + ']').trim());
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------- Dashboard (todos) ---------- */

function dash_(b) {
  const eu = sessao_(b.token);
  const tz = Session.getScriptTimeZone(), hoje = new Date();
  const mesDe = d => Utilities.formatDate(d instanceof Date ? d : new Date(d), tz, 'yyyy-MM');
  const mesAtual = mesDe(hoje);

  // Últimos 6 meses
  const meses = [];
  for (let k = 5; k >= 0; k--) { const d = new Date(hoje.getFullYear(), hoje.getMonth() - k, 1); meses.push(mesDe(d)); }
  const serie = {}; meses.forEach(m => { serie[m] = { mes: m, faturamento: 0, lucro: 0, vendas: 0 }; });

  let vendasAba = []; try { vendasAba = linhas_(ABAS_EST.vendas); } catch (e) { }
  vendasAba.forEach(r => {
    if (!r[V.id] || r[V.status] === 'Cancelada' || !r[V.data]) return;
    const m = mesDe(r[V.data]);
    if (!serie[m]) return;
    serie[m].faturamento += num_(r[V.total]); serie[m].lucro += num_(r[V.lucro]); serie[m].vendas += 1;
  });
  const mes = serie[mesAtual];

  // Estoque: quanto renderia se tudo fosse vendido
  let lucroEstoque = 0, valorEstoque = 0, baixos = [];
  try {
    itensLinhas_().forEach(x => {
      if (tipoItem_(x.r) !== PRODUTO) return; // kits usam o estoque dos produtos: contar aqui somaria duas vezes
      const o = itemObj_(x.r, true);
      if (!o.ativo) return;
      lucroEstoque += o.estoque * (o.preco - o.custo);
      valorEstoque += o.estoque * o.preco;
      if (o.estoque <= o.minimo) baixos.push({ nome: o.nome, estoque: o.estoque, minimo: o.minimo });
    });
  } catch (e) { }

  // Despesas previstas: reembolsos ainda não pagos + compras previstas
  let rbValor = 0, rbQtd = 0, rbOk = true;
  try {
    linhas_(RB_ABA).forEach(r => {
      if (r[0] && ['Pendente', 'Aprovado', 'Em revisão'].indexOf(r[R['Status']]) >= 0) { rbValor += num_(r[R['Valor (R$)']]); rbQtd++; }
    });
  } catch (e) { rbOk = false; }
  let cpValor = 0, cpQtd = 0;
  try {
    linhas_(ABAS_EST.compras).forEach(r => {
      if (r[C.id] && r[C.status] === 'Prevista') { cpValor += num_(r[C.total]); cpQtd++; }
    });
  } catch (e) { }

  const lucroPrevisto = din_(mes.lucro + lucroEstoque), despesas = din_(rbValor + cpValor);
  const ranking = ranking_(vendasAba, mesAtual, mesDe, eu.email);
  // O cargo "Membro" vê só os rankings; os números financeiros ficam para os demais cargos
  if (papelNome_(eu.papel) === 'Membro') return { ok: true, financeiro: false, mes: mesAtual, ranking, presenca: presencaResumo_(eu.email) };
  let caixa; // dinheiro em caixa: só para quem cuida das finanças
  if (GERE_ESTOQUE.indexOf(eu.papel) >= 0) { try { const c = caixaResumo_(mesAtual); caixa = { saldo: c.saldoHoje, entradas: c.entradas, saidas: c.saidas }; } catch (e) { } }
  return {
    ranking, caixa,
    presenca: presencaResumo_(eu.email),
    ok: true, financeiro: true, mes: mesAtual,
    vendasMes: { faturamento: din_(mes.faturamento), lucro: din_(mes.lucro), qtd: mes.vendas },
    estoque: { lucroPotencial: din_(lucroEstoque), valorVenda: din_(valorEstoque), baixos: baixos.slice(0, 12) },
    lucroPrevisto,
    despesas: { total: despesas, reembolsos: din_(rbValor), reembolsosQtd: rbQtd, compras: din_(cpValor), comprasQtd: cpQtd, reembolsoLigado: rbOk },
    saldoPrevisto: din_(lucroPrevisto - despesas),
    serie: meses.map(m => ({ mes: m, faturamento: din_(serie[m].faturamento), lucro: din_(serie[m].lucro), vendas: serie[m].vendas }))
  };
}


/* ---------- Gamificação: ranking de vendedores ---------- */

const CONQUISTAS = [
  { id: 'primeira', nome: 'Primeira venda', teste: g => g.vendas >= 1 },
  { id: 'dez', nome: '10 vendas', teste: g => g.vendas >= 10 },
  { id: 'mil', nome: 'R$ 1.000 vendidos', teste: g => g.faturamento >= 1000 }
];

/** Ranking do mês e geral (por valor vendido; empate pelo número de vendas). */
function ranking_(vendasAba, mesAtual, mesDe, meuEmail) {
  const perfis = {};
  try { membros_().forEach(x => { perfis[String(x.r[M.email]).trim().toLowerCase()] = { nome: String(x.r[M.nome] || ''), foto: String(x.r[M.foto] || '') }; }); } catch (e) { }
  const somar = (mapa, r) => {
    const e = String(r[V.email] || r[V.por] || '').trim().toLowerCase();
    if (!e) return;
    const g = mapa[e] || (mapa[e] = { email: e, nomeVenda: String(r[V.por] || ''), faturamento: 0, vendas: 0, itens: 0 });
    g.faturamento += num_(r[V.total]); g.vendas += 1; g.itens += num_(r[V.qtd]);
  };
  const mes = {}, geral = {};
  vendasAba.forEach(r => {
    if (!r[V.id] || r[V.status] === 'Cancelada' || !r[V.data]) return;
    somar(geral, r);
    if (mesDe(r[V.data]) === mesAtual) somar(mes, r);
  });
  const ordenar = mapa => Object.values(mapa).sort((a, c) => c.faturamento - a.faturamento || c.vendas - a.vendas);
  const listaMes = ordenar(mes), listaGeral = ordenar(geral);
  const campeao = listaMes.length ? listaMes[0].email : '';
  const publico = (g, i) => {
    const pf = perfis[g.email] || {};
    const total = geral[g.email] || g;
    const conq = CONQUISTAS.filter(c => c.teste(total)).map(c => c.nome);
    if (g.email === campeao) conq.push('Campeão do mês');
    return { pos: i + 1, nome: pf.nome || g.nomeVenda || 'Membro', foto: pf.foto || '', faturamento: din_(g.faturamento),
      vendas: g.vendas, itens: g.itens, conquistas: conq, voce: g.email === meuEmail };   // e-mail não sai do servidor
  };
  const totalMes = listaMes.reduce((a, g) => a + g.faturamento, 0);
  return {
    mes: listaMes.slice(0, 50).map(publico),
    geral: listaGeral.slice(0, 50).map(publico),
    meta: lerConfig_().meta || 0,
    totalMes: din_(totalMes)
  };
}

/* =====================================================================
   FLUXO DE CAIXA (Financeiro e Presidência)
   Mostra só dinheiro que entrou ou saiu de verdade. Vendas ativas,
   reembolsos pagos e compras recebidas são lidos das abas deles, então
   cancelar uma venda já corrige o caixa. A aba Caixa guarda o resto
   (patrocínio, mensalidade, taxas…).
   ===================================================================== */

const ABA_CAIXA = 'Caixa';
const COL_CAIXA = ['ID', 'Data', 'Tipo', 'Categoria', 'Descrição', 'Valor', 'Forma', 'Registrado por', 'E-mail', 'Status', 'Registrado em', 'Cancelado por'];
const X = { id: 0, data: 1, tipo: 2, cat: 3, desc: 4, valor: 5, forma: 6, por: 7, email: 8, status: 9, em: 10, cancelado: 11 };
const CX_CATEGORIAS = {
  Entrada: ['Patrocínio', 'Mensalidade', 'Ingressos e inscrições', 'Doação', 'Outras entradas'],
  'Saída': ['Taxas e tarifas', 'Aluguel', 'Serviços', 'Inscrição em campeonato', 'Outras saídas']
};

function configurarCaixa_(ss, cab, lista) {
  let a = ss.getSheetByName(ABA_CAIXA); if (!a) a = ss.insertSheet(ABA_CAIXA);
  cab(a, COL_CAIXA); a.setFrozenRows(1);
  a.getRange('F:F').setNumberFormat('R$ #,##0.00');
  lista(a.getRange(2, X.tipo + 1, 999, 1), ['Entrada', 'Saída']);
}

/** Saldo inicial (dinheiro no começo do dia) e a data a partir da qual o caixa conta. */
function caixaInicio_() {
  const cfg = aba_(ABAS.config), o = { saldo: 0, data: '' };
  cfg.getRange(1, 1, Math.max(cfg.getLastRow(), 1), 2).getValues().forEach(r => {
    const nome = String(r[0]).trim();
    if (nome === P.caixaSaldo) o.saldo = typeof r[1] === 'number' ? din_(r[1]) : din_(String(r[1]).replace(/[R$\s.]/g, '').replace(',', '.'));
    if (nome === P.caixaData) o.data = dia_(r[1]);
  });
  return o;
}

function caixaMovimentos_() {
  const movs = [];
  linhas_(ABAS_EST.vendas).forEach(r => {
    if (!r[V.id] || r[V.status] === 'Cancelada') return;
    movs.push({ ref: String(r[V.id]), data: dia_(r[V.data]), tipo: 'Entrada', origem: 'Venda', categoria: 'Vendas',
      descricao: num_(r[V.qtd]) + ' × ' + r[V.item], valor: din_(r[V.total]), forma: String(r[V.pag] || ''), por: String(r[V.por] || '') });
  });
  linhas_(RB_ABA).forEach(r => {
    if (!r[0] || r[R['Status']] !== 'Pago') return;
    movs.push({ ref: String(r[0]), data: dia_(r[R['Pago em']]) || dia_(r[R['Decidido em']]) || dia_(r[R['Criado em']]), tipo: 'Saída', origem: 'Reembolso',
      categoria: 'Reembolsos', descricao: r[R['Categoria']] + ' · ' + r[R['Nome']], valor: din_(r[R['Valor (R$)']]), forma: '', por: String(r[R['Decidido por']] || '') });
  });
  linhas_(ABAS_EST.compras).forEach(r => {
    if (!r[C.id] || r[C.status] !== 'Recebida') return;
    movs.push({ ref: String(r[C.id]), data: dia_(r[C.recebida]) || dia_(r[C.atualizado]) || dia_(r[C.data]), tipo: 'Saída', origem: 'Compra', categoria: 'Compras',
      descricao: num_(r[C.qtd]) + ' × ' + r[C.item] + (r[C.forn] ? ' · ' + r[C.forn] : ''), valor: din_(r[C.total]), forma: '', por: String(r[C.por] || '') });
  });
  linhas_(ABA_CAIXA).forEach(r => {
    if (!r[X.id] || r[X.status] === 'Cancelado') return;
    movs.push({ ref: String(r[X.id]), data: dia_(r[X.data]), tipo: r[X.tipo] === 'Entrada' ? 'Entrada' : 'Saída', origem: 'Manual', categoria: String(r[X.cat] || ''),
      descricao: String(r[X.desc] || ''), valor: din_(r[X.valor]), forma: String(r[X.forma] || ''), por: String(r[X.por] || '') });
  });
  return movs;
}

/** Contas do mês pedido (aaaa-mm), saldo de hoje e o que já está comprometido. */
function caixaResumo_(mes) {
  const inicio = caixaInicio_(), hoje = hoje_();
  const movs = caixaMovimentos_().filter(m => m.data && (!inicio.data || m.data >= inicio.data));
  const soma = lista => lista.reduce((a, m) => a + (m.tipo === 'Entrada' ? m.valor : -m.valor), 0);
  const doMes = movs.filter(m => m.data.slice(0, 7) === mes);
  const total = tipo => din_(doMes.filter(m => m.tipo === tipo).reduce((a, m) => a + m.valor, 0));
  const saldoInicioMes = din_(inicio.saldo + soma(movs.filter(m => m.data.slice(0, 7) < mes)));
  return {
    inicio, mes, saldoInicioMes, entradas: total('Entrada'), saidas: total('Saída'),
    saldoFimMes: din_(saldoInicioMes + soma(doMes)),
    saldoHoje: din_(inicio.saldo + soma(movs.filter(m => m.data <= hoje))),
    movimentos: doMes.sort((a, c) => c.data.localeCompare(a.data) || c.ref.localeCompare(a.ref))
  };
}

function cxListar_(b) {
  sessao_(b.token, GERE_ESTOQUE);
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(b.mes) ? b.mes : hoje_().slice(0, 7);
  let reembolsos = 0, compras = 0;
  linhas_(RB_ABA).forEach(r => { if (r[0] && ['Pendente', 'Aprovado', 'Em revisão'].indexOf(r[R['Status']]) >= 0) reembolsos += num_(r[R['Valor (R$)']]); });
  linhas_(ABAS_EST.compras).forEach(r => { if (r[C.id] && r[C.status] === 'Prevista') compras += num_(r[C.total]); });
  const c = caixaResumo_(mes);
  return Object.assign({ ok: true, categorias: CX_CATEGORIAS, formas: FORMAS_PAGAMENTO,
    aPagar: { reembolsos: din_(reembolsos), compras: din_(compras), total: din_(reembolsos + compras), sobra: din_(c.saldoHoje - reembolsos - compras) } }, c);
}

/** Lançamento manual: dinheiro que não veio de venda, reembolso ou compra. */
function cxSalvar_(b) {
  const p = sessao_(b.token, GERE_ESTOQUE);
  if (!CX_CATEGORIAS[b.tipo]) throw new Error('Escolha entrada ou saída.');
  const valor = din_(b.valor), data = dia_(b.data), desc = txt_(b.descricao, 300);
  if (!(valor > 0)) throw new Error('Informe um valor maior que zero.');
  if (!data) throw new Error('Informe a data.');
  if (data > hoje_()) throw new Error('O caixa registra só o que já aconteceu: a data não pode ser futura.');
  const inicio = caixaInicio_().data;
  if (inicio && data < inicio) throw new Error('A data é anterior ao saldo inicial do caixa (' + inicio.split('-').reverse().join('/') + ').');
  if (!desc) throw new Error('Descreva o lançamento.');
  const lock = travar_();
  try {
    const aba = abaEst_(ABA_CAIXA), id = proximoId_(aba, 'CX-' + data.slice(0, 4) + '-', 4);
    const r = new Array(COL_CAIXA.length).fill('');
    r[X.id] = id; r[X.data] = data; r[X.tipo] = b.tipo; r[X.cat] = CX_CATEGORIAS[b.tipo].indexOf(b.categoria) >= 0 ? b.categoria : CX_CATEGORIAS[b.tipo][CX_CATEGORIAS[b.tipo].length - 1];
    r[X.desc] = desc; r[X.valor] = valor; r[X.forma] = FORMAS_PAGAMENTO.indexOf(b.forma) >= 0 ? b.forma : 'Outro';
    r[X.por] = p.nome; r[X.email] = p.email; r[X.status] = 'Ativo'; r[X.em] = new Date();
    aba.appendRow(r);
    return { ok: true, id };
  } finally { lock.releaseLock(); }
}

/** Cancela um lançamento manual. A linha fica na planilha, com quem cancelou. */
function cxCancelar_(b) {
  const p = sessao_(b.token, GERE_ESTOQUE);
  const lock = travar_();
  try {
    const aba = abaEst_(ABA_CAIXA), dados = aba.getDataRange().getValues();
    const idx = dados.findIndex((r, i) => i > 0 && r[X.id] === b.id);
    if (idx < 0) throw new Error('Lançamento não encontrado.');
    if (dados[idx][X.status] === 'Cancelado') throw new Error('Este lançamento já foi cancelado.');
    aba.getRange(idx + 1, X.status + 1).setValue('Cancelado');
    aba.getRange(idx + 1, X.cancelado + 1).setValue(p.nome + ' em ' + agora_());
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Define o saldo inicial e a data a partir da qual o caixa conta. */
function cxInicio_(b) {
  sessao_(b.token, GERE_ESTOQUE);
  const data = dia_(b.data), saldo = Number(b.saldo);
  if (!isFinite(saldo) || b.saldo === null || b.saldo === '') throw new Error('Informe o saldo inicial.');
  if (!data || data > hoje_()) throw new Error('Informe uma data de hoje ou anterior.');
  const lock = travar_();
  try {
    const cfg = aba_(ABAS.config);
    [[P.caixaSaldo, din_(saldo), '0.00'], [P.caixaData, data, '@']].forEach(([nome, valor, formato]) => {
      const nomes = cfg.getRange(1, 1, Math.max(cfg.getLastRow(), 1), 1).getDisplayValues().map(r => r[0].trim());
      let linha = nomes.indexOf(nome) + 1;
      if (!linha) { linha = cfg.getLastRow() + 1; cfg.getRange(linha, 1).setValue(nome); }
      cfg.getRange(linha, 2).setNumberFormat(formato).setValue(valor);
    });
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* =====================================================================
   EVENTOS INTERNOS E PRESENÇA (Presidência e Gestão de Pessoas)
   ===================================================================== */

const ABAS_EV = { eventos: 'Eventos', presencas: 'Presenças' };
const COL_EVENTOS = ['ID', 'Nome', 'Data', 'Local', 'Descrição', 'Criado por', 'Criado em'];
const E = { id: 0, nome: 1, data: 2, local: 3, desc: 4, por: 5, em: 6 };
const COL_PRESENCAS = ['Evento ID', 'E-mail', 'Nome', 'Situação', 'Registrado por', 'Registrado em'];
const PR = { ev: 0, email: 1, nome: 2, sit: 3, por: 4, em: 5 };
const SITUACOES = ['Presente', 'Faltou', 'Justificou'];

function configurarEventos_(ss, cab) {
  [[ABAS_EV.eventos, COL_EVENTOS], [ABAS_EV.presencas, COL_PRESENCAS]].forEach(([nome, cols]) => {
    let a = ss.getSheetByName(nome); if (!a) a = ss.insertSheet(nome);
    cab(a, cols); a.setFrozenRows(1);
  });
}
function eventosLinhas_() {
  return abaEst_(ABAS_EV.eventos).getDataRange().getValues().slice(1).map((r, i) => ({ linha: i + 2, r })).filter(x => x.r[E.id]);
}
function presencasLinhas_() {
  return abaEst_(ABAS_EV.presencas).getDataRange().getValues().slice(1).map((r, i) => ({ linha: i + 2, r })).filter(x => x.r[PR.ev]);
}

function evListar_(b) {
  sessao_(b.token, GERE_MEMBROS);
  const cont = {};
  presencasLinhas_().forEach(x => {
    const c = cont[x.r[PR.ev]] || (cont[x.r[PR.ev]] = { Presente: 0, Faltou: 0, Justificou: 0 });
    if (c[x.r[PR.sit]] !== undefined) c[x.r[PR.sit]]++;
  });
  const eventos = eventosLinhas_().map(x => {
    const c = cont[x.r[E.id]] || { Presente: 0, Faltou: 0, Justificou: 0 };
    return { id: x.r[E.id], nome: String(x.r[E.nome] || ''), data: fmt_(x.r[E.data], 'yyyy-MM-dd'), local: String(x.r[E.local] || ''),
      descricao: String(x.r[E.desc] || ''), presentes: c.Presente, faltas: c.Faltou, justificadas: c.Justificou };
  }).sort((a, c) => c.data.localeCompare(a.data));
  return { ok: true, eventos };
}

function evSalvar_(b) {
  const p = sessao_(b.token, GERE_MEMBROS);
  const nome = txt_(b.nome, 120), data = String(b.data || '').slice(0, 10);
  if (!nome) throw new Error('Informe o nome do evento.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) throw new Error('Informe a data do evento.');
  const lock = travar_();
  try {
    const aba = abaEst_(ABAS_EV.eventos);
    const existente = b.id ? eventosLinhas_().find(x => x.r[E.id] === b.id) : null;
    if (b.id && !existente) throw new Error('Evento não encontrado. Atualize a lista.');
    const r = existente ? existente.r.slice(0, COL_EVENTOS.length) : new Array(COL_EVENTOS.length).fill('');
    while (r.length < COL_EVENTOS.length) r.push('');
    if (!existente) { r[E.id] = proximoId_(aba, 'EV-' + data.slice(0, 4) + '-', 3); r[E.por] = p.nome; r[E.em] = new Date(); }
    r[E.nome] = nome; r[E.data] = data; r[E.local] = txt_(b.local, 120); r[E.desc] = txt_(b.descricao, 500);
    aba.getRange(existente ? existente.linha : aba.getLastRow() + 1, 1, 1, COL_EVENTOS.length).setValues([r]);
    aba.getRange(existente ? existente.linha : aba.getLastRow(), E.data + 1).setNumberFormat('@');
    return { ok: true, id: r[E.id] };
  } finally { lock.releaseLock(); }
}

/** Apaga o evento e todas as presenças dele. */
function evApagar_(b) {
  sessao_(b.token, GERE_MEMBROS);
  const lock = travar_();
  try {
    const ev = eventosLinhas_().find(x => x.r[E.id] === b.id);
    if (!ev) throw new Error('Evento não encontrado. Atualize a lista.');
    const abaP = abaEst_(ABAS_EV.presencas);
    presencasLinhas_().filter(x => x.r[PR.ev] === b.id).map(x => x.linha).sort((a, c) => c - a).forEach(l => abaP.deleteRow(l));
    abaEst_(ABAS_EV.eventos).deleteRow(ev.linha);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Lista de chamada: membros ativos + quem já tinha presença marcada neste evento. */
function evPresencas_(b) {
  sessao_(b.token, GERE_MEMBROS);
  const ev = eventosLinhas_().find(x => x.r[E.id] === b.id);
  if (!ev) throw new Error('Evento não encontrado.');
  const marc = {};
  presencasLinhas_().filter(x => x.r[PR.ev] === b.id).forEach(x => { marc[String(x.r[PR.email]).toLowerCase()] = { sit: x.r[PR.sit], nome: x.r[PR.nome] }; });
  const lista = membros_().filter(x => ativo_(x.r) || marc[String(x.r[M.email]).trim().toLowerCase()]).map(x => {
    const e = String(x.r[M.email]).trim().toLowerCase();
    return { email: e, nome: String(x.r[M.nome] || ''), papel: papel_(x.r), foto: String(x.r[M.foto] || ''), situacao: (marc[e] || {}).sit || '' };
  }).sort((a, c) => a.nome.localeCompare(c.nome));
  return { ok: true, evento: { id: ev.r[E.id], nome: String(ev.r[E.nome]), data: fmt_(ev.r[E.data], 'yyyy-MM-dd') }, membros: lista };
}

/** Grava a chamada: [{email, situacao}] — situação vazia apaga a marcação. */
function evMarcar_(b) {
  const p = sessao_(b.token, GERE_MEMBROS);
  if (!Array.isArray(b.marcacoes)) throw new Error('Nada para salvar.');
  const lock = travar_(25000);
  try {
    if (!eventosLinhas_().some(x => x.r[E.id] === b.id)) throw new Error('Evento não encontrado.');
    const aba = abaEst_(ABAS_EV.presencas);
    const atuais = {}; presencasLinhas_().filter(x => x.r[PR.ev] === b.id).forEach(x => { atuais[String(x.r[PR.email]).toLowerCase()] = x; });
    const nomes = {}; membros_().forEach(x => { nomes[String(x.r[M.email]).trim().toLowerCase()] = String(x.r[M.nome] || ''); });
    const apagar = [], novas = []; let n = 0;
    b.marcacoes.forEach(m => {
      const e = String(m.email || '').trim().toLowerCase(), sit = SITUACOES.indexOf(m.situacao) >= 0 ? m.situacao : '';
      if (!e) return;
      const ja = atuais[e];
      if (!sit) { if (ja) apagar.push(ja.linha); return; }
      if (ja) { if (ja.r[PR.sit] !== sit) { aba.getRange(ja.linha, PR.sit + 1, 1, 3).setValues([[sit, p.nome, new Date()]]); n++; } }
      else { novas.push([b.id, e, nomes[e] || e, sit, p.nome, new Date()]); n++; }
    });
    apagar.sort((a, c) => c - a).forEach(l => { aba.deleteRow(l); n++; });
    if (novas.length) aba.getRange(aba.getLastRow() + 1, 1, novas.length, COL_PRESENCAS.length).setValues(novas);
    return { ok: true, alteradas: n };
  } finally { lock.releaseLock(); }
}

/** Ranking de presença + o resumo de quem está logado (para o Início). */
function presencaResumo_(meuEmail) {
  const perfis = {};
  membros_().forEach(x => { perfis[String(x.r[M.email]).trim().toLowerCase()] = { nome: String(x.r[M.nome] || ''), foto: String(x.r[M.foto] || ''), ativo: ativo_(x.r) }; });
  const g = {};
  let linhas = []; try { linhas = presencasLinhas_(); } catch (e) { }
  linhas.forEach(x => {
    const e = String(x.r[PR.email]).toLowerCase();
    const c = g[e] || (g[e] = { email: e, presencas: 0, faltas: 0, justificadas: 0 });
    if (x.r[PR.sit] === 'Presente') c.presencas++; else if (x.r[PR.sit] === 'Faltou') c.faltas++; else if (x.r[PR.sit] === 'Justificou') c.justificadas++;
  });
  const lista = Object.values(g).filter(c => perfis[c.email] && perfis[c.email].ativo).map(c => {
    const total = c.presencas + c.faltas + c.justificadas;
    return Object.assign(c, { taxa: total ? Math.round(c.presencas / total * 100) : 0 });
  }).sort((a, c) => c.presencas - a.presencas || c.taxa - a.taxa || a.faltas - c.faltas);
  const ranking = lista.slice(0, 50).map((c, i) => ({ pos: i + 1, nome: perfis[c.email].nome, foto: perfis[c.email].foto,
    presencas: c.presencas, faltas: c.faltas, justificadas: c.justificadas, taxa: c.taxa, voce: c.email === meuEmail }));
  const eu = g[meuEmail] || { presencas: 0, faltas: 0, justificadas: 0 };
  return { ranking, eu: { presencas: eu.presencas, faltas: eu.faltas, justificadas: eu.justificadas } };
}

/* =====================================================================
   QUADRO DE ATIVIDADES
   Presidência e diretorias criam para qualquer área ou pessoa. Cada área
   recebe o próprio cartão, com status próprio.
   ===================================================================== */

const ABA_ATV = 'Atividades';
const COL_ATV = ['ID', 'Nome', 'Descrição', 'Prazo', 'Área', 'Responsáveis (e-mails)', 'Status', 'Criado por', 'E-mail de quem criou', 'Criado em', 'Concluída em', 'Histórico'];
const T = { id: 0, nome: 1, desc: 2, prazo: 3, area: 4, resp: 5, status: 6, por: 7, email: 8, em: 9, concluida: 10, hist: 11 };
const ATV_STATUS = ['Pendente', 'Em andamento', 'Concluída'];

function configurarAtividades_(ss, cab, lista) {
  let a = ss.getSheetByName(ABA_ATV); if (!a) a = ss.insertSheet(ABA_ATV);
  cab(a, COL_ATV); a.setFrozenRows(1);
  a.getRange('B2:C').setNumberFormat('@');
  lista(a.getRange(2, T.area + 1, 999, 1), AREAS);
  lista(a.getRange(2, T.status + 1, 999, 1), ATV_STATUS);
}

function atvLinhas_() {
  return abaEst_(ABA_ATV).getDataRange().getValues().slice(1).map((r, i) => ({ linha: i + 2, r })).filter(x => x.r[T.id]);
}
function atvEmails_(r) { return String(r[T.resp] || '').toLowerCase().split(/[,;\s]+/).filter(Boolean); }
/** Identificador que vai para o navegador no lugar do e-mail da pessoa. */
function idPessoa_(email) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'pessoa:' + email, Utilities.Charset.UTF_8)).slice(0, 16);
}
function atvPessoas_() {
  return membros_().filter(x => ativo_(x.r)).map(x => { const p = perfil_(x.r); p.id = idPessoa_(p.email); return p; });
}

/** O que a pessoa p pode fazer com a atividade r. */
function atvPode_(p, r) {
  const daArea = !!p.area && p.area === String(r[T.area]);
  const editar = p.papel === PRES || (ehDiretoria_(p.papel) && String(r[T.email]).toLowerCase() === p.email);
  const minha = atvEmails_(r).indexOf(p.email) >= 0;
  return {
    ver: editar || daArea || minha,                         // Presidência vê tudo; diretoria, a própria área e o que criou
    mudar: editar || daArea || minha,                       // status
    editar,                                                 // nome, descrição, prazo, responsáveis e excluir
    designar: editar || (ehDiretoria_(p.papel) && daArea)   // a diretoria escolhe quem da área dela faz
  };
}
function atvObj_(p, r, porEmail) {
  const pode = atvPode_(p, r), emails = atvEmails_(r);
  return {
    id: String(r[T.id]), nome: String(r[T.nome]), descricao: String(r[T.desc] || ''), prazo: dia_(r[T.prazo]), area: String(r[T.area] || ''),
    status: ATV_STATUS.indexOf(r[T.status]) >= 0 ? r[T.status] : 'Pendente', por: String(r[T.por] || ''), criadaEm: fmt_(r[T.em]), concluidaEm: fmt_(r[T.concluida]),
    historico: String(r[T.hist] || ''), responsaveis: emails.map(e => porEmail[e]).filter(Boolean).map(x => ({ id: x.id, nome: x.nome, area: x.area, foto: x.foto })),
    minha: emails.indexOf(p.email) >= 0, pode: { mudar: pode.mudar, editar: pode.editar, designar: pode.designar }
  };
}

function atvListar_(b) {
  const p = sessao_(b.token), pessoas = atvPessoas_(), porEmail = {};
  pessoas.forEach(x => { porEmail[x.email] = x; });
  const coordena = p.papel === PRES || ehDiretoria_(p.papel);
  return {
    ok: true, area: p.area, areas: AREAS, podeCriar: coordena,
    atividades: atvLinhas_().filter(x => atvPode_(p, x.r).ver).map(x => atvObj_(p, x.r, porEmail)),
    // Só quem designa recebe a lista de pessoas, e sem os e-mails
    pessoas: coordena ? pessoas.map(x => ({ id: x.id, nome: x.nome, papel: x.papel, area: x.area, foto: x.foto })).sort((a, c) => a.nome.localeCompare(c.nome)) : []
  };
}

/**
 * Sem id: cria um cartão por área escolhida, mais um para as pessoas que não são dessas áreas.
 * Com id: edita. A diretoria que só recebeu a atividade muda apenas os responsáveis da própria área.
 */
function atvSalvar_(b) {
  const p = sessao_(b.token), todas = atvPessoas_(), avisos = [];
  const ids = Array.isArray(b.pessoas) ? b.pessoas : [], escolhidas = todas.filter(x => ids.indexOf(x.id) >= 0);
  const nome = txt_(b.nome, 120), desc = txt_(b.descricao, 2000), prazo = dia_(b.prazo);
  const validar = () => { if (!nome) throw new Error('Informe o nome da atividade.'); if (!prazo) throw new Error('Informe o prazo.'); };
  const criados = [];

  const lock = travar_();
  try {
    const aba = abaEst_(ABA_ATV);
    if (b.id) {
      const x = atvLinhas_().find(y => String(y.r[T.id]) === String(b.id));
      if (!x || !atvPode_(p, x.r).ver) throw new Error('Atividade não encontrada. Atualize o quadro.');
      const pode = atvPode_(p, x.r), antes = atvEmails_(x.r), r = x.r.slice(0, COL_ATV.length);
      if (!pode.designar) throw new Error('Só a Presidência, quem criou ou a diretoria da área pode alterar esta atividade.');
      let depois = escolhidas.map(y => y.email);
      if (pode.editar) {
        validar();
        if (prazo !== dia_(r[T.prazo]) && prazo < hoje_()) throw new Error('O novo prazo não pode estar no passado.');
        r[T.nome] = nome; r[T.desc] = desc; r[T.prazo] = prazo;
      } else {
        // Mantém quem é de outra área e troca só os da área desta diretoria
        const area = {}; todas.forEach(y => { area[y.email] = y.area; });
        depois = antes.filter(e => area[e] !== p.area).concat(escolhidas.filter(y => y.area === p.area).map(y => y.email));
      }
      if (!depois.length && !r[T.area]) throw new Error('Escolha pelo menos uma pessoa.');
      r[T.resp] = depois.join(', ');
      r[T.hist] = (String(r[T.hist] || '') + '\n' + agora_() + ' — ' + (pode.editar ? 'Editada' : 'Responsáveis alterados') + ' por ' + p.nome).trim();
      aba.getRange(x.linha, 1, 1, COL_ATV.length).setValues([r]);
      const dados = { nome: String(r[T.nome]), desc: String(r[T.desc] || ''), prazo: dia_(r[T.prazo]) };
      escolhidas.filter(y => depois.indexOf(y.email) >= 0 && antes.indexOf(y.email) < 0).forEach(y => avisos.push({ pessoa: y, area: '', dados }));
      criados.push(String(b.id));
    } else {
      if (p.papel !== PRES && !ehDiretoria_(p.papel)) throw new Error('Só a Presidência e as diretorias podem criar atividades.');
      validar();
      if (prazo < hoje_()) throw new Error('O prazo não pode estar no passado.');
      const areas = AREAS.filter(a => Array.isArray(b.areas) && b.areas.indexOf(a) >= 0);
      if (!areas.length && !escolhidas.length) throw new Error('Escolha pelo menos uma área ou pessoa.');
      const cartoes = areas.map(a => ({ area: a, pessoas: escolhidas.filter(x => x.area === a) }));
      const avulsas = escolhidas.filter(x => areas.indexOf(x.area) < 0);
      if (avulsas.length) cartoes.push({ area: '', pessoas: avulsas });
      cartoes.forEach(c => {
        const id = proximoId_(aba, 'AT-' + hoje_().slice(0, 4) + '-', 4), r = new Array(COL_ATV.length).fill('');
        r[T.id] = id; r[T.nome] = nome; r[T.desc] = desc; r[T.prazo] = prazo; r[T.area] = c.area; r[T.resp] = c.pessoas.map(x => x.email).join(', ');
        r[T.status] = 'Pendente'; r[T.por] = p.nome; r[T.email] = p.email; r[T.em] = new Date(); r[T.hist] = agora_() + ' — Criada por ' + p.nome;
        aba.appendRow(r); criados.push(id);
        const dados = { nome: String(b.nome).trim(), desc: String(b.descricao || '').trim(), prazo };
        todas.filter(x => c.pessoas.indexOf(x) >= 0 || (c.area && x.area === c.area))
          .forEach(x => avisos.push({ pessoa: x, area: c.pessoas.indexOf(x) >= 0 ? '' : c.area, dados }));
      });
    }
  } finally { lock.releaseLock(); }
  // Fora da trava: enviar e-mail demora e não pode segurar os outros membros
  return { ok: true, ids: criados, avisos: atvAvisar_(p, avisos) };
}

/** Um e-mail por pessoa, para ninguém ver o endereço dos outros. Quem designou não recebe aviso de si mesmo. */
function atvAvisar_(autor, avisos) {
  // Se a cota do dia não der para todos, quem foi designado pelo nome vem primeiro
  return enviarEmails_(avisos.filter(a => a.pessoa.email !== autor.email).sort((a, c) => (a.area ? 1 : 0) - (c.area ? 1 : 0)).map(a => modeloAtividade_({
    email: a.pessoa.email, nome: a.pessoa.nome, area: a.area, autor: autor.nome, atividade: a.dados.nome, prazo: a.dados.prazo, descricao: a.dados.desc
  })));
}

function atvStatus_(b) {
  const p = sessao_(b.token);
  if (ATV_STATUS.indexOf(b.status) < 0) throw new Error('Status inválido.');
  const lock = travar_();
  try {
    const x = atvLinhas_().find(y => String(y.r[T.id]) === String(b.id));
    if (!x || !atvPode_(p, x.r).ver) throw new Error('Atividade não encontrada. Atualize o quadro.');
    if (!atvPode_(p, x.r).mudar) throw new Error('Só quem participa da atividade pode mudar o status.');
    if (x.r[T.status] !== b.status) {
      const hist = (String(x.r[T.hist] || '') + '\n' + agora_() + ' — ' + b.status + ' por ' + p.nome).trim();
      const aba = abaEst_(ABA_ATV);
      aba.getRange(x.linha, T.status + 1).setValue(b.status);
      aba.getRange(x.linha, T.concluida + 1, 1, 2).setValues([[b.status === 'Concluída' ? new Date() : '', hist]]);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function atvExcluir_(b) {
  const p = sessao_(b.token);
  const lock = travar_();
  try {
    const x = atvLinhas_().find(y => String(y.r[T.id]) === String(b.id));
    if (!x || !atvPode_(p, x.r).ver) throw new Error('Atividade não encontrada. Atualize o quadro.');
    if (!atvPode_(p, x.r).editar) throw new Error('Só a Presidência ou quem criou pode excluir esta atividade.');
    abaEst_(ABA_ATV).deleteRow(x.linha);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Membro mudou de e-mail: atualiza as atividades dele. */
function atvTrocarEmail_(de, para) {
  const aba = aba_(ABA_ATV); if (!aba) return;
  atvLinhas_().forEach(x => {
    const emails = atvEmails_(x.r);
    if (emails.indexOf(de) >= 0) aba.getRange(x.linha, T.resp + 1).setValue(emails.map(e => e === de ? para : e).join(', '));
    if (String(x.r[T.email]).toLowerCase() === de) aba.getRange(x.linha, T.email + 1).setValue(para);
  });
}

/* =====================================================================
   INSCRIÇÕES NAS MODALIDADES
   Formulário público da página Modalidades. A Diretoria de Esportes e a
   Presidência acompanham pelo painel. Uma linha por modalidade escolhida.
   ===================================================================== */

const ABA_INS = 'Inscrições';
const COL_INS = ['ID', 'Data', 'Nome', 'Celular', 'E-mail', 'Matrícula', 'Modalidade ID', 'Modalidade', 'Status', 'Atualizado por'];
const N = { id: 0, data: 1, nome: 2, fone: 3, email: 4, matricula: 5, modId: 6, modalidade: 7, status: 8, por: 9 };
const INS_STATUS = ['Nova', 'Confirmada', 'Desistiu'];
const GERE_ESPORTES = [diretoria_('Esportes'), PRES];
const INS_POR_HORA = 300;   // limite geral, contra envio automático em massa

function insAba_() {
  const ss = ss_(); let a = ss.getSheetByName(ABA_INS);
  if (!a) {
    a = ss.insertSheet(ABA_INS);
    a.getRange(1, 1, 1, COL_INS.length).setValues([COL_INS]).setFontWeight('bold').setBackground('#ffe3e6'); a.setFrozenRows(1);
    a.getRange('D2:F').setNumberFormat('@');
  }
  return a;
}
function insLinhas_() { return insAba_().getDataRange().getValues().slice(1).map((r, i) => ({ linha: i + 2, r })).filter(x => x.r[N.id]); }

function inscrever_(b) {
  if (b.site) return { ok: true, modalidades: [] }; // campo-isca contra robôs
  const nome = txt_(b.nome, 120), email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const fone = celular_(b.telefone), matricula = String(b.matricula || '').replace(/[\s.-]/g, '').toUpperCase();
  if (nome.length < 3) throw new Error('Informe seu nome completo.');
  if (!fone) throw new Error('Confira o celular: use o DDD, por exemplo (48) 99999-9999.');
  if (!emailOk_(email) || /^[=+\-@]/.test(email)) throw new Error('Confira o e-mail: ele parece incompleto.');
  if (!/^[A-Z0-9]{4,20}$/.test(matricula)) throw new Error('Confira a matrícula: use só letras e números.');
  const ids = Array.isArray(b.modalidades) ? b.modalidades.map(String) : [];
  if (!ids.length) throw new Error('Escolha pelo menos uma modalidade.');

  const cache = CacheService.getScriptCache(), kPessoa = 'in_' + email, nPessoa = Number(cache.get(kPessoa)) || 0, nTotal = Number(cache.get('in_total')) || 0;
  if (nPessoa >= 5 || nTotal >= INS_POR_HORA) throw new Error('Recebemos muitas inscrições agora. Tente de novo mais tarde.');

  const lock = travar_();
  try {
    const escolhidas = siteItens_('modalidades').filter(m => m.visivel && ids.indexOf(m.id) >= 0);
    if (escolhidas.length !== ids.filter((x, i) => ids.indexOf(x) === i).length) throw new Error('Uma das modalidades não está mais disponível. Recarregue a página.');
    const fechada = escolhidas.find(m => m.inscricoes === 'Fechadas');
    if (fechada) throw new Error('As inscrições de ' + fechada.nome + ' estão fechadas.');
    cache.put(kPessoa, String(nPessoa + 1), 3600); cache.put('in_total', String(nTotal + 1), 3600);

    const a = insAba_(), atuais = insLinhas_(), pref = 'IN-' + hoje_().slice(0, 4) + '-';
    let n = Number(proximoId_(a, pref, 4).slice(pref.length));
    // Quem já está inscrito não entra duas vezes. A resposta é a mesma, para não revelar quem se inscreveu
    const novas = escolhidas.filter(m => !atuais.some(x => String(x.r[N.modId]) === m.id && x.r[N.status] !== 'Desistiu' && String(x.r[N.email]) === email && String(x.r[N.matricula]) === matricula))
      .map(m => [pref + String(n++).padStart(4, '0'), new Date(), nome, "'" + fone, email, "'" + matricula, m.id, txt_(m.nome), 'Nova', '']);
    if (novas.length) a.getRange(a.getLastRow() + 1, 1, novas.length, COL_INS.length).setValues(novas);
    return { ok: true, modalidades: escolhidas.map(m => m.nome) };
  } finally { lock.releaseLock(); }
}

function insListar_(b) {
  sessao_(b.token, GERE_ESPORTES);
  return {
    ok: true, status: INS_STATUS, modalidades: siteOrdenar_('modalidades', siteItens_('modalidades')).map(m => ({ id: m.id, nome: m.nome })),
    inscricoes: insLinhas_().map(x => ({ id: String(x.r[N.id]), data: fmt_(x.r[N.data]), nome: String(x.r[N.nome]), telefone: String(x.r[N.fone]), email: String(x.r[N.email]),
      matricula: String(x.r[N.matricula]), modId: String(x.r[N.modId]), modalidade: String(x.r[N.modalidade]), status: INS_STATUS.indexOf(x.r[N.status]) >= 0 ? x.r[N.status] : 'Nova' })).reverse()
  };
}
function insAchar_(id) { const x = insLinhas_().find(y => String(y.r[N.id]) === String(id)); if (!x) throw new Error('Inscrição não encontrada. Atualize a lista.'); return x; }
function insStatus_(b) {
  const p = sessao_(b.token, GERE_ESPORTES);
  if (INS_STATUS.indexOf(b.status) < 0) throw new Error('Status inválido.');
  const lock = travar_();
  try { insAba_().getRange(insAchar_(b.id).linha, N.status + 1, 1, 2).setValues([[b.status, p.nome + ' em ' + agora_()]]); return { ok: true }; }
  finally { lock.releaseLock(); }
}
function insExcluir_(b) {
  sessao_(b.token, GERE_ESPORTES);
  const lock = travar_();
  try { insAba_().deleteRow(insAchar_(b.id).linha); return { ok: true }; }
  finally { lock.releaseLock(); }
}

/* ------------------------------------------------- importação (opcional) */

/**
 * Copia os pedidos e as categorias/projetos da planilha de reembolsos antiga para esta.
 * Cole o ID dela em PLANILHA_REEMBOLSOS_ANTIGA e rode esta função uma vez.
 * Pode rodar de novo: protocolos que já existem aqui são ignorados.
 */
function importarReembolsosAntigos() {
  const id = String(PLANILHA_REEMBOLSOS_ANTIGA || '').trim();
  if (!id) throw new Error('Cole o ID da planilha antiga em PLANILHA_REEMBOLSOS_ANTIGA (no topo do código) e rode de novo.');
  configurar();
  const velha = SpreadsheetApp.openById(id);
  const ped = velha.getSheetByName('Pedidos') || velha.getSheets()[0];
  const dados = ped.getDataRange().getValues();
  const cabV = dados[0].map(c => String(c).trim());
  const destino = rbAba_();
  const ja = new Set(destino.getDataRange().getValues().slice(1).map(r => String(r[0])));
  const novas = dados.slice(1).filter(r => r[0] && !ja.has(String(r[cabV.indexOf('Protocolo')] || r[0]))).map(r =>
    RB_COLS.map(c => { const i = cabV.indexOf(c); return i >= 0 ? r[i] : (c === 'Status' ? 'Pendente' : ''); }));
  if (novas.length) destino.getRange(destino.getLastRow() + 1, 1, novas.length, RB_COLS.length).setValues(novas);

  const cfgV = velha.getSheetByName('Config');
  if (cfgV) {
    const v = cfgV.getDataRange().getDisplayValues().slice(1).filter(r => r[0] || r[1]).map(r => [r[0], r[1]]);
    if (v.length) {
      const c = aba_(RB_CFG);
      if (c.getLastRow() > 1) c.getRange(2, 1, c.getLastRow() - 1, 2).clearContent();
      c.getRange(2, 1, v.length, 2).setValues(v);
    }
  }
  Logger.log(novas.length + ' pedido(s) importado(s). Categorias e projetos copiados da planilha antiga.');
}

/* =====================================================================
   CONTEÚDO DO SITE (editado pelo painel)
   Páginas públicas leem daqui pela ação "publico". Enquanto uma lista
   nunca foi editada pelo painel, o site continua usando o conteudo.js.
   ===================================================================== */
const MKT = diretoria_('Marketing'), COM = diretoria_('Comercial'), ESP = diretoria_('Esportes'), EVT = diretoria_('Eventos');
const SITE_FOTO_MAX_KB = 2500;

// Grupos do painel: quem edita cada página
const SITE_PAGINAS = {
  inicio:    { papeis: [PRES, MKT], textos: ['inicio.imagem', 'inicio.chamada', 'inicio.titulo', 'inicio.texto', 'inicio.botaoTexto', 'inicio.botaoLink', 'inicio.botao2Texto', 'inicio.botao2Link', 'inicio.fundo', 'inicio.fotoModo', 'inicio.grito',
    'inicio.eventosTitulo', 'inicio.noticiasTitulo', 'inicio.conviteTitulo', 'inicio.conviteTexto', 'inicio.conviteBotaoTexto', 'inicio.conviteBotaoLink', 'inicio.ordem'], colecoes: ['noticias', 'numeros', 'blocos'] },
  sobre:     { papeis: [PRES, MKT], textos: ['sobre.imagem', 'sobre.titulo', 'sobre.texto', 'sobre.fundo', 'sobre.marcosTitulo', 'sobre.equipeTitulo', 'sobre.galeriaTitulo', 'sobre.conviteTitulo', 'sobre.conviteTexto', 'sobre.conviteBotaoTexto', 'sobre.conviteBotaoLink', 'sobre.ordem'], colecoes: ['marcos', 'sobre', 'blocos', 'equipe'] },
  contato:   { papeis: [PRES, MKT], textos: ['contato.titulo', 'contato.texto', 'contato.email', 'contato.instagram', 'contato.endereco'], colecoes: [] },
  eventos:   { papeis: [PRES, EVT], textos: ['eventos.titulo', 'eventos.texto'], colecoes: ['agenda'] },
  esportes:  { papeis: [PRES, ESP], textos: ['esportes.titulo', 'esportes.texto', 'modalidades.titulo', 'modalidades.texto', 'campeonatos.titulo', 'campeonatos.texto'], colecoes: ['modalidades', 'campeonatos'] },
  parcerias: { papeis: [PRES, COM], textos: ['parcerias.titulo', 'parcerias.texto'], colecoes: ['parcerias'] }
};
const SITE_TEXTOS = {
  'inicio.imagem': 'Início · foto de capa', 'inicio.chamada': 'Início · chamada (texto pequeno acima do título)',
  'inicio.titulo': 'Início · título', 'inicio.texto': 'Início · texto de abertura',
  'inicio.botaoTexto': 'Início · texto do botão', 'inicio.botaoLink': 'Início · link do botão',
  'inicio.botao2Texto': 'Início · texto do segundo botão', 'inicio.botao2Link': 'Início · link do segundo botão', 'inicio.fundo': 'Início · cor do topo', 'inicio.fotoModo': 'Início · posição da foto',
  'inicio.grito': 'Início · grito da torcida', 'inicio.eventosTitulo': 'Início · título dos eventos', 'inicio.noticiasTitulo': 'Início · título das notícias',
  'inicio.conviteTitulo': 'Início · convite: título', 'inicio.conviteTexto': 'Início · convite: texto', 'inicio.conviteBotaoTexto': 'Início · convite: botão', 'inicio.conviteBotaoLink': 'Início · convite: link', 'inicio.ordem': 'Início · ordem das seções',
  'sobre.imagem': 'Sobre nós · foto de capa', 'sobre.fundo': 'Sobre nós · cor do topo', 'sobre.marcosTitulo': 'Sobre nós · título da história', 'sobre.equipeTitulo': 'Sobre nós · título da equipe', 'sobre.galeriaTitulo': 'Sobre nós · título da galeria',
  'sobre.conviteTitulo': 'Sobre nós · convite: título', 'sobre.conviteTexto': 'Sobre nós · convite: texto', 'sobre.conviteBotaoTexto': 'Sobre nós · convite: botão', 'sobre.conviteBotaoLink': 'Sobre nós · convite: link', 'sobre.ordem': 'Sobre nós · ordem das seções',
  'contato.titulo': 'Contato · título', 'contato.texto': 'Contato · texto de abertura', 'contato.email': 'Contato · e-mail público', 'contato.instagram': 'Contato · Instagram', 'contato.endereco': 'Contato · endereço',
  'sobre.titulo': 'Sobre nós · título', 'sobre.texto': 'Sobre nós · texto de abertura',
  'eventos.titulo': 'Eventos · título', 'eventos.texto': 'Eventos · texto de abertura',
  'esportes.titulo': 'Esportes · título', 'esportes.texto': 'Esportes · texto de abertura',
  'modalidades.titulo': 'Modalidades · título', 'modalidades.texto': 'Modalidades · texto de abertura',
  'campeonatos.titulo': 'Campeonatos · título', 'campeonatos.texto': 'Campeonatos · texto de abertura',
  'parcerias.titulo': 'Parcerias · título', 'parcerias.texto': 'Parcerias · texto de abertura'
};
// Listas: [chave, coluna, tipo]   tipos: txt | area | data | url | img | num | sim
const SITE_COL = {
  noticias:   { aba: 'Site · Notícias', pref: 'NT', campos: [['data', 'Data', 'data'], ['titulo', 'Título', 'txt'], ['resumo', 'Resumo', 'area'], ['imagem', 'Foto', 'img'], ['link', 'Link', 'url']] },
  sobre:      { aba: 'Site · Sobre', pref: 'SB', campos: [['tipo', 'Tipo', 'txt'], ['ordem', 'Ordem', 'num'], ['titulo', 'Título', 'txt'], ['texto', 'Texto', 'area'], ['imagem', 'Foto', 'img'], ['legenda', 'Legenda', 'txt']] },
  numeros:    { aba: 'Site · Números', pref: 'NM', campos: [['ordem', 'Ordem', 'num'], ['valor', 'Número', 'txt'], ['rotulo', 'O que é', 'txt']] },
  blocos:     { aba: 'Site · Seções livres', pref: 'BL', campos: [['ordem', 'Ordem', 'num'], ['pagina', 'Página', 'txt'], ['estilo', 'Estilo', 'txt'], ['titulo', 'Título', 'txt'], ['texto', 'Texto', 'area'], ['imagem', 'Foto', 'img'], ['botaoTexto', 'Botão', 'txt'], ['link', 'Link', 'url']] },
  marcos:     { aba: 'Site · História', pref: 'MR', campos: [['ano', 'Ano', 'txt'], ['titulo', 'Título', 'txt'], ['texto', 'Texto', 'area'], ['imagem', 'Foto', 'img']] },
  equipe:     { aba: 'Site · Equipe', pref: 'EQ', campos: [['ordem', 'Ordem', 'num'], ['nome', 'Nome', 'txt'], ['cargo', 'Cargo', 'txt'], ['imagem', 'Foto', 'img'], ['link', 'Link', 'url']] },
  agenda:     { aba: 'Site · Eventos', pref: 'AG', campos: [['data', 'Data', 'data'], ['nome', 'Nome', 'txt'], ['local', 'Local', 'txt'], ['descricao', 'Descrição', 'area'], ['imagem', 'Foto', 'img'], ['link', 'Link', 'url']] },
  modalidades: { aba: 'Site · Modalidades', pref: 'MD', campos: [['ordem', 'Ordem', 'num'], ['nome', 'Nome', 'txt'], ['horario', 'Dias e horários', 'txt'], ['local', 'Local', 'txt'], ['descricao', 'Descrição', 'area'], ['imagem', 'Foto', 'img'], ['inscricoes', 'Inscrições', 'txt']] },
  campeonatos: { aba: 'Site · Campeonatos', pref: 'CP', campos: [['data', 'Começa em', 'data'], ['fim', 'Termina em', 'data'], ['nome', 'Campeonato', 'txt'], ['categoria', 'Categoria', 'txt'], ['local', 'Local', 'txt'], ['descricao', 'Detalhes', 'area'], ['resultado', 'Resultado', 'txt'], ['imagem', 'Foto', 'img'], ['link', 'Link', 'url']] },
  parcerias:  { aba: 'Site · Parcerias', pref: 'PC', campos: [['ordem', 'Ordem', 'num'], ['nome', 'Nome', 'txt'], ['beneficios', 'Benefícios', 'area'], ['imagem', 'Logo ou foto', 'img'], ['link', 'Link', 'url']] }
};
const SITE_OBRIG = { noticias: 'titulo', sobre: 'tipo', numeros: 'valor', blocos: 'titulo', marcos: 'ano', equipe: 'nome', agenda: 'nome', modalidades: 'nome', campeonatos: 'nome', parcerias: 'nome' };
const siteCols_ = c => ['ID'].concat(SITE_COL[c].campos.map(x => x[1]), ['Visível', 'Atualizado por', 'Atualizado em']);
const paginaDaColecao_ = c => Object.keys(SITE_PAGINAS).find(p => SITE_PAGINAS[p].colecoes.indexOf(c) >= 0);

function configurarSite_(ss, cab, lista) {
  let tx = ss.getSheetByName('Site · Textos');
  if (!tx) tx = ss.insertSheet('Site · Textos');
  cab(tx, ['Chave', 'Valor', 'Onde aparece']); tx.setFrozenRows(1);
  const ja = tx.getLastRow() > 1 ? tx.getRange(2, 1, tx.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
  Object.keys(SITE_TEXTOS).forEach(k => { if (ja.indexOf(k) < 0) tx.appendRow([k, '', SITE_TEXTOS[k]]); });
  tx.getRange('E1').setValue('Valor vazio = o site usa o texto do conteudo.js. Edite pelo painel (Área do membro).').setFontColor('#666');
  Object.keys(SITE_COL).forEach(c => {
    const a = siteAba_(c), cols = siteCols_(c);
    cab(a, cols); a.setFrozenRows(1);
    SITE_COL[c].campos.forEach((f, i) => { if (f[2] === 'data') a.getRange(2, i + 2, 999, 1).setNumberFormat('@'); });
    lista(a.getRange(2, cols.indexOf('Visível') + 1, 999, 1), ['Sim', 'Não']);
  });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PASTA_SITE_ID')) props.setProperty('PASTA_SITE_ID', DriveApp.createFolder('Portal — Fotos do site').getId());
}

/** Aba de uma lista do site. Cria se ainda não existir, para o painel funcionar antes de rodar configurar. */
function siteAba_(c) {
  if (!SITE_COL[c]) throw new Error('Lista desconhecida.');
  const ss = ss_(); let a = ss.getSheetByName(SITE_COL[c].aba);
  if (!a) {
    const cols = siteCols_(c);
    a = ss.insertSheet(SITE_COL[c].aba);
    a.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#ffe3e6'); a.setFrozenRows(1);
  }
  return a;
}
function siteItens_(c) {
  const a = ss_().getSheetByName(SITE_COL[c].aba), cols = siteCols_(c); if (!a) return [];
  return a.getDataRange().getValues().slice(1).map((r, i) => ({ r, linha: i + 2 })).filter(x => x.r[0]).map(x => {
    const o = { id: String(x.r[0]), linha: x.linha, visivel: String(x.r[cols.indexOf('Visível')] || 'Sim').trim().toLowerCase() !== 'não' };
    SITE_COL[c].campos.forEach(([k, , tipo], i) => {
      const v = x.r[i + 1];
      o[k] = tipo === 'num' ? (Number(v) || 0) : tipo === 'data' ? fmt_(v, 'yyyy-MM-dd') : String(v == null ? '' : v);
    });
    return o;
  });
}
function siteOrdenar_(c, itens) {
  if (['noticias', 'campeonatos'].indexOf(c) >= 0) return itens.sort((a, b) => String(b.data).localeCompare(String(a.data)));
  if (c === 'marcos') return itens.sort((a, b) => String(a.ano).localeCompare(String(b.ano), undefined, { numeric: true }) || String(a.id).localeCompare(String(b.id)));
  if (c === 'agenda') return itens.sort((a, b) => String(a.data).localeCompare(String(b.data)));
  return itens.sort((a, b) => (a.ordem || 999) - (b.ordem || 999) || String(a.id).localeCompare(String(b.id)));
}
function siteTextos_() {
  const a = aba_('Site · Textos'), o = {};
  if (a) a.getDataRange().getValues().slice(1).forEach(r => { if (r[0]) o[String(r[0])] = String(r[1] == null ? '' : r[1]); });
  return o;
}
function siteAtivos_() {
  const v = PropertiesService.getScriptProperties().getProperty('SITE_ATIVOS');
  return v ? JSON.parse(v) : {};
}
function siteMarcarAtivo_(c) {
  const a = siteAtivos_(); if (a[c]) return;
  a[c] = true; PropertiesService.getScriptProperties().setProperty('SITE_ATIVOS', JSON.stringify(a));
}
/** Só deixa passar site, e-mail ou página interna: "javascript:" viraria um endereço comum. */
function urlSite_(v) { const s = String(v || '').trim(); return !s || /^(https?:\/\/|mailto:|[\w-]+\.html)/i.test(s) ? s : 'https://' + s; }
function siteLimparCache_() { try { CacheService.getScriptCache().remove('publico'); } catch (e) { } }

/** Público (sem login): textos preenchidos + listas visíveis. */
function publico_() {
  const cache = CacheService.getScriptCache(), c0 = cache.get('publico');
  if (c0) return JSON.parse(c0);
  const ativos = siteAtivos_(), colecoes = {};
  Object.keys(SITE_COL).forEach(c => {
    let itens = [];
    try { itens = siteOrdenar_(c, siteItens_(c).filter(x => x.visivel)).map(x => { const o = Object.assign({}, x); delete o.linha; delete o.visivel; return o; }); } catch (e) { }
    colecoes[c] = { ativo: !!ativos[c], itens };
  });
  const textos = {};
  try { const t = siteTextos_(); Object.keys(t).forEach(k => { if (t[k].trim()) textos[k] = t[k]; }); } catch (e) { }
  const res = { ok: true, textos, colecoes };
  try { cache.put('publico', JSON.stringify(res), 600); } catch (e) { }
  return res;
}

/** Painel: tudo de uma página (inclusive itens ocultos). */
function cmsPagina_(b) {
  const pg = SITE_PAGINAS[b.pagina]; if (!pg) throw new Error('Página desconhecida.');
  sessao_(b.token, pg.papeis);
  const t = siteTextos_(), textos = {};
  pg.textos.forEach(k => { textos[k] = t[k] || ''; });
  const colecoes = {};
  pg.colecoes.forEach(c => { colecoes[c] = siteOrdenar_(c, siteItens_(c)).map(x => { delete x.linha; return x; }); });
  return { ok: true, textos, colecoes };
}

function salvarImagemSite_(foto, nome) {
  if (['image/jpeg', 'image/png', 'image/webp'].indexOf(foto.tipo) < 0) throw new Error('A foto precisa ser JPG, PNG ou WEBP.');
  const bytes = Utilities.base64Decode(foto.base64);
  if (bytes.length > SITE_FOTO_MAX_KB * 1024) throw new Error('A foto ficou grande demais. Tente outra imagem.');
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('PASTA_SITE_ID');
  if (!id) { id = DriveApp.createFolder('Portal — Fotos do site').getId(); props.setProperty('PASTA_SITE_ID', id); }
  const arq = DriveApp.getFolderById(id).createFile(Utilities.newBlob(bytes, foto.tipo, String(nome).replace(/[^\w.-]/g, '_') + '-' + Date.now() + '.jpg'));
  try { arq.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (e) { arq.setTrashed(true); throw new Error('O Google não deixou compartilhar a foto por link. Na conta dona do Apps Script, permita compartilhar arquivos do Drive com "qualquer pessoa com o link".'); }
  return 'https://lh3.googleusercontent.com/d/' + arq.getId() + '=w1600';
}

/** Cria ou edita um item. Campos não enviados ficam como estão. foto: {tipo, base64}; removerImagem: true apaga a foto. */
function cmsSalvar_(b) {
  const c = b.colecao, cfg = SITE_COL[c]; if (!cfg) throw new Error('Lista desconhecida.');
  const p = sessao_(b.token, SITE_PAGINAS[paginaDaColecao_(c)].papeis);
  const it = b.item || {};
  const lock = travar_();
  try {
    const a = siteAba_(c), cols = siteCols_(c);
    const atual = it.id ? siteItens_(c).find(x => x.id === String(it.id)) : null;
    if (it.id && !atual) throw new Error('Item não encontrado. Atualize a página.');
    const novo = Object.assign({}, atual || {});
    cfg.campos.forEach(([k, , tipo]) => {
      if (!(k in it)) return;
      let v = it[k];
      if (tipo === 'num') v = Number(v) || 0;
      else if (tipo === 'data') { v = String(v || '').slice(0, 10); if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('Data inválida.'); }
      else if (tipo === 'url') v = urlSite_(v);
      else if (tipo !== 'img') v = txt_(v, tipo === 'area' ? 4000 : 300);
      novo[k] = v;
    });
    if ('visivel' in it) novo.visivel = !!it.visivel;
    if (!atual && !('visivel' in it)) novo.visivel = true;
    if (!String(novo[SITE_OBRIG[c]] || '').trim()) throw new Error('Preencha o campo obrigatório.');
    if (c === 'sobre' && ['Artigo', 'Foto'].indexOf(novo.tipo) < 0) novo.tipo = 'Artigo';
    if (c === 'modalidades' && novo.inscricoes !== 'Fechadas') novo.inscricoes = 'Abertas';
    if (c === 'campeonatos' && novo.fim && novo.data && novo.fim < novo.data) throw new Error('A data final não pode ser antes do começo.');
    if (cfg.campos.some(f => f[0] === 'data') && !novo.data) novo.data = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    if (b.removerImagem) { apagarFoto_(novo.imagem); novo.imagem = ''; }
    if (b.foto && b.foto.base64) { const ant = novo.imagem; novo.imagem = salvarImagemSite_(b.foto, c); apagarFoto_(ant); }

    if (!atual) {
      const ano = new Date().getFullYear(), pref = cfg.pref + '-' + ano + '-';
      const n = a.getLastRow() > 1 ? a.getRange(2, 1, a.getLastRow() - 1, 1).getValues().map(r => String(r[0]))
        .filter(x => x.indexOf(pref) === 0).map(x => Number(x.slice(pref.length)) || 0).reduce((m, v) => Math.max(m, v), 0) : 0;
      novo.id = pref + String(n + 1).padStart(3, '0');
    }
    const linha = [novo.id].concat(cfg.campos.map(([k, , tipo]) => tipo === 'num' ? (novo[k] || '') : k === 'valor' || k === 'ano' ? "'" + String(novo[k] || '').replace(/^'/, '') : (novo[k] == null ? '' : novo[k])), [novo.visivel ? 'Sim' : 'Não', p.nome, agora_()]);
    if (atual) a.getRange(atual.linha, 1, 1, cols.length).setValues([linha]);
    else a.appendRow(linha);
    siteMarcarAtivo_(c); siteLimparCache_();
    return { ok: true, id: novo.id };
  } finally { lock.releaseLock(); }
}

/** Nova ordem dos itens de uma lista: ids na sequência desejada. */
function cmsOrdenar_(b) {
  const c = b.colecao, cfg = SITE_COL[c]; if (!cfg) throw new Error('Lista desconhecida.');
  sessao_(b.token, SITE_PAGINAS[paginaDaColecao_(c)].papeis);
  const col = cfg.campos.findIndex(f => f[0] === 'ordem') + 2;
  if (col < 2) throw new Error('Esta lista é ordenada pela data.');
  const lock = travar_();
  try {
    const a = siteAba_(c), pos = {}; (Array.isArray(b.ids) ? b.ids : []).forEach((id, i) => { pos[String(id)] = i + 1; });
    siteItens_(c).forEach(x => { if (pos[x.id] && pos[x.id] !== x.ordem) a.getRange(x.linha, col).setValue(pos[x.id]); });
    siteMarcarAtivo_(c); siteLimparCache_();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function cmsExcluir_(b) {
  const c = b.colecao; if (!SITE_COL[c]) throw new Error('Lista desconhecida.');
  sessao_(b.token, SITE_PAGINAS[paginaDaColecao_(c)].papeis);
  const lock = travar_();
  try {
    const x = siteItens_(c).find(i => i.id === String(b.id));
    if (!x) throw new Error('Item não encontrado. Atualize a página.');
    apagarFoto_(x.imagem);
    siteAba_(c).deleteRow(x.linha);
    siteMarcarAtivo_(c); siteLimparCache_();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** Salva os textos de uma página. foto: {campo, tipo, base64} troca uma imagem; remover: [campo] apaga. */
function cmsTextos_(b) {
  const pg = SITE_PAGINAS[b.pagina]; if (!pg) throw new Error('Página desconhecida.');
  sessao_(b.token, pg.papeis);
  const lock = travar_();
  try {
    const a = aba_('Site · Textos'); if (!a) throw new Error('Faltam as abas do site: rode a função configurar no Apps Script.');
    const vals = a.getDataRange().getValues(), idx = {};
    vals.forEach((r, i) => { if (i) idx[String(r[0])] = i + 1; });
    const gravar = (k, v) => {
      if (pg.textos.indexOf(k) < 0) return;
      if (!idx[k]) { a.appendRow([k, '', SITE_TEXTOS[k] || '']); idx[k] = a.getLastRow(); }
      a.getRange(idx[k], 2).setValue(v);
    };
    const atual = k => idx[k] ? String(vals[idx[k] - 1][1] || '') : '';
    Object.keys(b.valores || {}).forEach(k => { if (!/\.imagem$/.test(k)) gravar(k, /Link$/.test(k) ? urlSite_(b.valores[k]) : txt_(b.valores[k], 4000)); });
    (b.remover || []).forEach(k => { if (/\.imagem$/.test(k)) { apagarFoto_(atual(k)); gravar(k, ''); } });
    if (b.foto && b.foto.base64 && /\.imagem$/.test(b.foto.campo)) {
      const ant = atual(b.foto.campo);
      gravar(b.foto.campo, salvarImagemSite_(b.foto, b.foto.campo));
      apagarFoto_(ant);
    }
    siteLimparCache_();
    return { ok: true };
  } finally { lock.releaseLock(); }
}
