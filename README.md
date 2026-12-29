# Site da instituição + Área do membro

Mesmo modelo dos outros sistemas:

| Parte | Onde fica | Quem edita |
|---|---|---|
| Páginas públicas (Início, Sobre nós, Esportes, Eventos, Parcerias, Contato e Privacidade) | GitHub, arquivo `conteudo.js` | Você, editando o texto |
| Área do membro (login, avisos, reembolsos, vendas, eventos…) | GitHub + Apps Script + **uma planilha só** | Planilha |

Custo: R$ 0.

```
(raiz do repositório)
├── index.html          ← Início
├── sobre.html          ← Sobre nós
├── esportes.html       ← Esportes (entrada para as duas páginas abaixo)
├── modalidades.html    ← Modalidades e formulário de inscrição
├── campeonatos.html    ← Campeonatos a jogar e já jogados
├── eventos.html        ← Eventos
├── parcerias.html      ← Parcerias
├── contato.html        ← Contato (formulário que manda e-mail)
├── privacidade.html    ← LGPD: política de privacidade e termos de uso
├── membros.html        ← Área do membro (só as telas)
├── config.js           ← URL da API, nome e logo
├── conteudo-painel.js  ← cópia do que foi publicado no painel (gerada sozinha, não edite)
├── conteudo.js         ← textos e fotos das páginas públicas, da LGPD e dos termos
├── fotos/              ← logo.png e fotos
├── assets/
│   ├── styles.css      ← visual
│   ├── util.js         ← leitura de valores, data de hoje e links seguros
│   ├── api.js          ← conversa com o Apps Script
│   ├── site.js         ← menu, rodapé e páginas públicas
│   └── membros/        ← Área do membro, um arquivo por função
├── apps-script/
│   └── Code.gs         ← servidor: cole no Apps Script a cada mudança
├── ferramentas/        ← script que gera conteudo-painel.js
├── testes/             ← testes automáticos
└── package.json        ← só para rodar os testes
```

---

## Passo 1 · Planilha do Portal + Apps Script

1. Crie uma planilha nova (**sheets.new**), por exemplo *Portal ATECO*.
2. Abra **Extensões → Apps Script**, cole todo o `apps-script/Code.gs` e salve.
3. Rode a função **configurar** e autorize quando pedir. São criadas as abas:

   | Aba | O que é |
   |---|---|
   | **Config** | Nome da instituição, **e-mail que recebe o formulário de contato** (vários: separe por vírgula; vazio: vai para a Presidência) e **link da Área do membro** (preencha e confira!) |
   | **Membros** | `Nome · E-mail · Senha · Papel · Ativo · Último acesso · Foto · Área`. Já vem com você na Presidência, com uma senha sorteada, que aparece em **Registro de execução** ao rodar *configurar* |
   | **Avisos** | Mural da Área do membro. Só aparecem os avisos com *Publicado = Sim* |
   | **Contatos** | Cópia de todas as mensagens do formulário de contato |
   | **Reembolsos** | Todos os pedidos de reembolso |
   | **Categorias e projetos** | Listas do formulário de reembolso: categorias na coluna A, projetos/setores na coluna B |
   | **Itens · Vendas · Compras** | Estoque e vendas |
   | **E-mails** | Registro de cada envio: data, tipo, para quem e se foi enviado, com o motivo quando falha |
   | **Atividades** | Quadro de atividades, com responsáveis, status e histórico |
   | **Caixa** | Lançamentos manuais do fluxo de caixa |
   | **Eventos · Presenças** | Eventos internos e lista de presença |
   | **Inscrições** | Quem se inscreveu nas modalidades |
   | **Site · …** (7 abas) | Textos, notícias, Sobre nós, eventos, modalidades, campeonatos e parcerias das páginas públicas |

4. Vá em **Implantar → Nova implantação → App da Web**, com *Executar como: **Eu*** e *Quem pode acessar: **Qualquer pessoa***. Copie a URL que termina em `/exec`.
5. Confira o fuso em **Configurações do projeto** (Apps Script) e em **Arquivo → Configurações** (planilha): os dois devem estar em *São Paulo (GMT-3)*. Se forem diferentes, as datas podem mudar de dia.

### Trazer os reembolsos da planilha antiga (opcional)

