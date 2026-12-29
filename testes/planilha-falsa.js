// Imita o mínimo do Google Apps Script para rodar o Code.gs no computador, sem tocar na planilha real.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const FUSO = 'America/Sao_Paulo';

class Aba {
  constructor(nome) { this.nome = nome; this.d = []; }
  getLastRow() { let n = this.d.length; while (n && this.d[n - 1].every(v => v === '' || v == null)) n--; return n; }
  largura() { return Math.max(1, ...this.d.map(l => l.length)); }
  ler(l, c) { const v = (this.d[l - 1] || [])[c - 1]; return v == null ? '' : v; }
  gravar(l, c, v) {
    while (this.d.length < l) this.d.push([]);
    const linha = this.d[l - 1]; while (linha.length < c) linha.push('');
    if (typeof v === 'string' && v[0] === "'") v = v.slice(1); // apóstrofo inicial = texto
    // O Sheets transforma "2026-12-05" em data; o código precisa aceitar as duas formas
    else if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) v = new Date(v + 'T00:00:00-03:00');
    linha[c - 1] = v;
  }
  getRange(l, c, nl = 1, nc = 1) {
    if (typeof l === 'string') {
      const m = l.match(/^([A-Z])(\d*)(?::([A-Z])(\d*))?$/), col = x => x.charCodeAt(0) - 64;
      c = col(m[1]); nc = m[3] ? col(m[3]) - c + 1 : 1; l = Number(m[2]) || 1; nl = m[4] ? Number(m[4]) - l + 1 : 1;
    }
    const aba = this, mapa = f => Array.from({ length: nl }, (_, i) => Array.from({ length: nc }, (_, j) => f(aba.ler(l + i, c + j))));
    const r = {
      getValues: () => mapa(v => v), getDisplayValues: () => mapa(v => v instanceof Date ? formatar(v, 'dd/MM/yyyy') : String(v)),
      setValue: v => { aba.gravar(l, c, v); return r; },
      setValues: vs => { if (vs.length !== nl || vs.some(x => x.length !== nc)) throw new Error('Tamanho errado em ' + aba.nome); vs.forEach((x, i) => x.forEach((v, j) => aba.gravar(l + i, c + j, v))); return r; }
    };
    ['setFontWeight', 'setBackground', 'setFontColor', 'setNumberFormat', 'setDataValidation'].forEach(n => { r[n] = () => r; });
    return r;
  }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), this.largura()); }
  appendRow(v) { const l = this.getLastRow() + 1; v.forEach((x, i) => this.gravar(l, i + 1, x)); }
  deleteRows(l, n) { this.d.splice(l - 1, n); }
  deleteRow(l) { this.d.splice(l - 1, 1); }
  setColumnWidth() {} setFrozenRows() {}
}

function formatar(d, f) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute);
}

/** Cria um portal novo, já configurado. agora: 'aaaa-mm-ddThh:mm:ss-03:00' */
function criarPortal(agora = '2026-12-28T21:30:00-03:00') {
  const abas = {}, props = {}, cache = new Map(), emails = [], logs = [];
  const relogio = { t: new Date(agora).getTime() };
  class Data extends Date { constructor(...a) { a.length ? super(...a) : super(relogio.t); } static now() { return relogio.t; } static [Symbol.hasInstance](x) { return Object.prototype.toString.call(x) === '[object Date]'; } }
  const ss = { getSheetByName: n => abas[n] || null, insertSheet: n => (abas[n] = new Aba(n)), getId: () => 'P', getUrl: () => 'url' };
  const guardados = {}; let arquivos = 0; const cota = { n: 100 };
  const pasta = { getId: () => 'pasta', createFile: blob => { const id = 'arq' + (++arquivos); guardados[id] = blob; return { getId: () => id, getUrl: () => 'https://drive/' + id, setSharing() {}, setTrashed() {} }; } };
  const caixaRapida = {
    get: k => { const x = cache.get(k); return x && x.fim > relogio.t ? x.v : null; },
    put: (k, v, s) => cache.set(k, { v: String(v), fim: relogio.t + s * 1000 }), remove: k => cache.delete(k)
  };
  const validacao = { requireValueInList: () => validacao, setAllowInvalid: () => validacao, build: () => ({}) };
  const mundo = {
    Date: Data, console: { error: m => logs.push(m), log() {} }, Logger: { log: m => logs.push(m) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, newDataValidation: () => validacao },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => caixaRapida },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    DriveApp: { createFolder: () => pasta, getFolderById: () => pasta, getFileById: id => ({ setTrashed() {}, getBlob: () => { if (!guardados[id]) throw new Error('sumiu'); return guardados[id]; } }), Access: {}, Permission: {} },
    ScriptApp: { requireAllScopes() {}, AuthMode: {} },
    MailApp: { getRemainingDailyQuota: () => { if (cota.erro) throw new Error(cota.erro); return cota.n; }, sendEmail: m => { if (cota.recusa) throw new Error(cota.recusa); emails.push(m); } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'pres@ateco.br' }), getScriptTimeZone: () => FUSO },
    ContentService: { createTextOutput: t => ({ setMimeType: () => t }), MimeType: {} },
    Utilities: {
      sleep() {}, getUuid: () => crypto.randomUUID(), formatDate: (d, tz, f) => formatar(d, f),
      base64Decode: s => Buffer.from(s, 'base64'), base64Encode: b => Buffer.from(b).toString('base64'), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url'), newBlob: (bytes, tipo) => { if (cota.drive) throw new Error('Drive cheio'); return { getBytes: () => bytes, getContentType: () => tipo }; },
      computeDigest: (a, s) => crypto.createHash('sha256').update(s).digest(), DigestAlgorithm: {}, Charset: {}
    }
  };
  vm.createContext(mundo);
  // Menos voltas na senha, só para os testes não demorarem
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script/Code.gs'), 'utf8').replace(/SENHA_VOLTAS = \d+/, 'SENHA_VOLTAS = 50'), mundo);
  mundo.configurar();
  const chamar = (action, dados) => JSON.parse(mundo.doPost({ postData: { contents: JSON.stringify({ action, ...dados }) } }));
  const ok = (action, dados) => { const r = chamar(action, dados); if (!r.ok) throw new Error(action + ': ' + r.erro); return r; };
  /** Cadastra (se preciso) e entra com o cargo pedido. Devolve o token. */
  const entrar = (papel, nome = papel, area = '') => {
    const email = nome.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase() + '@x.br';
    if (!abas.Membros.d.some(l => l[1] === email)) abas.Membros.appendRow([nome, email, 'segredo1', papel, 'Sim', '', '', area]);
    return ok('login', { email, senha: 'segredo1' }).token;
  };
  return { mundo, abas, cota, cache, emails, logs, chamar, ok, entrar, avancar: minutos => { relogio.t += minutos * 60000; } };
}
module.exports = { criarPortal };
