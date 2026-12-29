/* ============================================================
   CONTEÚDO DO SITE — edite os textos aqui
   ------------------------------------------------------------
   • Troque os textos entre aspas. Mantenha as vírgulas no fim das linhas.
   • Fotos: suba os arquivos na pasta fotos/ e escreva o caminho, ex.: 'fotos/time.jpg'.
     Deixe '' (vazio) quando não houver foto.
   • Para adicionar uma notícia, evento etc., copie um bloco { ... },
     cole logo abaixo (separado por vírgula) e troque o texto.
   • Listas vazias [] mostram o aviso "Em breve" automaticamente.
   ============================================================ */

window.CONTEUDO = {

  /* ---------------- INÍCIO ----------------
     Texto padrão. O Marketing muda tudo isto pelo painel (Site: Início). */
  inicio: {
    chamada: '',
    titulo: 'Mais que uma atlética, uma família.',
    texto: 'A ATECO é a Associação Atlética de Economia da UFSC, um espaço onde esporte, integração e espírito universitário se encontram.',
    botao: { texto: 'Conheça a ATECO', link: 'sobre.html' },
    botao2Texto: 'Fale com a gente', botao2Link: 'contato.html',
    fundo: 'Vermelho',          // Vermelho, Vinho ou Preto
    fotoModo: 'Ao lado',        // Ao lado ou Fundo inteiro
    imagem: '',
    grito: '#CoiceNeles',
    eventosTitulo: '',          // vazio: "Próximo evento" ou "Nossos eventos", conforme a agenda
    noticiasTitulo: 'Novidades',
    conviteTitulo: 'Vem jogar com a gente',
    conviteTexto: 'Escolha uma modalidade e faça sua inscrição. Dá para participar de mais de uma.',
    conviteBotaoTexto: 'Ver modalidades', conviteBotaoLink: 'modalidades.html',
    ordem: 'grito,apresentacao,numeros,eventos,noticias,blocos,convite',
    numeros: [], noticias: [], blocos: []
  },

  /* ---------------- SOBRE NÓS ---------------- */
  sobre: {
    titulo: 'Sobre nós',
    texto: 'Unindo pessoas, construindo histórias e escrevendo legados.',
    imagem: '',
    fundo: 'Vermelho',
    marcosTitulo: 'Nossa história',
    equipeTitulo: 'Quem faz a ATECO',
    galeriaTitulo: 'Nossos momentos',
    conviteTitulo: 'Faça parte da próxima página',
    conviteTexto: 'Treine com a gente, venha aos eventos ou mande uma mensagem.',
    conviteBotaoTexto: 'Fale com a gente', conviteBotaoLink: 'contato.html',
    ordem: 'artigos,marcos,blocos,equipe,galeria,convite',
    // Texto usado enquanto nenhum artigo for cadastrado pelo painel
    artigos: [
      {
        titulo: 'Esporte, integração e espírito universitário',
        paragrafos: [
          'A ATECO é a Associação Atlética de Economia da UFSC. Trabalhamos para tornar a experiência na universidade ainda mais especial.',
          'Promovemos competições esportivas, eventos, festas e ações que aproximam estudantes e fortalecem a nossa comunidade.'
        ],
        imagem: '', legenda: ''
      }
    ],
    galeria: [], marcos: [], equipe: [], blocos: []
  },

  /* ---------------- ESPORTES ---------------- */
  /* Modalidades e campeonatos são cadastrados pelo painel (Site: Esportes) */
  esportes: {
    titulo: 'Esportes',
    texto: 'Treine, represente a ATECO e acompanhe nossos campeonatos.'
  },
  modalidades: {
    titulo: 'Escolha sua modalidade',
    texto: 'Marque uma ou mais modalidades e preencha seus dados. A Diretoria de Esportes entra em contato.',
    lista: []
  },
  campeonatos: {
    titulo: 'Campeonatos',
    texto: 'O que vem pela frente e o que a gente já jogou.',
    lista: []
  },

  /* ---------------- EVENTOS ---------------- */
  eventos: {
    titulo: 'Eventos',
    texto: 'Em breve você vai encontrar aqui a agenda de eventos.',
    // Exemplo de item: { data: '2026-12-05', nome: 'Festa de fim de ano', local: 'Centro de Eventos', descricao: '', imagem: '', link: '' }
    lista: []
  },

  /* ---------------- CONTATO ---------------- */
  contato: {
    titulo: 'Fale com a gente',
    texto: 'Mande sua dúvida, sugestão ou proposta de parceria. A mensagem chega direto no nosso e-mail.',
    email: 'contatoateco@gmail.com',
    instagram: '@atecoufsc',
    endereco: 'Campus Universitário UFSC Trindade, Centro Socioeconômico, Bloco B — Florianópolis/SC',
    assuntos: ['Dúvida', 'Quero participar', 'Parceria e patrocínio', 'Outro']
  },

  /* ---------------- REDES (rodapé) ---------------- */
  redes: [
    { nome: 'Instagram', link: 'https://instagram.com/atecoufsc' },
    { nome: 'E-mail', link: 'mailto:contatoateco@gmail.com' }
  ],

  /* ---------------- PRIVACIDADE (LGPD) E TERMOS DE USO ----------------
     Página privacidade.html. Se o sistema passar a guardar outro dado ou
     usar outro serviço, atualize o texto e a data. */
  legal: {
    atualizado: '2026-12-29',

    privacidade: {
      titulo: 'Política de privacidade',
      abertura: 'Esta política explica como a Associação Atlética de Economia da UFSC (ATECO UFSC) usa dados pessoais, para quê e quais são os seus direitos pela Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). A ATECO UFSC é a controladora desses dados, ou seja, é quem decide como eles são usados.',
      secoes: [
        { titulo: 'Quais dados usamos e para quê', lista: [
          'De quem fala com a gente pelo site: nome, e-mail e mensagem, para responder.',
          'De quem se inscreve em modalidades esportivas: nome, celular, e-mail, matrícula e modalidades escolhidas, para organizar os times e entrar em contato.',
          'De quem compra com a gente ou se associa: nome e celular, quando necessário, e comprovante de pagamento, para confirmar a venda e prestar contas.',
          'De quem faz parte da equipe: dados de identificação, contato e acesso, foto (opcional), dados de pagamento e comprovantes, quando necessários, e registros da participação, para organizar as atividades, fazer pagamentos e prestar contas.'
        ] },
        { titulo: 'Por que podemos usar esses dados', texto: [
          'Usamos os dados para atender aos pedidos de quem nos procura, manter a relação com quem faz parte da equipe, fazer pagamentos, cumprir obrigações legais e atender ao interesse legítimo de organizar as atividades e prestar contas. A foto é opcional e pode ser removida quando a pessoa quiser.'
        ] },
        { titulo: 'Quem pode ver', texto: [
          'O acesso é limitado conforme a função de cada pessoa na atlética. As inscrições esportivas são vistas por quem cuida dos esportes e da administração. Dados de pagamento ficam restritos à própria pessoa, a quem registrou a venda e a quem cuida das finanças e da administração. Nome, foto e resultados de participação podem ser vistos pela equipe. A foto de perfil também pode ser aberta por quem tiver o endereço dela.',
          'Usamos fornecedores de tecnologia para hospedar o site, guardar informações e enviar e-mails. Eles podem receber dados técnicos, como o endereço IP, e guardar informações em servidores fora do Brasil. Não vendemos dados pessoais.'
        ] },
        { titulo: 'O que fica no seu navegador', texto: [
          'Guardamos no navegador uma cópia do conteúdo público, para o site abrir mais rápido, e, para quem faz parte da equipe, a informação que mantém o acesso aberto. Não usamos cookies de publicidade.'
        ] },
        { titulo: 'Por quanto tempo guardamos', texto: [
          'Guardamos os dados enquanto forem necessários para as finalidades acima. Quando uma pessoa deixa a equipe ou uma modalidade, o cadastro pode ser excluído. Registros financeiros podem ser mantidos pelo tempo necessário para prestar contas e cumprir obrigações legais.'
        ] },
        { titulo: 'Seus direitos', texto: ['Você pode pedir, a qualquer momento e sem custo:'], lista: [
          'a confirmação de que usamos seus dados e uma cópia deles;',
          'a correção de dados incompletos, errados ou desatualizados;',
          'o bloqueio ou a eliminação de dados desnecessários ou usados em desacordo com a lei;',
          'a portabilidade dos dados, conforme a regulamentação;',
          'a eliminação de dados usados com o seu consentimento e a retirada desse consentimento;',
          'informações sobre com quem compartilhamos seus dados.'
        ] },
        { titulo: 'Como falar com a gente', texto: [
          'Para usar seus direitos ou tirar dúvidas sobre privacidade, escreva para contatoateco@gmail.com com o assunto “LGPD”. Podemos pedir uma confirmação de identidade antes de atender. Se não ficar satisfeito com a resposta, você pode procurar a Agência Nacional de Proteção de Dados (ANPD).'
        ] },
        { titulo: 'Mudanças nesta política', texto: [
          'Quando o site ou o uso dos dados mudar, atualizamos este texto e a data no topo da página.'
        ] }
      ]
    },

    termos: {
      titulo: 'Termos de uso',
      abertura: 'Ao usar este site, você concorda com as regras abaixo.',
      secoes: [
        { titulo: 'Para que serve', texto: [
          'O site divulga as atividades da ATECO UFSC e oferece acesso restrito a quem faz parte da equipe.'
        ] },
        { titulo: 'Acesso restrito', lista: [
          'O acesso é pessoal e concedido pela atlética. Não compartilhe sua senha.',
          'Registre informações verdadeiras e envie só arquivos que você pode compartilhar.',
          'Use os dados de outras pessoas apenas nas atividades da atlética, sem copiar nem divulgar.',
          'Não tente acessar áreas ou dados que não são da sua função.',
          'O acesso pode ser bloqueado ou excluído quando a pessoa deixa a equipe ou descumpre estes termos.'
        ] },
        { titulo: 'Conteúdo e direitos autorais', texto: [
          'Textos, fotos, a marca da ATECO UFSC e os sistemas do site pertencem à atlética ou a quem autorizou o uso, e não podem ser copiados sem autorização. Se você aparece em uma foto e quer que ela saia do site, fale com a gente pelo Contato.'
        ] },
        { titulo: 'Parceiros e links', texto: [
          'O site pode ter links de parceiros e redes sociais. Cada um tem as próprias regras, e as ofertas dos parceiros são responsabilidade deles.'
        ] },
        { titulo: 'Funcionamento', texto: [
          'Procuramos manter tudo no ar e correto, mas o site pode ficar indisponível ou ter erros. Se encontrar um problema, avise pelo Contato.'
        ] },
        { titulo: 'Mudanças e lei aplicável', texto: [
          'Estes termos podem mudar, e a versão mais recente fica sempre nesta página. Aplica-se a lei brasileira.'
        ] }
      ]
    }
  }
};