1. Copie o ID da planilha de reembolsos antiga, que é a parte da URL entre `/d/` e `/edit`.
2. No topo do `Code.gs`, cole o ID entre as aspas: `const PLANILHA_REEMBOLSOS_ANTIGA = '1AbC...xyz';` e salve.
3. Rode a função **importarReembolsosAntigos**. Ela copia os pedidos (pulando os que já existem) e as categorias e projetos.

A propriedade `REEMBOLSOS_PLANILHA_ID` não é mais usada e pode ser apagada.

> Depois de atualizar o `Code.gs`, rode **configurar** de novo. Ele não apaga nada, só cria o que faltar. Em seguida, vá em **Implantar → Gerenciar implantações → Editar → Nova versão**. Faça isso **antes** de subir os arquivos do site. Nunca escreva senhas nem IDs de planilhas no arquivo que vai para o GitHub.

### Cargos e áreas

O **cargo** diz o que a pessoa pode fazer. A **área** diz de qual equipe ela participa: Financeiro, Gestão de Pessoas, Marketing, Comercial, Esportes, Conselho ou Eventos.

| Cargo | Área | Pode |
|---|---|---|
| **Membro** | Escolhida no cadastro | Pedir reembolso, registrar vendas e mover as atividades da área |
| **Diretoria de …** (uma por área) | A da diretoria | + criar atividades para qualquer área ou pessoa e ver o panorama financeiro |
| **Diretoria de Financeiro** | Financeiro | + aprovar reembolsos pendentes, cuidar do estoque, das compras e do fluxo de caixa |
| **Diretoria de Gestão de Pessoas** | Gestão de Pessoas | + adicionar, editar e excluir membros (menos quem é da Presidência) e cuidar dos eventos internos |
| **Diretorias de Marketing, Comercial, Esportes e Eventos** | A da diretoria | + editar as próprias páginas do site |
| **Presidência** | Nenhuma | Tudo |

Ao rodar *configurar*, os cargos antigos são convertidos: **Marketing → Diretoria de Marketing**, e assim por diante; **Admin → Presidência** e **Aprovador → Diretoria de Financeiro**. **Revise a lista depois:** quem tinha o cargo de uma área, mas não é da diretoria, deve passar para **Membro** com a área escolhida.

### Fluxo do reembolso

```
Pendente ──(Financeiro aprova)──► Aprovado ──(Presidência)──► Pago
                                     ├──(Presidência)──► Recusado
                                     └──(Presidência)──► Em revisão ──(membro corrige e reenvia)──► Pendente
```

- **Recusar** e **pedir revisão** exigem um comentário, que vai por e-mail para o membro.
- Em **revisão**, o membro vê o pedido destacado em *Meus pedidos*, clica em **Corrigir e reenviar**, ajusta os dados (pode trocar o comprovante) e o pedido volta para o Financeiro.
- **E-mails automáticos:** pedido novo ou corrigido avisa o Financeiro; pedido aprovado avisa a Presidência; toda mudança de status avisa o membro.
- A Presidência também pode recusar ou pedir revisão direto de um pedido pendente, e reabrir pedidos recusados.

### Gerenciar membros (Presidência e Gestão de Pessoas)

No menu **Membros** da Área do membro:

- **+ Adicionar membro:** foto (opcional), nome, e-mail, cargo, área e senha. *Gerar senha* cria uma senha aleatória. Deixe marcado "Enviar e-mail" para a pessoa receber o login.
- **Foto:** clique em *Escolher foto*. O site recorta no centro e reduz a imagem sozinho, e ela aparece redondinha ao lado do nome. As fotos ficam na pasta **Portal — Fotos dos membros** do Drive. Cada membro também pode trocar a própria foto em *Minha conta*.
- **Senhas:** a planilha guarda só um código, de onde não dá para voltar à senha. Ninguém consegue ler a senha de outra pessoa, só definir uma nova pelo painel. Depois de 10 erros, o login daquele e-mail fica bloqueado por 15 minutos.
- **Editar:** clique na pessoa. Para trocar a senha, digite a nova; deixe em branco para manter a atual.
- **Bloquear:** em *Acesso*, escolha *Bloqueado*. A pessoa não entra mais, mas o histórico dela fica.
- **Excluir:** clique em *Excluir* na linha, ou dentro do cadastro, e confirme com um segundo clique. A linha sai da planilha e a foto vai para a lixeira do Drive; os pedidos de reembolso da pessoa continuam na aba Reembolsos.
- **Regras de segurança:**
  - A Gestão de Pessoas não vê o cargo *Presidência* na lista e não consegue editar nem excluir quem é da Presidência.
  - Ninguém consegue excluir a si mesmo, nem mudar o próprio cargo.
  - Sempre precisa sobrar pelo menos uma pessoa ativa na Presidência.

