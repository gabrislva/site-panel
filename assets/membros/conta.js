// Minha conta: foto e senha.

/* ---------- Minha foto ---------- */
function mostrarMinhaFoto() {
  const pf = $('p-foto'); pf.innerHTML = ''; pf.appendChild(avatar(perfil.nome || perfil.email, perfil.foto, 'md'));
  const cf = $('c-foto-prev'); cf.innerHTML = ''; cf.appendChild(avatar(perfil.nome || perfil.email, perfil.foto, 'lg'));
  $('c-foto-rem').hidden = !perfil.foto;
}
async function atualizarMeuPerfil() { try { const r = await api('eu'); perfil = Object.assign(perfil, { nome: r.perfil.nome, foto: r.perfil.foto }); mostrarMinhaFoto(); } catch (e) {} }
$('c-foto').addEventListener('change', async () => {
  const f = $('c-foto').files[0], box = $('c-foto-aviso'); if (!f) return;
  box.hidden = true;
  try {
    const nova = await reduzirFoto(f);
    box.className = 'aviso info'; box.textContent = 'Enviando foto…'; box.hidden = false;
    const r = await api('contaFoto', { foto: { tipo: nova.tipo, base64: nova.base64 } });
    perfil.foto = r.foto; mostrarMinhaFoto(); box.textContent = 'Foto atualizada!';
  } catch (err) { if (!err.sessao) { box.className = 'aviso erro'; box.textContent = err.message; box.hidden = false; } }
  finally { $('c-foto').value = ''; }
});
$('c-foto-rem').addEventListener('click', async () => {
  const box = $('c-foto-aviso');
  try { await api('contaFoto', { remover: true }); perfil.foto = ''; mostrarMinhaFoto(); box.className = 'aviso info'; box.textContent = 'Foto removida.'; box.hidden = false; }
  catch (err) { if (!err.sessao) { box.className = 'aviso erro'; box.textContent = err.message; box.hidden = false; } }
});

/* ---------- Conta ---------- */
$('f-senha').addEventListener('submit', async e => {
  e.preventDefault();
  const box = $('s-aviso'), msg = (c, t) => { box.className = 'aviso inteiro ' + c; box.textContent = t; box.hidden = false; };
  const at = $('s-atual').value, nv = $('s-nova').value, cf = $('s-conf').value;
  if (!at || !nv) return msg('erro', 'Preencha a senha atual e a nova.');
  if (nv.length < 6) return msg('erro', 'A nova senha precisa ter pelo menos 6 caracteres.');
  if (nv !== cf) return msg('erro', 'As duas senhas novas não são iguais.');
  const b = $('s-salvar'); b.disabled = true;
  try { await api('trocarSenha', { atual: at, nova: nv }); e.target.reset(); msg('info', 'Senha alterada! Use a nova senha no próximo acesso.'); }
  catch (err) { if (!err.sessao) msg('erro', err.message); }
  finally { b.disabled = false; }
});
