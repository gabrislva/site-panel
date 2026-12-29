// Funções puras, sem tela nem rede. Usadas no site, no painel e nos testes (testes/).
(function () {
  /**
   * Lê um valor em reais do jeito que as pessoas digitam no Brasil.
   * '1.500' = 1500 · '1.500,50' = 1500.5 · '45,90' = 45.9 · '45.90' = 45.9
   * Formato que não dá para entender devolve NaN, e o formulário pede para conferir.
   */
  function lerValor(texto) {
    const s = String(texto == null ? '' : texto).replace(/\s|R\$/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(s) || /^\d*,\d{0,2}$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
    if (/^\d+(\.\d{1,2})?$/.test(s)) return Number(s);
    return NaN;
  }

  /** Dia de hoje (aaaa-mm-dd) no fuso de quem usa. toISOString() usa UTC e vira o dia às 21h no Brasil. */
  function hojeLocal(agora) {
    const d = agora || new Date(), dois = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
  }

  /** Devolve o link se for site, e-mail, telefone ou página interna; senão, vazio ("javascript:" etc.). */
  function linkSeguro(link) {
    const s = String(link || '').trim(), limpo = s.replace(/[\u0000-\u0020]/g, '');
    if (/^(https?|mailto|tel):/i.test(limpo)) return s;
    return /^[a-z][a-z0-9+.-]*:/i.test(limpo) ? '' : s;
  }

  /** Foto do painel (Google) na largura pedida e em WebP, mais leve. Outros endereços ficam como estão. */
  function fotoNoTamanho(url, largura) {
    return String(url || '').replace(/^(https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+)(=.*)?$/, '$1=w' + largura + '-rw');
  }

  /** '48999991234' → '(48) 99999-1234'. Serve também enquanto a pessoa digita. */
  function celularBonito(texto) {
    const d = String(texto || '').replace(/\D/g, '').slice(0, 11), meio = d.length > 10 ? 7 : 6;
    return d.length > 6 ? '(' + d.slice(0, 2) + ') ' + d.slice(2, meio) + '-' + d.slice(meio) : d.length > 2 ? '(' + d.slice(0, 2) + ') ' + d.slice(2) : d;
  }
  /** Formata o campo ao digitar no fim dele; no meio, não mexe, para o cursor não pular. */
  function mascararCelular(campo) {
    campo.addEventListener('input', () => { if (campo.selectionStart === campo.value.length) campo.value = celularBonito(campo.value); });
  }

  const UTIL = { celularBonito, mascararCelular, lerValor, hojeLocal, linkSeguro, fotoNoTamanho };
  if (typeof module !== 'undefined' && module.exports) module.exports = UTIL;
  else window.UTIL = UTIL;
})();
