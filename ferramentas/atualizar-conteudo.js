// Copia o conteúdo público do painel para conteudo-painel.js, para a primeira visita ao site já abrir pronta.
// Roda sozinho no GitHub (.github/workflows/conteudo.yml). Para rodar à mão: node ferramentas/atualizar-conteudo.js
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const raiz = path.join(__dirname, '..'), destino = path.join(raiz, 'conteudo-painel.js');
const ler = (arq, nome) => { const w = { window: {} }; vm.runInNewContext(fs.readFileSync(arq, 'utf8'), w); return w.window[nome]; };

function montar(P, em) {
  if (!P || !P.ok || !P.textos || !P.colecoes) throw new Error('Resposta inesperada do servidor: ' + JSON.stringify(P).slice(0, 200));
  return '// Gerado por ferramentas/atualizar-conteudo.js. Não edite: use o painel do site.\nwindow.CONTEUDO_PAINEL = ' +
    JSON.stringify({ em, textos: P.textos, colecoes: P.colecoes }, null, 1) + ';\n';
}

async function principal() {
  const res = await fetch(ler(path.join(raiz, 'config.js'), 'CONFIG').API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: '{"action":"publico"}' });
  const P = await res.json(), novo = montar(P, new Date().toISOString());
  const antes = fs.existsSync(destino) ? ler(destino, 'CONTEUDO_PAINEL') : null;
  if (antes && JSON.stringify([antes.textos, antes.colecoes]) === JSON.stringify([P.textos, P.colecoes])) return console.log('Nada mudou.');
  fs.writeFileSync(destino, novo); console.log('conteudo-painel.js atualizado.');
}
if (require.main === module) principal().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { montar };
