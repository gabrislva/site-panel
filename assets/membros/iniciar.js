// Último arquivo a carregar: decide qual tela abrir.

// Se a internet falhar, a sessão continua guardada. Só o servidor pode encerrá-la (api, em nucleo.js).
async function retomarSessao() {
  const b = $('l-tentar'); b.disabled = true;
  try { await abrirPortal(); $('l-erro').hidden = b.hidden = true; }
  catch (e) { if (!e.sessao) { mostrarErroLogin('Você continua conectado, mas não foi possível abrir o portal. ' + e.message); b.hidden = false; } }
  finally { b.disabled = false; }
}
$('l-tentar').addEventListener('click', retomarSessao);

if (codigoSenha) mostrarEntrada('redefinir');
else if (token && API.configurado()) retomarSessao();