> As fotos são compartilhadas no Drive como "qualquer pessoa com o link pode ver", para aparecerem no site. Se a sua conta Google não permitir isso, o sistema guarda a foto, já reduzida, direto na planilha.

O link que vai nos e-mails de boas-vindas e de *Esqueci minha senha* fica na aba **Config** (*Link da Área do membro*).

## Passo 2 · Site no GitHub

1. Em `config.js`, cole a URL em `API_URL` e ajuste o nome.
2. Suba a logo em `fotos/logo.png`. Uns 200 px de altura bastam; arquivos grandes deixam o site lento. Use uma imagem quadrada: ela também é o ícone da aba do navegador e dos e-mails, e tudo muda junto quando você troca o arquivo.
3. Neste repositório (`site-panel`), coloque os arquivos **na raiz** (Add file → Upload files, arrastando também as pastas).
4. Em **Settings → Pages**, publique a partir da branch principal. O site fica em `https://gabrislva.github.io/site-panel/`.
5. Se o endereço for outro, corrija o *Link da Área do membro* na aba **Config**.

> Ao mudar algum arquivo de `assets/`, aumente o número em `?v=19` nos arquivos `.html`. Sem isso, o navegador pode continuar usando a versão antiga.

## Editando o conteúdo das páginas

Tudo fica em **`conteudo.js`**. Abra o arquivo no GitHub, clique no lápis (✏️), edite e clique em **Commit changes**. O site atualiza em 1 ou 2 minutos.

- **Textos:** troque o que está entre aspas `'...'`. Se o texto tiver apóstrofo, escreva `\'`, por exemplo `'D\'Ávila'`.
- **Fotos:** suba a imagem em `fotos/` e escreva o caminho, por exemplo `imagem: 'fotos/time.jpg'`. Deixe `''` para mostrar o espaço "Sua foto aqui".
- **Adicionar uma notícia, artigo ou evento:** copie um bloco `{ ... },` inteiro, cole logo abaixo e troque os textos.
- **Eventos:** enquanto a lista estiver vazia `[]`, aparece "Em breve". O próprio arquivo tem um exemplo de item, em comentário, logo acima de cada lista.
- **Datas:** use sempre o formato `'2026-12-05'` (ano-mês-dia).

> Se a página ficar em branco depois de uma edição, quase sempre é uma vírgula ou aspas faltando. Compare com o bloco de exemplo.

## Formulário de contato

As mensagens chegam no e-mail definido na aba **Config** e ficam registradas na aba **Contatos**. Para responder, basta clicar em *Responder* no e-mail: a resposta vai direto para quem escreveu. Há proteção simples contra robôs e contra envios repetidos, com uma mensagem a cada 3 minutos por e-mail.

## Área do membro

- **Início:** mural de avisos no topo (os 3 mais recentes, com *Ver todos*), sua contagem de presenças e faltas, panorama financeiro (menos para o cargo *Membro*), rankings de vendas e de presença e atalhos.
- **Quadro de atividades:** o que está com cada área e cada pessoa, em três colunas.
- **Pedir reembolso:** o nome e o e-mail vão automaticamente; as categorias e os projetos vêm da aba *Categorias e projetos*.
- **Meus pedidos:** status e comentários de cada pedido.
- **Gerenciar reembolsos:** só para Financeiro e Presidência. Tem filtros, detalhes, histórico e exportação em CSV.
- **Eventos internos:** só para Presidência e Gestão de Pessoas. Cria eventos e registra a presença.
- **Membros:** só para Presidência e Gestão de Pessoas. Serve para adicionar, editar, bloquear e excluir membros, com foto.
- **Fluxo de caixa:** só para Financeiro e Presidência. Mostra o dinheiro que entrou e saiu de verdade.
- **Minha conta:** trocar a foto e a senha.
- **Esqueci minha senha:** na tela de login. A pessoa recebe por e-mail um link que vale 30 minutos e uma vez só, com limite de 5 pedidos a cada 6 horas. Trocar a senha encerra os outros acessos abertos.

A sessão dura 6 horas sem uso. Depois disso, é preciso entrar de novo.

## Quadro de atividades

A Presidência e as diretorias criam atividades para **qualquer** área ou pessoa. O status vai de **Pendente** para **Em andamento** e **Concluída**.

