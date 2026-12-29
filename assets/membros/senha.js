// Esqueci minha senha: pedir o link por e-mail e criar a nova senha.

// O link do e-mail termina em #redefinir=CÓDIGO
let codigoSenha = (location.hash.match(/^#redefinir=([a-f0-9]+)$/) || [])[1] || '';
if (codigoSenha) history.replaceState(null, '', location.pathname); // tira o código da barra de endereço e do histórico
window.addEventListener('hashchange', () => { if (/^#redefinir=/.test(location.hash)) location.reload(); });

$('l-esqueci').addEventListener('click', () => {
  $('e-email').value = $('l-email').value; $('e-aviso').hidden = true;
  mostrarEntrada('esqueci'); $('e-email').focus();
});
document.querySelectorAll('[data-voltar-login]').forEach(b => b.addEventListener('click', () => { codigoSenha = ''; $('l-erro').hidden = true; mostrarEntrada('login'); }));

$('f-esqueci').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('e-aviso'), msg = (c, t) => { box.className = 'aviso inteiro ' + c; box.textContent = t; box.hidden = false; };
  const email = $('e-email').value.trim(), b = $('e-enviar');
  box.hidden = true;
  if (!email || !$('e-email').checkValidity()) return msg('erro', 'Confira o e-mail: ele parece incompleto.');
  b.disabled = true; b.textContent = 'Enviando…';
  try {
    const r = await API.post({ action: 'esqueci', email });
    msg('info', 'Se este e-mail tiver cadastro ativo, o link chega em alguns minutos e vale por ' + r.minutos + ' minutos. Confira também o spam.');
  } catch (err) { msg('erro', err.message); }
  finally { b.disabled = false; b.textContent = 'Enviar link'; }
});

$('f-redefinir').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('r-aviso'), erro = t => { box.textContent = t; box.hidden = false; };
  const nova = $('r-nova').value, b = $('r-salvar');
  box.hidden = true;
  if (nova.length < 6) return erro('A senha precisa ter pelo menos 6 caracteres.');
  if (nova !== $('r-conf').value) return erro('As duas senhas não são iguais.');
  b.disabled = true; b.textContent = 'Salvando…';
  try {
    await API.post({ action: 'redefinir', token: codigoSenha, nova });
    codigoSenha = ''; e.target.reset(); guardar('');
    mostrarEntrada('login'); avisoLogin('info', 'Senha alterada! Entre com a nova senha.');
  } catch (err) { erro(err.message); }
  finally { b.disabled = false; b.textContent = 'Salvar nova senha'; }
});
