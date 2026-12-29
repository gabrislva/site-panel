// Fotos redondas (avatar) e redução de imagem antes do envio.

/* ---------- Fotos (redondas) ---------- */
function iniciais(nome) {
  const p = String(nome || '?').trim().split(/\s+/).filter(Boolean);
  return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
function avatar(nome, foto, cls) {
  const a = el('span', 'avatar ' + (cls || '')); a.setAttribute('aria-hidden', 'true');
  a.appendChild(el('span', '', iniciais(nome)));
  if (foto) { const i = el('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.remove(); i.src = foto; a.appendChild(i); }
  return a;
}
// Recorta a foto no centro e reduz para 240×240 antes de enviar (fica leve e rápida)
function reduzirFoto(file) {
  return new Promise((ok, falha) => {
    if (!/^image\//.test(file.type)) return falha(new Error('Escolha um arquivo de imagem (JPG, PNG ou WEBP).'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const lado = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 240;
      c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 240, 240);
      URL.revokeObjectURL(url);
      const dataUrl = c.toDataURL('image/jpeg', 0.82);
      ok({ tipo: 'image/jpeg', base64: dataUrl.split(',')[1], dataUrl });
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Não foi possível abrir esta imagem. Tente uma foto JPG ou PNG.')); };
    img.src = url;
  });
}
const classePapel = p => 'papel-' + String(p).replace('Diretoria de ', '').normalize('NFD').replace(/[^\w]/g, '');