1. Clique em **+ Nova atividade** e preencha nome, descrição e prazo.
2. Marque as **áreas**, as **pessoas** ou as duas coisas. Cada área recebe um cartão próprio, com status separado. Pessoas de fora das áreas marcadas recebem um cartão à parte.
3. Para mudar o status, use a lista no cartão ou, no computador, arraste-o para outra coluna.

| Quem | Vê | Muda o status | Edita e exclui |
|---|---|---|---|
| **Presidência** | Tudo | Tudo | Tudo |
| **Diretorias** | Da própria área, as que criou e as que recebeu | Da própria área, das que criou e das que recebeu | As que criou. Nas da própria área, escolhe quem da equipe é responsável |
| **Membro** | Da própria área e as que recebeu | As que vê | Não |

**E-mails:** quando a atividade é criada para uma área, todos os membros ativos dela são avisados. Quem é designado pelo nome recebe um aviso pessoal, também quando é incluído depois. Quem criou não recebe aviso de si mesmo, e pessoas sem área só são avisadas quando designadas pelo nome.

> O Google limita quantos e-mails o script envia por dia, e cada pessoa avisada conta como um. Se a cota acabar, a atividade é criada do mesmo jeito e o quadro informa quantos avisos faltaram. Veja o limite atual em [Cotas do Apps Script](https://developers.google.com/apps-script/guides/services/quotas).

## Esportes

- **Modalidades:** a Diretoria de Esportes cadastra em **Site: Esportes**. O visitante marca uma ou mais, informa nome, celular, e-mail e matrícula e se inscreve sem precisar de login.
- **Inscrições esportivas:** aba do painel para a Diretoria de Esportes e a Presidência, com filtro por modalidade, status (*Nova*, *Confirmada*, *Desistiu*), link para o WhatsApp e lista em CSV. Não sai e-mail a cada inscrição, para não gastar a cota diária.
- **Campeonatos:** as **categorias** cadastradas viram botões no topo da página. O campeonato passa sozinho de *A serem jogados* para *Já jogamos* quando a data termina ou quando recebe um resultado.

As abas antigas **Site · Treinos** e **Site · Resultados** não são mais usadas.

## Vendas, estoque, compras e panorama financeiro

Ficam na planilha do Portal, nas abas **Itens**, **Vendas** e **Compras**, criadas ao rodar *configurar*.

| Tela | Quem usa | O que faz |
|---|---|---|
| **Panorama financeiro** (no Início) | Todos os cargos, menos *Membro* | Lucro previsto, previsão de despesas, saldo previsto e vendas do mês. Financeiro e Presidência veem também o dinheiro em caixa |
| **Vendas** | Todos | Registrar venda, com comprovante de pagamento opcional; o estoque baixa sozinho. Cada um vê as próprias vendas |
| **Estoque** | Financeiro e Presidência | Cadastrar e editar produtos, kits e associações |
| **Compras** | Financeiro e Presidência | Registrar compra prevista ou recebida e marcar quando chegou |

**Como as contas são feitas:**

- **Lucro previsto com vendas** = lucro das vendas do mês (preço − custo) + o que o estoque atual renderia se fosse todo vendido.
- **Previsão de despesas** = reembolsos ainda não pagos (Pendente, Aprovado ou Em revisão) + compras *previstas*.
- **Saldo previsto** = lucro previsto − previsão de despesas.

**Tipos de item:**

| Tipo | Estoque | Exemplo |
|---|---|---|
| **Produto** | Próprio, baixa a cada venda | Camiseta |
| **Kit** | O dos produtos dele. Vender 1 kit baixa cada produto; cancelar devolve | Camiseta + caneca por um preço menor |
| **Associação** | Não tem: vende sem limite | Associação atleta 2027 |

Um kit pode incluir uma associação, mas não outro kit. Ao vender uma associação, sozinha ou em um kit, informe nome e celular da pessoa, uma por venda; eles aparecem na lista de vendas. O tipo não muda depois de criado.

**Comprovante da venda:** foto ou PDF, na hora ou depois, em **Anexar**. Fica em uma pasta privada do Drive e abre pelo painel só para quem vendeu, o Financeiro e a Presidência.

**Regras:**

- Uma venda só é registrada se houver estoque. Itens zerados aparecem desabilitados na lista.
- **Compra recebida** soma no estoque e recalcula o **custo médio**. Exemplo: 7 camisetas a R$ 20 + 7 a R$ 26 = custo de R$ 23.
- **Compra prevista** não mexe no estoque. Quando chegar, clique em **Chegou**.
- Financeiro e Presidência veem todas as vendas e podem **cancelar** uma venda errada. O item volta para o estoque.
- Itens não são apagados: use *Desativado* para tirá-los da lista de venda sem perder o histórico.
- Para corrigir uma contagem de estoque, edite o item e preencha **Corrigir estoque**.

### Fluxo de caixa (Financeiro e Presidência)

O **saldo previsto** é uma estimativa: soma o lucro de vender o estoque inteiro. O **fluxo de caixa** mostra só o dinheiro que entrou ou saiu.

| Entra na conta | Quando |
|---|---|
| Venda (+) | No dia do registro. Venda cancelada sai da conta sozinha |
| Reembolso (−) | Quando a Presidência marca como **Pago** |
| Compra (−) | Quando é **recebida**. Compra prevista fica em *Contas a pagar* |
| Lançamento manual (+/−) | Na data informada: patrocínio, mensalidade, taxas… |

1. Clique em **Saldo inicial** e informe quanto dinheiro havia no começo de um dia. O que aconteceu antes dele é ignorado.
2. Use **+ Lançamento** só para o que não é venda, reembolso nem compra. Assim nada é contado duas vezes.
3. Lançamento errado: clique em **Cancelar**. A linha continua na aba **Caixa**, com o nome de quem cancelou.

Se vocês pagam uma compra antes de ela chegar, ou parcelado, o caixa só registra a saída no recebimento, pelo valor total. Taxas de cartão precisam de um lançamento manual.

### Rankings (gamificação)

No Início, dois cartões lado a lado, visíveis para todos:

- **Ranking de vendas:** quem mais vendeu no mês (em valor; desconsidera canceladas), com a barra da **meta da equipe**. A meta fica em *Meta de vendas do mês (R$)*, na aba **Config**. Com 0, a barra some.
- **Ranking de presença:** quem mais esteve presente nos eventos internos, com a taxa de presença.
- Cada um mostra o top 5 e a sua posição (se você estiver fora do top 5, sua linha aparece no fim). Os e-mails não aparecem.

## Eventos internos e presença (Presidência e Gestão de Pessoas)

Ficam nas abas **Eventos** e **Presenças** da planilha do Portal, criadas ao rodar *configurar*.

1. Em **Eventos internos**, clique em **+ Novo evento**: nome, data, local e descrição (opcionais).
2. Clique em **Lista de presença**. Aparecem todos os membros ativos. Marque cada um como **Presente**, **Faltou** ou **Justificou**. Clicar de novo na mesma opção limpa a marcação.
3. **Marcar todos sem registro como presentes** agiliza: marque só as faltas e as justificativas e depois use o botão.
4. Clique em **Salvar presenças**. Dá para reabrir e corrigir quando quiser.
5. **Apagar** (com confirmação) remove o evento e as presenças dele, que deixam de contar no ranking.

Cada membro vê no Início a própria contagem: presenças, faltas e justificadas. A partir de 3 faltas, o quadro fica em destaque. **Justificou** não conta como falta, mas também não conta como presença no ranking.

## Conteúdo do site pelo painel

As páginas públicas agora podem ser editadas pela Área do membro, sem mexer no GitHub:

| Aba do painel | Quem usa | O que edita |
|---|---|---|
| **Site: páginas e contato** | Presidência e Marketing | Três telas: **Início**, **Sobre nós** e **Contato e redes**. Capa, cores, textos, botões, ordem das seções, notícias, números, seções livres, linha do tempo, equipe e galeria (várias fotos de uma vez). Cada parte da página abre e fecha, na mesma ordem do site, com prévia ao vivo ao lado. Textos, cores e ordem só vão ao ar em *Publicar mudanças* |
| **Site: Eventos** | Presidência e Eventos | Eventos da página Eventos, com foto. Os que já passaram vão sozinhos para "Eventos anteriores" |
| **Site: Esportes** | Presidência e Esportes | **Modalidades** (dias, local, foto, inscrições abertas ou fechadas) e **campeonatos** (categoria, datas, foto, resultado) |
| **Site: Parcerias** | Presidência e Comercial | Parceiros com logo ou foto, texto dos benefícios e link. **Ocultar** tira do site sem apagar |

Como funciona:

- As fotos são reduzidas no navegador e guardadas na pasta **Portal — Fotos do site** do Drive.
- Em *Textos e capa*, campo em branco = o site usa o texto do `conteudo.js`.
- Cada lista (notícias, eventos…) continua vindo do `conteudo.js` **até a primeira vez** que alguém adicionar ou excluir algo nela pelo painel. A partir daí, vale só o que está na planilha. Os **números** do Início, o **Contato** e as **redes** continuam no `conteudo.js`.
- O site abre com a cópia mais nova entre a do navegador e a de `conteudo-painel.js`, e atualiza sozinho em seguida. Depois de salvar no painel, é só recarregar a página do site.

## E-mails

Todos usam o mesmo visual, com a logo e as cores do site: cadastro, *Esqueci minha senha*, quadro de atividades, reembolsos e contato. Eles saem da conta Google dona do Apps Script, com o *Nome da instituição* da aba **Config** como remetente. Para mudar as palavras, edite `modeloCadastro_`, `modeloSenha_` e `modeloAtividade_` no `Code.gs`.

**Se não chegarem:**

1. Veja a aba **E-mails** da planilha: ela mostra se cada um foi enviado e o motivo quando falha.
2. No Apps Script, escolha a função **testarEmail**, clique em **Executar** e marque **todas** as permissões. O registro mostra o resultado, e três exemplos chegam no seu e-mail.
3. Publique uma **Nova versão** e confira no painel, em **Membros → Testar e-mails** (Presidência).
4. Confira o spam e o *Link da Área do membro* na aba **Config**.

*Esqueci minha senha* só envia para e-mails cadastrados e ativos na aba **Membros**.

## Privacidade (LGPD) e termos de uso

Os textos ficam em `conteudo.js`, na parte `legal`, e aparecem em `privacidade.html`, com link no rodapé. O texto é genérico de propósito: não cita os serviços usados nem as telas internas. Ao guardar um tipo novo de dado, atualize o texto e a data. Peça para alguém da área jurídica revisar antes de tratar como versão final.

## Velocidade

Cada conversa com o Apps Script leva perto de 1 segundo, mesmo sem ler a planilha. Por isso:

- **O login traz tudo da primeira tela** em uma chamada só.
- **As abas já abertas continuam na tela** e são atualizadas por trás. A faixa amarela no topo indica que está atualizando.
- **O site público abre com `conteudo-painel.js`**, uma cópia do conteúdo do painel. O GitHub refaz essa cópia de hora em hora (aba **Actions → Atualizar conteúdo do painel**, onde também dá para rodar na hora). Se o repositório ficar 60 dias sem mudanças, o GitHub pausa essa tarefa e é preciso reativá-la lá.
- **As fotos do painel** são pedidas no tamanho da tela.
- **O cadastro de quem está conectado fica guardado por 5 minutos.** Mudanças pelo painel valem na hora; bloqueios feitos direto na planilha podem levar até 5 minutos.

## Testes

Com o [Node.js](https://nodejs.org) 20 ou mais novo instalado, rode `npm test` na pasta do projeto. Não precisa instalar mais nada, e a planilha real não é usada: `testes/planilha-falsa.js` imita o Google no computador.

| Arquivo | O que confere |
|---|---|
| `valores-e-datas.test.js` | `1.500` vale mil e quinhentos, o dia não vira às 21h e links perigosos são bloqueados |
| `permissoes.test.js` | O que cada um dos 9 cargos pode fazer em todas as ações do servidor |
| `senha.test.js` | Senha inicial, proteção das senhas, bloqueio por tentativas, *Esqueci minha senha* e encerramento dos outros acessos |
| `atividades.test.js` | Quem vê, cria e move cada atividade, os e-mails enviados e a conversão de cargos e áreas |
| `vendas.test.js` | Kits, associações, cancelamentos e comprovantes |
| `esportes.test.js` | Inscrições, limites, privacidade dos inscritos e campeonatos |
| `emails.test.js` | Modelos, registro de envios e mensagens de erro |
| `velocidade.test.js` | Login em uma chamada, cache de quem está conectado e cópia do conteúdo |
| `caixa.test.js` | Contas do fluxo de caixa, saldo inicial, cancelamentos e datas |

## Próximas funções

O portal foi montado para crescer. Cada nova função vira mais um item no menu lateral (como *Pedir reembolso*) e mais uma ação no `Code.gs`. Exemplos que encaixam bem: inscrições em eventos e presença por QR Code.

## Direitos autorais

© 2026 ATECO UFSC e gabrislva. Todos os direitos reservados. Veja o arquivo [LICENSE](LICENSE).
