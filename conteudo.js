/* ============================================================
   CONTEÚDO DO SITE — edite os textos aqui
   ------------------------------------------------------------
   • Troque os textos entre aspas. Mantenha as vírgulas no fim das linhas.
   • Fotos: suba os arquivos na pasta fotos/ e escreva o caminho, ex.: 'fotos/time.jpg'.
     Deixe '' (vazio) para mostrar um espaço reservado "Sua foto aqui".
   • Para adicionar uma notícia, evento etc., copie um bloco { ... },
     cole logo abaixo (separado por vírgula) e troque o texto.
   • Listas vazias [] mostram o aviso "Em breve" automaticamente.
   ============================================================ */

window.CONTEUDO = {

  /* ---------------- INÍCIO ---------------- */
  inicio: {
    chamada: 'Bem-vindo à nossa casa',
    titulo: 'Mais que uma atlética, uma família.',
    texto: 'Exemplo de texto de abertura. Conte em duas frases quem vocês são, o que fazem e por que vale a pena participar. Troque este texto em conteudo.js.',
    botao: { texto: 'Conheça a gente', link: 'sobre.html' },
    imagem: '',   // foto grande do topo, ex.: 'fotos/capa.jpg'

    // Novidades e notícias (a mais recente primeiro)
    noticias: [
      {
        data: '2026-11-10',
        titulo: 'Exemplo: novo site no ar!',
        resumo: 'Exemplo de notícia. Escreva um resumo curto, de duas ou três linhas, sobre a novidade.',
        imagem: '',
        link: ''        // opcional: link para saber mais (Instagram, formulário etc.)
      },
      {
        data: '2026-11-01',
        titulo: 'Exemplo: inscrições abertas',
        resumo: 'Outra notícia de exemplo. Para adicionar mais, copie este bloco inteiro e cole embaixo.',
        imagem: '',
        link: ''
      }
    ]
  },

  /* ---------------- SOBRE NÓS ---------------- */
  sobre: {
    titulo: 'Sobre nós',
    texto: 'Exemplo: um parágrafo curto apresentando a instituição. Os artigos abaixo contam a história com mais detalhes.',

    // Artigos: cada um com título, parágrafos, foto e legenda
    artigos: [
      {
        titulo: 'Exemplo: nossa história',
        paragrafos: [
          'Primeiro parágrafo de exemplo. Conte como tudo começou.',
          'Segundo parágrafo de exemplo. Para mais parágrafos, adicione mais linhas entre aspas, separadas por vírgula.'
        ],
        imagem: '',
        legenda: 'Exemplo de legenda da foto'
      },
      {
        titulo: 'Exemplo: missão e valores',
        paragrafos: [
          'Parágrafo de exemplo sobre o que move a instituição.'
        ],
        imagem: '',
        legenda: ''
      }
    ],

    // Galeria de fotos
    galeria: [
      { imagem: '', legenda: 'Exemplo: evento de integração' },
      { imagem: '', legenda: 'Exemplo: time reunido' },
      { imagem: '', legenda: 'Exemplo: bastidores' },
      { imagem: '', legenda: 'Exemplo: confraternização' }
    ]
  },

  /* ---------------- ESPORTES ---------------- */
  esportes: {
    titulo: 'Esportes',
    texto: 'Em breve você vai encontrar aqui as modalidades, treinos e como participar.',
    // Exemplo de item: { nome: 'Futsal', descricao: 'Treinos às terças, 19h', imagem: '', link: '' }
    modalidades: []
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
    atualizado: '2026-12-28',

    privacidade: {
      titulo: 'Política de privacidade',
      abertura: 'Esta política explica quais dados pessoais a Associação Atlética de Economia da UFSC (ATECO UFSC) usa neste site e na Área do membro, para quê e quais são os seus direitos pela Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). A ATECO UFSC é a controladora desses dados, ou seja, é quem decide como eles são usados.',
      secoes: [
        { titulo: 'Quais dados usamos e para quê', lista: [
          'Formulário de contato: nome, e-mail, assunto e mensagem, para responder a você.',
          'Cadastro de membro: nome, e-mail, senha, cargo, área, foto (opcional) e data do último acesso, para dar acesso à Área do membro.',
          'Reembolsos: dados da despesa, comprovante, chave PIX ou dados bancários e histórico do pedido, para analisar, pagar e prestar contas.',
          'Vendas, compras e caixa: quem registrou cada operação, para controlar o estoque e o dinheiro da atlética.',
          'Atividades: quem criou, quem é responsável e as mudanças de status, para organizar o trabalho e avisar por e-mail.',
          'Eventos internos: presenças, faltas e justificativas, para acompanhar a participação da equipe.'
        ] },
        { titulo: 'Por que podemos usar esses dados', texto: [
          'Usamos os dados de contato para atender ao seu pedido. Os dados de membros são usados para manter a relação entre a pessoa e a atlética, pagar reembolsos, cumprir obrigações legais e atender ao interesse legítimo de organizar as atividades e prestar contas. A foto de perfil é opcional, e você pode removê-la quando quiser em Minha conta.'
        ] },
        { titulo: 'Quem pode ver', lista: [
          'Mensagens de contato: quem cuida do e-mail e da planilha da atlética.',
          'Reembolsos, com PIX e comprovantes: a própria pessoa, o Financeiro e a Presidência.',
          'Cadastro e presenças: a própria pessoa, a Gestão de Pessoas e a Presidência.',
          'Atividades: a Presidência e as diretorias veem todas; os membros veem as da própria área e as que receberam.',
          'Rankings de vendas e de presença: todos os membros com acesso veem nome, foto e resultado.',
          'Fotos de perfil: ficam em um link do Google Drive que abre para qualquer pessoa que tenha o endereço.',
          'Quem administra a planilha e a conta Google da atlética tem acesso técnico a todos os dados guardados nelas.'
        ] },
        { titulo: 'Serviços que usamos', texto: [
          'O site fica hospedado no GitHub Pages. Os dados ficam em serviços do Google (Planilhas, Drive, Apps Script e e-mail), e as letras do site vêm do Google Fonts. Esses serviços podem receber dados técnicos, como o endereço IP, e guardar informações em servidores fora do Brasil. Não vendemos dados pessoais.'
        ] },
        { titulo: 'O que fica no seu navegador', texto: [
          'Guardamos no navegador uma cópia do conteúdo público, para o site abrir mais rápido, e o código que mantém você conectado à Área do membro. Não usamos cookies de publicidade. Em computador compartilhado, clique em Sair ao terminar.'
        ] },
        { titulo: 'Por quanto tempo guardamos', texto: [
          'Guardamos os dados enquanto forem necessários para as finalidades acima. Quando uma pessoa deixa a atlética, o cadastro pode ser excluído. Registros de reembolsos, vendas e caixa podem ser mantidos pelo tempo necessário para prestar contas e cumprir obrigações legais.'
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
      abertura: 'Ao usar este site e a Área do membro, você concorda com as regras abaixo.',
      secoes: [
        { titulo: 'Para que serve', texto: [
          'O site divulga as atividades da ATECO UFSC. A Área do membro é uma ferramenta interna para atividades, reembolsos, vendas, estoque, caixa, eventos e conteúdo do site.'
        ] },
        { titulo: 'Sua conta', lista: [
          'O acesso é pessoal e criado pela Presidência ou pela Gestão de Pessoas.',
          'Não compartilhe sua senha. Se desconfiar que alguém a descobriu, troque em Minha conta ou use Esqueci minha senha.',
          'O acesso pode ser bloqueado ou excluído quando a pessoa deixa a atlética ou descumpre estes termos.'
        ] },
        { titulo: 'O que esperamos de você', lista: [
          'Registrar informações verdadeiras, inclusive em pedidos de reembolso, vendas e presenças.',
          'Enviar só comprovantes e fotos que você pode compartilhar.',
          'Usar os dados de outras pessoas apenas nas atividades da atlética, sem copiar nem divulgar.',
          'Não tentar acessar áreas ou dados que não são do seu cargo.'
        ] },
        { titulo: 'Conteúdo do site', texto: [
          'Textos, fotos e a marca da ATECO UFSC pertencem à atlética ou a quem autorizou o uso. Se você aparece em uma foto e quer que ela saia do site, fale com a gente pelo Contato.'
        ] },
        { titulo: 'Parceiros e links', texto: [
          'O site pode ter links de parceiros e redes sociais. Cada um tem as próprias regras, e as ofertas dos parceiros são responsabilidade deles.'
        ] },
        { titulo: 'Funcionamento', texto: [
          'Procuramos manter tudo no ar e correto, mas o site depende de serviços de terceiros e pode ficar indisponível ou ter erros. Se encontrar um problema, avise pelo Contato.'
        ] },
        { titulo: 'Mudanças e lei aplicável', texto: [
          'Estes termos podem mudar, e a versão mais recente fica sempre nesta página. Aplica-se a lei brasileira.'
        ] }
      ]
    }
  }
};
